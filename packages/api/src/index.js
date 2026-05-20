require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'secuaudit-jwt-secret-2026';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET;
const PAYPAL_MODE = process.env.PAYPAL_MODE || 'sandbox';
const PAYPAL_API = PAYPAL_MODE === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const GOOGLE_GEMINI_API_KEY = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://generativelanguage.googleapis.com", "https://openrouter.ai"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));
const allowedOrigins = [CLIENT_URL, 'http://localhost:5173', 'http://localhost:3000'];
if (process.env.VERCEL_URL) allowedOrigins.push(`https://${process.env.VERCEL_URL}`);
if (process.env.VERCEL_BRANCH_URL) allowedOrigins.push(`https://${process.env.VERCEL_BRANCH_URL}`);
app.use(cors({ 
  origin: allowedOrigins, 
  credentials: true,
  maxAge: 86400,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Security headers middleware
app.use((req, res, next) => {
  res.setHeader('X-Request-ID', Math.random().toString(36).slice(2, 15));
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

const globalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200, message: { error: 'Too many requests' } });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { error: 'Too many auth attempts' } });
const apiLimiter = rateLimit({ windowMs: 1 * 60 * 1000, max: 60, message: { error: 'API rate exceeded' } });

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/signup-request', authLimiter);
app.use('/api/', globalLimiter);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_BYce6MbmQq4v@ep-royal-violet-ao24zkxj.c-2.ap-southeast-1.aws.neon.tech/auditsvr?sslmode=require&channel_binding=require',
  ssl: { rejectUnauthorized: false }
});

const query = async (text, params) => {
  try { return await pool.query(text, params); }
  catch (err) { console.error('[SQL Error]', err.message); throw err; }
};

const authenticate = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'No token provided' });
  try { req.user = jwt.verify(header.split(' ')[1], JWT_SECRET); next(); }
  catch (e) { return res.status(403).json({ error: 'Invalid token' }); }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Insufficient permissions' });
  next();
};

// ─── HELPERS ─────────────────────────────
async function sendTelegramNotification(message) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: message, parse_mode: 'HTML' })
    });
  } catch (err) { console.error('[Telegram Error]', err.message); }
}

async function getPayPalAccessToken() {
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');
  const res = await fetch(`${PAYPAL_API}/v1/oauth2/token`, {
    method: 'POST',
    headers: { 'Authorization': `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials'
  });
  const data = await res.json();
  return data.access_token;
}

async function callAI(prompt) {
  // Try OpenRouter first, fallback to Gemini
  if (OPENROUTER_API_KEY) {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': CLIENT_URL,
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 2048,
        }),
        timeout: 30000
      });
      if (res.ok) {
        const data = await res.json();
        return data.choices?.[0]?.message?.content || '';
      }
    } catch (err) { console.error('[OpenRouter Error]', err.message); }
  }
  if (GOOGLE_GEMINI_API_KEY) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GOOGLE_GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        timeout: 30000
      });
      if (res.ok) {
        const data = await res.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      }
    } catch (err) { console.error('[Gemini Error]', err.message); }
  }
  return '';
}

// ─── AUTH ───────────────────────────────
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, password required' });
    const hash = await bcrypt.hash(password, 12);
    const result = await query(
      `INSERT INTO users (name, email, password_hash, role, created_at) VALUES ($1, $2, $3, $4, NOW()) RETURNING id, name, email, role, created_at`,
      [name, email, hash, role || 'viewer']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/signup-request', async (req, res) => {
  try {
    const { name, email, password, organization_name, phone, reason } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, password required' });
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) return res.status(409).json({ error: 'Email already exists' });
    const existingReq = await query('SELECT id FROM signup_requests WHERE email = $1 AND status = $2', [email, 'pending']);
    if (existingReq.rows.length > 0) return res.status(409).json({ error: 'Already pending request' });
    const hash = await bcrypt.hash(password, 12);
    const result = await query(
      `INSERT INTO signup_requests (name, email, password_hash, organization_name, phone, reason) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [name, email, hash, organization_name || '', phone || '', reason || '']
    );
    sendTelegramNotification(`🔔 <b>새 가입 요청</b>\n이름: ${name}\n이메일: ${email}\n조직: ${organization_name || '-'}`);
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: 'Signup request failed' }); }
});

app.post('/api/auth/recovery-request', async (req, res) => {
  try {
    const { email, reason } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required' });
    const user = await query('SELECT id, email FROM users WHERE email = $1', [email]);
    if (user.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    const existing = await query('SELECT id FROM account_recovery_requests WHERE email = $1 AND status = $2', [email, 'pending']);
    if (existing.rows.length > 0) return res.status(409).json({ error: 'Already pending request' });
    const result = await query(
      `INSERT INTO account_recovery_requests (user_id, email, reason) VALUES ($1,$2,$3) RETURNING *`,
      [user.rows[0].id, email, reason || '']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: 'Recovery request failed' }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const result = await query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });
    const user = result.rows[0];
    if (!user.is_active) return res.status(403).json({ error: 'Account is deactivated. Contact administrator.' });
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, email: user.email, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);
    res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (err) { res.status(500).json({ error: 'Login failed' }); }
});

app.get('/api/auth/me', authenticate, async (req, res) => {
  try {
    const result = await query('SELECT id, name, email, role, is_active, created_at, last_login_at FROM users WHERE id = $1', [req.user.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch user' }); }
});

// 사용자 프로필 업데이트
app.patch('/api/users/:id', authenticate, async (req, res) => {
  try {
    const { name } = req.body;
    if (req.user.id !== req.params.id) return res.status(403).json({ error: 'Cannot update other users' });
    await query('UPDATE users SET name = $1 WHERE id = $2', [name, req.params.id]);
    res.json({ message: 'User updated' });
  } catch (err) { res.status(500).json({ error: 'Failed to update user' }); }
});

// 비밀번호 변경
app.post('/api/auth/change-password', authenticate, async (req, res) => {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password) return res.status(400).json({ error: 'Current and new password required' });
    const user = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (user.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    const valid = await bcrypt.compare(current_password, user.rows[0].password_hash);
    if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });
    const hash = await bcrypt.hash(new_password, 12);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user.id]);
    res.json({ message: 'Password changed successfully' });
  } catch (err) { res.status(500).json({ error: 'Failed to change password' }); }
});

// ─── ASSETS ─────────────────────────────
app.get('/api/assets', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT a.*, COALESCE(ar.score, 0) as score, COALESCE(ar.critical_count, 0) as critical, COALESCE(ar.high_count, 0) as high, COALESCE(ar.medium_count, 0) as medium
       FROM assets a LEFT JOIN LATERAL (SELECT score, critical_count, high_count, medium_count FROM audit_results WHERE asset_id = a.id ORDER BY created_at DESC LIMIT 1) ar ON true
       ORDER BY a.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch assets' }); }
});

app.post('/api/assets', authenticate, async (req, res) => {
  try {
    const { name, type, ip_address, os, port } = req.body;
    const result = await query(
      `INSERT INTO assets (name, type, ip_address, os, port, status, created_at) VALUES ($1, $2, $3, $4, $5, 'pending', NOW()) RETURNING *`,
      [name, type || 'linux', ip_address, os || 'Unknown', port || 22]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: 'Failed to create asset' }); }
});

app.delete('/api/assets/:id', authenticate, async (req, res) => {
  try { await query('DELETE FROM assets WHERE id = $1', [req.params.id]); res.json({ message: 'Asset deleted' }); }
  catch (err) { res.status(500).json({ error: 'Failed to delete asset' }); }
});

app.patch('/api/assets/:id', authenticate, async (req, res) => {
  try {
    const { name, type, ip_address, os, port } = req.body;
    await query(`UPDATE assets SET name = COALESCE($1, name), type = COALESCE($2, type), ip_address = COALESCE($3, ip_address), os = COALESCE($4, os), port = COALESCE($5, port) WHERE id = $6`,
      [name, type, ip_address, os, port, req.params.id]);
    res.json({ message: 'Asset updated' });
  } catch (err) { res.status(500).json({ error: 'Failed to update asset' }); }
});

// ─── AUDIT ──────────────────────────────
app.post('/api/audit/start', authenticate, async (req, res) => {
  try {
    const { asset_id } = req.body;
    const job = await query(`INSERT INTO audit_jobs (asset_id, user_id, status, started_at, created_at) VALUES ($1, $2, 'running', NOW(), NOW()) RETURNING *`, [asset_id, req.user.id]);
    res.status(202).json(job.rows[0]);
  } catch (err) { res.status(500).json({ error: 'Failed to start audit' }); }
});

app.get('/api/audit/results/:assetId', authenticate, async (req, res) => {
  try {
    const result = await query(`SELECT * FROM audit_results WHERE asset_id = $1 ORDER BY created_at DESC LIMIT 1`, [req.params.assetId]);
    if (result.rows.length === 0) return res.json(null);
    const audit = result.rows[0];
    const vulns = await query(`SELECT * FROM vulnerabilities WHERE audit_id = $1 ORDER BY severity DESC, created_at DESC`, [audit.id]);
    res.json({ ...audit, vulnerabilities: vulns.rows });
  } catch (err) { res.status(500).json({ error: 'Failed to fetch results' }); }
});

// ─── AI ANALYSIS ─────────────────────────
app.post('/api/audit/analyze', authenticate, async (req, res) => {
  try {
    const { asset_name, asset_type, os } = req.body;
    const prompt = `You are a security audit AI. Analyze the following server for vulnerabilities based on KISA security guide.

Server: ${asset_name}
Type: ${asset_type}
OS: ${os}

Generate a realistic vulnerability assessment result in JSON format ONLY (no markdown, no code fences):
{
  "score": <0-100>,
  "critical_count": <number>,
  "high_count": <number>,
  "medium_count": <number>,
  "low_count": <number>,
  "vulnerabilities": [
    {
      "title": "<vulnerability title>",
      "description": "<description>",
      "severity": "critical|high|medium|low",
      "category": "<category>",
      "remediation": "<remediation steps>",
      "isms_control_id": "<ISMS-P control ID if applicable>"
    }
  ]
}

Generate 5-10 vulnerabilities covering different severity levels. Include realistic KISA-based findings for a ${asset_type} server.`;
    const text = await callAI(prompt);
    if (!text) {
      return res.status(503).json({ error: 'AI service unavailable. Please try again.' });
    }
    const cleaned = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    const analysis = JSON.parse(cleaned);
    res.json(analysis);
  } catch (err) {
    console.error('[AI Analysis Error]', err.message);
    res.status(500).json({ error: 'AI analysis failed. Using fallback assessment.' });
  }
});

// ─── GAP ANALYSIS ───────────────────────
app.get('/api/gap/items', authenticate, async (req, res) => {
  try {
    const year = req.query.year;
    let sql = `SELECT ga.*, op.status as op_status, op.op_detail, op.rel_doc, op.evidence FROM gap_analysis ga LEFT JOIN operations op ON ga.id = op.item_id`;
    if (year) {
      sql = `SELECT ga.*, gh.gap_status, gh.gap_finding, gh.gap_action, oh.status as op_status, oh.op_detail, oh.rel_doc, oh.evidence
             FROM gap_analysis ga
             LEFT JOIN gap_analysis_history gh ON ga.id = gh.gap_item_id AND gh.year = $1
             LEFT JOIN operations_history oh ON ga.id = oh.gap_item_id AND oh.year = $1
             WHERE $1 = $1`;
    }
    sql += ` ORDER BY ga.domain, ga.group_name, ga.control_id`;
    const result = year ? await query(sql, [parseInt(year)]) : await query(sql);
    res.json(result.rows);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Failed to fetch gap items' }); }
});

app.patch('/api/gap/:id', authenticate, async (req, res) => {
  try {
    const { gap_status, gap_finding, gap_action } = req.body;
    await query(`UPDATE gap_analysis SET gap_status = $1, gap_finding = COALESCE($2, gap_finding), gap_action = COALESCE($3, gap_action), updated_at = NOW() WHERE id = $4`,
      [gap_status, gap_finding, gap_action, req.params.id]);
    const item = await query('SELECT * FROM gap_analysis WHERE id = $1', [req.params.id]);
    if (item.rows.length > 0) {
      const currentYear = new Date().getFullYear();
      await query(`INSERT INTO gap_analysis_history (gap_item_id, year, gap_status, gap_finding, gap_action, overall_score)
        VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
        [req.params.id, currentYear, gap_status || item.rows[0].gap_status, gap_finding || item.rows[0].gap_finding, gap_action || item.rows[0].gap_action, item.rows[0].overall_score]);
    }
    res.json({ message: 'Gap status updated' });
  } catch (err) { res.status(500).json({ error: 'Failed to update gap' }); }
});

app.get('/api/gap/comparison', authenticate, async (req, res) => {
  try {
    const { start_year, end_year } = req.query;
    const sy = parseInt(start_year) || new Date().getFullYear() - 1;
    const ey = parseInt(end_year) || new Date().getFullYear();
    const result = await query(
      `SELECT gh.year, COUNT(*) as total,
        COUNT(*) FILTER (WHERE gh.gap_status = 'YES') as yes,
        COUNT(*) FILTER (WHERE gh.gap_status = 'PARTIAL') as partial,
        COUNT(*) FILTER (WHERE gh.gap_status = 'NO') as no,
        COUNT(*) FILTER (WHERE gh.gap_status = 'NA') as na
       FROM gap_analysis_history gh
       WHERE gh.year BETWEEN $1 AND $2
       GROUP BY gh.year ORDER BY gh.year`,
      [sy, ey]
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch comparison' }); }
});

// ─── OPERATIONS ─────────────────────────
app.post('/api/operations', authenticate, async (req, res) => {
  try {
    const { item_id, status, op_detail, rel_doc, evidence } = req.body;
    const result = await query(
      `INSERT INTO operations (item_id, status, op_detail, rel_doc, evidence, updated_at) VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (item_id) DO UPDATE SET status = $2, op_detail = $3, rel_doc = $4, evidence = $5, updated_at = NOW() RETURNING *`,
      [item_id, status, op_detail || '', rel_doc || '', evidence || '']
    );
    const currentYear = new Date().getFullYear();
    await query(`INSERT INTO operations_history (operation_id, gap_item_id, year, status, op_detail, rel_doc, evidence) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING`,
      [result.rows[0].id, item_id, currentYear, status, op_detail || '', rel_doc || '', evidence || '']);
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: 'Failed to save operation' }); }
});

// ─── REPORTS ────────────────────────────
app.get('/api/reports', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT r.*, a.name as asset_name FROM reports r LEFT JOIN audit_results ar ON r.audit_id = ar.id LEFT JOIN assets a ON ar.asset_id = a.id ORDER BY r.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch reports' }); }
});

app.get('/api/reports/vulnerabilities/:assetId', authenticate, async (req, res) => {
  try {
    const vulns = await query(
      `SELECT v.*, a.name as asset_name, ar.score, ar.completed_at
       FROM vulnerabilities v
       JOIN audit_results ar ON v.audit_id = ar.id
       JOIN assets a ON v.asset_id = a.id
       WHERE v.asset_id = $1
       ORDER BY v.severity DESC, v.created_at DESC`,
      [req.params.assetId]
    );
    res.json(vulns.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch vulnerability report' }); }
});

app.get('/api/reports/gap', authenticate, async (req, res) => {
  try {
    const year = req.query.year || new Date().getFullYear();
    const result = await query(
      `SELECT gh.year, ga.control_id, ga.domain, ga.group_name, ga.title, ga.detail,
              gh.gap_status, gh.gap_finding, gh.gap_action
       FROM gap_analysis_history gh
       JOIN gap_analysis ga ON gh.gap_item_id = ga.id
       WHERE gh.year = $1
       ORDER BY ga.domain, ga.control_id`,
      [parseInt(year)]
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch gap report' }); }
});

app.get('/api/reports/operations', authenticate, async (req, res) => {
  try {
    const year = req.query.year || new Date().getFullYear();
    const result = await query(
      `SELECT oh.year, ga.control_id, ga.domain, ga.group_name, ga.title,
              oh.status, oh.op_detail, oh.rel_doc, oh.evidence
       FROM operations_history oh
       JOIN gap_analysis ga ON oh.gap_item_id = ga.id
       WHERE oh.year = $1
       ORDER BY ga.domain, ga.control_id`,
      [parseInt(year)]
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch operations report' }); }
});

app.get('/api/reports/comparison', authenticate, async (req, res) => {
  try {
    const { start_year, end_year } = req.query;
    const sy = parseInt(start_year) || new Date().getFullYear() - 1;
    const ey = parseInt(end_year) || new Date().getFullYear();
    const gapResult = await query(
      `SELECT gh.year,
        ROUND(AVG(CASE WHEN gh.gap_status = 'YES' THEN 100 WHEN gh.gap_status = 'PARTIAL' THEN 50 WHEN gh.gap_status = 'NO' THEN 0 END), 1) as avg_score,
        COUNT(*) FILTER (WHERE gh.gap_status IN ('YES','PARTIAL')) as compliant_count,
        COUNT(*) as total_count
       FROM gap_analysis_history gh
       WHERE gh.year BETWEEN $1 AND $2
       GROUP BY gh.year ORDER BY gh.year`,
      [sy, ey]
    );
    res.json(gapResult.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch comparison report' }); }
});

// ─── DASHBOARD ──────────────────────────
app.get('/api/dashboard/stats', authenticate, async (req, res) => {
  try {
    const assetCount = await query('SELECT COUNT(*) as count FROM assets');
    const recentAudits = await query(
      `SELECT a.name, ar.score, ar.completed_at, ar.critical_count, ar.high_count FROM audit_results ar JOIN assets a ON ar.asset_id = a.id ORDER BY ar.created_at DESC LIMIT 5`
    );
    const gapStats = await query(
      `SELECT COUNT(*) FILTER (WHERE gap_status = 'YES') as yes, COUNT(*) FILTER (WHERE gap_status = 'PARTIAL') as partial, COUNT(*) FILTER (WHERE gap_status = 'NO') as no, COUNT(*) FILTER (WHERE gap_status = 'NA') as na FROM gap_analysis`
    );
    const pendingCount = await query('SELECT COUNT(*) as count FROM signup_requests WHERE status = $1', ['pending']);
    const inquiryCount = await query('SELECT COUNT(*) as count FROM inquiries WHERE status = $1', ['pending']);
    res.json({
      assetCount: parseInt(assetCount.rows[0].count),
      recentAudits: recentAudits.rows,
      ...gapStats.rows[0],
      pendingSignups: parseInt(pendingCount.rows[0].count),
      pendingInquiries: parseInt(inquiryCount.rows[0].count),
    });
  } catch (err) { res.status(500).json({ error: 'Failed to fetch stats' }); }
});

// ─── HEALTH ─────────────────────────────
app.get('/api/health', async (req, res) => {
  try { await query('SELECT 1'); res.json({ status: 'healthy', database: 'connected', timestamp: new Date().toISOString() }); }
  catch (err) { res.status(503).json({ status: 'unhealthy', database: 'disconnected' }); }
});

// ─── ADMIN: USERS ───────────────────────
app.get('/api/admin/users', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const result = await query('SELECT id, name, email, role, is_active, created_at, last_login_at FROM users ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch users' }); }
});

app.patch('/api/admin/users/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { role, is_active } = req.body;
    await query('UPDATE users SET role = COALESCE($1, role), is_active = COALESCE($2, is_active) WHERE id = $3', [role, is_active, req.params.id]);
    res.json({ message: 'User updated' });
  } catch (err) { res.status(500).json({ error: 'Failed to update user' }); }
});

// ─── ADMIN: SIGNUP REQUESTS ─────────────
app.get('/api/admin/signup-requests', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const result = await query('SELECT * FROM signup_requests ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch signup requests' }); }
});

app.patch('/api/admin/signup-requests/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { status, rejection_reason } = req.body;
    const signupReq = await query('SELECT * FROM signup_requests WHERE id = $1', [req.params.id]);
    if (signupReq.rows.length === 0) return res.status(404).json({ error: 'Request not found' });
    if (status === 'approved') {
      await query(
        `INSERT INTO users (name, email, password_hash, role, created_at)
         VALUES ($1, $2, $3, 'viewer', NOW())`,
        [signupReq.rows[0].name, signupReq.rows[0].email, signupReq.rows[0].password_hash]
      );
    }
    await query(`UPDATE signup_requests SET status = $1, reviewed_by = $2, reviewed_at = NOW(), rejection_reason = $3 WHERE id = $4`,
      [status, req.user.id, rejection_reason || '', req.params.id]);
    res.json({ message: 'Signup request updated' });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'User with this email already exists' });
    res.status(500).json({ error: 'Failed to update signup request' });
  }
});

// ─── ADMIN: RECOVERY REQUESTS ───────────
app.get('/api/admin/recovery-requests', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const result = await query('SELECT * FROM account_recovery_requests ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch recovery requests' }); }
});

app.patch('/api/admin/recovery-requests/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { status, rejection_reason } = req.body;
    const recoveryReq = await query('SELECT * FROM account_recovery_requests WHERE id = $1', [req.params.id]);
    if (recoveryReq.rows.length === 0) return res.status(404).json({ error: 'Request not found' });
    if (status === 'approved') {
      const tempPassword = Math.random().toString(36).slice(-10) + 'A1!';
      const hash = await bcrypt.hash(tempPassword, 12);
      await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, recoveryReq.rows[0].user_id]);
      await query(`UPDATE account_recovery_requests SET status = $1, reviewed_by = $2, reviewed_at = NOW(), rejection_reason = $4 WHERE id = $3`,
        [status, req.user.id, req.params.id, '']);
      return res.json({ message: 'Recovery approved', temp_password: tempPassword });
    }
    await query(`UPDATE account_recovery_requests SET status = $1, reviewed_by = $2, reviewed_at = NOW(), rejection_reason = $3 WHERE id = $4`,
      [status, req.user.id, rejection_reason || '', req.params.id]);
    res.json({ message: 'Recovery request updated' });
  } catch (err) { res.status(500).json({ error: 'Failed to update recovery request' }); }
});

// ─── ADMIN: SETTINGS ────────────────────
app.get('/api/admin/settings', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const result = await query('SELECT * FROM admin_settings ORDER BY setting_key');
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch settings' }); }
});

app.put('/api/admin/settings', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { settings } = req.body;
    for (const { key, value } of settings) {
      await query(`INSERT INTO admin_settings (setting_key, setting_value, updated_by, updated_at) VALUES ($1, $2, $3, NOW())
        ON CONFLICT (setting_key) DO UPDATE SET setting_value = $2, updated_by = $3, updated_at = NOW()`,
        [key, String(value), req.user.id]);
    }
    // Apply critical settings immediately
    const envKeys = {
      telegram_bot_token: 'TELEGRAM_BOT_TOKEN',
      telegram_chat_id: 'TELEGRAM_CHAT_ID',
      paypal_client_id: 'PAYPAL_CLIENT_ID',
      paypal_mode: 'PAYPAL_MODE',
      openrouter_api_key: 'OPENROUTER_API_KEY',
      google_gemini_api_key: 'GOOGLE_GENERATIVE_AI_API_KEY',
    };
    for (const s of settings) {
      const envName = envKeys[s.key];
      if (envName) {
        process.env[envName] = String(s.value);
      }
    }
    const applied = settings.filter(s => Object.keys(envKeys).includes(s.key));
    if (applied.length > 0) {
      console.log('[Settings] Applied:', applied.map(s => `${s.key}=${s.value}`).join(', '));
    }
    res.json({ message: 'Settings updated' });
  } catch (err) { res.status(500).json({ error: 'Failed to update settings' }); }
});

// ─── PUBLIC: NOTICES (로그인 없이도 조회 가능) ─────
app.get('/api/notices', async (req, res) => {
  try {
    const result = await query('SELECT * FROM notices ORDER BY is_pinned DESC, created_at DESC');
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch notices' }); }
});

// ─── ADMIN: NOTICES ─────────────────────
app.get('/api/admin/notices', authenticate, async (req, res) => {
  try {
    const result = await query('SELECT n.*, u.name as author_name FROM notices n LEFT JOIN users u ON n.created_by = u.id ORDER BY n.is_pinned DESC, n.created_at DESC');
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch notices' }); }
});

app.post('/api/admin/notices', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { title, content, category, is_pinned } = req.body;
    const result = await query(
      `INSERT INTO notices (title, content, category, is_pinned, created_by, created_at) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING *`,
      [title, content, category || 'general', is_pinned || false, req.user.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: 'Failed to create notice' }); }
});

app.delete('/api/admin/notices/:id', authenticate, requireRole('admin'), async (req, res) => {
  try { await query('DELETE FROM notices WHERE id = $1', [req.params.id]); res.json({ message: 'Notice deleted' }); }
  catch (err) { res.status(500).json({ error: 'Failed to delete notice' }); }
});

// ─── PAYPAL PAYMENTS ────────────────────
app.post('/api/payments/create-order', authenticate, async (req, res) => {
  try {
    const { plan_type } = req.body;
    const plans = { pro: 69.00, enterprise: 499.00 };
    const amount = plans[plan_type];
    if (!amount) return res.status(400).json({ error: 'Invalid plan type' });
    const accessToken = await getPayPalAccessToken();
    const orderRes = await fetch(`${PAYPAL_API}/v2/checkout/orders`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{
          amount: { currency_code: 'USD', value: amount.toFixed(2) },
          description: `CERT SecuAudit ${plan_type === 'enterprise' ? 'Enterprise' : 'Pro'} Plan`
        }]
      })
    });
    const order = await orderRes.json();
    res.json({ id: order.id });
  } catch (err) {
    console.error('[PayPal Error]', err.message);
    res.status(500).json({ error: 'Failed to create PayPal order' });
  }
});

app.post('/api/payments/capture-order', authenticate, async (req, res) => {
  try {
    const { order_id, plan_type } = req.body;
    const accessToken = await getPayPalAccessToken();
    const captureRes = await fetch(`${PAYPAL_API}/v2/checkout/orders/${order_id}/capture`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
    });
    const capture = await captureRes.json();
    if (capture.status === 'COMPLETED') {
      const amount = capture.purchase_units?.[0]?.payments?.captures?.[0]?.amount?.value || '0';
      await query(
        `INSERT INTO payments (user_id, plan_type, amount, currency, status, payment_method, receipt_url, period_start, period_end, created_at)
         VALUES ($1, $2, $3, 'USD', 'approved', 'paypal', $4, NOW(), NOW() + INTERVAL '1 year', NOW())`,
        [req.user.id, plan_type, amount, `${PAYPAL_API}/checkout/orders/${order_id}`]
      );
      sendTelegramNotification(`💳 <b>결제 완료</b>\n사용자: ${req.user.name || req.user.email}\n요금제: ${plan_type}\n금액: $${amount}`);
      res.json({ status: 'COMPLETED', message: 'Payment successful' });
    } else {
      res.status(400).json({ error: 'Payment not completed', details: capture });
    }
  } catch (err) {
    console.error('[PayPal Capture Error]', err.message);
    res.status(500).json({ error: 'Failed to capture PayPal order' });
  }
});

// ─── INQUIRIES ─────────────────────────
app.get('/api/inquiries', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const result = await query('SELECT i.*, u.name as user_name FROM inquiries i LEFT JOIN users u ON i.user_id = u.id ORDER BY i.created_at DESC');
      return res.json(result.rows);
    }
    const result = await query('SELECT * FROM inquiries WHERE user_id = $1 ORDER BY created_at DESC', [req.user.id]);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch inquiries' }); }
});

app.post('/api/inquiries', authenticate, async (req, res) => {
  try {
    const { title, content, category } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content required' });
    const result = await query(
      `INSERT INTO inquiries (user_id, title, content, category, created_at) VALUES ($1, $2, $3, $4, NOW()) RETURNING *`,
      [req.user.id, title, content, category || 'general']
    );
    sendTelegramNotification(`📨 <b>새 문의</b>\n사용자: ${req.user.name || req.user.email}\n제목: ${title}`);
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: 'Failed to create inquiry' }); }
});

app.patch('/api/inquiries/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { answer, status } = req.body;
    await query(`UPDATE inquiries SET answer = COALESCE($1, answer), status = COALESCE($2, status), answered_by = $3, answered_at = NOW() WHERE id = $4`,
      [answer, status, req.user.id, req.params.id]);
    res.json({ message: 'Inquiry updated' });
  } catch (err) { res.status(500).json({ error: 'Failed to update inquiry' }); }
});

// ─── USER: MY PAYMENTS (구독 정보) ─────────
app.get('/api/payments/me', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT * FROM payments WHERE user_id = $1 AND status = 'approved' ORDER BY created_at DESC LIMIT 1`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch payment info' }); }
});

// ─── ADMIN: PAYMENTS ────────────────────
app.get('/api/admin/payments', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const result = await query(
      `SELECT p.*, u.name as user_name, org.name as organization_name
       FROM payments p
       LEFT JOIN users u ON p.user_id = u.id
       LEFT JOIN organizations org ON p.organization_id = org.id
       ORDER BY p.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch payments' }); }
});

app.patch('/api/admin/payments/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const pay = await query('SELECT p.*, u.name as user_name FROM payments p LEFT JOIN users u ON p.user_id = u.id WHERE p.id = $1', [req.params.id]);
    await query(`UPDATE payments SET status = $1, approved_by = $2, approved_at = NOW() WHERE id = $3`,
      [status, req.user.id, req.params.id]);
    if (pay.rows.length > 0) {
      sendTelegramNotification(`💳 <b>결제 ${status === 'approved' ? '승인' : '거절'}</b>\n사용자: ${pay.rows[0].user_name || pay.rows[0].user_id}\n상태: ${status}`);
    }
    res.json({ message: 'Payment updated' });
  } catch (err) { res.status(500).json({ error: 'Failed to update payment' }); }
});

app.post('/api/admin/payments', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { user_id, organization_id, plan_type, amount, status, period_start, period_end } = req.body;
    const result = await query(
      `INSERT INTO payments (user_id, organization_id, plan_type, amount, status, period_start, period_end, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) RETURNING *`,
      [user_id, organization_id, plan_type || 'basic', amount, status || 'approved', period_start, period_end]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: 'Failed to create payment' }); }
});

// ─── WEBSOCKET ───────────────────────────────────────
const { setupWebSocket, broadcastToUser } = require('./socket');
const http = require('http');
const server = http.createServer(app);
setupWebSocket(server);

// ─── SERVER START (Conditional: Local vs Vercel) ───────
if (!process.env.VERCEL) {
  server.listen(PORT, () => {
    console.log(`\n  ✅ CERT SecuAudit 2.0 API Server`);
    console.log(`  ───────────────────────────────`);
    console.log(`  📡 Port:     ${PORT}`);
    console.log(`  🗄️  Database: PostgreSQL (NeonDB)`);
    console.log(`  🔐 Auth:     JWT + bcrypt`);
    console.log(`  🌐 Client:   ${CLIENT_URL}`);
    console.log(`  🔌 WebSocket: ws://localhost:${PORT}/ws\n`);
  });
}

module.exports = server;

module.exports = app;
