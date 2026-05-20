const jwt = require('jsonwebtoken')
const JWT_SECRET = process.env.JWT_SECRET || 'secuaudit-jwt-secret-2026'

const authenticate = (req, res, next) => {
  const header = req.headers.authorization
  if (!header) return res.status(401).json({ error: 'No token provided' })
  try {
    req.user = jwt.verify(header.split(' ')[1], JWT_SECRET)
    next()
  } catch (e) {
    return res.status(403).json({ error: 'Invalid token' })
  }
}

module.exports = authenticate
