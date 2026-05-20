const express = require('express')
const router = express.Router()

module.exports = (query) => {

  router.get('/', async (req, res) => {
    try {
      const result = await query(
        `SELECT a.*, COALESCE(ar.score, 0) as score, COALESCE(ar.critical_count, 0) as critical, COALESCE(ar.high_count, 0) as high, COALESCE(ar.medium_count, 0) as medium
         FROM assets a LEFT JOIN LATERAL (SELECT score, critical_count, high_count, medium_count FROM audit_results WHERE asset_id = a.id ORDER BY created_at DESC LIMIT 1) ar ON true
         ORDER BY a.created_at DESC`
      )
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch assets' }) }
  })

  router.post('/', async (req, res) => {
    try {
      const { name, type, ip_address, os, port } = req.body
      const result = await query(
        `INSERT INTO assets (name, type, ip_address, os, port, status, created_at) VALUES ($1, $2, $3, $4, $5, 'pending', NOW()) RETURNING *`,
        [name, type || 'linux', ip_address, os || 'Unknown', port || 22]
      )
      res.status(201).json(result.rows[0])
    } catch (err) { res.status(500).json({ error: 'Failed to create asset' }) }
  })

  router.delete('/:id', async (req, res) => {
    try { await query('DELETE FROM assets WHERE id = $1', [req.params.id]); res.json({ message: 'Asset deleted' }) }
    catch (err) { res.status(500).json({ error: 'Failed to delete asset' }) }
  })

  router.patch('/:id', async (req, res) => {
    try {
      const { name, type, ip_address, os, port } = req.body
      await query(`UPDATE assets SET name = COALESCE($1, name), type = COALESCE($2, type), ip_address = COALESCE($3, ip_address), os = COALESCE($4, os), port = COALESCE($5, port) WHERE id = $6`,
        [name, type, ip_address, os, port, req.params.id])
      res.json({ message: 'Asset updated' })
    } catch (err) { res.status(500).json({ error: 'Failed to update asset' }) }
  })

  return router
}
