const express = require('express')
const router = express.Router()

module.exports = (query) => {

  router.get('/stats', async (req, res) => {
    try {
      const assetCount = await query('SELECT COUNT(*) as count FROM assets')
      const recentAudits = await query(
        `SELECT a.name, ar.score, ar.completed_at, ar.critical_count, ar.high_count FROM audit_results ar JOIN assets a ON ar.asset_id = a.id ORDER BY ar.created_at DESC LIMIT 5`
      )
      const gapStats = await query(
        `SELECT COUNT(*) FILTER (WHERE gap_status = 'YES') as yes, COUNT(*) FILTER (WHERE gap_status = 'PARTIAL') as partial, COUNT(*) FILTER (WHERE gap_status = 'NO') as no, COUNT(*) FILTER (WHERE gap_status = 'NA') as na FROM gap_analysis`
      )
      const pendingCount = await query('SELECT COUNT(*) as count FROM signup_requests WHERE status = $1', ['pending'])
      const inquiryCount = await query('SELECT COUNT(*) as count FROM inquiries WHERE status = $1', ['pending'])
      res.json({
        assetCount: parseInt(assetCount.rows[0].count),
        recentAudits: recentAudits.rows,
        ...gapStats.rows[0],
        pendingSignups: parseInt(pendingCount.rows[0].count),
        pendingInquiries: parseInt(inquiryCount.rows[0].count),
      })
    } catch (err) { res.status(500).json({ error: 'Failed to fetch stats' }) }
  })

  return router
}
