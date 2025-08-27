import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import './utils/asyncErrors.js'
import { connectDB } from './config/db.js'

import authRoutes from './routes/auth.routes.js'
import jobRoutes from './routes/jobs.routes.js'
import appRoutes from './routes/applications.routes.js'
import msgRoutes from './routes/messages.routes.js'

// custom feature routes
import profileRoutes from './routes/profile.routes.js'
import savedRoutes from './routes/saved.routes.js'
import alertsRoutes from './routes/alerts.routes.js'
import notificationsRoutes from './routes/notifications.routes.js'
import communityRoutes from './routes/community.routes.js'
import glossaryRoutes from './routes/glossary.routes.js'
import companyRoutes from './routes/company.routes.js'
import slotsRoutes from './routes/slots.routes.js'

const app = express()

const PORT = process.env.PORT || 8080
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173'

app.use(cors({ origin: CORS_ORIGIN, credentials: true }))
app.use(helmet())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ limit: '10mb', extended: true }))
app.use(morgan('dev'))

app.get('/api/health', (req,res)=>{ res.json({ ok:true, service:'hhh-backend' }) })

app.use('/api/auth', authRoutes)
app.use('/api/jobs', jobRoutes)
app.use('/api/applications', appRoutes)
app.use('/api/messages', msgRoutes)
// candidate profile and resume
app.use('/api/profile', profileRoutes)
// saved jobs
app.use('/api/saved', savedRoutes)
// candidate alerts
app.use('/api/alerts', alertsRoutes)
// notifications
app.use('/api/notifications', notificationsRoutes)
// community forum
app.use('/api/community', communityRoutes)
// glossary management
app.use('/api/glossary', glossaryRoutes)
// company branding/profile
app.use('/api/company', companyRoutes)
// interview slots
app.use('/api/slots', slotsRoutes)

// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || 500
  const message = err.message || 'Internal Server Error'
  res.status(status).json({ error: message })
})

connectDB().then(()=>{
  app.listen(PORT, ()=>{
    console.log(`API listening on http://localhost:${PORT}`)
  })
}).catch((e)=>{
  console.error('Failed to start server', e)
  process.exit(1)
}) 