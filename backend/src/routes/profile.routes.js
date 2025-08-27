import express from 'express'
import { CandidateProfile } from '../models/CandidateProfile.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

// All profile routes require an authenticated user
router.use(requireAuth)

/**
 * GET /api/profile
 *
 * Return the candidate profile for the authenticated user.  If no
 * profile document exists it is created on the fly with sensible
 * defaults derived from the user record.
 */
router.get('/', async (req, res) => {
  const email = req.user?.email
  // Attempt to find an existing profile for this user
  let profile = await CandidateProfile.findOne({ email })
  if (!profile) {
    // Create a stub profile using the current user's name if available
    profile = await CandidateProfile.create({
      email,
      name: req.user?.name || '',
      skills: [],
      location: '',
      phone: '',
      summary: '',
      resumeDataUrl: ''
    })
  }
  res.json(profile)
})

/**
 * PUT /api/profile
 *
 * Replace or update the candidate profile for the authenticated user.  The
 * request body may include any subset of profile fields; unspecified fields
 * are left unchanged.  The updated profile is returned in the response.
 */
router.put('/', async (req, res) => {
  const email = req.user?.email
  const data = req.body || {}
  // Remove email if present in the payload to avoid changing ownership
  if (data.email) delete data.email
  const profile = await CandidateProfile.findOneAndUpdate(
    { email },
    { $set: data },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  )
  res.json(profile)
})

/**
 * POST /api/profile/resume
 *
 * Update just the resumeDataUrl on a candidate profile.  This endpoint
 * simplifies resume uploads which send a base64 data URL in the body.
 */
router.post('/resume', async (req, res) => {
  const email = req.user?.email
  const { resumeDataUrl } = req.body || {}
  if (!resumeDataUrl) return res.status(400).json({ error: 'resumeDataUrl required' })
  const profile = await CandidateProfile.findOneAndUpdate(
    { email },
    { resumeDataUrl },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  )
  res.json(profile)
})

export default router