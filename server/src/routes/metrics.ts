import { Hono } from 'hono';
import { renderMetrics } from '../lib/metrics.js';

const metrics = new Hono();

metrics.get('/', async (c) => {
  const { contentType, body } = await renderMetrics();
  return c.body(body, 200, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
  });
});

export default metrics;
