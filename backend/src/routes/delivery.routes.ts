import { Router } from 'express';
import crypto from 'crypto';
import { RowDataPacket } from 'mysql2/promise';
import { query, execute, parseJson } from '../config/db';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { createNotification } from '../utils/notify';

const router = Router();

router.get('/', authenticate, authorize('DELIVERY_MANAGER', 'ADMIN'), async (_req, res, next) => {
  try {
    const [deliveries, readyOrders, partners] = await Promise.all([
      query<RowDataPacket[]>(
        `SELECT d.*, o.orderNumber, o.deliveryDistrict, bp.businessName, fp.farmName
         FROM Deliveries d
         JOIN Orders o ON o.id = d.orderId
         JOIN BuyerProfiles bp ON bp.id = o.buyerId
         JOIN FarmerProfiles fp ON fp.id = o.farmerId
         ORDER BY d.updatedAt DESC`
      ),
      query<RowDataPacket[]>(
        `SELECT o.*, fp.farmName, fp.district AS farmerDistrict, bp.businessName
         FROM Orders o
         LEFT JOIN Deliveries d ON d.orderId = o.id
         JOIN FarmerProfiles fp ON fp.id = o.farmerId
         JOIN BuyerProfiles bp ON bp.id = o.buyerId
         WHERE d.id IS NULL AND o.status IN ('FARMER_ACCEPTED', 'PREPARING_PRODUCTS', 'READY_FOR_PICKUP')
         ORDER BY o.createdAt DESC`
      ),
      query<RowDataPacket[]>(
        `SELECT dp.*, u.fullName, u.phone FROM DeliveryProfiles dp JOIN Users u ON u.id = dp.userId`
      ),
    ]);

    res.json({
      deliveries: deliveries.map((d) => ({
        ...d,
        trackingNotes: parseJson(d.trackingNotes, []),
        order: { orderNumber: d.orderNumber, deliveryDistrict: d.deliveryDistrict, buyer: { businessName: d.businessName }, farmer: { farmName: d.farmName } },
      })),
      readyOrders: readyOrders.map((o) => ({
        ...o,
        farmer: { farmName: o.farmName, district: o.farmerDistrict },
        buyer: { businessName: o.businessName },
      })),
      partners,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/assign/:orderId', authenticate, authorize('DELIVERY_MANAGER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const rows = await query<RowDataPacket[]>(
      `SELECT o.*, fp.address AS farmerAddress, bp.userId AS buyerUserId
       FROM Orders o
       JOIN FarmerProfiles fp ON fp.id = o.farmerId
       JOIN BuyerProfiles bp ON bp.id = o.buyerId
       WHERE o.id = ? LIMIT 1`,
      [req.params.orderId]
    );
    const order = rows[0];
    if (!order) throw new AppError('Order not found', 404);

    const { deliveryProfileId, partnerName = 'KisanKart Express Partner', partnerPhone = '+91 98490 77889', estimatedDate } = req.body;
    const est = estimatedDate ? new Date(estimatedDate) : new Date(Date.now() + 86400000);

    await execute(
      `INSERT INTO Deliveries (id, orderId, deliveryProfileId, partnerName, partnerPhone, pickupAddress, deliveryAddress, estimatedDate, status, trackingNotes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ASSIGNED', '[]')
       ON DUPLICATE KEY UPDATE partnerName = VALUES(partnerName), partnerPhone = VALUES(partnerPhone), estimatedDate = VALUES(estimatedDate), status = 'ASSIGNED'`,
      [crypto.randomUUID(), order.id, deliveryProfileId || req.user!.deliveryProfileId || null, partnerName, partnerPhone, order.farmerAddress, order.deliveryAddress, est]
    );

    await createNotification({
      userId: order.buyerUserId,
      title: 'Delivery Partner Assigned',
      message: `${partnerName} assigned for order ${order.orderNumber}.`,
      type: 'DELIVERY',
      link: '/buyer/orders',
    });

    res.status(201).json({ message: 'Delivery assigned' });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, authorize('DELIVERY_MANAGER', 'ADMIN'), async (req, res, next) => {
  try {
    const { status, estimatedDate, proofOfDeliveryUrl, issueReport, note } = req.body;
    const rows = await query<RowDataPacket[]>(
      `SELECT d.*, o.orderNumber, o.statusTimeline, bp.userId AS buyerUserId
       FROM Deliveries d
       JOIN Orders o ON o.id = d.orderId
       JOIN BuyerProfiles bp ON bp.id = o.buyerId
       WHERE d.id = ? LIMIT 1`,
      [req.params.id]
    );
    const existing = rows[0];
    if (!existing) throw new AppError('Delivery record not found', 404);

    const notes = parseJson<Array<Record<string, unknown>>>(existing.trackingNotes, []);
    if (status || note || issueReport) {
      notes.push({ status: status || existing.status, note: issueReport || note || 'Status updated', timestamp: new Date().toISOString() });
    }

    await execute(
      `UPDATE Deliveries SET
         status = COALESCE(?, status),
         estimatedDate = COALESCE(?, estimatedDate),
         proofOfDeliveryUrl = COALESCE(?, proofOfDeliveryUrl),
         issueReport = COALESCE(?, issueReport),
         deliveredAt = COALESCE(?, deliveredAt),
         trackingNotes = ?
       WHERE id = ?`,
      [
        status || null,
        estimatedDate ? new Date(estimatedDate) : null,
        proofOfDeliveryUrl || null,
        issueReport !== undefined ? issueReport : null,
        status === 'DELIVERED' ? new Date() : null,
        JSON.stringify(notes),
        existing.id,
      ]
    );

    const orderStatusMap: Record<string, string> = {
      PICKED_UP: 'PICKED_UP',
      OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
      DELIVERED: 'DELIVERED',
    };
    if (status && orderStatusMap[status]) {
      const nextOrderStatus = orderStatusMap[status];
      const timeline = parseJson<Array<Record<string, unknown>>>(existing.statusTimeline, []);
      timeline.push({ status: nextOrderStatus, timestamp: new Date().toISOString(), note: note || `Delivery ${status}` });
      await execute(`UPDATE Orders SET status = ?, statusTimeline = ? WHERE id = ?`, [nextOrderStatus, JSON.stringify(timeline), existing.orderId]);
    }

    await createNotification({
      userId: existing.buyerUserId,
      title: `Delivery Update: ${existing.orderNumber}`,
      message: issueReport ? `Issue reported: ${issueReport}` : `Delivery is now ${String(status || existing.status).replace(/_/g, ' ')}.`,
      type: 'DELIVERY',
      link: '/buyer/orders',
    });

    res.json({ message: 'Delivery updated' });
  } catch (err) {
    next(err);
  }
});

export default router;
