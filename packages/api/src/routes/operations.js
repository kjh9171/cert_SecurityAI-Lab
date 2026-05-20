const express = require('express')
const router = express.Router()

module.exports = (query) => {

  router.post('/', async (req, res) => {
    try {
      const { item_id, status, op_detail, rel_doc, evidence } = req.body
      const result = await query(
        `INSERT INTO operations (item_id, status, op_detail, rel_doc, evidence, updated_at) VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (item_id) DO UPDATE SET status = $2, op_detail = $3, rel_doc = $4, evidence = $5, updated_at = NOW() RETURNING *`,
        [item_id, status, op_detail || '', rel_doc || '', evidence || '']
      )
      const currentYear = new Date().getFullYear()
      await query(`INSERT INTO operations_history (operation_id, gap_item_id, year, status, op_detail, rel_doc, evidence) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING`,
        [result.rows[0].id, item_id, currentYear, status, op_detail || '', rel_doc || '', evidence || ''])
      res.status(201).json(result.rows[0])
    } catch (err) { res.status(500).json({ error: 'Failed to save operation' }) }
  })

  return router
}
