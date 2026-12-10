import { Router } from 'express';
import { z } from 'zod';
import { OfferStatus, OrderStatus, PaymentMethod, PaymentStatus, PriceUnit, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { createNotification } from '../utils/notify';

const router = Router();

// List offers for current buyer or farmer
router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const where =
      req.user!.role === UserRole.FARMER
        ? { farmerId: req.user!.farmerProfileId }
        : req.user!.role === UserRole.BUYER
          ? { buyerId: req.user!.buyerProfileId }
          : {};

    const offers = await prisma.offer.findMany({
      where,
      include: {
        product: { include: { images: { take: 1 } } },
        requirement: true,
        buyer: { include: { user: { select: { id: true, fullName: true } } } },
        farmer: { include: { user: { select: { id: true, fullName: true } } } },
        history: { orderBy: { createdAt: 'asc' }, include: { actor: { select: { fullName: true, role: true } } } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json({ offers });
  } catch (err) {
    next(err);
  }
});

const createOfferSchema = z.object({
  productId: z.string().optional(),
  requirementId: z.string().optional(),
  farmerId: z.string().optional(),
  buyerId: z.string().optional(),
  proposedPrice: z.number().positive(),
  quantity: z.number().positive(),
  unit: z.nativeEnum(PriceUnit).default(PriceUnit.KG),
  message: z.string().optional(),
});

// Buyer makes offer on product OR Farmer makes offer on BuyerRequirement
router.post('/', authenticate, authorize(UserRole.BUYER, UserRole.FARMER), async (req: AuthRequest, res, next) => {
  try {
    const data = createOfferSchema.parse({
      ...req.body,
      proposedPrice: Number(req.body.proposedPrice),
      quantity: Number(req.body.quantity),
    });

    let buyerId = req.user!.buyerProfileId;
    let farmerId = req.user!.farmerProfileId;
    let notifyUserId: string | undefined;

    if (req.user!.role === UserRole.BUYER) {
      if (!data.productId) throw new AppError('productId is required', 400);
      const product = await prisma.product.findUnique({
        where: { id: data.productId },
        include: { farmer: true },
      });
      if (!product) throw new AppError('Product not found', 404);
      farmerId = product.farmerId;
      notifyUserId = product.farmer.userId;
    } else {
      if (!data.requirementId) throw new AppError('requirementId is required', 400);
      const requirement = await prisma.buyerRequirement.findUnique({
        where: { id: data.requirementId },
        include: { buyer: true },
      });
      if (!requirement) throw new AppError('Requirement not found', 404);
      buyerId = requirement.buyerId;
      notifyUserId = requirement.buyer.userId;
    }

    if (!buyerId || !farmerId) throw new AppError('Invalid buyer or farmer profile', 400);

    const offer = await prisma.offer.create({
      data: {
        productId: data.productId,
        requirementId: data.requirementId,
        buyerId,
        farmerId,
        initiatedBy: req.user!.role,
        proposedPrice: data.proposedPrice,
        currentPrice: data.proposedPrice,
        quantity: data.quantity,
        unit: data.unit,
        message: data.message,
        status: OfferStatus.PENDING,
        history: {
          create: {
            actorUserId: req.user!.userId,
            actorRole: req.user!.role,
            action: 'INITIAL_OFFER',
            price: data.proposedPrice,
            quantity: data.quantity,
            note: data.message,
          },
        },
      },
      include: {
        product: true,
        history: true,
      },
    });

    if (notifyUserId) {
      await createNotification({
        userId: notifyUserId,
        title: 'New Price Offer Received',
        message: `New offer of ₹${data.proposedPrice}/${data.unit} for ${data.quantity} ${data.unit}.`,
        type: 'OFFER',
        link: req.user!.role === UserRole.BUYER ? '/farmer/negotiations' : '/buyer/offers',
      });
    }

    res.status(201).json({ offer });
  } catch (err) {
    next(err);
  }
});

// Counter-offer, Accept, or Reject
router.post('/:id/respond', authenticate, authorize(UserRole.BUYER, UserRole.FARMER), async (req: AuthRequest, res, next) => {
  try {
    const { action, price, quantity, note } = req.body as {
      action: 'COUNTER' | 'ACCEPT' | 'REJECT';
      price?: number;
      quantity?: number;
      note?: string;
    };

    const offer = await prisma.offer.findUnique({
      where: { id: req.params.id },
      include: {
        buyer: true,
        farmer: true,
        product: true,
      },
    });
    if (!offer) throw new AppError('Offer not found', 404);

    if (
      (req.user!.role === UserRole.FARMER && offer.farmerId !== req.user!.farmerProfileId) ||
      (req.user!.role === UserRole.BUYER && offer.buyerId !== req.user!.buyerProfileId)
    ) {
      throw new AppError('Not authorized for this negotiation', 403);
    }

    if (['ACCEPTED', 'REJECTED', 'CONVERTED_TO_ORDER'].includes(offer.status)) {
      throw new AppError(`Offer is already ${offer.status.toLowerCase()}`, 400);
    }

    let nextStatus: OfferStatus = offer.status;
    let nextPrice = offer.currentPrice;
    let nextQty = offer.quantity;
    let historyAction = 'COUNTER_OFFER';

    if (action === 'COUNTER') {
      if (!price || Number(price) <= 0) throw new AppError('Valid counter price is required', 400);
      nextStatus = OfferStatus.COUNTERED;
      nextPrice = Number(price);
      nextQty = quantity ? Number(quantity) : offer.quantity;
      historyAction = 'COUNTER_OFFER';
    } else if (action === 'ACCEPT') {
      nextStatus = OfferStatus.ACCEPTED;
      historyAction = 'ACCEPTED';
    } else if (action === 'REJECT') {
      nextStatus = OfferStatus.REJECTED;
      historyAction = 'REJECTED';
    } else {
      throw new AppError('Invalid action. Must be COUNTER, ACCEPT, or REJECT', 400);
    }

    const updated = await prisma.offer.update({
      where: { id: offer.id },
      data: {
        status: nextStatus,
        currentPrice: nextPrice,
        quantity: nextQty,
        history: {
          create: {
            actorUserId: req.user!.userId,
            actorRole: req.user!.role,
            action: historyAction,
            price: nextPrice,
            quantity: nextQty,
            note,
          },
        },
      },
      include: {
        history: { orderBy: { createdAt: 'asc' }, include: { actor: { select: { fullName: true, role: true } } } },
        product: true,
      },
    });

    const recipientUserId = req.user!.role === UserRole.FARMER ? offer.buyer.userId : offer.farmer.userId;
    await createNotification({
      userId: recipientUserId,
      title: `Offer ${historyAction.replace('_', ' ')}`,
      message: `Price updated to ₹${nextPrice}/${offer.unit} for ${nextQty} ${offer.unit}.`,
      type: 'OFFER',
      link: req.user!.role === UserRole.FARMER ? '/buyer/offers' : '/farmer/negotiations',
    });

    res.json({ offer: updated });
  } catch (err) {
    next(err);
  }
});

// Convert Accepted Offer directly into an Order
router.post('/:id/convert-to-order', authenticate, authorize(UserRole.BUYER), async (req: AuthRequest, res, next) => {
  try {
    const offer = await prisma.offer.findUnique({
      where: { id: req.params.id },
      include: { product: true, buyer: true, farmer: true },
    });
    if (!offer) throw new AppError('Offer not found', 404);
    if (offer.buyerId !== req.user!.buyerProfileId) throw new AppError('Not authorized', 403);
    if (offer.status !== OfferStatus.ACCEPTED) {
      throw new AppError('Only accepted offers can be converted into an order', 400);
    }
    if (!offer.productId || !offer.product) {
      throw new AppError('Offer must be linked to a product to create an order', 400);
    }

    const subtotal = offer.currentPrice * offer.quantity;
    const deliveryFee = 350;
    const platformFee = Math.round(subtotal * 0.02);
    const totalAmount = subtotal + deliveryFee + platformFee;
    const orderNumber = `KK-ORD-${Date.now().toString().slice(-6)}`;
    const nowIso = new Date().toISOString();

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          buyerId: offer.buyerId,
          farmerId: offer.farmerId,
          status: OrderStatus.ORDER_PLACED,
          subtotal,
          deliveryFee,
          platformFee,
          totalAmount,
          deliveryAddress: req.body.deliveryAddress || offer.buyer.address,
          deliveryDistrict: req.body.deliveryDistrict || offer.buyer.district,
          notes: `Created from negotiated offer #${offer.id.slice(0, 8)}`,
          statusTimeline: [{ status: 'ORDER_PLACED', timestamp: nowIso, note: 'Order created from accepted negotiation' }],
          items: {
            create: [
              {
                productId: offer.product!.id,
                productName: offer.product!.name,
                quantity: offer.quantity,
                unit: offer.unit,
                unitPrice: offer.currentPrice,
                totalPrice: subtotal,
              },
            ],
          },
          payment: {
            create: {
              amount: totalAmount,
              method: (req.body.paymentMethod as PaymentMethod) || PaymentMethod.UPI,
              status: PaymentStatus.PENDING,
              transactionId: `TXN-KK-${Date.now()}`,
            },
          },
          invoice: {
            create: {
              invoiceNumber: `INV-KK-${Date.now().toString().slice(-6)}`,
              subtotal,
              deliveryFee,
              taxAmount: 0,
              totalAmount,
              buyerName: offer.buyer.businessName,
              buyerAddress: offer.buyer.address,
              farmerName: offer.farmer.farmName,
              farmerAddress: offer.farmer.address,
              lineItems: [
                {
                  name: offer.product!.name,
                  quantity: offer.quantity,
                  unit: offer.unit,
                  unitPrice: offer.currentPrice,
                  totalPrice: subtotal,
                },
              ],
            },
          },
        },
        include: { items: true, payment: true, invoice: true },
      });

      await tx.offer.update({
        where: { id: offer.id },
        data: { status: OfferStatus.CONVERTED_TO_ORDER },
      });

      await tx.product.update({
        where: { id: offer.product!.id },
        data: { availableQty: { decrement: Math.min(offer.quantity, offer.product!.availableQty) } },
      });

      return created;
    });

    await createNotification({
      userId: offer.farmer.userId,
      title: 'Negotiated Order Placed',
      message: `Order ${orderNumber} placed at agreed price ₹${offer.currentPrice}/${offer.unit}.`,
      type: 'ORDER',
      link: '/farmer/orders',
    });

    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

export default router;
