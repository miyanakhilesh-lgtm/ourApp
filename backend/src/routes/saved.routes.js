import express from 'express'
import mongoose from 'mongoose'
import { SavedJob } from '../models/SavedJob.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

// All saved job operations require authentication
router.use(requireAuth)

/**
 * GET /api/saved
 *
 * Return an array of jobIds that the authenticated user has saved.  The
 * response contains an array of strings.  When no saved jobs exist the
 * array is empty.
 */
router.get('/', async (req, res) => {
  const email = req.user?.email
  const list = await SavedJob.find({ email })
  res.json(list.map(s => String(s.jobId)))
})

/**
 * POST /api/saved/:jobId
 *
 * Toggle a job in the authenticated user's saved list.  If the job is not
 * currently saved it will be added; if it is saved it will be removed.
 * Returns an object indicating whether the job is saved after the operation.
 */
router.post('/:jobId', async (req, res) => {
  const email = req.user?.email
  const { jobId } = req.params
  // Validate jobId
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    return res.status(400).json({ error: 'Invalid jobId' })
  }
  // Check if a saved entry already exists
  const existing = await SavedJob.findOne({ email, jobId })
  if (existing) {
    await SavedJob.deleteOne({ _id: existing._id })
    return res.json({ saved: false })
  }
  await SavedJob.create({ email, jobId })
  return res.json({ saved: true })
})

export default router