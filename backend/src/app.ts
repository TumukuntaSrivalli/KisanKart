import express from 'express';
import cors from 'cors';

import authRoutes from './routes/auth.routes';
import categoryRoutes from './routes/category.routes';
import farmerRoutes from './routes/farmer.routes';
import productRoutes from './routes/product.routes';
import offerRoutes from './routes/offer.routes';
import requirementRoutes from './routes/requirement.routes';
import cartRoutes from './routes/cart.routes';
import orderRoutes from './routes/order.routes';
import paymentRoutes from './routes/payment.routes';
import deliveryRoutes from './routes/delivery.routes';
import reviewRoutes from './routes/review.routes';
import adminRoutes from './routes/admin.routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();

const rawOrigin = process.env.CLIENT_URL || process.env.CORS_ORIGIN || 'http://localhost:5173';
const corsOrigin =
  rawOrigin === '*'
    ? true
    : rawOrigin.includes(',')
      ? rawOrigin.split(',').map((s) => s.trim())
      : rawOrigin;

app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'KisanKart (AgriConnect) MySQL API', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/farmers', farmerRoutes);
app.use('/api/products', productRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/requirements', requirementRoutes);
app.use('/api/marketplace', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/deliveries', deliveryRoutes);
app.use('/api/engagement', reviewRoutes);
app.use('/api/admin', adminRoutes);

app.use(errorHandler);

export default app;
