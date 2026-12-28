import { Router } from 'express';
import crypto from 'crypto';
import { RowDataPacket } from 'mysql2/promise';
import { query, execute, parseJson, isDbReady } from '../config/db';
import { demoCategories } from '../data/demoStore';
import { authenticate, authorize } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    if (!isDbReady) return res.json({ categories: demoCategories });
    const rows = await query<RowDataPacket[]>(
      `SELECT c.*, (SELECT COUNT(*) FROM Products p WHERE p.categoryId = c.id) AS productCount
       FROM Categories c ORDER BY c.name ASC`
    );
    const categories = rows.map((r) => ({
      ...r,
      seasonMonths: parseJson<number[]>(r.seasonMonths, []),
      _count: { products: Number(r.productCount || 0) },
    }));
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { name, slug, description = '', iconName = 'Sprout', imageUrl = '', seasonMonths = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] } = req.body;
    if (!name || !slug) throw new AppError('Name and slug are required', 400);
    const id = crypto.randomUUID();
    if (!isDbReady) {
      const cat = { id, name, slug, description, iconName, imageUrl, seasonMonths, _count: { products: 0 } };
      demoCategories.push(cat);
      return res.status(201).json({ category: cat });
    }
    await execute(
      `INSERT INTO Categories (id, name, slug, description, iconName, imageUrl, seasonMonths) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, name, slug, description, iconName, imageUrl, JSON.stringify(seasonMonths)]
    );
    res.status(201).json({ category: { id, name, slug, description, iconName, imageUrl, seasonMonths } });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    if (!isDbReady) {
      const idx = demoCategories.findIndex((c) => c.id === req.params.id);
      if (idx < 0) throw new AppError('Category not found', 404);
      demoCategories.splice(idx, 1);
      return res.json({ message: 'Category deleted' });
    }
    await execute(`DELETE FROM Categories WHERE id = ?`, [req.params.id]);
    res.json({ message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
