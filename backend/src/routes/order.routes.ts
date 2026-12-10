import { Router } from 'express';
import crypto from 'crypto';
import { RowDataPacket } from 'mysql2/promise';
import { query, execute, withTransaction, parseJson } from '../config/db';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { createNotification } from '../utils/notify';

const router = Router();

router.get('/buyer/stats', authenticate, authorize('BUYER'), async (req: AuthRequest, res, next) => {
  try {
    const buyerId = req.user!.buyerProfileId!;
    const [orders, offersRows, reqRows, wishRows] = await Promise.all([
      query<RowDataPacket[]>(
        `SELECT o.*, fp.farmName FROM Orders o JOIN FarmerProfiles fp ON fp.id = o.farmerId WHERE o.buyerId = ? ORDER BY o.createdAt DESC`,
        [buyerId]
      ),
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM Offers WHERE buyerId = ? AND status IN ('PENDING', 'COUNTERED', 'ACCEPTED')`, [buyerId]),
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM BuyerRequirements WHERE buyerId = ? AND status = 'OPEN'`, [buyerId]),
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM WishlistItems WHERE userId = ?`, [req.user!.userId]),
    ]);

    const totalSpent = orders.filter((o) => o.status !== 'CANCELLED').reduce((acc, o) => acc + Number(o.totalAmount), 0);
    const activeOrders = orders.filter((o) => !['DELIVERED', 'PAYMENT_COMPLETED', 'CANCELLED'].includes(o.status)).length;

    const monthlyMap = new Map<string, number>();
    for (const o of orders) {
      if (o.status === 'CANCELLED') continue;
      const month = new Date(o.createdAt).toLocaleString('en-IN', { month: 'short' });
      monthlyMap.set(month, (monthlyMap.get(month) || 0) + Number(o.totalAmount));
    }
    const spendingChart = Array.from(monthlyMap.entries()).map(([month, spent]) => ({ month, spent }));

    res.json({
      stats: {
        totalOrders: orders.length,
        activeOrders,
        totalSpent,
        activeOffers: Number(offersRows[0]?.cnt || 0),
        openRequirements: Number(reqRows[0]?.cnt || 0),
        wishlistCount: Number(wishRows[0]?.cnt || 0),
      },
      spendingChart,
      recentOrders: orders.slice(0, 6),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    let sql = `
      SELECT o.*, bp.businessName, fp.farmName,
             py.status AS paymentStatus, py.method AS paymentMethod, py.transactionId,
             d.status AS deliveryStatus, d.partnerName
      FROM Orders o
      JOIN BuyerProfiles bp ON bp.id = o.buyerId
      JOIN FarmerProfiles fp ON fp.id = o.farmerId
      LEFT JOIN Payments py ON py.orderId = o.id
      LEFT JOIN Deliveries d ON d.orderId = o.id
      WHERE 1=1`;
    const params: unknown[] = [];

    if (req.user!.role === 'BUYER') {
      sql += ` AND o.buyerId = ?`;
      params.push(req.user!.buyerProfileId!);
    } else if (req.user!.role === 'FARMER') {
      sql += ` AND o.farmerId = ?`;
      params.push(req.user!.farmerProfileId!);
    }
    if (req.query.status && req.query.status !== 'ALL') {
      sql += ` AND o.status = ?`;
      params.push(String(req.query.status));
    }
    sql += ` ORDER BY o.createdAt DESC`;

    const orders = await query<RowDataPacket[]>(sql, params);
    const orderIds = orders.map((o) => o.id);
    let itemsRows: RowDataPacket[] = [];
    if (orderIds.length > 0) {
      const placeholders = orderIds.map(() => '?').join(',');
      itemsRows = await query<RowDataPacket[]>(`SELECT * FROM OrderItems WHERE orderId IN (${placeholders})`, orderIds);
    }
    const itemMap = new Map<string, RowDataPacket[]>();
    for (const it of itemsRows) {
      const list = itemMap.get(it.orderId) || [];
      list.push(it);
      itemMap.set(it.orderId, list);
    }

    res.json({
      orders: orders.map((o) => ({
        ...o,
        subtotal: Number(o.subtotal),
        deliveryFee: Number(o.deliveryFee),
        platformFee: Number(o.platformFee),
        totalAmount: Number(o.totalAmount),
        statusTimeline: parseJson<Array<{ status: string; timestamp: string; note?: string }>>(o.statusTimeline, []),
        buyer: { id: o.buyerId, businessName: o.businessName },
        farmer: { id: o.farmerId, farmName: o.farmName },
        payment: o.paymentStatus ? { status: o.paymentStatus, method: o.paymentMethod, transactionId: o.transactionId } : null,
        delivery: o.deliveryStatus ? { status: o.deliveryStatus, partnerName: o.partnerName } : null,
        items: itemMap.get(o.id) || [],
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/checkout', authenticate, authorize('BUYER'), async (req: AuthRequest, res, next) => {
  try {
    const buyerId = req.user!.buyerProfileId!;
    const buyerRows = await query<RowDataPacket[]>(`SELECT * FROM BuyerProfiles WHERE id = ? LIMIT 1`, [buyerId]);
    const buyer = buyerRows[0];
    if (!buyer) throw new AppError('Buyer profile not found', 404);

    const { deliveryAddress, deliveryDistrict, paymentMethod = 'UPI', notes = null, items: directItems } = req.body;
    let cartItems: Array<{ productId: string; quantity: number }> = [];

    if (Array.isArray(directItems) && directItems.length > 0) {
      cartItems = directItems.map((i: { productId: string; quantity: number }) => ({
        productId: i.productId,
        quantity: Number(i.quantity),
      }));
    } else {
      const dbCart = await query<RowDataPacket[]>(`SELECT productId, quantity FROM CartItems WHERE userId = ?`, [req.user!.userId]);
      cartItems = dbCart.map((c) => ({ productId: c.productId, quantity: Number(c.quantity) }));
    }

    if (cartItems.length === 0) throw new AppError('Your cart is empty', 400);

    const productIds = cartItems.map((c) => c.productId);
    const placeholders = productIds.map(() => '?').join(',');
    const products = await query<RowDataPacket[]>(
      `SELECT p.*, fp.farmName, fp.address AS farmerAddress, fp.userId AS farmerUserId,
              (SELECT batchCode FROM ProductBatches pb WHERE pb.productId = p.id ORDER BY pb.harvestDate DESC LIMIT 1) AS batchCode
       FROM Products p
       JOIN FarmerProfiles fp ON fp.id = p.farmerId
       WHERE p.id IN (${placeholders})`,
      productIds
    );
    const productMap = new Map(products.map((p) => [p.id, p]));

    const groupedByFarmer = new Map<string, Array<{ product: RowDataPacket; quantity: number }>>();
    for (const item of cartItems) {
      const product = productMap.get(item.productId);
      if (!product) throw new AppError(`Product ${item.productId} not found`, 404);
      if (Number(product.availableQty) < item.quantity) {
        throw new AppError(`Insufficient stock for ${product.name}`, 400);
      }
      const list = groupedByFarmer.get(product.farmerId) || [];
      list.push({ product, quantity: item.quantity });
      groupedByFarmer.set(product.farmerId, list);
    }

    const checkoutGroupId = `GRP-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const createdNotifications: Array<{ userId: string; orderNumber: string; subtotal: number }> = [];

    const createdOrders = await withTransaction(async (conn) => {
      const results = [];
      let idx = 1;
      for (const [farmerId, groupItems] of groupedByFarmer.entries()) {
        const farmer = groupItems[0].product;
        const subtotal = groupItems.reduce((sum, g) => sum + Number(g.product.pricePerUnit) * g.quantity, 0);
        const deliveryFee = 350;
        const platformFee = Math.round(subtotal * 0.02);
        const totalAmount = subtotal + deliveryFee + platformFee;
        const orderId = crypto.randomUUID();
        const orderNumber = `KK-ORD-${Date.now().toString().slice(-5)}-${idx++}`;
        const timeline = [{ status: 'ORDER_PLACED', timestamp: nowIso, note: 'Order placed via KisanKart checkout' }];

        await conn.execute(
          `INSERT INTO Orders (id, orderNumber, checkoutGroupId, buyerId, farmerId, status, subtotal, deliveryFee, platformFee, totalAmount, deliveryAddress, deliveryDistrict, notes, statusTimeline)
           VALUES (?, ?, ?, ?, ?, 'ORDER_PLACED', ?, ?, ?, ?, ?, ?, ?, ?)`,
          [orderId, orderNumber, checkoutGroupId, buyerId, farmerId, subtotal, deliveryFee, platformFee, totalAmount, deliveryAddress || buyer.address, deliveryDistrict || buyer.district, notes, JSON.stringify(timeline)]
        );

        const lineItems = [];
        for (const g of groupItems) {
          const itemTotal = Number(g.product.pricePerUnit) * g.quantity;
          await conn.execute(
            `INSERT INTO OrderItems (id, orderId, productId, productName, quantity, unit, unitPrice, totalPrice, batchCode)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [crypto.randomUUID(), orderId, g.product.id, g.product.name, g.quantity, g.product.unit, Number(g.product.pricePerUnit), itemTotal, g.product.batchCode || null]
          );
          await conn.execute(`UPDATE Products SET availableQty = availableQty - ? WHERE id = ?`, [g.quantity, g.product.id]);
          lineItems.push({ name: g.product.name, quantity: g.quantity, unit: g.product.unit, unitPrice: Number(g.product.pricePerUnit), totalPrice: itemTotal });
        }

        const payStatus = paymentMethod === 'CASH_ON_DELIVERY' ? 'PENDING' : 'COMPLETED';
        await conn.execute(
          `INSERT INTO Payments (id, orderId, amount, method, status, transactionId, paidAt) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [crypto.randomUUID(), orderId, totalAmount, paymentMethod, payStatus, `TXN-KK-${Date.now()}-${idx}`, payStatus === 'COMPLETED' ? new Date() : null]
        );

        await conn.execute(
          `INSERT INTO Invoices (id, orderId, invoiceNumber, subtotal, deliveryFee, taxAmount, totalAmount, buyerName, buyerAddress, farmerName, farmerAddress, lineItems)
           VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
          [crypto.randomUUID(), orderId, `INV-KK-${Date.now().toString().slice(-5)}-${idx}`, subtotal, deliveryFee, totalAmount, buyer.businessName, deliveryAddress || buyer.address, farmer.farmName, farmer.farmerAddress, JSON.stringify(lineItems)]
        );

        results.push({ id: orderId, orderNumber, subtotal, totalAmount });
        createdNotifications.push({ userId: farmer.farmerUserId, orderNumber, subtotal });
      }

      if (!directItems) {
        await conn.execute(`DELETE FROM CartItems WHERE userId = ?`, [req.user!.userId]);
      }
      return results;
    });

    for (const n of createdNotifications) {
      await createNotification({
        userId: n.userId,
        title: 'New Order Received',
        message: `Order ${n.orderNumber} worth ₹${n.subtotal} has been placed.`,
        type: 'ORDER',
        link: '/farmer/orders',
      });
    }

    res.status(201).json({ checkoutGroupId, orders: createdOrders });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, authorize('FARMER', 'DELIVERY_MANAGER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const { status, note } = req.body;
    const rows = await query<RowDataPacket[]>(
      `SELECT o.*, bp.userId AS buyerUserId FROM Orders o JOIN BuyerProfiles bp ON bp.id = o.buyerId WHERE o.id = ? LIMIT 1`,
      [req.params.id]
    );
    const order = rows[0];
    if (!order) throw new AppError('Order not found', 404);
    if (req.user!.role === 'FARMER' && order.farmerId !== req.user!.farmerProfileId) throw new AppError('Not authorized', 403);

    const timeline = parseJson<Array<Record<string, unknown>>>(order.statusTimeline, []);
    timeline.push({ status, timestamp: new Date().toISOString(), note: note || `Updated by ${req.user!.role}` });

    await execute(`UPDATE Orders SET status = ?, statusTimeline = ? WHERE id = ?`, [status, JSON.stringify(timeline), order.id]);

    await createNotification({
      userId: order.buyerUserId,
      title: `Order ${order.orderNumber} Updated`,
      message: `Status changed to ${String(status).replace(/_/g, ' ')}.`,
      type: 'ORDER',
      link: '/buyer/orders',
    });

    res.json({ message: 'Order status updated', status });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/reorder', authenticate, authorize('BUYER'), async (req: AuthRequest, res, next) => {
  try {
    const orders = await query<RowDataPacket[]>(`SELECT id, buyerId FROM Orders WHERE id = ? LIMIT 1`, [req.params.id]);
    if (!orders[0] || orders[0].buyerId !== req.user!.buyerProfileId) throw new AppError('Order not found', 404);

    const items = await query<RowDataPacket[]>(`SELECT productId, quantity FROM OrderItems WHERE orderId = ?`, [orders[0].id]);
    for (const item of items) {
      await execute(
        `INSERT INTO CartItems (id, userId, productId, quantity) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
        [crypto.randomUUID(), req.user!.userId, item.productId, Number(item.quantity)]
      );
    }
    res.json({ message: 'Items added to cart for reorder' });
  } catch (err) {
    next(err);
  }
});

export default router;
