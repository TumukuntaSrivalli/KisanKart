import { Router } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { query, execute, isDbReady } from '../config/db';
import { demoFarmers, demoProducts, demoOrders, demoComplaints, demoUsers } from '../data/demoStore';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/public-stats', async (_req, res, next) => {
  try {
    if (!isDbReady) {
      const buyerCount = demoUsers.filter((u) => u.role === 'BUYER').length;
      return res.json({
        isSampleData: true,
        stats: {
          farmers: demoFarmers.length,
          buyers: buyerCount,
          products: demoProducts.length,
          orders: demoOrders.length,
        },
      });
    }
    const [farmers, buyers, products, orders] = await Promise.all([
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM FarmerProfiles`),
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM BuyerProfiles`),
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM Products WHERE status = 'ACTIVE'`),
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM Orders`),
    ]);
    res.json({
      stats: {
        farmers: Number(farmers[0]?.cnt || 0),
        buyers: Number(buyers[0]?.cnt || 0),
        products: Number(products[0]?.cnt || 0),
        orders: Number(orders[0]?.cnt || 0),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/dashboard', authenticate, authorize('ADMIN'), async (_req, res, next) => {
  try {
    if (!isDbReady) {
      const gmv = demoOrders.reduce((acc, o) => acc + Number(o.totalAmount), 0);
      const buyerCount = demoUsers.filter((u) => u.role === 'BUYER').length;
      const districtMap = new Map<string, number>();
      for (const o of demoOrders) {
        if (o.status === 'CANCELLED') continue;
        districtMap.set(o.deliveryDistrict, (districtMap.get(o.deliveryDistrict) || 0) + Number(o.totalAmount));
      }
      const districtChart = Array.from(districtMap.entries()).map(([district, value]) => ({ district, value }));
      return res.json({
        isSampleData: true,
        stats: {
          totalFarmers: demoFarmers.length,
          totalBuyers: buyerCount,
          totalProducts: demoProducts.length,
          totalOrders: demoOrders.length,
          pendingVerifications: demoFarmers.filter((f) => f.verificationStatus === 'PENDING').length,
          openComplaints: demoComplaints.filter((c) => ['OPEN', 'IN_REVIEW'].includes(c.status)).length,
          gmv,
        },
        districtChart,
        recentOrders: demoOrders.slice(0, 8),
      });
    }
    const [farmers, buyers, products, orders, pendingVerif, openComplaints] = await Promise.all([
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM FarmerProfiles`),
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM BuyerProfiles`),
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM Products`),
      query<RowDataPacket[]>(`SELECT * FROM Orders ORDER BY createdAt DESC`),
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM FarmerProfiles WHERE verificationStatus = 'PENDING'`),
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM Complaints WHERE status IN ('OPEN', 'IN_REVIEW')`),
    ]);

    const gmv = orders.filter((o) => o.status !== 'CANCELLED').reduce((acc, o) => acc + Number(o.totalAmount), 0);
    const districtMap = new Map<string, number>();
    for (const o of orders) {
      districtMap.set(o.deliveryDistrict, (districtMap.get(o.deliveryDistrict) || 0) + Number(o.totalAmount));
    }
    const districtChart = Array.from(districtMap.entries()).map(([district, value]) => ({ district, value }));

    res.json({
      stats: {
        totalFarmers: Number(farmers[0]?.cnt || 0),
        totalBuyers: Number(buyers[0]?.cnt || 0),
        totalProducts: Number(products[0]?.cnt || 0),
        totalOrders: orders.length,
        pendingVerifications: Number(pendingVerif[0]?.cnt || 0),
        openComplaints: Number(openComplaints[0]?.cnt || 0),
        gmv,
      },
      districtChart,
      recentOrders: orders.slice(0, 8),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { role } = req.query;
    if (!isDbReady) {
      const list = role && role !== 'ALL' ? demoUsers.filter((u) => u.role === String(role)) : demoUsers;
      return res.json({ users: list });
    }
    let sql = `
      SELECT u.id, u.email, u.fullName, u.phone, u.role, u.status, u.createdAt,
             fp.id AS farmerId, fp.farmName, fp.verificationStatus AS farmerVerif,
             bp.id AS buyerId, bp.businessName
      FROM Users u
      LEFT JOIN FarmerProfiles fp ON fp.userId = u.id
      LEFT JOIN BuyerProfiles bp ON bp.userId = u.id
      WHERE 1=1`;
    const params: unknown[] = [];
    if (role && role !== 'ALL') {
      sql += ` AND u.role = ?`;
      params.push(String(role));
    }
    sql += ` ORDER BY u.createdAt DESC`;

    const users = await query<RowDataPacket[]>(sql, params);
    res.json({
      users: users.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        phone: u.phone,
        role: u.role,
        status: u.status,
        createdAt: u.createdAt,
        farmerProfile: u.farmerId ? { id: u.farmerId, farmName: u.farmName, verificationStatus: u.farmerVerif } : null,
        buyerProfile: u.buyerId ? { id: u.buyerId, businessName: u.businessName } : null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/status', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    if (!isDbReady) {
      const u = demoUsers.find((item) => item.id === req.params.id);
      if (u) u.status = req.body.status;
      return res.json({ message: 'User status updated' });
    }
    await execute(`UPDATE Users SET status = ? WHERE id = ?`, [req.body.status, req.params.id]);
    res.json({ message: 'User status updated' });
  } catch (err) {
    next(err);
  }
});

router.patch('/farmers/:farmerId/verification', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    if (!isDbReady) {
      const f = demoFarmers.find((item) => item.id === req.params.farmerId);
      if (f) f.verificationStatus = req.body.verificationStatus;
      return res.json({ message: 'Farmer verification updated' });
    }
    await execute(`UPDATE FarmerProfiles SET verificationStatus = ? WHERE id = ?`, [req.body.verificationStatus, req.params.farmerId]);
    res.json({ message: 'Farmer verification updated' });
  } catch (err) {
    next(err);
  }
});

export default router;
