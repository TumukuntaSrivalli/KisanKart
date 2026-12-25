import { Router } from 'express';
import crypto from 'crypto';
import { RowDataPacket } from 'mysql2/promise';
import { query, execute, withTransaction, parseJson, isDbReady } from '../config/db';
import { demoProducts, demoCategories, demoFarmers } from '../data/demoStore';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

function formatProductRow(r: RowDataPacket) {
  return {
    id: r.id,
    farmerId: r.farmerId,
    categoryId: r.categoryId,
    name: r.name,
    description: r.description,
    pricePerUnit: Number(r.pricePerUnit),
    unit: r.unit,
    availableQty: Number(r.availableQty),
    minOrderQty: Number(r.minOrderQty),
    qualityGrade: r.qualityGrade,
    harvestDate: r.harvestDate,
    availabilityDate: r.availabilityDate,
    seasonMonths: parseJson<number[]>(r.seasonMonths, []),
    state: r.state,
    district: r.district,
    location: r.location,
    status: r.status,
    isOrganic: Boolean(r.isOrganic),
    createdAt: r.createdAt,
    category: { id: r.categoryId, name: r.categoryName, slug: r.categorySlug },
    images: r.primaryImage ? [{ id: 'primary', url: r.primaryImage, isPrimary: true }] : [],
    farmer: {
      id: r.farmerId,
      farmName: r.farmName,
      district: r.farmerDistrict || r.district,
      verificationStatus: r.verificationStatus,
      ratingAvg: Number(r.ratingAvg || 0),
      user: { fullName: r.farmerFullName },
    },
  };
}

// Public: Search & Filter Products
router.get('/', async (req, res, next) => {
  try {
    const { search, category, district, minPrice, maxPrice, minQty, grade, organic, seasonMonth, farmerId, status = 'ACTIVE', sort = 'newest' } = req.query;

    if (!isDbReady) {
      let list = [...demoProducts];
      if (status && status !== 'ALL') list = list.filter((p) => p.status === String(status));
      if (farmerId) list = list.filter((p) => p.farmerId === String(farmerId));
      if (district && district !== 'ALL') list = list.filter((p) => p.district === String(district));
      if (grade && grade !== 'ALL') list = list.filter((p) => p.qualityGrade === String(grade));
      if (organic === 'true') list = list.filter((p) => p.isOrganic);
      if (category && category !== 'ALL') {
        list = list.filter((p) => p.categoryId === String(category) || p.category?.slug === String(category));
      }
      if (minPrice) list = list.filter((p) => p.pricePerUnit >= Number(minPrice));
      if (maxPrice) list = list.filter((p) => p.pricePerUnit <= Number(maxPrice));
      if (minQty) list = list.filter((p) => p.availableQty >= Number(minQty));
      if (seasonMonth) list = list.filter((p) => p.seasonMonths.includes(Number(seasonMonth)));
      if (search) {
        const q = String(search).toLowerCase();
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.location.toLowerCase().includes(q)
        );
      }
      if (sort === 'price_asc') list.sort((a, b) => a.pricePerUnit - b.pricePerUnit);
      else if (sort === 'price_desc') list.sort((a, b) => b.pricePerUnit - a.pricePerUnit);
      else if (sort === 'qty_desc') list.sort((a, b) => b.availableQty - a.availableQty);
      return res.json({ products: list });
    }

    let sql = `
      SELECT p.*, c.name AS categoryName, c.slug AS categorySlug,
             fp.farmName, fp.district AS farmerDistrict, fp.verificationStatus, fp.ratingAvg,
             u.fullName AS farmerFullName,
             (SELECT url FROM ProductImages pi WHERE pi.productId = p.id ORDER BY pi.isPrimary DESC LIMIT 1) AS primaryImage
      FROM Products p
      JOIN Categories c ON c.id = p.categoryId
      JOIN FarmerProfiles fp ON fp.id = p.farmerId
      JOIN Users u ON u.id = fp.userId
      WHERE 1=1`;
    const params: unknown[] = [];

    if (status && status !== 'ALL') {
      sql += ` AND p.status = ?`;
      params.push(String(status));
    }
    if (farmerId) {
      sql += ` AND p.farmerId = ?`;
      params.push(String(farmerId));
    }
    if (district && district !== 'ALL') {
      sql += ` AND p.district = ?`;
      params.push(String(district));
    }
    if (grade && grade !== 'ALL') {
      sql += ` AND p.qualityGrade = ?`;
      params.push(String(grade));
    }
    if (organic === 'true') {
      sql += ` AND p.isOrganic = TRUE`;
    }
    if (category && category !== 'ALL') {
      sql += ` AND (c.id = ? OR c.slug = ?)`;
      params.push(String(category), String(category));
    }
    if (minPrice) {
      sql += ` AND p.pricePerUnit >= ?`;
      params.push(Number(minPrice));
    }
    if (maxPrice) {
      sql += ` AND p.pricePerUnit <= ?`;
      params.push(Number(maxPrice));
    }
    if (minQty) {
      sql += ` AND p.availableQty >= ?`;
      params.push(Number(minQty));
    }
    if (seasonMonth) {
      sql += ` AND JSON_CONTAINS(p.seasonMonths, CAST(? AS JSON))`;
      params.push(Number(seasonMonth));
    }
    if (search) {
      sql += ` AND (p.name LIKE ? OR p.description LIKE ? OR p.location LIKE ?)`;
      const term = `%${String(search)}%`;
      params.push(term, term, term);
    }

    if (sort === 'price_asc') sql += ` ORDER BY p.pricePerUnit ASC`;
    else if (sort === 'price_desc') sql += ` ORDER BY p.pricePerUnit DESC`;
    else if (sort === 'qty_desc') sql += ` ORDER BY p.availableQty DESC`;
    else sql += ` ORDER BY p.createdAt DESC`;

    const rows = await query<RowDataPacket[]>(sql, params);
    res.json({ products: rows.map(formatProductRow) });
  } catch (err) {
    next(err);
  }
});

// Farmer's own listings
router.get('/my/listings', authenticate, authorize('FARMER'), async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      return res.json({ products: demoProducts.filter((p) => p.farmerId === req.user!.farmerProfileId) });
    }
    const rows = await query<RowDataPacket[]>(
      `SELECT p.*, c.name AS categoryName, c.slug AS categorySlug,
              fp.farmName, fp.district AS farmerDistrict, fp.verificationStatus, fp.ratingAvg,
              u.fullName AS farmerFullName,
              (SELECT url FROM ProductImages pi WHERE pi.productId = p.id ORDER BY pi.isPrimary DESC LIMIT 1) AS primaryImage
       FROM Products p
       JOIN Categories c ON c.id = p.categoryId
       JOIN FarmerProfiles fp ON fp.id = p.farmerId
       JOIN Users u ON u.id = fp.userId
       WHERE p.farmerId = ?
       ORDER BY p.createdAt DESC`,
      [req.user!.farmerProfileId!]
    );
    res.json({ products: rows.map(formatProductRow) });
  } catch (err) {
    next(err);
  }
});

// Product Details + Price Comparison + Batches + Group Buys
router.get('/:id', async (req, res, next) => {
  try {
    if (!isDbReady) {
      const product = demoProducts.find((p) => p.id === req.params.id);
      if (!product) throw new AppError('Product not found', 404);
      const comparisons = demoProducts.filter((p) => p.id !== product.id && p.categoryId === product.categoryId).slice(0, 4);
      return res.json({ product, comparisons });
    }
    const rows = await query<RowDataPacket[]>(
      `SELECT p.*, c.name AS categoryName, c.slug AS categorySlug,
              fp.farmName, fp.district AS farmerDistrict, fp.verificationStatus, fp.ratingAvg, fp.userId AS farmerUserId,
              u.fullName AS farmerFullName, u.phone AS farmerPhone
       FROM Products p
       JOIN Categories c ON c.id = p.categoryId
       JOIN FarmerProfiles fp ON fp.id = p.farmerId
       JOIN Users u ON u.id = fp.userId
       WHERE p.id = ? LIMIT 1`,
      [req.params.id]
    );
    const r = rows[0];
    if (!r) throw new AppError('Product not found', 404);

    const [images, batches, reviews, groupBuys, compRows] = await Promise.all([
      query<RowDataPacket[]>(`SELECT * FROM ProductImages WHERE productId = ? ORDER BY isPrimary DESC`, [r.id]),
      query<RowDataPacket[]>(`SELECT * FROM ProductBatches WHERE productId = ? ORDER BY harvestDate DESC`, [r.id]),
      query<RowDataPacket[]>(
        `SELECT rv.*, u.fullName AS reviewerName FROM Reviews rv JOIN Users u ON u.id = rv.reviewerId WHERE rv.productId = ? ORDER BY rv.createdAt DESC`,
        [r.id]
      ),
      query<RowDataPacket[]>(`SELECT * FROM GroupBuyPools WHERE productId = ? AND status = 'OPEN'`, [r.id]),
      query<RowDataPacket[]>(
        `SELECT p.*, c.name AS categoryName, c.slug AS categorySlug,
                fp.farmName, fp.district AS farmerDistrict, fp.verificationStatus, fp.ratingAvg, u.fullName AS farmerFullName,
                (SELECT url FROM ProductImages pi WHERE pi.productId = p.id ORDER BY pi.isPrimary DESC LIMIT 1) AS primaryImage
         FROM Products p
         JOIN Categories c ON c.id = p.categoryId
         JOIN FarmerProfiles fp ON fp.id = p.farmerId
         JOIN Users u ON u.id = fp.userId
         WHERE p.id <> ? AND p.status = 'ACTIVE' AND (p.categoryId = ? OR p.name LIKE ?)
         ORDER BY p.pricePerUnit ASC LIMIT 4`,
        [r.id, r.categoryId, `%${String(r.name).split(' ')[0]}%`]
      ),
    ]);

    const product = {
      ...formatProductRow({ ...r, primaryImage: images[0]?.url }),
      images,
      batches,
      reviews: reviews.map((rv) => ({ ...rv, reviewer: { fullName: rv.reviewerName } })),
      groupBuys,
    };

    res.json({ product, comparisons: compRows.map(formatProductRow) });
  } catch (err) {
    next(err);
  }
});

// Farmer: Create Product
router.post('/', authenticate, authorize('FARMER'), async (req: AuthRequest, res, next) => {
  try {
    const {
      categoryId,
      name,
      description,
      pricePerUnit,
      unit = 'KG',
      availableQty,
      minOrderQty = 10,
      qualityGrade = 'A',
      harvestDate,
      availabilityDate,
      seasonMonths = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      district,
      location,
      isOrganic = false,
      imageUrls,
      batchCode,
    } = req.body;

    if (!categoryId || !name || !description || Number(pricePerUnit) <= 0 || Number(availableQty) < 0 || !harvestDate || !district) {
      throw new AppError('Please fill all required product fields', 400);
    }

    const farmerId = req.user!.farmerProfileId!;
    const productId = crypto.randomUUID();
    const resolvedBatchCode = batchCode || `KK-${Date.now().toString().slice(-6)}`;
    const imgs = Array.isArray(imageUrls) && imageUrls.length > 0
      ? imageUrls
      : ['https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80'];

    if (!isDbReady) {
      const cat = demoCategories.find((c) => c.id === categoryId) || demoCategories[0];
      const farmer = demoFarmers.find((f) => f.id === farmerId) || demoFarmers[0];
      const created = {
        id: productId,
        farmerId,
        categoryId,
        name,
        description,
        pricePerUnit: Number(pricePerUnit),
        unit,
        availableQty: Number(availableQty),
        minOrderQty: Number(minOrderQty),
        qualityGrade,
        harvestDate: new Date(harvestDate).toISOString(),
        availabilityDate: new Date().toISOString(),
        seasonMonths,
        state: 'Telangana',
        district,
        location: location || district,
        status: 'ACTIVE',
        isOrganic: Boolean(isOrganic),
        createdAt: new Date().toISOString(),
        category: { id: cat.id, name: cat.name, slug: cat.slug },
        images: imgs.map((url: string, idx: number) => ({ id: `img-${idx}`, url, isPrimary: idx === 0 })),
        batches: [{ id: `b-${Date.now()}`, batchCode: resolvedBatchCode, harvestDate, quantity: Number(availableQty), unit, qualityGrade }],
        farmer,
        reviews: [],
        groupBuys: [],
      };
      demoProducts.unshift(created);
      return res.status(201).json({ product: created });
    }

    await withTransaction(async (conn) => {
      await conn.execute(
        `INSERT INTO Products (id, farmerId, categoryId, name, description, pricePerUnit, unit, availableQty, minOrderQty, qualityGrade, harvestDate, availabilityDate, seasonMonths, district, location, isOrganic)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          productId,
          farmerId,
          categoryId,
          name,
          description,
          Number(pricePerUnit),
          unit,
          Number(availableQty),
          Number(minOrderQty),
          qualityGrade,
          new Date(harvestDate),
          availabilityDate ? new Date(availabilityDate) : new Date(),
          JSON.stringify(seasonMonths),
          district,
          location || district,
          Boolean(isOrganic),
        ]
      );

      for (let i = 0; i < imgs.length; i++) {
        await conn.execute(
          `INSERT INTO ProductImages (id, productId, url, isPrimary) VALUES (?, ?, ?, ?)`,
          [crypto.randomUUID(), productId, imgs[i], i === 0]
        );
      }

      await conn.execute(
        `INSERT INTO ProductBatches (id, productId, farmerId, batchCode, harvestDate, quantity, unit, qualityGrade)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), productId, farmerId, resolvedBatchCode, new Date(harvestDate), Number(availableQty), unit, qualityGrade]
      );
    });

    res.status(201).json({ product: { id: productId, name } });
  } catch (err) {
    next(err);
  }
});

// Farmer / Admin: Update Product
router.patch('/:id', authenticate, authorize('FARMER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      const prod = demoProducts.find((p) => p.id === req.params.id);
      if (!prod) throw new AppError('Product not found', 404);
      if (req.user!.role === 'FARMER' && prod.farmerId !== req.user!.farmerProfileId) {
        throw new AppError('You can only edit your own products', 403);
      }
      const { name, description, pricePerUnit, availableQty, minOrderQty, status, qualityGrade } = req.body;
      if (name !== undefined) prod.name = name;
      if (description !== undefined) prod.description = description;
      if (pricePerUnit !== undefined) prod.pricePerUnit = Number(pricePerUnit);
      if (availableQty !== undefined) prod.availableQty = Number(availableQty);
      if (minOrderQty !== undefined) prod.minOrderQty = Number(minOrderQty);
      if (status !== undefined) prod.status = status;
      if (qualityGrade !== undefined) prod.qualityGrade = qualityGrade;
      return res.json({ message: 'Product updated' });
    }
    const existing = await query<RowDataPacket[]>(`SELECT * FROM Products WHERE id = ? LIMIT 1`, [req.params.id]);
    if (!existing[0]) throw new AppError('Product not found', 404);
    if (req.user!.role === 'FARMER' && existing[0].farmerId !== req.user!.farmerProfileId) {
      throw new AppError('You can only edit your own products', 403);
    }

    const { name, description, pricePerUnit, availableQty, minOrderQty, status, qualityGrade } = req.body;
    await execute(
      `UPDATE Products SET
         name = COALESCE(?, name),
         description = COALESCE(?, description),
         pricePerUnit = COALESCE(?, pricePerUnit),
         availableQty = COALESCE(?, availableQty),
         minOrderQty = COALESCE(?, minOrderQty),
         status = COALESCE(?, status),
         qualityGrade = COALESCE(?, qualityGrade)
       WHERE id = ?`,
      [
        name ?? null,
        description ?? null,
        pricePerUnit !== undefined ? Number(pricePerUnit) : null,
        availableQty !== undefined ? Number(availableQty) : null,
        minOrderQty !== undefined ? Number(minOrderQty) : null,
        status ?? null,
        qualityGrade ?? null,
        req.params.id,
      ]
    );
    res.json({ message: 'Product updated' });
  } catch (err) {
    next(err);
  }
});

// Farmer / Admin: Delete Product
router.delete('/:id', authenticate, authorize('FARMER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      const idx = demoProducts.findIndex((p) => p.id === req.params.id);
      if (idx < 0) throw new AppError('Product not found', 404);
      if (req.user!.role === 'FARMER' && demoProducts[idx].farmerId !== req.user!.farmerProfileId) {
        throw new AppError('You can only delete your own products', 403);
      }
      demoProducts.splice(idx, 1);
      return res.json({ message: 'Product deleted' });
    }
    const existing = await query<RowDataPacket[]>(`SELECT farmerId FROM Products WHERE id = ? LIMIT 1`, [req.params.id]);
    if (!existing[0]) throw new AppError('Product not found', 404);
    if (req.user!.role === 'FARMER' && existing[0].farmerId !== req.user!.farmerProfileId) {
      throw new AppError('You can only delete your own products', 403);
    }
    await execute(`DELETE FROM Products WHERE id = ?`, [req.params.id]);
    res.json({ message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
