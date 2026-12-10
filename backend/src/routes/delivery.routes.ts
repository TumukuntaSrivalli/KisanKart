import { Router } from 'express';
import { DeliveryStatus, OrderStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { createNotification } from '../utils/notify';

const router = Router();

// Delivery Dashboard: All orders ready for delivery or with active deliveries
router.get('/', authenticate, authorize(UserRole.DELIVERY_MANAGER, UserRole.ADMIN), async (_req, res, next) => {
  try {
    const [deliveries, readyOrders, partners] = await Promise.all([
      prisma.delivery.findMany({
        include: {
          order: {
            include: {
              items: true,
              buyer: { include: { user: { select: { fullName: true, phone: true } } } },
              farmer: { include: { user: { select: { fullName: true, phone: true } } } },
            },
          },
          deliveryProfile: { include: { user: { select: { fullName: true, phone: true } } } },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.order.findMany({
        where: {
          delivery: null,
          status: { in: [OrderStatus.FARMER_ACCEPTED, OrderStatus.PREPARING_PRODUCTS, OrderStatus.READY_FOR_PICKUP] },
        },
        include: {
          items: true,
          buyer: { include: { user: { select: { fullName: true, phone: true } } } },
          farmer: { include: { user: { select: { fullName: true, phone: true } } } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.deliveryProfile.findMany({
        include: { user: { select: { id: true, fullName: true, phone: true } } },
      }),
    ]);

    res.json({ deliveries, readyOrders, partners });
  } catch (err) {
    next(err);
  }
});

// Assign delivery partner to an order
router.post('/assign/:orderId', authenticate, authorize(UserRole.DELIVERY_MANAGER, UserRole.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.orderId },
      include: { farmer: true, buyer: true },
    });
    if (!order) throw new AppError('Order not found', 404);

    const { deliveryProfileId, partnerName, partnerPhone, estimatedDate } = req.body;
    const delivery = await prisma.delivery.upsert({
      where: { orderId: order.id },
      update: {
        deliveryProfileId: deliveryProfileId || req.user!.deliveryProfileId || null,
        partnerName: partnerName || 'KisanKart Express Partner',
        partnerPhone: partnerPhone || '+91 98490 77889',
        estimatedDate: estimatedDate ? new Date(estimatedDate) : new Date(Date.now() + 86400000),
        status: DeliveryStatus.ASSIGNED,
      },
      create: {
        orderId: order.id,
        deliveryProfileId: deliveryProfileId || req.user!.deliveryProfileId || null,
        partnerName: partnerName || 'KisanKart Express Partner',
        partnerPhone: partnerPhone || '+91 98490 77889',
        pickupAddress: order.farmer.address,
        deliveryAddress: order.deliveryAddress,
        estimatedDate: estimatedDate ? new Date(estimatedDate) : new Date(Date.now() + 86400000),
        status: DeliveryStatus.ASSIGNED,
      },
    });

    await createNotification({
      userId: order.buyer.userId,
      title: 'Delivery Partner Assigned',
      message: `${delivery.partnerName} assigned for order ${order.orderNumber}.`,
      type: 'DELIVERY',
      link: '/buyer/orders',
    });

    res.status(201).json({ delivery });
  } catch (err) {
    next(err);
  }
});

// Update delivery status, ETA, proof of delivery, or issue report
router.patch('/:id', authenticate, authorize(UserRole.DELIVERY_MANAGER, UserRole.ADMIN), async (req, res, next) => {
  try {
    const { status, estimatedDate, proofOfDeliveryUrl, issueReport, note } = req.body;
    const existing = await prisma.delivery.findUnique({
      where: { id: req.params.id },
      include: { order: { include: { buyer: true } } },
    });
    if (!existing) throw new AppError('Delivery record not found', 404);

    const notes = Array.isArray(existing.trackingNotes) ? [...(existing.trackingNotes as any[])] : [];
    if (status || note || issueReport) {
      notes.push({
        status: status || existing.status,
        note: issueReport || note || 'Status updated',
        timestamp: new Date().toISOString(),
      });
    }

    const updated = await prisma.delivery.update({
      where: { id: existing.id },
      data: {
        ...(status && { status }),
        ...(estimatedDate && { estimatedDate: new Date(estimatedDate) }),
        ...(proofOfDeliveryUrl && { proofOfDeliveryUrl }),
        ...(issueReport !== undefined && { issueReport }),
        ...(status === 'DELIVERED' && { deliveredAt: new Date() }),
        trackingNotes: notes,
      },
    });

    // Sync corresponding order status
    const orderStatusMap: Partial<Record<DeliveryStatus, OrderStatus>> = {
      PICKED_UP: OrderStatus.PICKED_UP,
      OUT_FOR_DELIVERY: OrderStatus.OUT_FOR_DELIVERY,
      DELIVERED: OrderStatus.DELIVERED,
    };

    if (status && orderStatusMap[status as DeliveryStatus]) {
      const nextOrderStatus = orderStatusMap[status as DeliveryStatus]!;
      const timeline = Array.isArray(existing.order.statusTimeline)
        ? [...(existing.order.statusTimeline as any[])]
        : [];
      timeline.push({ status: nextOrderStatus, timestamp: new Date().toISOString(), note: note || `Delivery ${status}` });
      await prisma.order.update({
        where: { id: existing.orderId },
        data: { status: nextOrderStatus, statusTimeline: timeline },
      });
    }

    await createNotification({
      userId: existing.order.buyer.userId,
      title: `Delivery Update: ${existing.order.orderNumber}`,
      message: issueReport ? `Issue reported: ${issueReport}` : `Delivery is now ${(status || existing.status).replace(/_/g, ' ')}.`,
      type: 'DELIVERY',
      link: '/buyer/orders',
    });

    res.json({ delivery: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
