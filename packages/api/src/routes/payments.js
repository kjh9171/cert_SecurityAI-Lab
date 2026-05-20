const express = require('express')
const router = express.Router()

module.exports = (query, getPayPalAccessToken, sendTelegramNotification) => {

  router.post('/create-order', async (req, res) => {
    try {
      const { plan_type } = req.body
      const plans = { pro: 69.00, enterprise: 499.00 }
      const amount = plans[plan_type]
      if (!amount) return res.status(400).json({ error: 'Invalid plan type' })
      const accessToken = await getPayPalAccessToken()
      const PAYPAL_API = process.env.PAYPAL_MODE === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com'
      const orderRes = await fetch(`${PAYPAL_API}/v2/checkout/orders`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [{
            amount: { currency_code: 'USD', value: amount.toFixed(2) },
            description: `CERT SecuAudit ${plan_type === 'enterprise' ? 'Enterprise' : 'Pro'} Plan`
          }]
        })
      })
      const order = await orderRes.json()
      res.json({ id: order.id })
    } catch (err) {
      console.error('[PayPal Error]', err.message)
      res.status(500).json({ error: 'Failed to create PayPal order' })
    }
  })

  router.post('/capture-order', async (req, res) => {
    try {
      const { order_id, plan_type } = req.body
      const accessToken = await getPayPalAccessToken()
      const PAYPAL_API = process.env.PAYPAL_MODE === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com'
      const captureRes = await fetch(`${PAYPAL_API}/v2/checkout/orders/${order_id}/capture`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
      })
      const capture = await captureRes.json()
      if (capture.status === 'COMPLETED') {
        const amount = capture.purchase_units?.[0]?.payments?.captures?.[0]?.amount?.value || '0'
        await query(
          `INSERT INTO payments (user_id, plan_type, amount, currency, status, payment_method, receipt_url, period_start, period_end, created_at)
           VALUES ($1, $2, $3, 'USD', 'approved', 'paypal', $4, NOW(), NOW() + INTERVAL '1 year', NOW())`,
          [req.user.id, plan_type, amount, `${PAYPAL_API}/checkout/orders/${order_id}`]
        )
        sendTelegramNotification(`💳 <b>결제 완료</b>\n사용자: ${req.user.name || req.user.email}\n요금제: ${plan_type}\n금액: $${amount}`)
        res.json({ status: 'COMPLETED', message: 'Payment successful' })
      } else {
        res.status(400).json({ error: 'Payment not completed', details: capture })
      }
    } catch (err) {
      console.error('[PayPal Capture Error]', err.message)
      res.status(500).json({ error: 'Failed to capture PayPal order' })
    }
  })

  router.get('/me', async (req, res) => {
    try {
      const result = await query(
        `SELECT * FROM payments WHERE user_id = $1 AND status = 'approved' ORDER BY created_at DESC LIMIT 1`,
        [req.user.id]
      )
      res.json(result.rows)
    } catch (err) { res.status(500).json({ error: 'Failed to fetch payment info' }) }
  })

  return router
}
