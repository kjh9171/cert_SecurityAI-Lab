const express = require('express')
const router = express.Router()

module.exports = (query) => {

  router.get('/', async (req, res) => {
    try {
      const result = await query(
        `SELECT r.*, a.name as asset_name FROM reports r LEFT JOIN audit_results ar ON r.audit_id = ar.id LEFT JOIN assets a ON ar.asset_id = a.id ORDER BY r.created_at DESC`
      )
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch reports' }) }
  })

  router.get('/vulnerabilities/:assetId', async (req, res) => {
    try {
      const vulns = await query(
        `SELECT v.*, a.name as asset_name, ar.score, ar.completed_at
         FROM vulnerabilities v
         JOIN audit_results ar ON v.audit_id = ar.id
         JOIN assets a ON v.asset_id = a.id
         WHERE v.asset_id = $1
         ORDER BY v.severity DESC, v.created_at DESC`,
        [req.params.assetId]
      )
      res.json(vulns.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch vulnerability report' }) }
  })

  router.get('/gap', async (req, res) => {
    try {
      const year = req.query.year || new Date().getFullYear()
      const result = await query(
        `SELECT gh.year, ga.control_id, ga.domain, ga.group_name, ga.title, ga.detail,
                gh.gap_status, gh.gap_finding, gh.gap_action
         FROM gap_analysis_history gh
         JOIN gap_analysis ga ON gh.gap_item_id = ga.id
         WHERE gh.year = $1
         ORDER BY ga.domain, ga.control_id`,
        [parseInt(year)]
      )
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch gap report' }) }
  })

  router.get('/operations', async (req, res) => {
    try {
      const year = req.query.year || new Date().getFullYear()
      const result = await query(
        `SELECT oh.year, ga.control_id, ga.domain, ga.group_name, ga.title,
                oh.status, oh.op_detail, oh.rel_doc, oh.evidence
         FROM operations_history oh
         JOIN gap_analysis ga ON oh.gap_item_id = ga.id
         WHERE oh.year = $1
         ORDER BY ga.domain, ga.control_id`,
        [parseInt(year)]
      )
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch operations report' }) }
  })

  router.get('/comparison', async (req, res) => {
    try {
      const { start_year, end_year } = req.query
      const sy = parseInt(start_year) || new Date().getFullYear() - 1
      const ey = parseInt(end_year) || new Date().getFullYear()
      const gapResult = await query(
        `SELECT gh.year,
          ROUND(AVG(CASE WHEN gh.gap_status = 'YES' THEN 100 WHEN gh.gap_status = 'PARTIAL' THEN 50 WHEN gh.gap_status = 'NO' THEN 0 END), 1) as avg_score,
          COUNT(*) FILTER (WHERE gh.gap_status IN ('YES','PARTIAL')) as compliant_count,
          COUNT(*) as total_count
         FROM gap_analysis_history gh
         WHERE gh.year BETWEEN $1 AND $2
         GROUP BY gh.year ORDER BY gh.year`,
        [sy, ey]
      )
      res.json(gapResult.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch comparison report' }) }
  })

  return router
}
