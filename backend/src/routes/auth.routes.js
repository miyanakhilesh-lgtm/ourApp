import express from 'express'
import { User } from '../models/User.js'
import { signToken } from '../middleware/auth.js'

const router = express.Router()

router.post('/register', async (req,res)=>{
  const { email, password, role='candidate', name='', company='' } = req.body || {}
  if(!email || !password) return res.status(400).json({ error:'Email and password required' })
  const exists = await User.findOne({ email })
  if(exists) return res.status(409).json({ error:'Account already exists' })
  const passwordHash = await User.hashPassword(password)
  const user = await User.create({ email, passwordHash, role, name, company })
  const token = signToken({ id:user._id, email:user.email, role:user.role, name:user.name, company:user.company })
  res.json({ token, user: { id:user._id, email:user.email, role:user.role, name:user.name, company:user.company } })
})

router.post('/login', async (req,res)=>{
  const { email, password } = req.body || {}
  const user = await User.findOne({ email })
  if(!user) return res.status(401).json({ error:'Invalid credentials' })
  const ok = await user.verifyPassword(password||'')
  if(!ok) return res.status(401).json({ error:'Invalid credentials' })
  const token = signToken({ id:user._id, email:user.email, role:user.role, name:user.name, company:user.company })
  res.json({ token, user: { id:user._id, email:user.email, role:user.role, name:user.name, company:user.company } })
})

export default router 