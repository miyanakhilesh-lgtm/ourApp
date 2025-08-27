import express from 'express'
import mongoose from 'mongoose'
import { Slot } from '../models/Slot.js'
import { Job } from '../models/Job.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

// All slot endpoints require authentication
router.use(requireAuth)

/**
 * GET /api/slots/job/:jobId
 *
 * List interview slots for a given job.  Returns an array of slot objects
 * sorted by the `when` field ascending.  Requires a valid ObjectId.
 */
router.get('/job/:jobId', async (req, res) => {
  const { jobId } = req.params
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    return res.status(400).json({ error: 'Invalid jobId' })
  }
  const slots = await Slot.find({ jobId }).sort({ when: 1 })
  res.json(slots)
})

/**
 * POST /api/slots/job/:jobId
 *
 * Create a new interview slot for a job.  Only the job owner or an admin
 * may create slots.  The request body must include a `when` string.  A
 * new Slot document is returned on success.
 */
router.post('/job/:jobId', async (req, res) => {
  const { jobId } = req.params
  const { when } = req.body || {}
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    return res.status(400).json({ error: 'Invalid jobId' })
  }
  if (!when || !String(when).trim()) {
    return res.status(400).json({ error: 'when is required' })
  }
  const job = await Job.findById(jobId)
  if (!job) return res.status(404).json({ error: 'Job not found' })
  // Only the owner or an admin can add slots
  if (job.ownerEmail !== req.user?.email && req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' })
  }
  const slot = await Slot.create({ jobId, when: String(when).trim(), status: 'open', by: '' })
  res.status(201).json(slot)
})

/**
 * PATCH /api/slots/:id
 *
 * Update a slot status.  When the `status` is set to 'booked', the slot
 * will be booked by the authenticated user.  When setting to 'open'
 * (cancelling), only the job owner or an admin may perform the operation.
 * If attempting to book an already booked slot an error is returned.
 */
router.patch('/:id', async (req, res) => {
  const { id } = req.params
  const { status } = req.body || {}
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid slot id' })
  }
  const slot = await Slot.findById(id)
  if (!slot) return res.status(404).json({ error: 'Not found' })
  const job = await Job.findById(slot.jobId)
  if (!job) return res.status(404).json({ error: 'Job not found' })
  // Only booking and cancelling are supported
  if (!status || !['booked', 'open'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' })
  }
  if (status === 'booked') {
    // booking must be performed by the candidate; cannot book twice
    if (slot.status === 'booked') {
      return res.status(400).json({ error: 'Slot already booked' })
    }
    slot.status = 'booked'
    slot.by = req.user?.email
    await slot.save()
    return res.json(slot)
  }
  // At this point status === 'open': only owner or admin can cancel booking
  if (job.ownerEmail !== req.user?.email && req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' })
  }
  slot.status = 'open'
  slot.by = ''
  await slot.save()
  res.json(slot)
})

export default router