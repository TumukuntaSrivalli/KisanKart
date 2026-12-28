import { Router } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { query, execute, parseJson, isDbReady } from '../config/db';
import { demoInvoices, demoOrders } from '../data/demoStore';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    let sql = `
      SELECT py.*, o.orderNumber, o.status AS orderStatus, bp.businessName, fp.farmName
      FROM Payments py
      JOIN Orders o ON o.id = py.orderId
      JOIN BuyerProfiles bp ON bp.id = o.buyerId
      JOIN FarmerProfiles fp ON fp.id = o.farmerId
      WHERE 1=1`;
    const params: unknown[] = [];

    if (req.user!.role === 'BUYER') {
      sql += ` AND o.buyerId = ?`;
      params.push(req.user!.buyerProfileId!);
    } else if (req.user!.role === 'FARMER') {
      sql += ` AND o.farmerId = ?`;
      params.push(req.user!.farmerProfileId!);
    }
    sql += ` ORDER BY py.createdAt DESC`;

    const payments = await query<RowDataPacket[]>(sql, params);
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

router.post('/:orderId/pay', authenticate, authorize('BUYER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const { method = 'UPI', simulateFail = false } = req.body;
    if (!isDbReady) {
      const ord = demoOrders.find((o) => o.id === req.params.orderId);
      if (!ord) throw new AppError('Order not found', 404);
      if (req.user!.role === 'BUYER' && ord.buyerId !== req.user!.buyerProfileId) {
        throw new AppError('Not authorized to pay for this order', 403);
      }
      if (ord.payment) {
        ord.payment.status = 'COMPLETED';
        ord.payment.method = method;
      }
      return res.json({ message: 'Payment completed' });
    }
    const rows = await query<RowDataPacket[]>(
      `SELECT py.*, o.buyerId, o.status AS orderStatus, o.statusTimeline
       FROM Payments py
       JOIN Orders o ON o.id = py.orderId
       WHERE py.orderId = ? LIMIT 1`,
      [req.params.orderId]
    );
    const payment = rows[0];
    if (!payment) throw new AppError('Payment record not found', 404);
    if (req.user!.role === 'BUYER' && payment.buyerId !== req.user!.buyerProfileId) {
      throw new AppError('Not authorized to pay for this order', 403);
    }

    if (simulateFail) {
      await execute(`UPDATE Payments SET status = 'FAILED', method = ? WHERE id = ?`, [method, payment.id]);
      return res.status(402).json({ error: 'Payment simulation failed' });
    }

    await execute(
      `UPDATE Payments SET status = 'COMPLETED', method = ?, paidAt = ?, transactionId = ? WHERE id = ?`,
      [method, new Date(), `TXN-KK-${Date.now()}`, payment.id]
    );

    if (payment.orderStatus === 'DELIVERED') {
      const timeline = parseJson<Array<Record<string, unknown>>>(payment.statusTimeline, []);
      timeline.push({ status: 'PAYMENT_COMPLETED', timestamp: new Date().toISOString(), note: `Paid via ${method}` });
      await execute(`UPDATE Orders SET status = 'PAYMENT_COMPLETED', statusTimeline = ? WHERE id = ?`, [JSON.stringify(timeline), payment.orderId]);
    }

    res.json({ message: 'Payment completed' });
  } catch (err) {
    next(err);
  }
});

router.get('/invoices', authenticate, async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      return res.json({ invoices: demoInvoices });
    }
    let sql = `
      SELECT inv.*, o.orderNumber, o.status AS orderStatus
      FROM Invoices inv
      JOIN Orders o ON o.id = inv.orderId
      WHERE 1=1`;
    const params: unknown[] = [];

    if (req.user!.role === 'BUYER') {
      sql += ` AND o.buyerId = ?`;
      params.push(req.user!.buyerProfileId!);
    } else if (req.user!.role === 'FARMER') {
      sql += ` AND o.farmerId = ?`;
      params.push(req.user!.farmerProfileId!);
    }
    sql += ` ORDER BY inv.issuedAt DESC`;

    const invoices = await query<RowDataPacket[]>(sql, params);
    res.json({
      invoices: invoices.map((inv) => ({
        ...inv,
        lineItems: parseJson(inv.lineItems, []),
        order: { orderNumber: inv.orderNumber, status: inv.orderStatus },
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
