import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import authRoutes from './routes/auth.routes';
import categoriesRoutes from './routes/categories.routes';
import brandsRoutes from './routes/brands.routes';
import productsRoutes from './routes/products.routes';
import lookbooksRoutes from './routes/lookbooks.routes';
import ordersRoutes from './routes/orders.routes';
import webhooksRoutes from './routes/webhooks.routes';
import usersRoutes from './routes/users.routes';

const app = express();

app.set('trust proxy', 1);

app.disable('x-powered-by');

app.use(helmet());

app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));

const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'Muitas tentativas. Tente novamente em 1 minuto.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/admin/reset-password', authLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    store: 'Edclaudia Ribeiro',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/brands', brandsRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/lookbooks', lookbooksRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/webhooks', webhooksRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`Edclaudia Ribeiro API rodando em http://localhost:${env.port}`);
});
