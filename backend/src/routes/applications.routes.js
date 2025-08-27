import express from 'express'
import mongoose from 'mongoose'
import { Application } from '../models/Application.js'
import { Job } from '../models/Job.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

// list applicants for a job
router.get('/job/:jobId', requireAuth, async (req,res)=>{
  const jobId = mongoose.Types.ObjectId.isValid(req.params.jobId) ? req.params.jobId : null
  if(!jobId) return res.status(400).json({ error:'Invalid jobId' })
  const apps = await Application.find({ jobId })
  res.json(apps)
})

// candidate applications list by candidate email
router.get('/candidate/:email', requireAuth, async (req,res)=>{
  const rows = await Application.find({ email: req.params.email })
  res.json(rows.map(a=>({ jobId: a.jobId, status: a.status })))
})

// apply to a job
router.post('/apply', requireAuth, async (req,res)=>{
  const { jobId, email, candidate, resumeUrl, resumeDataUrl } = req.body || {}
  const valid = mongoose.Types.ObjectId.isValid(jobId)
  if(!valid) return res.status(400).json({ error:'Invalid jobId' })
  const job = await Job.findById(jobId)
  if(!job) return res.status(404).json({ error:'Job not found' })
  const now = new Date().toISOString()
  try{
    const created = await Application.create({ jobId, email: email||req.user?.email, status: 'applied', candidate: candidate||{}, resumeUrl, resumeDataUrl, history:[{ when: now, from:'-', to:'applied' }] })
    res.status(201).json(created)
  }catch(e){
    if(e.code===11000){ return res.status(409).json({ error:'Already applied' }) }
    throw e
  }
})

// update status by application id
router.post('/:id/status', requireAuth, async (req,res)=>{
  const { status } = req.body || {}
  const app = await Application.findById(req.params.id)
  if(!app) return res.status(404).json({ error:'Not found' })
  const prev = app.status
  app.status = status
  app.history = app.history || []
  app.history.push({ when:new Date().toISOString(), from: prev, to: status })
  await app.save()
  res.json(app)
})

// update status by jobId + email (to match frontend helper)
router.post('/status/by-job', requireAuth, async (req,res)=>{
  const { jobId, email, status } = req.body || {}
  const valid = mongoose.Types.ObjectId.isValid(jobId)
  if(!valid) return res.status(400).json({ error:'Invalid jobId' })
  const app = await Application.findOne({ jobId, email })
  if(!app) return res.status(404).json({ error:'Not found' })
  const prev = app.status
  app.status = status
  app.history = app.history || []
  app.history.push({ when:new Date().toISOString(), from: prev, to: status })
  await app.save()
  res.json(app)
})

export default router 