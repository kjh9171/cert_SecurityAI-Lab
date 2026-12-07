import { handle } from 'hono/vercel';
import app from '../src/index';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default handle(app);
