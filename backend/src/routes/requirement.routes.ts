import { Router } from 'express';
import { z } from 'zod';
import { PriceUnit, RequirementStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Public / Farmers / Buyers: List Purchase Requirements
router.get('/', async (req, res, next) => {
  try {
    const { status, district, mine } = req.query;
    const where: Record<string, unknown> = {};
    if (status && status !== 'ALL') where.status = status;
    if (district && district !== 'ALL') where.deliveryDistrict = String(district);
    if (mine) where.buyerId = String(mine);

    const requirements = await prisma.buyerRequirement.findMany({
      where,
      include: {
        buyer: { include: { user: { select: { fullName: true } } } },
        category: true,
        offers: {
          include: {
            farmer: { select: { id: true, farmName: true, district: true, verificationStatus: true, ratingAvg: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ requirements });
  } catch (err) {
    next(err);
  }
});

const reqSchema = z.object({
  categoryId: z.string().optional(),
  title: z.string().min(3),
  productName: z.string().min(2),
  quantityNeeded: z.number().positive(),
  unit: z.nativeEnum(PriceUnit).default(PriceUnit.KG),
  preferredMaxPrice: z.number().positive().optional(),
  requiredByDate: z.string(),
  deliveryDistrict: z.string().min(2),
  deliveryAddress: z.string().min(5),
  notes: z.string().optional(),
});

router.post('/', authenticate, authorize(UserRole.BUYER), async (req: AuthRequest, res, next) => {
  try {
    const data = reqSchema.parse({
      ...req.body,
      quantityNeeded: Number(req.body.quantityNeeded),
      preferredMaxPrice: req.body.preferredMaxPrice ? Number(req.body.preferredMaxPrice) : undefined,
    });

    const requirement = await prisma.buyerRequirement.create({
      data: {
        buyerId: req.user!.buyerProfileId!,
        categoryId: data.categoryId || null,
        title: data.title,
        productName: data.productName,
        quantityNeeded: data.quantityNeeded,
        unit: data.unit,
        preferredMaxPrice: data.preferredMaxPrice,
        requiredByDate: new Date(data.requiredByDate),
        deliveryDistrict: data.deliveryDistrict,
        deliveryAddress: data.deliveryAddress,
        notes: data.notes,
        status: RequirementStatus.OPEN,
      },
      include: { category: true },
    });

    res.status(201).json({ requirement });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, authorize(UserRole.BUYER, UserRole.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const existing = await prisma.buyerRequirement.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new AppError('Requirement not found', 404);
    if (req.user!.role === UserRole.BUYER && existing.buyerId !== req.user!.buyerProfileId) {
      throw new AppError('Not authorized', 403);
    }

    const updated = await prisma.buyerRequirement.update({
      where: { id: req.params.id },
      data: { status: req.body.status },
    });
    res.json({ requirement: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
