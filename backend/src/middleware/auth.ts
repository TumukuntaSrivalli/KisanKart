import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { verifyToken, JwtPayload } from '../utils/jwt';
import { prisma } from '../config/prisma';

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

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        farmerProfile: { select: { id: true } },
        buyerProfile: { select: { id: true } },
        deliveryProfile: { select: { id: true } },
      },
    });

    if (!user) {
      return res.status(401).json({ error: 'User account not found' });
    }

    if (user.status === 'SUSPENDED' || user.status === 'REJECTED') {
      return res.status(403).json({ error: `Account is ${user.status.toLowerCase()}. Please contact support.` });
    }

    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      farmerProfileId: user.farmerProfile?.id,
      buyerProfileId: user.buyerProfile?.id,
      deliveryProfileId: user.deliveryProfile?.id,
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
