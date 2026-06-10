import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../generated/prisma/client.js';
import { env } from './env';

const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL
});

declare global {
  var __prisma: PrismaClient | undefined;
}

export const prisma = globalThis.__prisma || new PrismaClient({ adapter });

if (env.NODE_ENV !== 'production') {
  globalThis.__prisma = prisma;
}

export default prisma;
