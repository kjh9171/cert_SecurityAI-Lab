import { PrismaClient } from '@prisma/client';

const prismaClientSingleton = () => {
  // NeonDB serverless connection pooling config
  const poolConfig: {
    connectionLimit?: number;
    poolTimeout?: number;
  } = {};
  if (typeof process.env.DATABASE_URL === 'string') {
    const url = new URL(process.env.DATABASE_URL);
    // When using Neon's pooled connection (ends with -pooler), use session mode
    if (url.hostname.includes('pooler')) {
      poolConfig.connectionLimit = 10;
      poolConfig.poolTimeout = 15;
    }
  }

  const client = new PrismaClient({
    log: process.env.NODE_ENV === 'development'
      ? ['query', 'warn', 'error']
      : ['warn', 'error'],
  });

  return client;
};

declare const globalThis: {
  prismaGlobal: ReturnType<typeof prismaClientSingleton>;
} & typeof global;

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = prisma;
