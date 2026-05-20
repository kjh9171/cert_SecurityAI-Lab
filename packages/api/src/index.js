require('dotenv').config()
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const { Pool } = require('pg')
const http = require('http')

const authenticate = require('./middleware/auth')
const requireRole = require('./middleware/rbac')

const app = express()
const PORT = process.env.PORT || 3001
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000'

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET
const PAYPAL_MODE = process.env.PAYPAL_MODE || 'sandbox'
const PAYPAL_API = PAYPAL_MODE === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com'

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY
const GOOGLE_GEMINI_API_KEY = process.env.GOOGLE_GENERATIVE_AI_API_KEY

// Middleware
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
}))

const allowedOrigins = [CLIENT_URL, 'http://localhost:3000', 'http://localhost:5173']
if (process.env.VERCEL_URL) allowedOrigins.push(`https://${process.env.VERCEL_URL}`)
if (process.env.VERCEL_BRANCH_URL) allowedOrigins.push(`https://${process.env.VERCEL_BRANCH_URL}`)

app.use(cors({ origin: allowedOrigins, credentials: true, maxAge: 86400 }))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

app.use((req, res, next) => {
  res.setHeader('X-Request-ID', Math.random().toString(36).slice(2, 15))
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  next()
})

const globalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200, message: { error: 'Too many requests' } })
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { error: 'Too many auth attempts' } })
app.use('/api/auth/login', authLimiter)
app.use('/api/auth/register', authLimiter)
app.use('/api/auth/signup-request', authLimiter)
app.use('/api/', globalLimiter)

// Database
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
})

const query = async (text, params) => {
  try { return await pool.query(text, params) }
  catch (err) { console.error('[SQL Error]', err.message); throw err }
}

// Helpers
async function sendTelegramNotification(message) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: message, parse_mode: 'HTML' })
    })
  } catch (err) { console.error('[Telegram Error]', err.message) }
}

async function getPayPalAccessToken() {
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64')
  const res = await fetch(`${PAYPAL_API}/v1/oauth2/token`, {
    method: 'POST',
    headers: { 'Authorization': `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials'
  })
  const data = await res.json()
  return data.access_token
}

async function callAI(prompt) {
  if (OPENROUTER_API_KEY) {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${OPENROUTER_API_KEY}`, 'Content-Type': 'application/json', 'HTTP-Referer': CLIENT_URL },
        body: JSON.stringify({ model: 'openai/gpt-4o-mini', messages: [{ role: 'user', content: prompt }], max_tokens: 2048 }),
        timeout: 30000
      })
      if (res.ok) { const data = await res.json(); return data.choices?.[0]?.message?.content || '' }
    } catch (err) { console.error('[OpenRouter Error]', err.message) }
  }
  if (GOOGLE_GEMINI_API_KEY) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GOOGLE_GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        timeout: 30000
      })
      if (res.ok) { const data = await res.json(); return data.candidates?.[0]?.content?.parts?.[0]?.text || '' }
    } catch (err) { console.error('[Gemini Error]', err.message) }
  }
  return ''
}

// Route modules
const authRoutes = require('./routes/auth')(query, sendTelegramNotification)
const assetsRoutes = require('./routes/assets')(query)
const auditRoutes = require('./routes/audit')(query, callAI)
const gapRoutes = require('./routes/gap')(query)
const reportsRoutes = require('./routes/reports')(query)
const dashboardRoutes = require('./routes/dashboard')(query)
const paymentsRoutes = require('./routes/payments')(query, getPayPalAccessToken, sendTelegramNotification)
const inquiriesRoutes = require('./routes/inquiries')(query, sendTelegramNotification)
const noticesRoutes = require('./routes/notices')(query)
const adminRoutes = require('./routes/admin')(query, sendTelegramNotification)
const operationsRoutes = require('./routes/operations')(query)

// Public routes
app.use('/api/notices', noticesRoutes)

// Auth routes
app.use('/api/auth', authRoutes)

// Protected routes
app.use('/api/users/:id', authenticate, require('./routes/users')(query))
app.use('/api/assets', authenticate, assetsRoutes)
app.use('/api/audit', authenticate, auditRoutes)
app.use('/api/gap', authenticate, gapRoutes)
app.use('/api/reports', authenticate, reportsRoutes)
app.use('/api/dashboard', authenticate, dashboardRoutes)
app.use('/api/payments', authenticate, paymentsRoutes)
app.use('/api/inquiries', authenticate, inquiriesRoutes)
app.use('/api/operations', authenticate, operationsRoutes)
app.use('/api/admin', authenticate, requireRole('admin'), adminRoutes)

// Health
app.get('/api/health', async (req, res) => {
  try { await query('SELECT 1'); res.json({ status: 'healthy', database: 'connected', timestamp: new Date().toISOString() }) }
  catch (err) { res.status(503).json({ status: 'unhealthy', database: 'disconnected' }) }
})

// Health
app.get('/api/health', async (req, res) => {
  try { await query('SELECT 1'); res.json({ status: 'healthy', database: 'connected', timestamp: new Date().toISOString() }) }
  catch (err) { res.status(503).json({ status: 'unhealthy', database: 'disconnected' }) }
})

// Start
const server = http.createServer(app)

if (!process.env.VERCEL) {
  server.listen(PORT, () => {
    console.log(`\n  ✅ CERT SecuAudit 2.0 API Server`)
    console.log(`  ───────────────────────────────`)
    console.log(`  📡 Port:     ${PORT}`)
    console.log(`  🗄️  Database: PostgreSQL`)
    console.log(`  🔐 Auth:     JWT + bcrypt`)
    console.log(`  🌐 Client:   ${CLIENT_URL}\n`)
  })
}

module.exports = server
