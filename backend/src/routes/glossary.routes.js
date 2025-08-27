import express from 'express'
import { Glossary } from '../models/Glossary.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

// Default glossary values mirrored from the frontend for initial seeding
const DEFAULT_SKILLS = [
  'React','Next.js','React Native','Node.js','Express','JavaScript','TypeScript','HTML','CSS',
  'Java','Spring','Kotlin','Android','Swift','iOS','Objective-C',
  'Python','Django','Flask','FastAPI','Pandas','NumPy','Airflow',
  'Go','C#','.NET','C++','Ruby','Rails','PHP','Laravel',
  'SQL','PostgreSQL','MySQL','SQL Server','MongoDB','Redis','Elasticsearch','GraphQL','REST',
  'Docker','Kubernetes','AWS','Azure','GCP','Terraform','Ansible','CI/CD','Jenkins','GitHub Actions',
  'DevOps','SRE','QA','Automation Testing','Cypress','Playwright','Selenium','Jest','Vitest',
  'Big Data','Spark','Hadoop','Kafka','Hive','ETL','Data Engineering',
  'Data Science','Machine Learning','Deep Learning','NLP','Computer Vision','MLOps',
  'Tableau','Power BI','Excel','Looker','Metabase','Analytics',
  'Salesforce','SAP','Oracle','ServiceNow',
  'Figma','Adobe XD','Sketch','Illustrator','Photoshop','UI/UX','Interaction Design',
  'Product Management','Agile','Scrum','Jira','Confluence','Project Management','Business Analysis',
  'Marketing','SEO','SEM','Content','Copywriting','Email Marketing','Performance Marketing','Growth',
  'Sales','Business Development','Account Management','Lead Generation','Inside Sales',
  'Customer Support','Customer Success','Operations','Procurement','Vendor Management',
  'Finance','Accounting','Taxation','FP&A','Audit','Compliance','Legal'
]

const DEFAULT_LOCATIONS = [
  'Bengaluru, IN','Hyderabad, IN','Pune, IN','Mumbai, IN','Delhi, IN','Noida, IN','Gurugram, IN','Chennai, IN','Kolkata, IN','Ahmedabad, IN',
  'Jaipur, IN','Indore, IN','Nagpur, IN','Kochi, IN','Coimbatore, IN','Chandigarh, IN','Bhubaneswar, IN','Lucknow, IN','Surat, IN',
  'Remote'
]

const DEFAULT_EXPERIENCE = [
  '0-1 years','1-3 years','2-5 years','4-6 years','5-8 years','7-10 years','10-12 years','12-16 years','16-20 years','20-30 years','30+ years'
]

const DEFAULT_DOMAINS = [
  'IT & Software','SaaS','AI/ML','Cybersecurity','FinTech','BFSI','HealthTech','EdTech','E-commerce','Logistics & Supply Chain',
  'Manufacturing','Retail','Telecom','Media & Entertainment','Travel & Hospitality','Real Estate','Energy','Gaming','Agritech',
  'Automotive','Pharma/Biotech','Customer Support'
]

const DEFAULT_FUNCTIONS = [
  'Engineering','Product Management','Design','Data Science/Analytics','Quality Assurance','DevOps/SRE','IT Support',
  'Marketing','Growth/Performance','Content','Sales','Business Development','Customer Success','Operations','Supply Chain/Logistics',
  'Finance & Accounting','Human Resources','Recruitment/Talent Acquisition','Legal & Compliance','Administration',
  'Project/Program Management','Consulting','Research','Education/Training'
]

// Utility to ensure unique sorted lists
const uniqSorted = (arr) => Array.from(new Set((arr || []).map(s => String(s).trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b))

/**
 * Helper to fetch the default glossary document, seeding it if necessary.  When
 * the document does not exist a new one is created with default values.
 */
async function ensureGlossary() {
  let g = await Glossary.findOne({ key: 'default' })
  if (!g) {
    g = await Glossary.create({
      key: 'default',
      skills: DEFAULT_SKILLS,
      locations: DEFAULT_LOCATIONS,
      experience: DEFAULT_EXPERIENCE,
      domains: DEFAULT_DOMAINS,
      functions: DEFAULT_FUNCTIONS
    })
  }
  return g
}

/**
 * GET /api/glossary
 *
 * Retrieve the glossary lists.  If no glossary exists the defaults are
 * returned and persisted.  Does not require authentication.
 */
router.get('/', async (req, res) => {
  const g = await ensureGlossary()
  res.json({
    skills: g.skills,
    locations: g.locations,
    experience: g.experience,
    domains: g.domains,
    functions: g.functions
  })
})

/**
 * PUT /api/glossary
 *
 * Update one or more glossary lists.  Only admin users are permitted to
 * modify the glossary.  The request body may include skills, locations,
 * experience, domains or functions arrays.  If provided, the lists are
 * de-duplicated and sorted.  Returns the updated glossary.
 */
router.put('/', requireAuth, async (req, res) => {
  // Only allow admins to update the glossary
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' })
  }
  const g = await ensureGlossary()
  const { skills, locations, experience, domains, functions } = req.body || {}
  if (Array.isArray(skills)) g.skills = uniqSorted(skills)
  if (Array.isArray(locations)) g.locations = uniqSorted(locations)
  if (Array.isArray(experience)) g.experience = uniqSorted(experience)
  if (Array.isArray(domains)) g.domains = uniqSorted(domains)
  if (Array.isArray(functions)) g.functions = uniqSorted(functions)
  await g.save()
  res.json({
    skills: g.skills,
    locations: g.locations,
    experience: g.experience,
    domains: g.domains,
    functions: g.functions
  })
})

/**
 * POST /api/glossary/reset
 *
 * Reset the glossary to the default values.  Only admin users may reset
 * the glossary.  Returns the reset glossary.
 */
router.post('/reset', requireAuth, async (req, res) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' })
  }
  const g = await Glossary.findOneAndUpdate(
    { key: 'default' },
    {
      skills: DEFAULT_SKILLS,
      locations: DEFAULT_LOCATIONS,
      experience: DEFAULT_EXPERIENCE,
      domains: DEFAULT_DOMAINS,
      functions: DEFAULT_FUNCTIONS
    },
    { new: true, upsert: true }
  )
  res.json({
    skills: g.skills,
    locations: g.locations,
    experience: g.experience,
    domains: g.domains,
    functions: g.functions
  })
})

export default router