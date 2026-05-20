const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const router = express.Router()

const JWT_SECRET = process.env.JWT_SECRET || 'secuaudit-jwt-secret-2026'

module.exports = (query, sendTelegramNotification) => {

  router.post('/register', async (req, res) => {
    try {
      const { name, email, password, role } = req.body
      if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, password required' })
      const hash = await bcrypt.hash(password, 12)
      const result = await query(
        `INSERT INTO users (name, email, password_hash, role, created_at) VALUES ($1, $2, $3, $4, NOW()) RETURNING id, name, email, role, created_at`,
        [name, email, hash, role || 'viewer']
      )
      res.status(201).json(result.rows[0])
    } catch (err) {
      if (err.code === '23505') return res.status(409).json({ error: 'Email already exists' })
      res.status(500).json({ error: 'Registration failed' })
    }
  })

  router.post('/signup-request', async (req, res) => {
    try {
      const { name, email, password, organization_name, phone, reason } = req.body
      if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, password required' })
      const existing = await query('SELECT id FROM users WHERE email = $1', [email])
      if (existing.rows.length > 0) return res.status(409).json({ error: 'Email already exists' })
      const existingReq = await query('SELECT id FROM signup_requests WHERE email = $1 AND status = $2', [email, 'pending'])
      if (existingReq.rows.length > 0) return res.status(409).json({ error: 'Already pending request' })
      const hash = await bcrypt.hash(password, 12)
      const result = await query(
        `INSERT INTO signup_requests (name, email, password_hash, organization_name, phone, reason) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [name, email, hash, organization_name || '', phone || '', reason || '']
      )
      sendTelegramNotification(`🔔 <b>새 가입 요청</b>\n이름: ${name}\n이메일: ${email}\n조직: ${organization_name || '-'}`)
      res.status(201).json(result.rows[0])
    } catch (err) { res.status(500).json({ error: 'Signup request failed' }) }
  })

  router.post('/recovery-request', async (req, res) => {
    try {
      const { email, reason } = req.body
      if (!email) return res.status(400).json({ error: 'Email required' })
      const user = await query('SELECT id, email FROM users WHERE email = $1', [email])
      if (user.rows.length === 0) return res.status(404).json({ error: 'User not found' })
      const existing = await query('SELECT id FROM account_recovery_requests WHERE email = $1 AND status = $2', [email, 'pending'])
      if (existing.rows.length > 0) return res.status(409).json({ error: 'Already pending request' })
      const result = await query(
        `INSERT INTO account_recovery_requests (user_id, email, reason) VALUES ($1,$2,$3) RETURNING *`,
        [user.rows[0].id, email, reason || '']
      )
      res.status(201).json(result.rows[0])
    } catch (err) { res.status(500).json({ error: 'Recovery request failed' }) }
  })

  router.post('/login', async (req, res) => {
    try {
      const { email, password } = req.body
      if (!email || !password) return res.status(400).json({ error: 'Email and password required' })
      const result = await query('SELECT * FROM users WHERE email = $1', [email])
      if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' })
      const user = result.rows[0]
      if (!user.is_active) return res.status(403).json({ error: 'Account is deactivated. Contact administrator.' })
      const valid = await bcrypt.compare(password, user.password_hash)
      if (!valid) return res.status(401).json({ error: 'Invalid credentials' })
      const token = jwt.sign({ id: user.id, email: user.email, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '24h' })
      await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id])
      res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } })
    } catch (err) { res.status(500).json({ error: 'Login failed' }) }
  })

  router.get('/me', async (req, res) => {
    try {
      const result = await query('SELECT id, name, email, role, is_active, created_at, last_login_at FROM users WHERE id = $1', [req.user.id])
      if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' })
      res.json(result.rows[0])
    } catch (err) { res.status(500).json({ error: 'Failed to fetch user' }) }
  })

  router.post('/change-password', async (req, res) => {
    try {
      const { current_password, new_password } = req.body
      if (!current_password || !new_password) return res.status(400).json({ error: 'Current and new password required' })
      const user = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id])
      if (user.rows.length === 0) return res.status(404).json({ error: 'User not found' })
      const valid = await bcrypt.compare(current_password, user.rows[0].password_hash)
      if (!valid) return res.status(401).json({ error: 'Current password is incorrect' })
      const hash = await bcrypt.hash(new_password, 12)
      await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user.id])
      res.json({ message: 'Password changed successfully' })
    } catch (err) { res.status(500).json({ error: 'Failed to change password' }) }
  })

  return router
}
