import express from 'express'
import { CommunityPost } from '../models/CommunityPost.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

/**
 * GET /api/community/posts
 *
 * List all community posts in reverse chronological order.  This endpoint
 * does not require authentication so that anonymous users can browse the
 * discussion forum.  Each post includes its comments and like count.
 */
router.get('/posts', async (req, res) => {
  const posts = await CommunityPost.find({}).sort({ createdAt: -1 })
  res.json(posts)
})

/**
 * POST /api/community/posts
 *
 * Create a new community post.  Requires authentication.  The body must
 * include `title` and `body`; `category` is optional.  The author field
 * is automatically set to the authenticated user's email.
 */
router.post('/posts', requireAuth, async (req, res) => {
  const { title, body, category } = req.body || {}
  if (!title || !body) return res.status(400).json({ error: 'title and body are required' })
  const post = await CommunityPost.create({ title: String(title), body: String(body), category: category || '', author: req.user?.email })
  res.status(201).json(post)
})

/**
 * POST /api/community/posts/:id/comments
 *
 * Append a comment to an existing post.  Requires authentication.  The
 * comment text must be provided in the request body.  The comment author
 * will be set to the authenticated user's email.
 */
router.post('/posts/:id/comments', requireAuth, async (req, res) => {
  const { id } = req.params
  const { text } = req.body || {}
  if (!text || !String(text).trim()) return res.status(400).json({ error: 'text is required' })
  const post = await CommunityPost.findById(id)
  if (!post) return res.status(404).json({ error: 'Not found' })
  post.comments.push({ author: req.user?.email, text: String(text).trim(), createdAt: new Date() })
  await post.save()
  res.json(post)
})

/**
 * POST /api/community/posts/:id/like
 *
 * Increment the like counter on a post.  Requires authentication.  A user
 * may like the same post multiple times; duplicate likes are not tracked.
 */
router.post('/posts/:id/like', requireAuth, async (req, res) => {
  const { id } = req.params
  const post = await CommunityPost.findById(id)
  if (!post) return res.status(404).json({ error: 'Not found' })
  post.likes = (post.likes || 0) + 1
  await post.save()
  res.json(post)
})

export default router