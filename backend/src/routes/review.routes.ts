import { Router } from 'express';
import { z } from 'zod';
import { ComplaintStatus, ComplaintType, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// --- REVIEWS ---
router.post('/reviews', authenticate, authorize(UserRole.BUYER), async (req: AuthRequest, res, next) => {
  try {
    const schema = z.object({
      orderId: z.string(),
      productId: z.string(),
      rating: z.number().int().min(1).max(5),
      comment: z.string().optional(),
    });
    const data = schema.parse({ ...req.body, rating: Number(req.body.rating) });

    const order = await prisma.order.findUnique({ where: { id: data.orderId } });
    if (!order || order.buyerId !== req.user!.buyerProfileId) {
      throw new AppError('Order not found', 404);
    }

    const review = await prisma.review.upsert({
      where: {
        orderId_productId_reviewerId: {
          orderId: data.orderId,
          productId: data.productId,
          reviewerId: req.user!.userId,
        },
      },
      update: { rating: data.rating, comment: data.comment },
      create: {
        orderId: data.orderId,
        productId: data.productId,
        farmerId: order.farmerId,
        reviewerId: req.user!.userId,
        rating: data.rating,
        comment: data.comment,
      },
    });

    // Recalculate farmer rating average
    const agg = await prisma.review.aggregate({
      where: { farmerId: order.farmerId },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await prisma.farmerProfile.update({
      where: { id: order.farmerId },
      data: {
        ratingAvg: Number((agg._avg.rating || 0).toFixed(2)),
        ratingCount: agg._count.rating,
      },
    });

    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
});

// --- COMPLAINTS & DISPUTES ---
router.get('/complaints', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const where = req.user!.role === UserRole.ADMIN ? {} : { filedById: req.user!.userId };
    const complaints = await prisma.complaint.findMany({
      where,
      include: {
        filedBy: { select: { fullName: true, email: true, role: true } },
        order: { select: { orderNumber: true, totalAmount: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ complaints });
  } catch (err) {
    next(err);
  }
});

router.post('/complaints', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const schema = z.object({
      orderId: z.string().optional(),
      type: z.nativeEnum(ComplaintType),
      subject: z.string().min(3),
      description: z.string().min(10),
    });
    const data = schema.parse(req.body);
    const complaint = await prisma.complaint.create({
      data: {
        orderId: data.orderId || null,
        filedById: req.user!.userId,
        type: data.type,
        subject: data.subject,
        description: data.description,
      },
    });
    res.status(201).json({ complaint });
  } catch (err) {
    next(err);
  }
});

router.patch('/complaints/:id', authenticate, authorize(UserRole.ADMIN), async (req, res, next) => {
  try {
    const { status, resolution } = req.body as { status: ComplaintStatus; resolution?: string };
    const updated = await prisma.complaint.update({
      where: { id: req.params.id },
      data: {
        status,
        resolution,
        ...(status === ComplaintStatus.RESOLVED ? { resolvedAt: new Date() } : {}),
      },
    });
    res.json({ complaint: updated });
  } catch (err) {
    next(err);
  }
});

// --- NOTIFICATIONS ---
router.get('/notifications', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    const unreadCount = await prisma.notification.count({
      where: { userId: req.user!.userId, isRead: false },
    });
    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/read-all', authenticate, async (req: AuthRequest, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.userId, isRead: false },
      data: { isRead: true },
    });
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
});

export default router;
