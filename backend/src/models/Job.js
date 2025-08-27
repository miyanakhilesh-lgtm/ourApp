import mongoose from 'mongoose'

const JobSchema = new mongoose.Schema({
  title: { type: String, required: true },
  company: { type: String, required: true },
  department: { type: String, default: '' },
  location: { type: String, default: 'Remote' },
  workMode: { type: String, default: '' },
  type: { type: String, default: 'Full-time' },
  seniority: { type: String, default: '' },
  salary: { type: String, default: '' },
  salaryMin: { type: String, default: '' },
  salaryMax: { type: String, default: '' },
  currency: { type: String, default: '' },
  experience: { type: String, default: '' },
  tags: { type: [String], default: [] },
  description: { type: String, default: '' },
  responsibilities: { type: [String], default: [] },
  requirements: { type: [String], default: [] },
  application: {
    url: { type: String, default: '' },
    email: { type: String, default: '' }
  },
  deadline: { type: String, default: '' },
  ownerEmail: { type: String, index: true, required: true },
  views: { type: Number, default: 0 },
  featured: { type: Boolean, default: false },
  archived: { type: Boolean, default: false },
  logo: { type: String, default: '' },
  domain: { type: String, default: '' },
  functionalArea: { type: String, default: '' },
  companyTagline: { type: String, default: '' },
  companyWebsite: { type: String, default: '' },
  companyDesc: { type: String, default: '' },
  companyImages: { type: [String], default: [] }
}, { timestamps: { createdAt: 'postedAt', updatedAt: 'updatedAt' } })

JobSchema.set('toJSON', {
  virtuals: false,
  versionKey: false,
  transform: function(doc, ret){
    ret.id = String(ret._id)
    delete ret._id
    if(ret.postedAt instanceof Date) ret.postedAt = ret.postedAt.toISOString()
    if(ret.updatedAt instanceof Date) ret.updatedAt = ret.updatedAt.toISOString()
    return ret
  }
})

export const Job = mongoose.model('Job', JobSchema) 