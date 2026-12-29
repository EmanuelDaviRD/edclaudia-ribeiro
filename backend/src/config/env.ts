import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 3333),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  mpAccessToken: process.env.MP_ACCESS_TOKEN || '',
  mpWebhookSecret: process.env.MP_WEBHOOK_SECRET || '',
  adminRecoveryCode: process.env.ADMIN_RECOVERY_CODE || '',
  backendUrl: process.env.BACKEND_URL || '',
  freeShippingThreshold: Number(process.env.FREE_SHIPPING_THRESHOLD || 299),
  defaultShippingCost: Number(process.env.DEFAULT_SHIPPING_COST || 24.9),
};
