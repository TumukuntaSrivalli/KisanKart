import { Request, Response, NextFunction } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { verifyToken, JwtPayload, UserRole } from '../utils/jwt';
import { query, isDbReady } from '../config/db';
import { demoUsers } from '../data/demoStore';

export interface AuthRequest extends Request {
  user?: JwtPayload & {
    status: string;
    farmerProfileId?: string;
    buyerProfileId?: string;
    deliveryProfileId?: string;
  };
}

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (!isDbReady) {
      const demo = demoUsers.find((u) => u.id === decoded.userId);
      if (!demo) return res.status(401).json({ error: 'User account not found' });
      req.user = {
        userId: demo.id,
        email: demo.email,
        role: demo.role as UserRole,
        status: demo.status,
        farmerProfileId: demo.farmerProfile?.id,
        buyerProfileId: demo.buyerProfile?.id,
        deliveryProfileId: demo.deliveryProfile?.id,
      };
      return next();
    }

    const rows = await query<RowDataPacket[]>(
      `SELECT u.id, u.email, u.role, u.status,
              fp.id AS farmerProfileId,
              bp.id AS buyerProfileId,
              dp.id AS deliveryProfileId
       FROM Users u
       LEFT JOIN FarmerProfiles fp ON fp.userId = u.id
       LEFT JOIN BuyerProfiles bp ON bp.userId = u.id
       LEFT JOIN DeliveryProfiles dp ON dp.userId = u.id
       WHERE u.id = ? LIMIT 1`,
      [decoded.userId]
    );

    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: 'User account not found' });
    }

    if (user.status === 'SUSPENDED' || user.status === 'REJECTED') {
      return res.status(403).json({ error: `Account is ${String(user.status).toLowerCase()}. Please contact support.` });
    }

    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role as UserRole,
      status: user.status,
      farmerProfileId: user.farmerProfileId || undefined,
      buyerProfileId: user.buyerProfileId || undefined,
      deliveryProfileId: user.deliveryProfileId || undefined,
    };

    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function authorize(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to perform this action' });
    }
    next();
  };
}
