import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';

const PORT = env.PORT || 5000;

async function bootstrap() {
  try {
    // Verify database connectivity
    await prisma.$connect();
    console.log('✅ Connected to PostgreSQL database.');
  } catch (err: any) {
    console.warn('⚠️  Could not connect to PostgreSQL on startup:', err.message);
    console.warn('ℹ️  Ensure DATABASE_URL is configured in backend/.env for production/Neon usage.');
  }

  const server = app.listen(PORT, () => {
    console.log(`\n🚀 Personal Wealth OS Backend running on port ${PORT}`);
    console.log(`   Environment: ${env.NODE_ENV}`);
    console.log(`   API Endpoint: http://localhost:${PORT}/api/v1\n`);
  });

  // Graceful shutdown handling
  const shutdown = async () => {
    console.log('\nStopping server gracefully...');
    server.close(async () => {
      await prisma.$disconnect();
      console.log('Database disconnected. Process exited.');
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap();
