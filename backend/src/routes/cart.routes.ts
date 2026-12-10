import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// --- CART ---
router.get('/cart', authenticate, authorize(UserRole.BUYER), async (req: AuthRequest, res, next) => {
  try {
    const items = await prisma.cartItem.findMany({
      where: { userId: req.user!.userId },
      include: {
        product: {
          include: {
            images: { take: 1 },
            category: true,
            farmer: { select: { id: true, farmName: true, district: true, verificationStatus: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/cart', authenticate, authorize(UserRole.BUYER), async (req: AuthRequest, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const qty = Number(quantity);
    if (!productId || !qty || qty <= 0) throw new AppError('Valid productId and quantity required', 400);

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new AppError('Product not found', 404);

    const item = await prisma.cartItem.upsert({
      where: { userId_productId: { userId: req.user!.userId, productId } },
      update: { quantity: qty },
      create: { userId: req.user!.userId, productId, quantity: qty },
      include: { product: true },
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.delete('/cart/:productId', authenticate, authorize(UserRole.BUYER), async (req: AuthRequest, res, next) => {
  try {
    await prisma.cartItem.deleteMany({
      where: { userId: req.user!.userId, productId: req.params.productId },
    });
    res.json({ message: 'Removed from cart' });
  } catch (err) {
    next(err);
  }
});

// --- WISHLIST ---
router.get('/wishlist', authenticate, authorize(UserRole.BUYER), async (req: AuthRequest, res, next) => {
  try {
    const items = await prisma.wishlistItem.findMany({
      where: { userId: req.user!.userId },
      include: {
        product: {
          include: {
            images: { take: 1 },
            category: true,
            farmer: { select: { id: true, farmName: true, district: true, verificationStatus: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/wishlist', authenticate, authorize(UserRole.BUYER), async (req: AuthRequest, res, next) => {
  try {
    const { productId } = req.body;
    const existing = await prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId: req.user!.userId, productId } },
    });
    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      return res.json({ wished: false });
    }
    await prisma.wishlistItem.create({ data: { userId: req.user!.userId, productId } });
    res.status(201).json({ wished: true });
  } catch (err) {
    next(err);
  }
});

// --- GROUP BUYING POOLS ---
router.get('/group-buys', async (_req, res, next) => {
  try {
    const pools = await prisma.groupBuyPool.findMany({
      where: { status: { in: ['OPEN', 'TARGET_MET'] } },
      include: {
        product: {
          include: {
            images: { take: 1 },
            farmer: { select: { id: true, farmName: true, district: true, verificationStatus: true } },
          },
        },
        participants: { include: { user: { select: { fullName: true } } } },
      },
      orderBy: { closesAt: 'asc' },
    });
    res.json({ pools });
  } catch (err) {
    next(err);
  }
});

router.post('/group-buys/:poolId/join', authenticate, authorize(UserRole.BUYER), async (req: AuthRequest, res, next) => {
  try {
    const qty = Number(req.body.quantity);
    if (!qty || qty <= 0) throw new AppError('Valid quantity required', 400);

    const pool = await prisma.groupBuyPool.findUnique({ where: { id: req.params.poolId } });
    if (!pool || pool.status === 'CLOSED') throw new AppError('Group buy pool is closed', 400);

    await prisma.groupBuyParticipant.upsert({
      where: { poolId_userId: { poolId: pool.id, userId: req.user!.userId } },
      update: { quantity: { increment: qty } },
      create: { poolId: pool.id, userId: req.user!.userId, quantity: qty },
    });

    const participants = await prisma.groupBuyParticipant.findMany({ where: { poolId: pool.id } });
    const currentQty = participants.reduce((acc, p) => acc + p.quantity, 0);
    const updated = await prisma.groupBuyPool.update({
      where: { id: pool.id },
      data: {
        currentQty,
        status: currentQty >= pool.targetQty ? 'TARGET_MET' : 'OPEN',
      },
      include: { participants: true },
    });

    res.json({ pool: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
