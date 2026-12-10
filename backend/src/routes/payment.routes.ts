import { Router } from 'express';
import { PaymentStatus, OrderStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// List payments for buyer/farmer/admin
router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const where: Record<string, unknown> = {};
    if (req.user!.role === UserRole.BUYER) {
      where.order = { buyerId: req.user!.buyerProfileId };
    } else if (req.user!.role === UserRole.FARMER) {
      where.order = { farmerId: req.user!.farmerProfileId };
    }

    const payments = await prisma.payment.findMany({
      where,
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            createdAt: true,
            buyer: { select: { businessName: true } },
            farmer: { select: { farmName: true } },
            invoice: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

// Mock Pay / Complete Payment
router.post('/:orderId/pay', authenticate, authorize(UserRole.BUYER, UserRole.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const { method = 'UPI', simulateFail = false } = req.body;
    const payment = await prisma.payment.findUnique({
      where: { orderId: req.params.orderId },
      include: { order: true },
    });
    if (!payment) throw new AppError('Payment record not found', 404);

    if (simulateFail) {
      const failed = await prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.FAILED, method },
      });
      return res.status(402).json({ error: 'Payment simulation failed', payment: failed });
    }

    const updated = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.COMPLETED,
        method,
        paidAt: new Date(),
        transactionId: `TXN-KK-${Date.now()}`,
      },
    });

    if (payment.order.status === OrderStatus.DELIVERED) {
      const timeline = Array.isArray(payment.order.statusTimeline) ? [...(payment.order.statusTimeline as any[])] : [];
      timeline.push({ status: 'PAYMENT_COMPLETED', timestamp: new Date().toISOString(), note: `Paid via ${method}` });
      await prisma.order.update({
        where: { id: payment.orderId },
        data: { status: OrderStatus.PAYMENT_COMPLETED, statusTimeline: timeline },
      });
    }

    res.json({ payment: updated });
  } catch (err) {
    next(err);
  }
});

// List Invoices
router.get('/invoices', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const where: Record<string, unknown> = {};
    if (req.user!.role === UserRole.BUYER) {
      where.order = { buyerId: req.user!.buyerProfileId };
    } else if (req.user!.role === UserRole.FARMER) {
      where.order = { farmerId: req.user!.farmerProfileId };
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: { order: { select: { orderNumber: true, status: true, payment: true } } },
      orderBy: { issuedAt: 'desc' },
    });
    res.json({ invoices });
  } catch (err) {
    next(err);
  }
});

export default router;
