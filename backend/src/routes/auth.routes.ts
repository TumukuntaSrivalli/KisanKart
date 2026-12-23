import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { RowDataPacket } from 'mysql2/promise';
import { query, execute, withTransaction, parseJson, isDbReady } from '../config/db';
import { demoUsers } from '../data/demoStore';
import { signToken, UserRole } from '../utils/jwt';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

async function getUserWithProfile(userId: string) {
  const users = await query<RowDataPacket[]>(
    `SELECT id, email, fullName, phone, role, status, language, avatarUrl, createdAt FROM Users WHERE id = ? LIMIT 1`,
    [userId]
  );
  const user = users[0];
  if (!user) return null;

  const [farmers, buyers, deliveries] = await Promise.all([
    query<RowDataPacket[]>(`SELECT * FROM FarmerProfiles WHERE userId = ? LIMIT 1`, [userId]),
    query<RowDataPacket[]>(`SELECT * FROM BuyerProfiles WHERE userId = ? LIMIT 1`, [userId]),
    query<RowDataPacket[]>(`SELECT * FROM DeliveryProfiles WHERE userId = ? LIMIT 1`, [userId]),
  ]);

  const farmerProfile = farmers[0]
    ? { ...farmers[0], primaryCrops: parseJson<string[]>(farmers[0].primaryCrops, []) }
    : null;
  const deliveryProfile = deliveries[0]
    ? { ...deliveries[0], serviceAreas: parseJson<string[]>(deliveries[0].serviceAreas, []) }
    : null;

  return {
    ...user,
    farmerProfile,
    buyerProfile: buyers[0] || null,
    deliveryProfile,
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const {
      email,
      password,
      fullName,
      phone,
      role,
      language = 'en',
      farmName,
      district,
      state = 'Telangana',
      address,
      description = '',
      farmSizeAcres = 5,
      primaryCrops = ['Vegetables'],
      businessName,
      businessType = 'Retailer',
      gstNumber = null,
      city = 'Hyderabad',
      vehicleType = 'Mini Truck',
      vehicleNumber = 'TS 09 XX 0000',
    } = req.body;

    if (!email || !String(email).includes('@')) throw new AppError('Valid email is required', 400);
    if (!password || String(password).length < 6) throw new AppError('Password must be at least 6 characters', 400);
    if (!fullName || !phone || !['FARMER', 'BUYER', 'DELIVERY_MANAGER'].includes(role)) {
      throw new AppError('Valid fullName, phone, and role are required', 400);
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    if (!isDbReady) {
      if (demoUsers.some((u) => u.email === normalizedEmail)) {
        throw new AppError('An account with this email already exists', 409);
      }
      const userId = crypto.randomUUID();
      const newUser: any = {
        id: userId,
        email: normalizedEmail,
        fullName,
        phone,
        role,
        status: 'ACTIVE',
        language,
        farmerProfile: role === 'FARMER' ? { id: `farmer-${Date.now()}`, userId, farmName: farmName || `${fullName}'s Farm`, district: district || 'Rangareddy', state, address: address || 'Telangana', primaryCrops, verificationStatus: 'PENDING', ratingAvg: 5, ratingCount: 0, user: { id: userId, fullName, phone } } : null,
        buyerProfile: role === 'BUYER' ? { id: `buyer-${Date.now()}`, userId, businessName: businessName || `${fullName} Enterprises`, businessType, gstNumber, state, district: district || 'Hyderabad', city, address: address || 'Hyderabad', verificationStatus: 'VERIFIED' } : null,
        deliveryProfile: role === 'DELIVERY_MANAGER' ? { id: `del-${Date.now()}`, userId, vehicleType, vehicleNumber, serviceAreas: [district || 'Hyderabad'], isAvailable: true, activeCount: 0, completedCount: 0 } : null,
      };
      demoUsers.push(newUser);
      const token = signToken({ userId, email: normalizedEmail, role: role as UserRole });
      return res.status(201).json({ token, user: newUser });
    }

    const existing = await query<RowDataPacket[]>(`SELECT id FROM Users WHERE email = ? LIMIT 1`, [normalizedEmail]);
    if (existing.length > 0) {
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const userId = crypto.randomUUID();

    await withTransaction(async (conn) => {
      await conn.execute(
        `INSERT INTO Users (id, email, passwordHash, fullName, phone, role, language) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, normalizedEmail, passwordHash, fullName, phone, role, language]
      );

      if (role === 'FARMER') {
        await conn.execute(
          `INSERT INTO FarmerProfiles (id, userId, farmName, description, state, district, address, farmSizeAcres, primaryCrops, verificationStatus)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
          [
            crypto.randomUUID(),
            userId,
            farmName || `${fullName}'s Farm`,
            description,
            state,
            district || 'Rangareddy',
            address || 'Telangana, India',
            Number(farmSizeAcres) || 5,
            JSON.stringify(primaryCrops),
          ]
        );
      } else if (role === 'BUYER') {
        await conn.execute(
          `INSERT INTO BuyerProfiles (id, userId, businessName, businessType, gstNumber, description, state, district, city, address)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            crypto.randomUUID(),
            userId,
            businessName || `${fullName} Enterprises`,
            businessType,
            gstNumber,
            description,
            state,
            district || 'Hyderabad',
            city,
            address || 'Hyderabad, Telangana',
          ]
        );
      } else if (role === 'DELIVERY_MANAGER') {
        await conn.execute(
          `INSERT INTO DeliveryProfiles (id, userId, vehicleType, vehicleNumber, serviceAreas)
           VALUES (?, ?, ?, ?, ?)`,
          [
            crypto.randomUUID(),
            userId,
            vehicleType,
            vehicleNumber,
            JSON.stringify([district || 'Hyderabad', 'Rangareddy']),
          ]
        );
      }
    });

    const user = await getUserWithProfile(userId);
    const token = signToken({ userId, email: normalizedEmail, role: role as UserRole });
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw new AppError('Email and password are required', 400);

    if (!isDbReady) {
      const demo = demoUsers.find((u) => u.email === String(email).toLowerCase().trim());
      if (!demo || password !== 'Password@123') throw new AppError('Invalid email or password', 401);
      const token = signToken({ userId: demo.id, email: demo.email, role: demo.role });
      return res.json({ token, user: demo });
    }

    const rows = await query<RowDataPacket[]>(
      `SELECT id, email, passwordHash, role, status FROM Users WHERE email = ? LIMIT 1`,
      [String(email).toLowerCase().trim()]
    );
    const found = rows[0];
    if (!found) throw new AppError('Invalid email or password', 401);

    const valid = await bcrypt.compare(String(password), found.passwordHash);
    if (!valid) throw new AppError('Invalid email or password', 401);

    if (found.status === 'SUSPENDED' || found.status === 'REJECTED') {
      throw new AppError(`Your account is ${String(found.status).toLowerCase()}`, 403);
    }

    const user = await getUserWithProfile(found.id);
    const token = signToken({ userId: found.id, email: found.email, role: found.role as UserRole });
    res.json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      const demo = demoUsers.find((u) => u.id === req.user!.userId);
      if (!demo) throw new AppError('User not found', 404);
      return res.json({ user: demo });
    }
    const user = await getUserWithProfile(req.user!.userId);
    if (!user) throw new AppError('User not found', 404);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.patch('/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { fullName, phone, language } = req.body;
    if (!isDbReady) {
      const demo = demoUsers.find((u) => u.id === req.user!.userId);
      if (!demo) throw new AppError('User not found', 404);
      if (fullName) demo.fullName = fullName;
      if (phone) demo.phone = phone;
      if (language) demo.language = language;
      return res.json({ user: demo });
    }
    await execute(
      `UPDATE Users SET fullName = COALESCE(?, fullName), phone = COALESCE(?, phone), language = COALESCE(?, language) WHERE id = ?`,
      [fullName || null, phone || null, language || null, req.user!.userId]
    );
    const user = await getUserWithProfile(req.user!.userId);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

export default router;
