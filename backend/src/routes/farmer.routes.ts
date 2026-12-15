import { Router } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { query, execute, parseJson, isDbReady } from '../config/db';
import { demoFarmers, demoProducts, demoOrders, demoOffers } from '../data/demoStore';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Public Farmer Directory
router.get('/', async (req, res, next) => {
  try {
    const { district, verified, search } = req.query;
    if (!isDbReady) {
      let list = [...demoFarmers];
      if (district && district !== 'ALL') list = list.filter((f) => f.district === String(district));
      if (verified === 'true') list = list.filter((f) => f.verificationStatus === 'VERIFIED');
      if (search) {
        const q = String(search).toLowerCase();
        list = list.filter(
          (f) =>
            f.farmName.toLowerCase().includes(q) ||
            f.district.toLowerCase().includes(q) ||
            f.user.fullName.toLowerCase().includes(q)
        );
      }
      return res.json({ farmers: list });
    }
    let sql = `
      SELECT fp.*, u.fullName, u.phone, u.avatarUrl, u.createdAt AS userCreatedAt,
             (SELECT COUNT(*) FROM Products p WHERE p.farmerId = fp.id) AS productsCount,
             (SELECT COUNT(*) FROM Orders o WHERE o.farmerId = fp.id) AS ordersCount,
             (SELECT COUNT(*) FROM Reviews r WHERE r.farmerId = fp.id) AS reviewsCount
      FROM FarmerProfiles fp
      JOIN Users u ON u.id = fp.userId
      WHERE 1=1`;
    const params: unknown[] = [];

    if (district && district !== 'ALL') {
      sql += ` AND fp.district = ?`;
      params.push(String(district));
    }
    if (verified === 'true') {
      sql += ` AND fp.verificationStatus = 'VERIFIED'`;
    }
    if (search) {
      sql += ` AND (fp.farmName LIKE ? OR fp.district LIKE ? OR u.fullName LIKE ?)`;
      const term = `%${String(search)}%`;
      params.push(term, term, term);
    }

    sql += ` ORDER BY (fp.verificationStatus = 'VERIFIED') DESC, fp.ratingAvg DESC`;
    const rows = await query<RowDataPacket[]>(sql, params);

    const farmers = rows.map((r) => ({
      ...r,
      primaryCrops: parseJson<string[]>(r.primaryCrops, []),
      user: { id: r.userId, fullName: r.fullName, phone: r.phone, avatarUrl: r.avatarUrl },
      _count: { products: Number(r.productsCount), orders: Number(r.ordersCount), reviews: Number(r.reviewsCount) },
    }));

    res.json({ farmers });
  } catch (err) {
    next(err);
  }
});

// Farmer Dashboard Analytics
router.get('/dashboard/stats', authenticate, authorize('FARMER'), async (req: AuthRequest, res, next) => {
  try {
    const farmerId = req.user!.farmerProfileId!;
    if (!isDbReady) {
      const fProds = demoProducts.filter((p) => p.farmerId === farmerId);
      const fOrders = demoOrders.filter((o) => o.farmerId === farmerId);
      const fOffers = demoOffers.filter((o) => o.farmerId === farmerId && ['PENDING', 'COUNTERED'].includes(o.status));
      const totalRevenue = fOrders.filter((o) => o.status !== 'CANCELLED').reduce((acc, o) => acc + Number(o.subtotal), 0);
      return res.json({
        stats: {
          productsCount: fProds.length,
          totalOrders: fOrders.length,
          activeOrdersCount: fOrders.filter((o) => !['DELIVERED', 'PAYMENT_COMPLETED', 'CANCELLED'].includes(o.status)).length,
          completedOrdersCount: fOrders.filter((o) => ['DELIVERED', 'PAYMENT_COMPLETED'].includes(o.status)).length,
          pendingOffers: fOffers.length,
          totalRevenue,
        },
        revenueChart: [{ month: 'Current', revenue: totalRevenue }],
        recentOrders: fOrders.slice(0, 6),
        recentReviews: [],
      });
    }
    const [prodCountRows, orders, offersRows, reviews] = await Promise.all([
      query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM Products WHERE farmerId = ?`, [farmerId]),
      query<RowDataPacket[]>(
        `SELECT o.*, bp.businessName FROM Orders o JOIN BuyerProfiles bp ON bp.id = o.buyerId WHERE o.farmerId = ? ORDER BY o.createdAt DESC`,
        [farmerId]
      ),
      query<RowDataPacket[]>(
        `SELECT COUNT(*) AS cnt FROM Offers WHERE farmerId = ? AND status IN ('PENDING', 'COUNTERED')`,
        [farmerId]
      ),
      query<RowDataPacket[]>(
        `SELECT r.*, u.fullName FROM Reviews r JOIN Users u ON u.id = r.reviewerId WHERE r.farmerId = ? ORDER BY r.createdAt DESC LIMIT 5`,
        [farmerId]
      ),
    ]);

    const totalRevenue = orders.filter((o) => o.status !== 'CANCELLED').reduce((acc, o) => acc + Number(o.subtotal), 0);
    const activeOrdersCount = orders.filter((o) => !['DELIVERED', 'PAYMENT_COMPLETED', 'CANCELLED'].includes(o.status)).length;
    const completedOrdersCount = orders.filter((o) => ['DELIVERED', 'PAYMENT_COMPLETED'].includes(o.status)).length;

    const monthlyMap = new Map<string, number>();
    for (const o of orders) {
      if (o.status === 'CANCELLED') continue;
      const month = new Date(o.createdAt).toLocaleString('en-IN', { month: 'short' });
      monthlyMap.set(month, (monthlyMap.get(month) || 0) + Number(o.subtotal));
    }
    const revenueChart = Array.from(monthlyMap.entries()).map(([month, revenue]) => ({ month, revenue }));

    res.json({
      stats: {
        productsCount: Number(prodCountRows[0]?.cnt || 0),
        totalOrders: orders.length,
        activeOrdersCount,
        completedOrdersCount,
        pendingOffers: Number(offersRows[0]?.cnt || 0),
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
router.post('/verification', authenticate, authorize('FARMER'), async (req: AuthRequest, res, next) => {
  try {
    const { verificationDocUrl } = req.body;
    if (!isDbReady) {
      const f = demoFarmers.find((item) => item.id === req.user!.farmerProfileId);
      if (f) {
        f.verificationDocUrl = verificationDocUrl || 'https://kisankart.in/docs/farmer-verification.pdf';
        f.verificationStatus = 'PENDING';
      }
      return res.json({ farmer: f });
    }
    await execute(
      `UPDATE FarmerProfiles SET verificationDocUrl = ?, verificationStatus = 'PENDING' WHERE id = ?`,
      [verificationDocUrl || 'https://kisankart.in/docs/farmer-verification.pdf', req.user!.farmerProfileId!]
    );
    const rows = await query<RowDataPacket[]>(`SELECT * FROM FarmerProfiles WHERE id = ? LIMIT 1`, [req.user!.farmerProfileId!]);
    res.json({ farmer: rows[0] });
  } catch (err) {
    next(err);
  }
});

// Public single farmer profile
router.get('/:id', async (req, res, next) => {
  try {
    if (!isDbReady) {
      const f = demoFarmers.find((item) => item.id === req.params.id);
      if (!f) throw new AppError('Farmer not found', 404);
      const prods = demoProducts.filter((p) => p.farmerId === f.id);
      return res.json({ farmer: { ...f, products: prods, reviews: [] } });
    }
    const farmers = await query<RowDataPacket[]>(
      `SELECT fp.*, u.fullName, u.phone, u.avatarUrl FROM FarmerProfiles fp JOIN Users u ON u.id = fp.userId WHERE fp.id = ? LIMIT 1`,
      [req.params.id]
    );
    const f = farmers[0];
    if (!f) throw new AppError('Farmer not found', 404);

    const [products, reviews] = await Promise.all([
      query<RowDataPacket[]>(
        `SELECT p.*, c.name AS categoryName, c.slug AS categorySlug,
                (SELECT url FROM ProductImages pi WHERE pi.productId = p.id ORDER BY pi.isPrimary DESC LIMIT 1) AS primaryImage
         FROM Products p
         JOIN Categories c ON c.id = p.categoryId
         WHERE p.farmerId = ? AND p.status = 'ACTIVE'`,
        [f.id]
      ),
      query<RowDataPacket[]>(
        `SELECT r.*, u.fullName AS reviewerName, p.name AS productName
         FROM Reviews r
         JOIN Users u ON u.id = r.reviewerId
         JOIN Products p ON p.id = r.productId
         WHERE r.farmerId = ? ORDER BY r.createdAt DESC LIMIT 10`,
        [f.id]
      ),
    ]);

    res.json({
      farmer: {
        ...f,
        primaryCrops: parseJson<string[]>(f.primaryCrops, []),
        user: { id: f.userId, fullName: f.fullName, phone: f.phone, avatarUrl: f.avatarUrl },
        products: products.map((p) => ({
          ...p,
          isOrganic: Boolean(p.isOrganic),
          category: { id: p.categoryId, name: p.categoryName, slug: p.categorySlug },
          images: p.primaryImage ? [{ id: '1', url: p.primaryImage, isPrimary: true }] : [],
          farmer: { id: f.id, farmName: f.farmName, district: f.district, verificationStatus: f.verificationStatus, ratingAvg: f.ratingAvg },
        })),
        reviews: reviews.map((r) => ({ ...r, reviewer: { fullName: r.reviewerName }, product: { name: r.productName } })),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
