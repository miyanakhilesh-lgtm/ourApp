import express from 'express'
import { Notification } from '../models/Notification.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

// All notification operations require authentication
router.use(requireAuth)

/**
 * GET /api/notifications
 *
 * List notifications for the authenticated user.  Results are sorted by
 * newest first.  Each notification object includes id, type, title, body,
 * link, read and when fields.
 */
router.get('/', async (req, res) => {
  const email = req.user?.email
  const list = await Notification.find({ to: email }).sort({ when: -1 })
  res.json(list.map(n => ({
    id: String(n._id),
    type: n.type,
    title: n.title,
    body: n.body,
    link: n.link,
    read: n.read,
    when: n.when
  })))
})

/**
 * POST /api/notifications
 *
 * Create a new notification.  Typically this endpoint would be called by
 * internal services (e.g. when a candidate applies to a job) but it is
 * exposed here for completeness.  Requires `to` and `title` in the body.
 */
router.post('/', async (req, res) => {
  const { to, type, title, body, link } = req.body || {}
  if (!to || !title) return res.status(400).json({ error: 'to and title are required' })
  const created = await Notification.create({ to, type: type || 'info', title, body: body || '', link: link || '' })
  res.status(201).json(created)
})

/**
 * POST /api/notifications/mark-all-read
 *
 * Mark all notifications as read for the authenticated user.  Returns
 * `{ ok:true }` on success.
 */
router.post('/mark-all-read', async (req, res) => {
  const email = req.user?.email
  await Notification.updateMany({ to: email, read: false }, { read: true })
  res.json({ ok: true })
})

/**
 * DELETE /api/notifications
 *
 * Clear all notifications for the authenticated user.  This removes all
 * Notification documents addressed to the user.  Returns `{ ok:true }` on
 * success.
 */
router.delete('/', async (req, res) => {
  const email = req.user?.email
  await Notification.deleteMany({ to: email })
  res.json({ ok: true })
})

export default router