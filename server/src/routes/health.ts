import { Hono } from 'hono';
import { prisma } from '../lib/prisma.js';

const health = new Hono();

health.get('/', async (c) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return c.json({ status: 'ok', db: 'up', timestamp: new Date().toISOString() });
  } catch (error) {
    console.error('[health] DB unreachable:', error);
    return c.json(
      { status: 'error', db: 'down', timestamp: new Date().toISOString() },
      503,
    );
  }
});

export default health;
