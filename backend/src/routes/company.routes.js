import express from 'express'
import { CompanyProfile } from '../models/CompanyProfile.js'
import { requireAuth } from '../middleware/auth.js'
import crypto from 'crypto'
import { getPresignedPutUrl, headObject, deleteObject } from '../config/storage.js'

const router = express.Router()

// Config
const MAX_TOTAL_BYTES = 7 * 1024 * 1024 // 7MB total per user
const ALLOWED_MIME = new Set(['image/jpeg','image/png','image/webp','image/avif'])

/**
 * GET /api/company/profile
 *
 * Retrieve the company profile for the authenticated employer.  A profile
 * document is created on the fly if it does not already exist.  Only
 * authenticated users may access this endpoint.  Recruiters are identified
 * by their email stored on the JWT payload.
 */
router.get('/profile', requireAuth, async (req, res) => {
  const email = req.user?.email
  let cp = await CompanyProfile.findOne({ email })
  if (!cp) {
    cp = await CompanyProfile.create({ email })
  }
  res.json(cp)
})

/**
 * POST /api/company/upload/signature
 *
 * Issue a presigned S3 PUT URL for direct browser upload. Enforces per-user
 * quotas (max 5 images total and 7MB combined). The key is namespaced by
 * user email and asset type (logo or gallery).
 */
router.post('/upload/signature', requireAuth, async (req, res) => {
  const email = req.user?.email
  const { type, mime, bytes } = req.body || {}
  if (!(type==='logo' || type==='gallery')) return res.status(400).json({ error: 'Invalid type' })
  if (!ALLOWED_MIME.has(String(mime||'').toLowerCase())) return res.status(400).json({ error: 'Unsupported image type' })
  const requestedBytes = Number(bytes||0)
  if (!requestedBytes || requestedBytes <= 0) return res.status(400).json({ error: 'Invalid bytes' })

  let cp = await CompanyProfile.findOne({ email })
  if (!cp) cp = await CompanyProfile.create({ email })

  // Enforce count (logo counts as 1 if present)
  const count = (cp.logo ? 1 : 0) + (Array.isArray(cp.gallery) ? cp.gallery.length : 0)
  if (type==='gallery' && count >= (cp.galleryMax || 5)) {
    return res.status(400).json({ error: 'Image limit reached' })
  }

  // Enforce total bytes (optimistic; final accounted on profile update)
  const used = Number(cp.bytesUsed || 0)
  if (used + requestedBytes > MAX_TOTAL_BYTES) {
    return res.status(400).json({ error: 'Storage quota exceeded (7MB total)' })
  }

  const ext = mime.split('/')[1] || 'bin'
  const safeEmail = String(email).replace(/[^a-zA-Z0-9._-]/g, '_')
  const uid = crypto.randomUUID()
  const key = `company-assets/${safeEmail}/${type}/${uid}.${ext}`

  const { putUrl, publicUrl } = await getPresignedPutUrl({ key, contentType: mime })
  res.json({ key, putUrl, publicUrl })
})

/**
 * PUT /api/company/profile
 *
 * Update the authenticated employer's company profile. Accepts either
 * base64 assets (source:'base64', dataUrl:...) or cloud assets
 * (source:'cloud', url:key:bytes:...). On cloud assets, bytesUsed is
 * recalculated (summing known bytes), while enforcing max count of 5.
 */
router.put('/profile', requireAuth, async (req, res) => {
  const email = req.user?.email
  const data = req.body || {}
  if (data.email) delete data.email

  // Enforce max count = 5 (logo counts as 1 if present)
  const nextLogo = data.logo
  const nextGallery = Array.isArray(data.gallery) ? data.gallery : undefined
  if (nextLogo !== undefined || nextGallery !== undefined) {
    // Load current to merge for accurate counting if partial updates
    const current = await CompanyProfile.findOne({ email })
    const merged = {
      logo: nextLogo === undefined ? current?.logo : nextLogo,
      gallery: nextGallery === undefined ? (current?.gallery||[]) : nextGallery
    }
    const totalCount = (merged.logo ? 1 : 0) + (Array.isArray(merged.gallery) ? merged.gallery.length : 0)
    if (totalCount > (current?.galleryMax || 5)) {
      return res.status(400).json({ error: 'Image limit exceeded (max 5)' })
    }

    // Recompute bytesUsed from known bytes of cloud assets
    const sumBytes = (asset) => Number(asset?.bytes||0)
    const logoBytes = merged.logo && merged.logo.source==='cloud' ? sumBytes(merged.logo) : 0
    const galleryBytes = (merged.gallery||[]).reduce((acc,a)=> acc + (a && a.source==='cloud' ? sumBytes(a) : 0), 0)
    const nextBytesUsed = logoBytes + galleryBytes
    if (nextBytesUsed > MAX_TOTAL_BYTES) {
      return res.status(400).json({ error: 'Storage quota exceeded (7MB total)' })
    }
    data.bytesUsed = nextBytesUsed
  }

  const cp = await CompanyProfile.findOneAndUpdate(
    { email },
    { $set: data },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  )
  res.json(cp)
})

/**
 * DELETE /api/company/images/:key
 *
 * Deletes a cloud image by its key and updates the profile bytesUsed/count.
 */
router.delete('/images/:key', requireAuth, async (req, res) => {
  const email = req.user?.email
  const { key } = req.params
  if (!key) return res.status(400).json({ error: 'Missing key' })
  const safeEmail = String(email).replace(/[^a-zA-Z0-9._-]/g, '_')
  if (!key.startsWith(`company-assets/${safeEmail}/`)) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const cp = await CompanyProfile.findOne({ email })
  if (!cp) return res.status(404).json({ error: 'Profile not found' })

  // Remove from logo or gallery
  let changed = false
  if (cp.logo && cp.logo.key === key) {
    cp.logo = null
    changed = true
  }
  const beforeLen = (cp.gallery||[]).length
  cp.gallery = (cp.gallery||[]).filter(a => a && a.key !== key)
  if (cp.gallery.length !== beforeLen) changed = true

  if (!changed) {
    // Still delete the object if owned, but no doc change
    await deleteObject(key).catch(()=>{})
    return res.json({ ok: true })
  }

  // Delete object and recalc bytes
  try { await deleteObject(key) } catch(e) {}
  const logoBytes = cp.logo && cp.logo.source==='cloud' ? Number(cp.logo.bytes||0) : 0
  const galleryBytes = (cp.gallery||[]).reduce((acc,a)=> acc + (a && a.source==='cloud' ? Number(a.bytes||0) : 0), 0)
  cp.bytesUsed = logoBytes + galleryBytes
  await cp.save()
  res.json(cp)
})

/**
 * GET /api/company/:email
 *
 * Public endpoint to fetch another company's profile by recruiter email.
 * If no profile exists an empty object is returned.  This endpoint does
 * not require authentication; candidates can use it to fetch company info.
 */
router.get('/:email', async (req, res) => {
  const { email } = req.params
  const cp = await CompanyProfile.findOne({ email })
  if (!cp) return res.json({})
  res.json(cp)
})

export default router