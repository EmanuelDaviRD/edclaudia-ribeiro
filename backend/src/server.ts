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

// Desabilita ETag para evitar respostas 304 (Not Modified) em dados dinâmicos.
app.set('etag', false);

app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        connectSrc: ["'self'", env.frontendUrl || ''],
        imgSrc: ["'self'", 'data:', 'https:'],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
      },
    },
    hsts: {
      maxAge: 31536000, // 1 ano
      includeSubDomains: true,
      preload: true,
    },
  })
);

app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);
// express.json() com verify captura o raw body durante o parsing, de modo que
// req.body é populado normalmente (consertando POST/PUT/PATCH com corpo JSON)
// e rawBody permanece disponível para validação HMAC do webhook do Mercado Pago.
app.use(
  express.json({
    limit: '5mb',
    verify: (_req, _res, buf) => {
      (_req as { rawBody?: string }).rawBody = buf.toString('utf8');
    },
  })
);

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

const webhookLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  message: { error: 'Muitas requisições ao webhook. Tente novamente em 1 minuto.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/webhooks', webhookLimiter);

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

// Fail-fast: garante que variáveis críticas de ambiente estejam presentes
// antes de subir o servidor, evitando que a autenticação falhe silenciosamente em runtime.
const requiredEnv = ['jwtSecret', 'databaseUrl'];
const requiredInProduction = ['mpWebhookSecret', 'adminRecoveryCode', 'backendUrl'];
const isProduction = env.nodeEnv === 'production';

const missing = [
  ...requiredEnv.filter((key) => !env[key as keyof typeof env]),
  ...(isProduction ? requiredInProduction.filter((key) => !env[key as keyof typeof env]) : []),
];
if (missing.length > 0) {
  throw new Error(
    `Variáveis de ambiente obrigatórias não definidas: ${missing.join(', ')}. Verifique o arquivo .env.`
  );
}

app.listen(env.port, () => {
  console.log(`Edclaudia Ribeiro API rodando em http://localhost:${env.port}`);
});
