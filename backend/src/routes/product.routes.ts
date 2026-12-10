import { Router } from 'express';
import { z } from 'zod';
import { Prisma, ProductStatus, QualityGrade, PriceUnit, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { upload, resolveUploadedUrl } from '../middleware/upload';

const router = Router();

// Public: Search & Filter Products
router.get('/', async (req, res, next) => {
  try {
    const {
      search,
      category,
      district,
      minPrice,
      maxPrice,
      minQty,
      grade,
      organic,
      seasonMonth,
      farmerId,
      status = 'ACTIVE',
      sort = 'newest',
    } = req.query;

    const where: Prisma.ProductWhereInput = {};
    if (status && status !== 'ALL') {
      where.status = status as ProductStatus;
    }
    if (farmerId) where.farmerId = String(farmerId);
    if (district && district !== 'ALL') where.district = String(district);
    if (grade && grade !== 'ALL') where.qualityGrade = grade as QualityGrade;
    if (organic === 'true') where.isOrganic = true;

    if (category && category !== 'ALL') {
      where.category = {
        OR: [{ id: String(category) }, { slug: String(category) }],
      };
    }

    if (minPrice || maxPrice) {
      where.pricePerUnit = {
        ...(minPrice ? { gte: Number(minPrice) } : {}),
        ...(maxPrice ? { lte: Number(maxPrice) } : {}),
      };
    }

    if (minQty) {
      where.availableQty = { gte: Number(minQty) };
    }

    if (seasonMonth) {
      where.seasonMonths = { has: Number(seasonMonth) };
    }

    if (search) {
      where.OR = [
        { name: { contains: String(search), mode: 'insensitive' } },
        { description: { contains: String(search), mode: 'insensitive' } },
        { location: { contains: String(search), mode: 'insensitive' } },
      ];
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    if (sort === 'price_asc') orderBy = { pricePerUnit: 'asc' };
    else if (sort === 'price_desc') orderBy = { pricePerUnit: 'desc' };
    else if (sort === 'qty_desc') orderBy = { availableQty: 'desc' };

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        images: true,
        farmer: {
          include: {
            user: { select: { fullName: true } },
          },
        },
        batches: { orderBy: { harvestDate: 'desc' }, take: 1 },
      },
      orderBy,
    });

    res.json({ products });
  } catch (err) {
    next(err);
  }
});

// Farmer's own products
router.get('/my/listings', authenticate, authorize(UserRole.FARMER), async (req: AuthRequest, res, next) => {
  try {
    const products = await prisma.product.findMany({
      where: { farmerId: req.user!.farmerProfileId! },
      include: { category: true, images: true, batches: true, _count: { select: { offers: true, orderItems: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

// Upload product image
router.post('/upload-image', authenticate, authorize(UserRole.FARMER, UserRole.ADMIN), upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) throw new AppError('No image file provided', 400);
    const url = await resolveUploadedUrl(req.file);
    res.json({ url });
  } catch (err) {
    next(err);
  }
});

// Public: Product Details + Price Comparison from other farmers
router.get('/:id', async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: {
        category: true,
        images: true,
        batches: { orderBy: { harvestDate: 'desc' } },
        farmer: { include: { user: { select: { id: true, fullName: true, phone: true } } } },
        reviews: {
          include: { reviewer: { select: { fullName: true } } },
          orderBy: { createdAt: 'desc' },
        },
        groupBuys: { where: { status: 'OPEN' }, include: { participants: true } },
      },
    });
    if (!product) throw new AppError('Product not found', 404);

    // Find competing listings in the same category for price comparison
    const keyword = product.name.split(' ')[0];
    const comparisons = await prisma.product.findMany({
      where: {
        id: { not: product.id },
        status: 'ACTIVE',
        OR: [
          { categoryId: product.categoryId },
          { name: { contains: keyword, mode: 'insensitive' } },
        ],
      },
      include: {
        farmer: { select: { id: true, farmName: true, district: true, verificationStatus: true, ratingAvg: true } },
        images: { take: 1 },
      },
      take: 4,
      orderBy: { pricePerUnit: 'asc' },
    });

    res.json({ product, comparisons });
  } catch (err) {
    next(err);
  }
});

const productSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2),
  description: z.string().min(5),
  pricePerUnit: z.number().positive(),
  unit: z.nativeEnum(PriceUnit).default(PriceUnit.KG),
  availableQty: z.number().nonnegative(),
  minOrderQty: z.number().positive().default(10),
  qualityGrade: z.nativeEnum(QualityGrade).default(QualityGrade.A),
  harvestDate: z.string(),
  availabilityDate: z.string().optional(),
  seasonMonths: z.array(z.number().int().min(1).max(12)).optional(),
  district: z.string().min(2),
  location: z.string().min(2),
  isOrganic: z.boolean().optional(),
  imageUrls: z.array(z.string()).optional(),
  batchCode: z.string().optional(),
});

// Farmer: Create Product
router.post('/', authenticate, authorize(UserRole.FARMER), async (req: AuthRequest, res, next) => {
  try {
    const data = productSchema.parse({
      ...req.body,
      pricePerUnit: Number(req.body.pricePerUnit),
      availableQty: Number(req.body.availableQty),
      minOrderQty: Number(req.body.minOrderQty || 10),
    });

    const farmerId = req.user!.farmerProfileId!;
    const batchCode = data.batchCode || `KK-${Date.now().toString().slice(-6)}`;
    const images = (data.imageUrls && data.imageUrls.length > 0)
      ? data.imageUrls
      : ['https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80'];

    const product = await prisma.product.create({
      data: {
        farmerId,
        categoryId: data.categoryId,
        name: data.name,
        description: data.description,
        pricePerUnit: data.pricePerUnit,
        unit: data.unit,
        availableQty: data.availableQty,
        minOrderQty: data.minOrderQty,
        qualityGrade: data.qualityGrade,
        harvestDate: new Date(data.harvestDate),
        availabilityDate: data.availabilityDate ? new Date(data.availabilityDate) : new Date(),
        seasonMonths: data.seasonMonths || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        district: data.district,
        location: data.location,
        isOrganic: Boolean(data.isOrganic),
        images: {
          create: images.map((url, idx) => ({ url, isPrimary: idx === 0 })),
        },
        batches: {
          create: [
            {
              farmerId,
              batchCode,
              harvestDate: new Date(data.harvestDate),
              quantity: data.availableQty,
              unit: data.unit,
              qualityGrade: data.qualityGrade,
            },
          ],
        },
      },
      include: { category: true, images: true, batches: true },
    });

    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

// Farmer: Update Product (price, stock, status, details)
router.patch('/:id', authenticate, authorize(UserRole.FARMER, UserRole.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new AppError('Product not found', 404);
    if (req.user!.role === UserRole.FARMER && existing.farmerId !== req.user!.farmerProfileId) {
      throw new AppError('You can only edit your own products', 403);
    }

    const { name, description, pricePerUnit, availableQty, minOrderQty, status, qualityGrade, isOrganic } = req.body;
    const updated = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(pricePerUnit !== undefined && { pricePerUnit: Number(pricePerUnit) }),
        ...(availableQty !== undefined && { availableQty: Number(availableQty) }),
        ...(minOrderQty !== undefined && { minOrderQty: Number(minOrderQty) }),
        ...(status !== undefined && { status }),
        ...(qualityGrade !== undefined && { qualityGrade }),
        ...(isOrganic !== undefined && { isOrganic: Boolean(isOrganic) }),
      },
      include: { category: true, images: true, batches: true },
    });

    res.json({ product: updated });
  } catch (err) {
    next(err);
  }
});

// Farmer: Delete Product
router.delete('/:id', authenticate, authorize(UserRole.FARMER, UserRole.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new AppError('Product not found', 404);
    if (req.user!.role === UserRole.FARMER && existing.farmerId !== req.user!.farmerProfileId) {
      throw new AppError('You can only delete your own products', 403);
    }

    await prisma.product.delete({ where: { id: req.params.id } });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
