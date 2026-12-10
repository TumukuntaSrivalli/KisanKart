import { Router } from 'express';
import { OrderStatus, PaymentMethod, PaymentStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { createNotification } from '../utils/notify';

const router = Router();

// Buyer Dashboard Stats
router.get('/buyer/stats', authenticate, authorize(UserRole.BUYER), async (req: AuthRequest, res, next) => {
  try {
    const buyerId = req.user!.buyerProfileId!;
    const [orders, activeOffers, openRequirements, wishlistCount] = await Promise.all([
      prisma.order.findMany({
        where: { buyerId },
        include: { items: true, farmer: { select: { farmName: true } }, payment: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.offer.count({ where: { buyerId, status: { in: ['PENDING', 'COUNTERED', 'ACCEPTED'] } } }),
      prisma.buyerRequirement.count({ where: { buyerId, status: 'OPEN' } }),
      prisma.wishlistItem.count({ where: { userId: req.user!.userId } }),
    ]);

    const totalSpent = orders.filter((o) => o.status !== 'CANCELLED').reduce((acc, o) => acc + o.totalAmount, 0);
    const activeOrders = orders.filter((o) => !['DELIVERED', 'PAYMENT_COMPLETED', 'CANCELLED'].includes(o.status)).length;

    const monthlyMap = new Map<string, number>();
    for (const o of orders) {
      if (o.status === 'CANCELLED') continue;
      const month = new Date(o.createdAt).toLocaleString('en-IN', { month: 'short' });
      monthlyMap.set(month, (monthlyMap.get(month) || 0) + o.totalAmount);
    }
    const spendingChart = Array.from(monthlyMap.entries()).map(([month, spent]) => ({ month, spent }));

    res.json({
      stats: {
        totalOrders: orders.length,
        activeOrders,
        totalSpent,
        activeOffers,
        openRequirements,
        wishlistCount,
      },
      spendingChart,
      recentOrders: orders.slice(0, 6),
    });
  } catch (err) {
    next(err);
  }
});

// List Orders (filtered by role)
router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const where: Record<string, unknown> = {};
    if (req.user!.role === UserRole.BUYER) where.buyerId = req.user!.buyerProfileId;
    else if (req.user!.role === UserRole.FARMER) where.farmerId = req.user!.farmerProfileId;
    if (req.query.status && req.query.status !== 'ALL') where.status = String(req.query.status);

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: { include: { product: { include: { images: { take: 1 } } } } },
        buyer: { include: { user: { select: { fullName: true, phone: true } } } },
        farmer: { include: { user: { select: { fullName: true, phone: true } } } },
        payment: true,
        delivery: true,
        invoice: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// Multi-farmer Checkout from Cart or direct items
router.post('/checkout', authenticate, authorize(UserRole.BUYER), async (req: AuthRequest, res, next) => {
  try {
    const buyerId = req.user!.buyerProfileId!;
    const buyer = await prisma.buyerProfile.findUnique({ where: { id: buyerId } });
    if (!buyer) throw new AppError('Buyer profile not found', 404);

    const { deliveryAddress, deliveryDistrict, paymentMethod = 'UPI', notes, items: directItems } = req.body;

    let cartItems: Array<{ productId: string; quantity: number }> = [];
    if (Array.isArray(directItems) && directItems.length > 0) {
      cartItems = directItems.map((i: { productId: string; quantity: number }) => ({
        productId: i.productId,
        quantity: Number(i.quantity),
      }));
    } else {
      const dbCart = await prisma.cartItem.findMany({ where: { userId: req.user!.userId } });
      cartItems = dbCart.map((c) => ({ productId: c.productId, quantity: c.quantity }));
    }

    if (cartItems.length === 0) throw new AppError('Your cart is empty', 400);

    const productIds = cartItems.map((c) => c.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      include: { farmer: true, batches: { take: 1, orderBy: { harvestDate: 'desc' } } },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    // Group items by farmerId so multi-farmer bulk orders create separate farmer fulfillment orders
    const groupedByFarmer = new Map<string, Array<{ product: typeof products[0]; quantity: number }>>();
    for (const item of cartItems) {
      const product = productMap.get(item.productId);
      if (!product) throw new AppError(`Product ${item.productId} not found`, 404);
      if (product.availableQty < item.quantity) {
        throw new AppError(`Insufficient stock for ${product.name} (Available: ${product.availableQty} ${product.unit})`, 400);
      }
      const list = groupedByFarmer.get(product.farmerId) || [];
      list.push({ product, quantity: item.quantity });
      groupedByFarmer.set(product.farmerId, list);
    }

    const checkoutGroupId = `GRP-${Date.now()}`;
    const nowIso = new Date().toISOString();

    const createdOrders = await prisma.$transaction(async (tx) => {
      const results = [];
      let idx = 1;
      for (const [farmerId, groupItems] of groupedByFarmer.entries()) {
        const farmer = groupItems[0].product.farmer;
        const subtotal = groupItems.reduce((sum, g) => sum + g.product.pricePerUnit * g.quantity, 0);
        const deliveryFee = 350;
        const platformFee = Math.round(subtotal * 0.02);
        const totalAmount = subtotal + deliveryFee + platformFee;
        const orderNumber = `KK-ORD-${Date.now().toString().slice(-5)}-${idx++}`;

        const order = await tx.order.create({
          data: {
            orderNumber,
            checkoutGroupId,
            buyerId,
            farmerId,
            status: OrderStatus.ORDER_PLACED,
            subtotal,
            deliveryFee,
            platformFee,
            totalAmount,
            deliveryAddress: deliveryAddress || buyer.address,
            deliveryDistrict: deliveryDistrict || buyer.district,
            notes,
            statusTimeline: [{ status: 'ORDER_PLACED', timestamp: nowIso, note: 'Order placed via KisanKart checkout' }],
            items: {
              create: groupItems.map((g) => ({
                productId: g.product.id,
                productName: g.product.name,
                quantity: g.quantity,
                unit: g.product.unit,
                unitPrice: g.product.pricePerUnit,
                totalPrice: g.product.pricePerUnit * g.quantity,
                batchCode: g.product.batches[0]?.batchCode,
              })),
            },
            payment: {
              create: {
                amount: totalAmount,
                method: paymentMethod as PaymentMethod,
                status: paymentMethod === 'CASH_ON_DELIVERY' ? PaymentStatus.PENDING : PaymentStatus.COMPLETED,
                transactionId: `TXN-KK-${Date.now()}-${idx}`,
                paidAt: paymentMethod === 'CASH_ON_DELIVERY' ? null : new Date(),
              },
            },
            invoice: {
              create: {
                invoiceNumber: `INV-KK-${Date.now().toString().slice(-5)}-${idx}`,
                subtotal,
                deliveryFee,
                taxAmount: 0,
                totalAmount,
                buyerName: buyer.businessName,
                buyerAddress: deliveryAddress || buyer.address,
                farmerName: farmer.farmName,
                farmerAddress: farmer.address,
                lineItems: groupItems.map((g) => ({
                  name: g.product.name,
                  quantity: g.quantity,
                  unit: g.product.unit,
                  unitPrice: g.product.pricePerUnit,
                  totalPrice: g.product.pricePerUnit * g.quantity,
                })),
              },
            },
          },
          include: { items: true, payment: true, invoice: true },
        });

        for (const g of groupItems) {
          await tx.product.update({
            where: { id: g.product.id },
            data: { availableQty: { decrement: g.quantity } },
          });
        }

        results.push({ order, farmerUserId: farmer.userId });
      }

      if (!directItems) {
        await tx.cartItem.deleteMany({ where: { userId: req.user!.userId } });
      }
      return results;
    });

    for (const { order, farmerUserId } of createdOrders) {
      await createNotification({
        userId: farmerUserId,
        title: 'New Order Received',
        message: `Order ${order.orderNumber} worth ₹${order.subtotal} has been placed.`,
        type: 'ORDER',
        link: '/farmer/orders',
      });
    }

    res.status(201).json({
      checkoutGroupId,
      orders: createdOrders.map((c) => c.order),
    });
  } catch (err) {
    next(err);
  }
});

// Single Order Detail
router.get('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        items: { include: { product: { include: { images: { take: 1 } } } } },
        buyer: { include: { user: { select: { fullName: true, phone: true, email: true } } } },
        farmer: { include: { user: { select: { fullName: true, phone: true, email: true } } } },
        payment: true,
        delivery: true,
        invoice: true,
        reviews: true,
      },
    });
    if (!order) throw new AppError('Order not found', 404);
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

// Update Order Status
router.patch('/:id/status', authenticate, authorize(UserRole.FARMER, UserRole.DELIVERY_MANAGER, UserRole.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const { status, note } = req.body as { status: OrderStatus; note?: string };
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { buyer: true, farmer: true },
    });
    if (!order) throw new AppError('Order not found', 404);

    if (req.user!.role === UserRole.FARMER && order.farmerId !== req.user!.farmerProfileId) {
      throw new AppError('Not authorized to update this order', 403);
    }

    const timeline = Array.isArray(order.statusTimeline) ? [...(order.statusTimeline as Array<Record<string, unknown>>)] : [];
    timeline.push({ status, timestamp: new Date().toISOString(), note: note || `Updated by ${req.user!.role}` });

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status, statusTimeline: timeline as any },
      include: { items: true, delivery: true, payment: true },
    });

    await createNotification({
      userId: order.buyer.userId,
      title: `Order ${order.orderNumber} Updated`,
      message: `Status changed to ${status.replace(/_/g, ' ')}.`,
      type: 'ORDER',
      link: '/buyer/orders',
    });

    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

// Reorder previously purchased order into cart
router.post('/:id/reorder', authenticate, authorize(UserRole.BUYER), async (req: AuthRequest, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { items: true },
    });
    if (!order || order.buyerId !== req.user!.buyerProfileId) {
      throw new AppError('Order not found', 404);
    }

    for (const item of order.items) {
      await prisma.cartItem.upsert({
        where: { userId_productId: { userId: req.user!.userId, productId: item.productId } },
        update: { quantity: { increment: item.quantity } },
        create: { userId: req.user!.userId, productId: item.productId, quantity: item.quantity },
      });
    }

    res.json({ message: 'Items added to cart for reorder' });
  } catch (err) {
    next(err);
  }
});

export default router;
