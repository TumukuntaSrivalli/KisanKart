import { Router } from 'express';
import { UserRole, VerificationStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Public Farmer Directory
router.get('/', async (req, res, next) => {
  try {
    const { district, verified, search } = req.query;
    const where: Record<string, unknown> = {};
    if (district && district !== 'ALL') where.district = String(district);
    if (verified === 'true') where.verificationStatus = VerificationStatus.VERIFIED;
    if (search) {
      where.OR = [
        { farmName: { contains: String(search), mode: 'insensitive' } },
        { district: { contains: String(search), mode: 'insensitive' } },
        { user: { fullName: { contains: String(search), mode: 'insensitive' } } },
      ];
    }

    const farmers = await prisma.farmerProfile.findMany({
      where,
      include: {
        user: { select: { id: true, fullName: true, phone: true, avatarUrl: true, createdAt: true } },
        _count: { select: { products: true, orders: true, reviews: true } },
      },
      orderBy: [{ verificationStatus: 'asc' }, { ratingAvg: 'desc' }],
    });

    res.json({ farmers });
  } catch (err) {
    next(err);
  }
});

// Farmer Dashboard Analytics (Authenticated Farmer)
router.get('/dashboard/stats', authenticate, authorize(UserRole.FARMER), async (req: AuthRequest, res, next) => {
  try {
    const farmerId = req.user!.farmerProfileId!;
    const [productsCount, orders, pendingOffers, reviews] = await Promise.all([
      prisma.product.count({ where: { farmerId } }),
      prisma.order.findMany({
        where: { farmerId },
        include: { items: true, buyer: { select: { businessName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.offer.count({ where: { farmerId, status: { in: ['PENDING', 'COUNTERED'] } } }),
      prisma.review.findMany({ where: { farmerId }, include: { reviewer: { select: { fullName: true } } }, take: 5, orderBy: { createdAt: 'desc' } }),
    ]);

    const totalRevenue = orders
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((acc, o) => acc + o.subtotal, 0);

    const activeOrdersCount = orders.filter((o) => !['DELIVERED', 'PAYMENT_COMPLETED', 'CANCELLED'].includes(o.status)).length;
    const completedOrdersCount = orders.filter((o) => ['DELIVERED', 'PAYMENT_COMPLETED'].includes(o.status)).length;

    // Group revenue by month for chart
    const monthlyMap = new Map<string, number>();
    for (const o of orders) {
      if (o.status === 'CANCELLED') continue;
      const month = new Date(o.createdAt).toLocaleString('en-IN', { month: 'short' });
      monthlyMap.set(month, (monthlyMap.get(month) || 0) + o.subtotal);
    }
    const revenueChart = Array.from(monthlyMap.entries()).map(([month, revenue]) => ({ month, revenue }));

    res.json({
      stats: {
        productsCount,
        totalOrders: orders.length,
        activeOrdersCount,
        completedOrdersCount,
        pendingOffers,
        totalRevenue,
      },
      revenueChart,
      recentOrders: orders.slice(0, 6),
      recentReviews: reviews,
    });
  } catch (err) {
    next(err);
  }
});

// Submit Verification Document
router.post('/verification', authenticate, authorize(UserRole.FARMER), async (req: AuthRequest, res, next) => {
  try {
    const { verificationDocUrl } = req.body;
    const updated = await prisma.farmerProfile.update({
      where: { id: req.user!.farmerProfileId! },
      data: {
        verificationDocUrl: verificationDocUrl || 'https://example.com/farmer-verification-doc.pdf',
        verificationStatus: VerificationStatus.PENDING,
      },
    });
    res.json({ farmer: updated });
  } catch (err) {
    next(err);
  }
});

// Public single farmer profile
router.get('/:id', async (req, res, next) => {
  try {
    const farmer = await prisma.farmerProfile.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { id: true, fullName: true, phone: true, avatarUrl: true } },
        products: {
          where: { status: 'ACTIVE' },
          include: { images: true, category: true },
        },
        reviews: {
          include: { reviewer: { select: { fullName: true } }, product: { select: { name: true } } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
    if (!farmer) throw new AppError('Farmer not found', 404);
    res.json({ farmer });
  } catch (err) {
    next(err);
  }
});

export default router;
