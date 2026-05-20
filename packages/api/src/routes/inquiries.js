const express = require('express')
const router = express.Router()

module.exports = (query, sendTelegramNotification) => {

  router.get('/', async (req, res) => {
    try {
      if (req.user.role === 'admin') {
        const result = await query('SELECT i.*, u.name as user_name FROM inquiries i LEFT JOIN users u ON i.user_id = u.id ORDER BY i.created_at DESC')
        return res.json(result.rows)
      }
      const result = await query('SELECT * FROM inquiries WHERE user_id = $1 ORDER BY created_at DESC', [req.user.id])
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch inquiries' }) }
  })

  router.post('/', async (req, res) => {
    try {
      const { title, content, category } = req.body
      if (!title || !content) return res.status(400).json({ error: 'Title and content required' })
      const result = await query(
        `INSERT INTO inquiries (user_id, title, content, category, created_at) VALUES ($1, $2, $3, $4, NOW()) RETURNING *`,
        [req.user.id, title, content, category || 'general']
      )
      sendTelegramNotification(`📨 <b>새 문의</b>\n사용자: ${req.user.name || req.user.email}\n제목: ${title}`)
      res.status(201).json(result.rows[0])
    } catch (err) { res.status(500).json({ error: 'Failed to create inquiry' }) }
  })

  router.patch('/:id', async (req, res) => {
    try {
      const { answer, status } = req.body
      await query(`UPDATE inquiries SET answer = COALESCE($1, answer), status = COALESCE($2, status), answered_by = $3, answered_at = NOW() WHERE id = $4`,
        [answer, status, req.user.id, req.params.id])
      res.json({ message: 'Inquiry updated' })
    } catch (err) { res.status(500).json({ error: 'Failed to update inquiry' }) }
  })

  return router
}
