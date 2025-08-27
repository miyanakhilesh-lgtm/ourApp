import express from 'express'
import { Conversation } from '../models/Conversation.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

function norm(x){ return (x||'').trim().toLowerCase() }

router.use(requireAuth)

// list conversations for me
router.get('/', async (req,res)=>{
  const me = req.user?.email
  const convos = await Conversation.find({ participants: { $in: [me] } }).sort({ lastTs: -1 })
  res.json(convos)
})

// get conversation
router.get('/:id', async (req,res)=>{
  const c = await Conversation.findById(req.params.id)
  if(!c) return res.status(404).json({ error:'Not found' })
  res.json(c)
})

// find or create with another participant
router.post('/with', async (req,res)=>{
  const me = req.user?.email
  const other = req.body?.otherEmail
  if(!other) return res.status(400).json({ error:'otherEmail required' })
  let convo = await Conversation.findOne({ participants: { $all: [me, other] }, $where: 'this.participants.length===2' })
  if(!convo){
    convo = await Conversation.create({ participants:[me, other], lastTs: new Date(), messages: [] })
  }
  const initial = String(req.body?.initialBody||'').trim()
  if(initial){
    const msg = { sender: me, body: initial, ts: new Date(), readBy: [me] }
    convo.messages.push(msg)
    convo.lastTs = msg.ts
    await convo.save()
  }
  res.json(convo)
})

// send message
router.post('/:id/send', async (req,res)=>{
  const me = req.user?.email
  const body = String(req.body?.body||'').trim()
  const c = await Conversation.findById(req.params.id)
  if(!c) return res.status(404).json({ error:'Not found' })
  if(!body) return res.json(c)
  const msg = { sender: me, body, ts: new Date(), readBy: [me] }
  c.messages.push(msg)
  c.lastTs = msg.ts
  await c.save()
  res.json(c)
})

// mark all read
router.post('/:id/mark-read', async (req,res)=>{
  const me = req.user?.email
  const c = await Conversation.findById(req.params.id)
  if(!c) return res.status(404).json({ error:'Not found' })
  c.messages.forEach(m=>{ if(!m.readBy.includes(me)) m.readBy.push(me) })
  await c.save()
  res.json({ ok:true })
})

export default router 