import { Router } from 'express';
import { AccountStatus, UserRole, VerificationStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Platform public stats (used on Landing Page)
router.get('/public-stats', async (_req, res, next) => {
  try {
    const [farmers, buyers, products, orders] = await Promise.all([
      prisma.farmerProfile.count(),
      prisma.buyerProfile.count(),
      prisma.product.count({ where: { status: 'ACTIVE' } }),
      prisma.order.count(),
    ]);
    res.json({ stats: { farmers, buyers, products, orders } });
  } catch (err) {
    next(err);
  }
});

// Admin Dashboard Overview & Analytics
router.get('/dashboard', authenticate, authorize(UserRole.ADMIN), async (_req, res, next) => {
  try {
    const [
      totalFarmers,
      totalBuyers,
      totalProducts,
      totalOrders,
      pendingVerifications,
      openComplaints,
      orders,
    ] = await Promise.all([
      prisma.farmerProfile.count(),
      prisma.buyerProfile.count(),
      prisma.product.count(),
      prisma.order.count(),
      prisma.farmerProfile.count({ where: { verificationStatus: VerificationStatus.PENDING } }),
      prisma.complaint.count({ where: { status: { in: ['OPEN', 'IN_REVIEW'] } } }),
      prisma.order.findMany({
        include: {
          buyer: { select: { businessName: true } },
          farmer: { select: { farmName: true } },
          payment: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const gmv = orders.filter((o) => o.status !== 'CANCELLED').reduce((acc, o) => acc + o.totalAmount, 0);

    const districtMap = new Map<string, number>();
    for (const o of orders) {
      districtMap.set(o.deliveryDistrict, (districtMap.get(o.deliveryDistrict) || 0) + o.totalAmount);
    }
    const districtChart = Array.from(districtMap.entries()).map(([district, value]) => ({ district, value }));

    res.json({
      stats: {
        totalFarmers,
        totalBuyers,
        totalProducts,
        totalOrders,
        pendingVerifications,
        openComplaints,
        gmv,
      },
      districtChart,
      recentOrders: orders.slice(0, 8),
    });
  } catch (err) {
    next(err);
  }
});

// Admin: List all users
router.get('/users', authenticate, authorize(UserRole.ADMIN), async (req, res, next) => {
  try {
    const { role } = req.query;
    const where = role && role !== 'ALL' ? { role: role as UserRole } : {};
    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
        farmerProfile: true,
        buyerProfile: true,
        deliveryProfile: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// Admin: Approve/Suspend/Reject user account
router.patch('/users/:id/status', authenticate, authorize(UserRole.ADMIN), async (req, res, next) => {
  try {
    const { status } = req.body as { status: AccountStatus };
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { status },
      select: { id: true, email: true, fullName: true, status: true, role: true },
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// Admin: Verify or Reject Farmer Profile
router.patch('/farmers/:farmerId/verification', authenticate, authorize(UserRole.ADMIN), async (req, res, next) => {
  try {
    const { verificationStatus } = req.body as { verificationStatus: VerificationStatus };
    const farmer = await prisma.farmerProfile.update({
      where: { id: req.params.farmerId },
      data: { verificationStatus },
    });
    res.json({ farmer });
  } catch (err) {
    next(err);
  }
});

export default router;
