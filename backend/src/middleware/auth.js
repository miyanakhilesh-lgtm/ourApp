import jwt from 'jsonwebtoken'

export function signToken(payload){
  const secret = process.env.JWT_SECRET || 'dev_secret_change_me'
  return jwt.sign(payload, secret, { expiresIn: '7d' })
}

export function requireAuth(req, res, next){
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ')? header.slice(7): null
  if(!token) return res.status(401).json({ error:'Unauthorized' })
  try{
    const secret = process.env.JWT_SECRET || 'dev_secret_change_me'
    const decoded = jwt.verify(token, secret)
    req.user = decoded
    return next()
  }catch(e){
    return res.status(401).json({ error:'Invalid token' })
  }
} 