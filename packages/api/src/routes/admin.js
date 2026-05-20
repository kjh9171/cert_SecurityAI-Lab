const express = require('express')
const router = express.Router()
const bcrypt = require('bcryptjs')

module.exports = (query, sendTelegramNotification) => {

  router.get('/users', async (req, res) => {
    try {
      const result = await query('SELECT id, name, email, role, is_active, created_at, last_login_at FROM users ORDER BY created_at DESC')
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch users' }) }
  })

  router.patch('/users/:id', async (req, res) => {
    try {
      const { role, is_active } = req.body
      await query('UPDATE users SET role = COALESCE($1, role), is_active = COALESCE($2, is_active) WHERE id = $3', [role, is_active, req.params.id])
      res.json({ message: 'User updated' })
    } catch (err) { res.status(500).json({ error: 'Failed to update user' }) }
  })

  router.get('/signup-requests', async (req, res) => {
    try {
      const result = await query('SELECT * FROM signup_requests ORDER BY created_at DESC')
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch signup requests' }) }
  })

  router.patch('/signup-requests/:id', async (req, res) => {
    try {
      const { status, rejection_reason } = req.body
      const signupReq = await query('SELECT * FROM signup_requests WHERE id = $1', [req.params.id])
      if (signupReq.rows.length === 0) return res.status(404).json({ error: 'Request not found' })
      if (status === 'approved') {
        await query(
          `INSERT INTO users (name, email, password_hash, role, created_at)
           VALUES ($1, $2, $3, 'viewer', NOW())`,
          [signupReq.rows[0].name, signupReq.rows[0].email, signupReq.rows[0].password_hash]
        )
      }
      await query(`UPDATE signup_requests SET status = $1, reviewed_by = $2, reviewed_at = NOW(), rejection_reason = $3 WHERE id = $4`,
        [status, req.user.id, rejection_reason || '', req.params.id])
      res.json({ message: 'Signup request updated' })
    } catch (err) {
      if (err.code === '23505') return res.status(409).json({ error: 'User with this email already exists' })
      res.status(500).json({ error: 'Failed to update signup request' })
    }
  })

  router.get('/recovery-requests', async (req, res) => {
    try {
      const result = await query('SELECT * FROM account_recovery_requests ORDER BY created_at DESC')
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch recovery requests' }) }
  })

  router.patch('/recovery-requests/:id', async (req, res) => {
    try {
      const { status, rejection_reason } = req.body
      const recoveryReq = await query('SELECT * FROM account_recovery_requests WHERE id = $1', [req.params.id])
      if (recoveryReq.rows.length === 0) return res.status(404).json({ error: 'Request not found' })
      if (status === 'approved') {
        const tempPassword = Math.random().toString(36).slice(-10) + 'A1!'
        const hash = await bcrypt.hash(tempPassword, 12)
        await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, recoveryReq.rows[0].user_id])
        await query(`UPDATE account_recovery_requests SET status = $1, reviewed_by = $2, reviewed_at = NOW(), rejection_reason = $4 WHERE id = $3`,
          [status, req.user.id, req.params.id, ''])
        return res.json({ message: 'Recovery approved', temp_password: tempPassword })
      }
      await query(`UPDATE account_recovery_requests SET status = $1, reviewed_by = $2, reviewed_at = NOW(), rejection_reason = $3 WHERE id = $4`,
        [status, req.user.id, rejection_reason || '', req.params.id])
      res.json({ message: 'Recovery request updated' })
    } catch (err) { res.status(500).json({ error: 'Failed to update recovery request' }) }
  })

  router.get('/notices', async (req, res) => {
    try {
      const result = await query('SELECT n.*, u.name as author_name FROM notices n LEFT JOIN users u ON n.created_by = u.id ORDER BY n.is_pinned DESC, n.created_at DESC')
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch notices' }) }
  })

  router.post('/notices', async (req, res) => {
    try {
      const { title, content, category, is_pinned } = req.body
      const result = await query(
        `INSERT INTO notices (title, content, category, is_pinned, created_by, created_at) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING *`,
        [title, content, category || 'general', is_pinned || false, req.user.id]
      )
      res.status(201).json(result.rows[0])
    } catch (err) { res.status(500).json({ error: 'Failed to create notice' }) }
  })

  router.delete('/notices/:id', async (req, res) => {
    try { await query('DELETE FROM notices WHERE id = $1', [req.params.id]); res.json({ message: 'Notice deleted' }) }
    catch (err) { res.status(500).json({ error: 'Failed to delete notice' }) }
  })

  router.get('/payments', async (req, res) => {
    try {
      const result = await query(
        `SELECT p.*, u.name as user_name, org.name as organization_name
         FROM payments p
         LEFT JOIN users u ON p.user_id = u.id
         LEFT JOIN organizations org ON p.organization_id = org.id
         ORDER BY p.created_at DESC`
      )
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch payments' }) }
  })

  router.patch('/payments/:id', async (req, res) => {
    try {
      const { status } = req.body
      const pay = await query('SELECT p.*, u.name as user_name FROM payments p LEFT JOIN users u ON p.user_id = u.id WHERE p.id = $1', [req.params.id])
      await query(`UPDATE payments SET status = $1, approved_by = $2, approved_at = NOW() WHERE id = $3`,
        [status, req.user.id, req.params.id])
      if (pay.rows.length > 0) {
        sendTelegramNotification(`💳 <b>결제 ${status === 'approved' ? '승인' : '거절'}</b>\n사용자: ${pay.rows[0].user_name || pay.rows[0].user_id}\n상태: ${status}`)
      }
      res.json({ message: 'Payment updated' })
    } catch (err) { res.status(500).json({ error: 'Failed to update payment' }) }
  })

  router.post('/payments', async (req, res) => {
    try {
      const { user_id, organization_id, plan_type, amount, status, period_start, period_end } = req.body
      const result = await query(
        `INSERT INTO payments (user_id, organization_id, plan_type, amount, status, period_start, period_end, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) RETURNING *`,
        [user_id, organization_id, plan_type || 'basic', amount, status || 'approved', period_start, period_end]
      )
      res.status(201).json(result.rows[0])
    } catch (err) { res.status(500).json({ error: 'Failed to create payment' }) }
  })

  router.get('/settings', async (req, res) => {
    try {
      const result = await query('SELECT * FROM admin_settings ORDER BY setting_key')
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch settings' }) }
  })

  router.put('/settings', async (req, res) => {
    try {
      const { settings } = req.body
      for (const { key, value } of settings) {
        await query(`INSERT INTO admin_settings (setting_key, setting_value, updated_by, updated_at) VALUES ($1, $2, $3, NOW())
          ON CONFLICT (setting_key) DO UPDATE SET setting_value = $2, updated_by = $3, updated_at = NOW()`,
          [key, String(value), req.user.id])
      }
      const envKeys = {
        telegram_bot_token: 'TELEGRAM_BOT_TOKEN',
        telegram_chat_id: 'TELEGRAM_CHAT_ID',
        paypal_client_id: 'PAYPAL_CLIENT_ID',
        paypal_mode: 'PAYPAL_MODE',
        openrouter_api_key: 'OPENROUTER_API_KEY',
        google_gemini_api_key: 'GOOGLE_GENERATIVE_AI_API_KEY',
      }
      for (const s of settings) {
        const envName = envKeys[s.key]
        if (envName) process.env[envName] = String(s.value)
      }
      res.json({ message: 'Settings updated' })
    } catch (err) { res.status(500).json({ error: 'Failed to update settings' }) }
  })

  return router
}
