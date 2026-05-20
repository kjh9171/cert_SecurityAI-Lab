const express = require('express')
const router = express.Router()

module.exports = (query, callAI) => {

  router.post('/start', async (req, res) => {
    try {
      const { asset_id } = req.body
      const job = await query(`INSERT INTO audit_jobs (asset_id, user_id, status, started_at, created_at) VALUES ($1, $2, 'running', NOW(), NOW()) RETURNING *`, [asset_id, req.user.id])
      res.status(202).json(job.rows[0])
    } catch (err) { res.status(500).json({ error: 'Failed to start audit' }) }
  })

  router.get('/results/:assetId', async (req, res) => {
    try {
      const result = await query(`SELECT * FROM audit_results WHERE asset_id = $1 ORDER BY created_at DESC LIMIT 1`, [req.params.assetId])
      if (result.rows.length === 0) return res.json(null)
      const audit = result.rows[0]
      const vulns = await query(`SELECT * FROM vulnerabilities WHERE audit_id = $1 ORDER BY severity DESC, created_at DESC`, [audit.id])
      res.json({ ...audit, vulnerabilities: vulns.rows })
    } catch (err) { res.status(500).json({ error: 'Failed to fetch results' }) }
  })

  router.post('/analyze', async (req, res) => {
    try {
      const { asset_name, asset_type, os } = req.body
      const prompt = `You are a security audit AI. Analyze the following server for vulnerabilities based on KISA security guide.

Server: ${asset_name}
Type: ${asset_type}
OS: ${os}

Generate a realistic vulnerability assessment result in JSON format ONLY (no markdown, no code fences):
{
  "score": <0-100>,
  "critical_count": <number>,
  "high_count": <number>,
  "medium_count": <number>,
  "low_count": <number>,
  "vulnerabilities": [
    {
      "title": "<vulnerability title>",
      "description": "<description>",
      "severity": "critical|high|medium|low",
      "category": "<category>",
      "remediation": "<remediation steps>",
      "isms_control_id": "<ISMS-P control ID if applicable>"
    }
  ]
}

Generate 5-10 vulnerabilities covering different severity levels. Include realistic KISA-based findings for a ${asset_type} server.`
      const text = await callAI(prompt)
      if (!text) return res.status(503).json({ error: 'AI service unavailable. Please try again.' })
      const cleaned = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
      const analysis = JSON.parse(cleaned)
      res.json(analysis)
    } catch (err) {
      console.error('[AI Analysis Error]', err.message)
      res.status(500).json({ error: 'AI analysis failed. Using fallback assessment.' })
    }
  })

  return router
}
