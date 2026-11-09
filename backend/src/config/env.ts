import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from cwd or backend folder
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform((v) => parseInt(v, 10)).default('5000'),
  DATABASE_URL: z.string().default('postgresql://postgres:postgres@localhost:5432/wealthos?sslmode=disable'),
  COOKIE_SECRET: z.string().min(16).default('test-secret-at-least-16-characters-long-key'),
  SESSION_COOKIE_NAME: z.string().default('wealth_os_session'),
  SESSION_TTL_HOURS: z.string().transform((v) => parseInt(v, 10)).default('720'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  TZ: z.string().default('Asia/Kolkata'),
});

export const env = envSchema.parse(process.env);
