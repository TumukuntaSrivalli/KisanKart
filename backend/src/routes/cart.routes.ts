import { Router } from 'express';
import crypto from 'crypto';
import { RowDataPacket } from 'mysql2/promise';
import { query, execute, isDbReady } from '../config/db';
import { demoCart, demoWishlist, demoProducts } from '../data/demoStore';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/cart', authenticate, authorize('BUYER'), async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      return res.json({ items: demoCart.filter((c) => c.userId === req.user!.userId) });
    }
    const rows = await query<RowDataPacket[]>(
      `SELECT ci.*, p.name, p.pricePerUnit, p.unit, p.availableQty,
              fp.id AS farmerId, fp.farmName, fp.district, fp.verificationStatus,
              (SELECT url FROM ProductImages pi WHERE pi.productId = p.id ORDER BY pi.isPrimary DESC LIMIT 1) AS primaryImage
       FROM CartItems ci
       JOIN Products p ON p.id = ci.productId
       JOIN FarmerProfiles fp ON fp.id = p.farmerId
       WHERE ci.userId = ? ORDER BY ci.createdAt DESC`,
      [req.user!.userId]
    );
    res.json({
      items: rows.map((r) => ({
        id: r.id,
        productId: r.productId,
        quantity: Number(r.quantity),
        product: {
          id: r.productId,
          name: r.name,
          pricePerUnit: Number(r.pricePerUnit),
          unit: r.unit,
          availableQty: Number(r.availableQty),
          images: r.primaryImage ? [{ url: r.primaryImage }] : [],
          farmer: { id: r.farmerId, farmName: r.farmName, district: r.district, verificationStatus: r.verificationStatus },
        },
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/cart', authenticate, authorize('BUYER'), async (req: AuthRequest, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const qty = Number(quantity);
    if (!productId || !qty || qty <= 0) throw new AppError('Valid productId and quantity required', 400);

    if (!isDbReady) {
      const product = demoProducts.find((p) => p.id === productId);
      if (!product) throw new AppError('Product not found', 404);
      const existing = demoCart.find((c) => c.userId === req.user!.userId && c.productId === productId);
      if (existing) existing.quantity = qty;
      else demoCart.unshift({ id: crypto.randomUUID(), userId: req.user!.userId, productId, quantity: qty, product });
      return res.status(201).json({ message: 'Added to cart' });
    }

    await execute(
      `INSERT INTO CartItems (id, userId, productId, quantity) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)`,
      [crypto.randomUUID(), req.user!.userId, productId, qty]
    );
    res.status(201).json({ message: 'Added to cart' });
  } catch (err) {
    next(err);
  }
});

router.delete('/cart/:productId', authenticate, authorize('BUYER'), async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      const idx = demoCart.findIndex((c) => c.userId === req.user!.userId && c.productId === req.params.productId);
      if (idx >= 0) demoCart.splice(idx, 1);
      return res.json({ message: 'Removed from cart' });
    }
    await execute(`DELETE FROM CartItems WHERE userId = ? AND productId = ?`, [req.user!.userId, req.params.productId]);
    res.json({ message: 'Removed from cart' });
  } catch (err) {
    next(err);
  }
});

router.get('/wishlist', authenticate, authorize('BUYER'), async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      return res.json({ items: demoWishlist.filter((w) => w.userId === req.user!.userId) });
    }
    const rows = await query<RowDataPacket[]>(
      `SELECT wi.*, p.name, p.pricePerUnit, p.unit, fp.id AS farmerId, fp.farmName, fp.district
       FROM WishlistItems wi
       JOIN Products p ON p.id = wi.productId
       JOIN FarmerProfiles fp ON fp.id = p.farmerId
       WHERE wi.userId = ? ORDER BY wi.createdAt DESC`,
      [req.user!.userId]
    );
    res.json({
      items: rows.map((r) => ({
        id: r.id,
        productId: r.productId,
        product: {
          id: r.productId,
          name: r.name,
          pricePerUnit: Number(r.pricePerUnit),
          unit: r.unit,
          farmer: { id: r.farmerId, farmName: r.farmName, district: r.district },
        },
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/wishlist', authenticate, authorize('BUYER'), async (req: AuthRequest, res, next) => {
  try {
    const { productId } = req.body;
    if (!isDbReady) {
      const idx = demoWishlist.findIndex((w) => w.userId === req.user!.userId && w.productId === productId);
      if (idx >= 0) {
        demoWishlist.splice(idx, 1);
        return res.json({ wished: false });
      }
      const product = demoProducts.find((p) => p.id === productId);
      if (product) demoWishlist.unshift({ id: crypto.randomUUID(), userId: req.user!.userId, productId, product });
      return res.status(201).json({ wished: true });
    }
    const existing = await query<RowDataPacket[]>(
      `SELECT id FROM WishlistItems WHERE userId = ? AND productId = ? LIMIT 1`,
      [req.user!.userId, productId]
    );
    if (existing[0]) {
      await execute(`DELETE FROM WishlistItems WHERE id = ?`, [existing[0].id]);
      return res.json({ wished: false });
    }
    await execute(`INSERT INTO WishlistItems (id, userId, productId) VALUES (?, ?, ?)`, [crypto.randomUUID(), req.user!.userId, productId]);
    res.status(201).json({ wished: true });
  } catch (err) {
    next(err);
  }
});

router.get('/group-buys', async (_req, res, next) => {
  try {
    if (!isDbReady) {
      const pools = demoProducts.flatMap((p) => p.groupBuys || []);
      return res.json({ pools });
    }
    const pools = await query<RowDataPacket[]>(
      `SELECT gb.*, p.name AS productName FROM GroupBuyPools gb JOIN Products p ON p.id = gb.productId WHERE gb.status IN ('OPEN', 'TARGET_MET') ORDER BY gb.closesAt ASC`
    );
    res.json({ pools });
  } catch (err) {
    next(err);
  }
});

router.post('/group-buys/:poolId/join', authenticate, authorize('BUYER'), async (req: AuthRequest, res, next) => {
  try {
    const qty = Number(req.body.quantity);
    if (!qty || qty <= 0) throw new AppError('Valid quantity required', 400);

    if (!isDbReady) {
      const pool = demoProducts.flatMap((p) => p.groupBuys || []).find((g: any) => g.id === req.params.poolId);
      if (!pool) throw new AppError('Group buy pool not found', 404);
      pool.currentQty += qty;
      if (pool.currentQty >= pool.targetQty) pool.status = 'TARGET_MET';
      return res.json({ pool });
    }

    const pools = await query<RowDataPacket[]>(`SELECT * FROM GroupBuyPools WHERE id = ? LIMIT 1`, [req.params.poolId]);
    if (!pools[0] || pools[0].status === 'CLOSED') throw new AppError('Group buy pool is closed', 400);

    await execute(
      `INSERT INTO GroupBuyParticipants (id, poolId, userId, quantity) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
      [crypto.randomUUID(), pools[0].id, req.user!.userId, qty]
    );

    const sumRows = await query<RowDataPacket[]>(`SELECT SUM(quantity) AS total FROM GroupBuyParticipants WHERE poolId = ?`, [pools[0].id]);
    const currentQty = Number(sumRows[0]?.total || 0);
    const nextStatus = currentQty >= Number(pools[0].targetQty) ? 'TARGET_MET' : 'OPEN';
    await execute(`UPDATE GroupBuyPools SET currentQty = ?, status = ? WHERE id = ?`, [currentQty, nextStatus, pools[0].id]);
    res.json({ pool: { id: pools[0].id, currentQty, status: nextStatus } });
  } catch (err) {
    next(err);
  }
});

export default router;
