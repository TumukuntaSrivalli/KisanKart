import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { UserRole, VerificationStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { signToken } from '../utils/jwt';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(2),
  phone: z.string().min(8),
  role: z.enum(['FARMER', 'BUYER', 'DELIVERY_MANAGER']),
  language: z.enum(['en', 'te', 'hi']).optional(),
  // Farmer fields
  farmName: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  address: z.string().optional(),
  description: z.string().optional(),
  farmSizeAcres: z.number().optional(),
  primaryCrops: z.array(z.string()).optional(),
  // Buyer fields
  businessName: z.string().optional(),
  businessType: z.string().optional(),
  gstNumber: z.string().optional(),
  city: z.string().optional(),
  // Delivery fields
  vehicleType: z.string().optional(),
  vehicleNumber: z.string().optional(),
});

router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
    if (existing) {
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        passwordHash,
        fullName: data.fullName,
        phone: data.phone,
        role: data.role as UserRole,
        language: data.language || 'en',
        ...(data.role === 'FARMER' && {
          farmerProfile: {
            create: {
              farmName: data.farmName || `${data.fullName}'s Farm`,
              description: data.description || '',
              state: data.state || 'Telangana',
              district: data.district || 'Rangareddy',
              address: data.address || 'Telangana, India',
              farmSizeAcres: data.farmSizeAcres || 5,
              primaryCrops: data.primaryCrops || ['Vegetables'],
              verificationStatus: VerificationStatus.PENDING,
            },
          },
        }),
        ...(data.role === 'BUYER' && {
          buyerProfile: {
            create: {
              businessName: data.businessName || `${data.fullName} Enterprises`,
              businessType: data.businessType || 'Retailer',
              gstNumber: data.gstNumber,
              description: data.description || '',
              state: data.state || 'Telangana',
              district: data.district || 'Hyderabad',
              city: data.city || 'Hyderabad',
              address: data.address || 'Hyderabad, Telangana',
              verificationStatus: VerificationStatus.VERIFIED,
            },
          },
        }),
        ...(data.role === 'DELIVERY_MANAGER' && {
          deliveryProfile: {
            create: {
              vehicleType: data.vehicleType || 'Mini Truck',
              vehicleNumber: data.vehicleNumber || 'TS 09 XX 0000',
              serviceAreas: [data.district || 'Hyderabad', 'Rangareddy'],
            },
          },
        }),
      },
      include: {
        farmerProfile: true,
        buyerProfile: true,
        deliveryProfile: true,
      },
    });

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    const { passwordHash: _pw, ...safeUser } = user;
    res.status(201).json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        farmerProfile: true,
        buyerProfile: true,
        deliveryProfile: true,
      },
    });

    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password', 401);
    }

    if (user.status === 'SUSPENDED' || user.status === 'REJECTED') {
      throw new AppError(`Your account is ${user.status.toLowerCase()}`, 403);
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    const { passwordHash: _pw, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: {
        farmerProfile: true,
        buyerProfile: true,
        deliveryProfile: true,
      },
    });
    if (!user) throw new AppError('User not found', 404);
    const { passwordHash: _pw, ...safeUser } = user;
    res.json({ user: safeUser });
  } catch (err) {
    next(err);
  }
});

router.patch('/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { fullName, phone, language, farmerProfile, buyerProfile } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: {
        ...(fullName && { fullName }),
        ...(phone && { phone }),
        ...(language && { language }),
      },
    });

    if (farmerProfile && req.user!.farmerProfileId) {
      await prisma.farmerProfile.update({
        where: { id: req.user!.farmerProfileId },
        data: {
          farmName: farmerProfile.farmName,
          description: farmerProfile.description,
          district: farmerProfile.district,
          mandal: farmerProfile.mandal,
          village: farmerProfile.village,
          address: farmerProfile.address,
          pincode: farmerProfile.pincode,
          farmSizeAcres: farmerProfile.farmSizeAcres ? Number(farmerProfile.farmSizeAcres) : undefined,
          primaryCrops: farmerProfile.primaryCrops,
          upiId: farmerProfile.upiId,
          verificationDocUrl: farmerProfile.verificationDocUrl,
        },
      });
    }

    if (buyerProfile && req.user!.buyerProfileId) {
      await prisma.buyerProfile.update({
        where: { id: req.user!.buyerProfileId },
        data: {
          businessName: buyerProfile.businessName,
          businessType: buyerProfile.businessType,
          gstNumber: buyerProfile.gstNumber,
          description: buyerProfile.description,
          district: buyerProfile.district,
          city: buyerProfile.city,
          address: buyerProfile.address,
          pincode: buyerProfile.pincode,
        },
      });
    }

    const updated = await prisma.user.findUnique({
      where: { id: user.id },
      include: { farmerProfile: true, buyerProfile: true, deliveryProfile: true },
    });
    const { passwordHash: _pw, ...safeUser } = updated!;
    res.json({ user: safeUser });
  } catch (err) {
    next(err);
  }
});

export default router;
