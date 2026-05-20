const express = require('express')
const router = express.Router()

module.exports = (query) => {

  router.get('/', async (req, res) => {
    try {
      const result = await query('SELECT * FROM notices ORDER BY is_pinned DESC, created_at DESC')
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch notices' }) }
  })

  return router
}
