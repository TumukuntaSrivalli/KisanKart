import { Router } from 'express';
import crypto from 'crypto';
import { RowDataPacket } from 'mysql2/promise';
import { query, execute, isDbReady } from '../config/db';
import { demoRequirements } from '../data/demoStore';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { status, district } = req.query;
    if (!isDbReady) {
      let list = [...demoRequirements];
      if (status && status !== 'ALL') list = list.filter((r) => r.status === String(status));
      if (district && district !== 'ALL') list = list.filter((r) => r.deliveryDistrict === String(district));
      return res.json({ requirements: list });
    }
    let sql = `
      SELECT r.*, bp.businessName, u.fullName AS buyerName, c.name AS categoryName,
             (SELECT COUNT(*) FROM Offers o WHERE o.requirementId = r.id) AS offersCount
      FROM BuyerRequirements r
      JOIN BuyerProfiles bp ON bp.id = r.buyerId
      JOIN Users u ON u.id = bp.userId
      LEFT JOIN Categories c ON c.id = r.categoryId
      WHERE 1=1`;
    const params: unknown[] = [];
    if (status && status !== 'ALL') {
      sql += ` AND r.status = ?`;
      params.push(String(status));
    }
    if (district && district !== 'ALL') {
      sql += ` AND r.deliveryDistrict = ?`;
      params.push(String(district));
    }
    sql += ` ORDER BY r.createdAt DESC`;
    const rows = await query<RowDataPacket[]>(sql, params);

    res.json({
      requirements: rows.map((r) => ({
        ...r,
        buyer: { id: r.buyerId, businessName: r.businessName, user: { fullName: r.buyerName } },
        category: r.categoryName ? { id: r.categoryId, name: r.categoryName } : null,
        offers: new Array(Number(r.offersCount || 0)).fill({}),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('BUYER'), async (req: AuthRequest, res, next) => {
  try {
    const { categoryId, title, productName, quantityNeeded, unit = 'KG', preferredMaxPrice, requiredByDate, deliveryDistrict, deliveryAddress, notes } = req.body;
    if (!title || !productName || Number(quantityNeeded) <= 0 || !requiredByDate || !deliveryDistrict) {
      throw new AppError('Please fill all required fields', 400);
    }

    const id = crypto.randomUUID();
    if (!isDbReady) {
      const created = {
        id,
        buyerId: req.user!.buyerProfileId || 'buyer-1',
        categoryId: categoryId || null,
        title,
        productName,
        quantityNeeded: Number(quantityNeeded),
        unit,
        preferredMaxPrice: preferredMaxPrice ? Number(preferredMaxPrice) : null,
        requiredByDate,
        deliveryDistrict,
        deliveryAddress: deliveryAddress || deliveryDistrict,
        notes: notes || null,
        status: 'OPEN',
        createdAt: new Date().toISOString(),
        buyer: { id: 'buyer-1', businessName: 'FreshMart Supermarkets Pvt Ltd', user: { fullName: 'Karthikeya Varma' } },
        offers: [],
      };
      demoRequirements.unshift(created);
      return res.status(201).json({ requirement: created });
    }
    await execute(
      `INSERT INTO BuyerRequirements (id, buyerId, categoryId, title, productName, quantityNeeded, unit, preferredMaxPrice, requiredByDate, deliveryDistrict, deliveryAddress, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN')`,
      [id, req.user!.buyerProfileId!, categoryId || null, title, productName, Number(quantityNeeded), unit, preferredMaxPrice ? Number(preferredMaxPrice) : null, new Date(requiredByDate), deliveryDistrict, deliveryAddress || deliveryDistrict, notes || null]
    );
    res.status(201).json({ requirement: { id, title } });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, authorize('BUYER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const rows = await query<RowDataPacket[]>(`SELECT buyerId FROM BuyerRequirements WHERE id = ? LIMIT 1`, [req.params.id]);
    if (!rows[0]) throw new AppError('Requirement not found', 404);
    if (req.user!.role === 'BUYER' && rows[0].buyerId !== req.user!.buyerProfileId) throw new AppError('Not authorized', 403);
    await execute(`UPDATE BuyerRequirements SET status = ? WHERE id = ?`, [req.body.status, req.params.id]);
    res.json({ message: 'Status updated' });
  } catch (err) {
    next(err);
  }
});

export default router;
