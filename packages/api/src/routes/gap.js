const express = require('express')
const router = express.Router()

module.exports = (query) => {

  router.get('/items', async (req, res) => {
    try {
      const year = req.query.year
      let sql = `SELECT ga.*, op.status as op_status, op.op_detail, op.rel_doc, op.evidence FROM gap_analysis ga LEFT JOIN operations op ON ga.id = op.item_id`
      if (year) {
        sql = `SELECT ga.*, gh.gap_status, gh.gap_finding, gh.gap_action, oh.status as op_status, oh.op_detail, oh.rel_doc, oh.evidence
               FROM gap_analysis ga
               LEFT JOIN gap_analysis_history gh ON ga.id = gh.gap_item_id AND gh.year = $1
               LEFT JOIN operations_history oh ON ga.id = oh.gap_item_id AND oh.year = $1
               WHERE $1 = $1`
      }
      sql += ` ORDER BY ga.domain, ga.group_name, ga.control_id`
      const result = year ? await query(sql, [parseInt(year)]) : await query(sql)
      res.json(result.rows)
    } catch (err) { console.error(err); res.status(500).json({ error: 'Failed to fetch gap items' }) }
  })

  router.patch('/:id', async (req, res) => {
    try {
      const { gap_status, gap_finding, gap_action } = req.body
      await query(`UPDATE gap_analysis SET gap_status = $1, gap_finding = COALESCE($2, gap_finding), gap_action = COALESCE($3, gap_action), updated_at = NOW() WHERE id = $4`,
        [gap_status, gap_finding, gap_action, req.params.id])
      const item = await query('SELECT * FROM gap_analysis WHERE id = $1', [req.params.id])
      if (item.rows.length > 0) {
        const currentYear = new Date().getFullYear()
        await query(`INSERT INTO gap_analysis_history (gap_item_id, year, gap_status, gap_finding, gap_action, overall_score)
          VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
          [req.params.id, currentYear, gap_status || item.rows[0].gap_status, gap_finding || item.rows[0].gap_finding, gap_action || item.rows[0].gap_action, item.rows[0].overall_score])
      }
      res.json({ message: 'Gap status updated' })
    } catch (err) { res.status(500).json({ error: 'Failed to update gap' }) }
  })

  router.get('/comparison', async (req, res) => {
    try {
      const { start_year, end_year } = req.query
      const sy = parseInt(start_year) || new Date().getFullYear() - 1
      const ey = parseInt(end_year) || new Date().getFullYear()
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
      )
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch comparison' }) }
  })

  return router
}
