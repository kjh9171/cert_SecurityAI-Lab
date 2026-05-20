const jwt = require('jsonwebtoken')

module.exports = (query) => {
  const express = require('express')
  const router = express.Router()
  const bcrypt = require('bcryptjs')

  router.patch('/:id', async (req, res) => {
    try {
      const { name } = req.body
      if (req.user.id !== req.params.id) return res.status(403).json({ error: 'Cannot update other users' })
      await query('UPDATE users SET name = $1 WHERE id = $2', [name, req.params.id])
      res.json({ message: 'User updated' })
    } catch (err) { res.status(500).json({ error: 'Failed to update user' }) }
  })

  return router
}
