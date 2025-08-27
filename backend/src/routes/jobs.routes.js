import express from 'express'
import { Job } from '../models/Job.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

// list all jobs
router.get('/', async (req,res)=>{
  const jobs = await Job.find({}).sort({ postedAt: -1 })
  res.json(jobs)
})

// my jobs (by owner email) - placed before :id
router.get('/owner/:email', requireAuth, async (req,res)=>{
  const { email } = req.params
  const jobs = await Job.find({ ownerEmail: email }).sort({ postedAt: -1 })
  res.json(jobs)
})

// get single job and optionally bump views
router.get('/:id', async (req,res)=>{
  const bumpViews = String(req.query.bumpViews||'false')==='true'
  const job = await Job.findById(req.params.id)
  if(!job) return res.status(404).json({ error:'Not found' })
  if(bumpViews){ job.views = (job.views||0)+1; await job.save() }
  res.json(job)
})

// create
router.post('/', requireAuth, async (req,res)=>{
  const body = req.body || {}
  const ownerEmail = body.ownerEmail || req.user?.email
  if(!ownerEmail) return res.status(400).json({ error:'ownerEmail required' })
  const job = await Job.create({ ...body, ownerEmail })
  res.status(201).json(job)
})

// update
router.patch('/:id', requireAuth, async (req,res)=>{
  const job = await Job.findByIdAndUpdate(req.params.id, req.body||{}, { new: true })
  if(!job) return res.status(404).json({ error:'Not found' })
  res.json(job)
})

// toggle archive
router.post('/:id/toggle-archive', requireAuth, async (req,res)=>{
  const job = await Job.findById(req.params.id)
  if(!job) return res.status(404).json({ error:'Not found' })
  job.archived = !job.archived
  await job.save()
  res.json(job)
})

// clone
router.post('/:id/clone', requireAuth, async (req,res)=>{
  const orig = await Job.findById(req.params.id)
  if(!orig) return res.status(404).json({ error:'Not found' })
  const copy = orig.toObject()
  delete copy.id
  delete copy._id
  copy.views = 0
  copy.featured = false
  copy.postedAt = new Date().toISOString()
  const created = await Job.create(copy)
  res.status(201).json(created)
})

// delete
router.delete('/:id', requireAuth, async (req,res)=>{
  const job = await Job.findByIdAndDelete(req.params.id)
  if(!job) return res.status(404).json({ error:'Not found' })
  res.json({ ok:true })
})

export default router 