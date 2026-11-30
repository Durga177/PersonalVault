import dotenv from 'dotenv';
dotenv.config();

const num = (v, d) => (v === undefined || v === '' ? d : Number(v));

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: num(process.env.PORT, 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/personalvault',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresDays: num(process.env.JWT_EXPIRES_DAYS, 7),
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: num(process.env.SMTP_PORT, 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'PersonalVault <no-reply@example.com>',
  },
  storage: {
    driver: process.env.STORAGE_DRIVER || 'local',
    r2: {
      accountId: process.env.R2_ACCOUNT_ID || '',
      accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
      bucket: process.env.R2_BUCKET || '',
    },
    quotaBytes: num(process.env.STORAGE_QUOTA_MB, 500) * 1024 * 1024,
    maxFileBytes: num(process.env.MAX_FILE_MB, 25) * 1024 * 1024,
    maxVideoBytes: num(process.env.MAX_VIDEO_MB, 100) * 1024 * 1024,
  },
};

if (!env.jwtSecret || env.jwtSecret.length < 16) {
  if (env.isProd) throw new Error('JWT_SECRET must be set (16+ chars) in production');
  console.warn('[warn] JWT_SECRET missing/short - using an insecure dev secret');
  env.jwtSecret = 'dev-insecure-secret-change-me';
}
