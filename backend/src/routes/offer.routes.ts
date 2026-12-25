import { Router } from 'express';
import crypto from 'crypto';
import { RowDataPacket } from 'mysql2/promise';
import { query, execute, withTransaction, isDbReady } from '../config/db';
import { demoOffers, demoProducts, demoFarmers, demoUsers, demoRequirements, demoOrders, demoInvoices } from '../data/demoStore';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { createNotification } from '../utils/notify';

const router = Router();

router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      let list = [...demoOffers];
      if (req.user!.role === 'FARMER') list = list.filter((o) => o.farmerId === req.user!.farmerProfileId);
      else if (req.user!.role === 'BUYER') list = list.filter((o) => o.buyerId === req.user!.buyerProfileId);
      return res.json({ offers: list });
    }
    let sql = `
      SELECT o.*, p.name AS productName, r.title AS requirementTitle,
             bp.businessName, fp.farmName
      FROM Offers o
      LEFT JOIN Products p ON p.id = o.productId
      LEFT JOIN BuyerRequirements r ON r.id = o.requirementId
      JOIN BuyerProfiles bp ON bp.id = o.buyerId
      JOIN FarmerProfiles fp ON fp.id = o.farmerId
      WHERE 1=1`;
    const params: unknown[] = [];

    if (req.user!.role === 'FARMER') {
      sql += ` AND o.farmerId = ?`;
      params.push(req.user!.farmerProfileId!);
    } else if (req.user!.role === 'BUYER') {
      sql += ` AND o.buyerId = ?`;
      params.push(req.user!.buyerProfileId!);
    }
    sql += ` ORDER BY o.updatedAt DESC`;

    const offers = await query<RowDataPacket[]>(sql, params);
    const offerIds = offers.map((o) => o.id);
    let historyRows: RowDataPacket[] = [];
    if (offerIds.length > 0) {
      const placeholders = offerIds.map(() => '?').join(',');
      historyRows = await query<RowDataPacket[]>(
        `SELECT nh.*, u.fullName FROM NegotiationHistory nh JOIN Users u ON u.id = nh.actorUserId WHERE nh.offerId IN (${placeholders}) ORDER BY nh.createdAt ASC`,
        offerIds
      );
    }

    const histMap = new Map<string, RowDataPacket[]>();
    for (const h of historyRows) {
      const list = histMap.get(h.offerId) || [];
      list.push({ ...h, actor: { fullName: h.fullName, role: h.actorRole } });
      histMap.set(h.offerId, list);
    }

    res.json({
      offers: offers.map((o) => ({
        ...o,
        product: o.productId ? { id: o.productId, name: o.productName } : undefined,
        requirement: o.requirementId ? { id: o.requirementId, title: o.requirementTitle } : undefined,
        buyer: { id: o.buyerId, businessName: o.businessName },
        farmer: { id: o.farmerId, farmName: o.farmName },
        history: histMap.get(o.id) || [],
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('BUYER', 'FARMER'), async (req: AuthRequest, res, next) => {
  try {
    const { productId, requirementId, proposedPrice, quantity, unit = 'KG', message = '' } = req.body;
    const price = Number(proposedPrice);
    const qty = Number(quantity);
    if (!price || price <= 0 || !qty || qty <= 0) throw new AppError('Valid proposedPrice and quantity are required', 400);

    let buyerId = req.user!.buyerProfileId;
    let farmerId = req.user!.farmerProfileId;
    let notifyUserId: string | undefined;

    if (!isDbReady) {
      const offerId = crypto.randomUUID();
      const product = productId ? demoProducts.find((p) => p.id === productId) : null;
      const reqItem = requirementId ? demoRequirements.find((r) => r.id === requirementId) : null;
      const newOffer = {
        id: offerId,
        productId: productId || null,
        requirementId: requirementId || null,
        buyerId: buyerId || reqItem?.buyerId || 'buyer-1',
        farmerId: farmerId || product?.farmerId || 'farmer-1',
        initiatedBy: req.user!.role,
        proposedPrice: price,
        currentPrice: price,
        quantity: qty,
        unit,
        status: 'PENDING',
        message,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        product: product ? { id: product.id, name: product.name } : undefined,
        requirement: reqItem ? { id: reqItem.id, title: reqItem.title } : undefined,
        buyer: { id: buyerId || 'buyer-1', businessName: 'FreshMart Supermarkets Pvt Ltd' },
        farmer: { id: farmerId || product?.farmerId || 'farmer-1', farmName: product?.farmer?.farmName || 'Sri Sai Ram Organic Farms' },
        history: [{ id: crypto.randomUUID(), actorRole: req.user!.role, action: 'INITIAL_OFFER', price, quantity: qty, note: message, createdAt: new Date().toISOString() }],
      };
      demoOffers.unshift(newOffer);
      return res.status(201).json({ offer: newOffer });
    }

    if (req.user!.role === 'BUYER') {
      if (!productId) throw new AppError('productId is required', 400);
      const rows = await query<RowDataPacket[]>(
        `SELECT p.farmerId, fp.userId FROM Products p JOIN FarmerProfiles fp ON fp.id = p.farmerId WHERE p.id = ? LIMIT 1`,
        [productId]
      );
      if (!rows[0]) throw new AppError('Product not found', 404);
      farmerId = rows[0].farmerId;
      notifyUserId = rows[0].userId;
    } else {
      if (!requirementId) throw new AppError('requirementId is required', 400);
      const rows = await query<RowDataPacket[]>(
        `SELECT r.buyerId, bp.userId FROM BuyerRequirements r JOIN BuyerProfiles bp ON bp.id = r.buyerId WHERE r.id = ? LIMIT 1`,
        [requirementId]
      );
      if (!rows[0]) throw new AppError('Requirement not found', 404);
      buyerId = rows[0].buyerId;
      notifyUserId = rows[0].userId;
    }

    const offerId = crypto.randomUUID();
    await withTransaction(async (conn) => {
      await conn.execute(
        `INSERT INTO Offers (id, productId, requirementId, buyerId, farmerId, initiatedBy, proposedPrice, currentPrice, quantity, unit, status, message)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
        [offerId, productId || null, requirementId || null, buyerId, farmerId, req.user!.role, price, price, qty, unit, message]
      );
      await conn.execute(
        `INSERT INTO NegotiationHistory (id, offerId, actorUserId, actorRole, action, price, quantity, note)
         VALUES (?, ?, ?, ?, 'INITIAL_OFFER', ?, ?, ?)`,
        [crypto.randomUUID(), offerId, req.user!.userId, req.user!.role, price, qty, message]
      );
    });

    if (notifyUserId) {
      await createNotification({
        userId: notifyUserId,
        title: 'New Price Offer Received',
        message: `New offer of ₹${price}/${unit} for ${qty} ${unit}.`,
        type: 'OFFER',
        link: req.user!.role === 'BUYER' ? '/farmer/negotiations' : '/buyer/offers',
      });
    }

    res.status(201).json({ offer: { id: offerId, status: 'PENDING', currentPrice: price } });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/respond', authenticate, authorize('BUYER', 'FARMER'), async (req: AuthRequest, res, next) => {
  try {
    const { action, price, quantity, note = '' } = req.body;
    if (!isDbReady) {
      const offer = demoOffers.find((o) => o.id === req.params.id);
      if (!offer) throw new AppError('Offer not found', 404);
      if (
        (req.user!.role === 'FARMER' && offer.farmerId !== req.user!.farmerProfileId) ||
        (req.user!.role === 'BUYER' && offer.buyerId !== req.user!.buyerProfileId)
      ) {
        throw new AppError('Not authorized for this negotiation', 403);
      }
      if (['ACCEPTED', 'REJECTED', 'CONVERTED_TO_ORDER'].includes(offer.status)) {
        throw new AppError(`Offer is already ${String(offer.status).toLowerCase()}`, 400);
      }
      if (action === 'COUNTER') {
        if (!price || Number(price) <= 0) throw new AppError('Valid counter price is required', 400);
        offer.status = 'COUNTERED';
        offer.currentPrice = Number(price);
        if (quantity) offer.quantity = Number(quantity);
      } else if (action === 'ACCEPT') {
        offer.status = 'ACCEPTED';
      } else if (action === 'REJECT') {
        offer.status = 'REJECTED';
      } else {
        throw new AppError('Invalid action', 400);
      }
      offer.history.push({ id: crypto.randomUUID(), actorRole: req.user!.role, action: action === 'COUNTER' ? 'COUNTER_OFFER' : action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED', price: offer.currentPrice, quantity: offer.quantity, note, createdAt: new Date().toISOString() });
      return res.json({ offer });
    }
    const rows = await query<RowDataPacket[]>(
      `SELECT o.*, bp.userId AS buyerUserId, fp.userId AS farmerUserId
       FROM Offers o
       JOIN BuyerProfiles bp ON bp.id = o.buyerId
       JOIN FarmerProfiles fp ON fp.id = o.farmerId
       WHERE o.id = ? LIMIT 1`,
      [req.params.id]
    );
    const offer = rows[0];
    if (!offer) throw new AppError('Offer not found', 404);

    if (
      (req.user!.role === 'FARMER' && offer.farmerId !== req.user!.farmerProfileId) ||
      (req.user!.role === 'BUYER' && offer.buyerId !== req.user!.buyerProfileId)
    ) {
      throw new AppError('Not authorized for this negotiation', 403);
    }

    if (['ACCEPTED', 'REJECTED', 'CONVERTED_TO_ORDER'].includes(offer.status)) {
      throw new AppError(`Offer is already ${String(offer.status).toLowerCase()}`, 400);
    }

    let nextStatus = offer.status;
    let nextPrice = Number(offer.currentPrice);
    let nextQty = Number(offer.quantity);
    let historyAction = 'COUNTER_OFFER';

    if (action === 'COUNTER') {
      if (!price || Number(price) <= 0) throw new AppError('Valid counter price is required', 400);
      nextStatus = 'COUNTERED';
      nextPrice = Number(price);
      nextQty = quantity ? Number(quantity) : nextQty;
    } else if (action === 'ACCEPT') {
      nextStatus = 'ACCEPTED';
      historyAction = 'ACCEPTED';
    } else if (action === 'REJECT') {
      nextStatus = 'REJECTED';
      historyAction = 'REJECTED';
    } else {
      throw new AppError('Invalid action', 400);
    }

    await withTransaction(async (conn) => {
      await conn.execute(
        `UPDATE Offers SET status = ?, currentPrice = ?, quantity = ? WHERE id = ?`,
        [nextStatus, nextPrice, nextQty, offer.id]
      );
      await conn.execute(
        `INSERT INTO NegotiationHistory (id, offerId, actorUserId, actorRole, action, price, quantity, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), offer.id, req.user!.userId, req.user!.role, historyAction, nextPrice, nextQty, note]
      );
    });

    const recipientUserId = req.user!.role === 'FARMER' ? offer.buyerUserId : offer.farmerUserId;
    await createNotification({
      userId: recipientUserId,
      title: `Offer ${historyAction.replace('_', ' ')}`,
      message: `Price updated to ₹${nextPrice}/${offer.unit} for ${nextQty} ${offer.unit}.`,
      type: 'OFFER',
      link: req.user!.role === 'FARMER' ? '/buyer/offers' : '/farmer/negotiations',
    });

    res.json({ offer: { id: offer.id, status: nextStatus, currentPrice: nextPrice } });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/convert-to-order', authenticate, authorize('BUYER'), async (req: AuthRequest, res, next) => {
  try {
    if (!isDbReady) {
      const offer = demoOffers.find((o) => o.id === req.params.id);
      if (!offer) throw new AppError('Offer not found', 404);
      if (offer.buyerId !== req.user!.buyerProfileId) throw new AppError('Not authorized', 403);
      if (offer.status !== 'ACCEPTED') throw new AppError('Only accepted offers can be converted to orders', 400);
      const subtotal = Number(offer.currentPrice) * Number(offer.quantity);
      const totalAmount = subtotal + 350 + Math.round(subtotal * 0.02);
      const orderNumber = `KK-ORD-${Date.now().toString().slice(-6)}`;
      const ord = {
        id: crypto.randomUUID(),
        orderNumber,
        buyerId: offer.buyerId,
        farmerId: offer.farmerId,
        status: 'ORDER_PLACED',
        subtotal,
        deliveryFee: 350,
        platformFee: Math.round(subtotal * 0.02),
        totalAmount,
        deliveryAddress: 'Hyderabad, Telangana',
        deliveryDistrict: 'Hyderabad',
        createdAt: new Date().toISOString(),
        statusTimeline: [{ status: 'ORDER_PLACED', timestamp: new Date().toISOString(), note: 'Converted from negotiated offer' }],
        buyer: offer.buyer,
        farmer: offer.farmer,
        payment: { status: 'PENDING', method: 'UPI', transactionId: `TXN-KK-${Date.now()}` },
        items: [{ id: crypto.randomUUID(), productId: offer.productId, productName: offer.product?.name || 'Produce', quantity: offer.quantity, unit: offer.unit, unitPrice: offer.currentPrice, totalPrice: subtotal }],
      };
      demoOrders.unshift(ord);
      offer.status = 'CONVERTED_TO_ORDER';
      demoInvoices.unshift({
        id: crypto.randomUUID(),
        orderId: ord.id,
        invoiceNumber: `INV-KK-${Date.now().toString().slice(-6)}`,
        issuedAt: new Date().toISOString(),
        subtotal,
        deliveryFee: 350,
        taxAmount: 0,
        totalAmount,
        buyerName: offer.buyer?.businessName || 'Buyer',
        buyerAddress: 'Hyderabad, Telangana',
        farmerName: offer.farmer?.farmName || 'Farmer',
        farmerAddress: 'Telangana',
        lineItems: [{ name: offer.product?.name || 'Produce', quantity: offer.quantity, unit: offer.unit, unitPrice: offer.currentPrice, totalPrice: subtotal }],
        order: { orderNumber, status: 'ORDER_PLACED' },
      });
      return res.status(201).json({ order: ord });
    }
    const rows = await query<RowDataPacket[]>(
      `SELECT o.*, p.name AS productName, p.availableQty,
              bp.businessName, bp.address AS buyerAddress, bp.district AS buyerDistrict,
              fp.farmName, fp.address AS farmerAddress, fp.userId AS farmerUserId
       FROM Offers o
       LEFT JOIN Products p ON p.id = o.productId
       JOIN BuyerProfiles bp ON bp.id = o.buyerId
       JOIN FarmerProfiles fp ON fp.id = o.farmerId
       WHERE o.id = ? LIMIT 1`,
      [req.params.id]
    );
    const offer = rows[0];
    if (!offer) throw new AppError('Offer not found', 404);
    if (offer.buyerId !== req.user!.buyerProfileId) throw new AppError('Not authorized', 403);
    if (offer.status !== 'ACCEPTED') throw new AppError('Only accepted offers can be converted to orders', 400);
    if (!offer.productId) throw new AppError('Offer must be linked to a product', 400);

    const subtotal = Number(offer.currentPrice) * Number(offer.quantity);
    const deliveryFee = 350;
    const platformFee = Math.round(subtotal * 0.02);
    const totalAmount = subtotal + deliveryFee + platformFee;
    const orderId = crypto.randomUUID();
    const orderNumber = `KK-ORD-${Date.now().toString().slice(-6)}`;
    const timeline = [{ status: 'ORDER_PLACED', timestamp: new Date().toISOString(), note: 'Order created from accepted negotiation' }];
    const lineItems = [{ name: offer.productName, quantity: Number(offer.quantity), unit: offer.unit, unitPrice: Number(offer.currentPrice), totalPrice: subtotal }];

    await withTransaction(async (conn) => {
      await conn.execute(
        `INSERT INTO Orders (id, orderNumber, buyerId, farmerId, status, subtotal, deliveryFee, platformFee, totalAmount, deliveryAddress, deliveryDistrict, notes, statusTimeline)
         VALUES (?, ?, ?, ?, 'ORDER_PLACED', ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId, orderNumber, offer.buyerId, offer.farmerId, subtotal, deliveryFee, platformFee, totalAmount,
          req.body.deliveryAddress || offer.buyerAddress,
          req.body.deliveryDistrict || offer.buyerDistrict,
          `Created from negotiated offer #${String(offer.id).slice(0, 8)}`,
          JSON.stringify(timeline),
        ]
      );
      await conn.execute(
        `INSERT INTO OrderItems (id, orderId, productId, productName, quantity, unit, unitPrice, totalPrice)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), orderId, offer.productId, offer.productName, Number(offer.quantity), offer.unit, Number(offer.currentPrice), subtotal]
      );
      await conn.execute(
        `INSERT INTO Payments (id, orderId, amount, method, status, transactionId) VALUES (?, ?, ?, ?, 'PENDING', ?)`,
        [crypto.randomUUID(), orderId, totalAmount, req.body.paymentMethod || 'UPI', `TXN-KK-${Date.now()}`]
      );
      await conn.execute(
        `INSERT INTO Invoices (id, orderId, invoiceNumber, subtotal, deliveryFee, taxAmount, totalAmount, buyerName, buyerAddress, farmerName, farmerAddress, lineItems)
         VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), orderId, `INV-KK-${Date.now().toString().slice(-6)}`, subtotal, deliveryFee, totalAmount, offer.businessName, offer.buyerAddress, offer.farmName, offer.farmerAddress, JSON.stringify(lineItems)]
      );
      await conn.execute(`UPDATE Offers SET status = 'CONVERTED_TO_ORDER' WHERE id = ?`, [offer.id]);
      await conn.execute(`UPDATE Products SET availableQty = GREATEST(0, availableQty - ?) WHERE id = ?`, [Number(offer.quantity), offer.productId]);
    });

    await createNotification({
      userId: offer.farmerUserId,
      title: 'Negotiated Order Placed',
      message: `Order ${orderNumber} placed at agreed price ₹${offer.currentPrice}/${offer.unit}.`,
      type: 'ORDER',
      link: '/farmer/orders',
    });

    res.status(201).json({ order: { id: orderId, orderNumber, totalAmount } });
  } catch (err) {
    next(err);
  }
});

export default router;
