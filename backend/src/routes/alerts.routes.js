import express from 'express'
import { Alert } from '../models/Alert.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

router.use(requireAuth)

/**
 * GET /api/alerts
 *
 * Retrieve all alerts for the authenticated user.  Alerts are returned in
 * descending order of creation time.
 */
router.get('/', async (req, res) => {
  const email = req.user?.email
  const alerts = await Alert.find({ email }).sort({ createdAt: -1 })
  // Map to a simpler structure expected by the frontend
  res.json(alerts.map(a => ({ id: String(a._id), query: a.query, created: a.createdAt })))
})

/**
 * POST /api/alerts
 *
 * Create a new alert for the authenticated user.  The request body must
 * include a `query` string.  Returns the created alert.  Multiple alerts
 * with different queries may be created.
 */
router.post('/', async (req, res) => {
  const email = req.user?.email
  const { query } = req.body || {}
  if (!query || !String(query).trim()) {
    return res.status(400).json({ error: 'query is required' })
  }
  const created = await Alert.create({ email, query: String(query).trim() })
  res.status(201).json({ id: String(created._id), query: created.query, created: created.createdAt })
})

/**
 * DELETE /api/alerts/:id
 *
 * Delete a specific alert belonging to the authenticated user.  If the
 * alert does not exist a 404 is returned.  On successful deletion a
 * confirmation is returned.
 */
router.delete('/:id', async (req, res) => {
  const { id } = req.params
  const email = req.user?.email
  const alert = await Alert.findOne({ _id: id, email })
  if (!alert) return res.status(404).json({ error: 'Not found' })
  await alert.deleteOne()
  res.json({ ok: true })
})

export default router