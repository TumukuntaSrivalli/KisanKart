import { Router } from 'express';
import crypto from 'crypto';
import { RowDataPacket } from 'mysql2/promise';
import { query, execute, isDbReady } from '../config/db';
import { demoComplaints, demoNotifications, demoOrders, demoFarmers, demoProducts } from '../data/demoStore';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.post('/reviews', authenticate, authorize('BUYER'), async (req: AuthRequest, res, next) => {
  try {
    const { orderId, productId, rating, comment = '' } = req.body;
    const numericRating = Number(rating);
    if (!orderId || !productId || numericRating < 1 || numericRating > 5) {
      throw new AppError('Valid orderId, productId, and rating (1-5) required', 400);
    }

    if (!isDbReady) {
      const ord = demoOrders.find((o) => o.id === orderId);
      if (!ord) throw new AppError('Order not found', 404);
      const prod = demoProducts.find((p) => p.id === productId);
      const review = {
        id: crypto.randomUUID(),
        rating: numericRating,
        comment,
        createdAt: new Date().toISOString(),
        reviewer: { fullName: ord.buyer?.businessName || 'Buyer' },
      };
      if (prod) {
        prod.reviews = prod.reviews || [];
        prod.reviews.unshift(review);
      }
      const farmer = demoFarmers.find((f) => f.id === ord.farmerId);
      if (farmer) {
        const total = farmer.ratingAvg * farmer.ratingCount + numericRating;
        farmer.ratingCount += 1;
        farmer.ratingAvg = Number((total / farmer.ratingCount).toFixed(2));
      }
      return res.status(201).json({ message: 'Review saved', review });
    }

    const orders = await query<RowDataPacket[]>(`SELECT id, buyerId, farmerId FROM Orders WHERE id = ? LIMIT 1`, [orderId]);
    if (!orders[0] || orders[0].buyerId !== req.user!.buyerProfileId) throw new AppError('Order not found', 404);

    await execute(
      `INSERT INTO Reviews (id, orderId, productId, farmerId, reviewerId, rating, comment) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)`,
      [crypto.randomUUID(), orderId, productId, orders[0].farmerId, req.user!.userId, numericRating, comment]
    );

    const agg = await query<RowDataPacket[]>(
      `SELECT AVG(rating) AS avgRating, COUNT(*) AS cnt FROM Reviews WHERE farmerId = ?`,
      [orders[0].farmerId]
    );
    await execute(
      `UPDATE FarmerProfiles SET ratingAvg = ?, ratingCount = ? WHERE id = ?`,
      [Number(Number(agg[0]?.avgRating || 0).toFixed(2)), Number(agg[0]?.cnt || 0), orders[0].farmerId]
    );

    res.status(201).json({ message: 'Review saved' });
  } catch (err) {
    next(err);
  }
});

router.get('/complaints', authenticate, async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      const list = req.user!.role === 'ADMIN' ? demoComplaints : demoComplaints.filter((c) => c.filedById === req.user!.userId);
      return res.json({ complaints: list });
    }
    let sql = `
      SELECT c.*, u.fullName, u.email, u.role, o.orderNumber, o.totalAmount
      FROM Complaints c
      JOIN Users u ON u.id = c.filedById
      LEFT JOIN Orders o ON o.id = c.orderId
      WHERE 1=1`;
    const params: unknown[] = [];
    if (req.user!.role !== 'ADMIN') {
      sql += ` AND c.filedById = ?`;
      params.push(req.user!.userId);
    }
    sql += ` ORDER BY c.createdAt DESC`;

    const complaints = await query<RowDataPacket[]>(sql, params);
    res.json({
      complaints: complaints.map((c) => ({
        ...c,
        filedBy: { fullName: c.fullName, email: c.email, role: c.role },
        order: c.orderNumber ? { orderNumber: c.orderNumber, totalAmount: c.totalAmount } : null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/complaints', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { orderId, type = 'OTHER', subject, description } = req.body;
    if (!subject || !description || String(description).length < 5) {
      throw new AppError('Subject and description are required', 400);
    }
    const id = crypto.randomUUID();
    if (!isDbReady) {
      const c = { id, orderId: orderId || null, filedById: req.user!.userId, type, subject, description, status: 'OPEN', filedBy: { fullName: req.user!.email, role: req.user!.role } };
      demoComplaints.unshift(c);
      return res.status(201).json({ complaint: c });
    }
    await execute(
      `INSERT INTO Complaints (id, orderId, filedById, type, subject, description) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, orderId || null, req.user!.userId, type, subject, description]
    );
    res.status(201).json({ complaint: { id, subject } });
  } catch (err) {
    next(err);
  }
});

router.patch('/complaints/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { status, resolution } = req.body;
    if (!isDbReady) {
      const c = demoComplaints.find((item) => item.id === req.params.id);
      if (c) {
        c.status = status;
        c.resolution = resolution;
      }
      return res.json({ message: 'Complaint updated' });
    }
    await execute(
      `UPDATE Complaints SET status = ?, resolution = ?, resolvedAt = ? WHERE id = ?`,
      [status, resolution || null, status === 'RESOLVED' ? new Date() : null, req.params.id]
    );
    res.json({ message: 'Complaint updated' });
  } catch (err) {
    next(err);
  }
});

router.get('/notifications', authenticate, async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      const mine = demoNotifications.filter((n) => n.userId === req.user!.userId);
      return res.json({ notifications: mine, unreadCount: mine.filter((n) => !n.isRead).length });
    }
    const notifications = await query<RowDataPacket[]>(
      `SELECT * FROM Notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT 30`,
      [req.user!.userId]
    );
    const unreadRows = await query<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM Notifications WHERE userId = ? AND isRead = FALSE`,
      [req.user!.userId]
    );
    res.json({
      notifications: notifications.map((n) => ({ ...n, isRead: Boolean(n.isRead) })),
      unreadCount: Number(unreadRows[0]?.cnt || 0),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/read-all', authenticate, async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      for (const n of demoNotifications) {
        if (n.userId === req.user!.userId) n.isRead = true;
      }
      return res.json({ message: 'All notifications marked as read' });
    }
    await execute(`UPDATE Notifications SET isRead = TRUE WHERE userId = ? AND isRead = FALSE`, [req.user!.userId]);
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
});

export default router;
