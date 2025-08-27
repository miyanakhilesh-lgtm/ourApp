import mongoose from 'mongoose'

const ApplicationSchema = new mongoose.Schema({
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
  email: { type: String, required: true, index: true },
  status: { type: String, enum: ['applied','shortlisted','selected','interview','hired','rejected'], default: 'applied' },
  candidate: {
    name: { type: String, default: '' },
    skills: { type: [String], default: [] }
  },
  resumeUrl: { type: String, default: '' },
  resumeDataUrl: { type: String, default: '' },
  history: [{ when: String, from: String, to: String }]
}, { timestamps: true })

ApplicationSchema.index({ jobId: 1, email: 1 }, { unique: true })

ApplicationSchema.set('toJSON', {
  virtuals: false,
  versionKey: false,
  transform: function(doc, ret){
    ret.id = String(ret._id)
    ret.jobId = String(ret.jobId)
    delete ret._id
    if(ret.createdAt instanceof Date) ret.createdAt = ret.createdAt.toISOString()
    if(ret.updatedAt instanceof Date) ret.updatedAt = ret.updatedAt.toISOString()
    return ret
  }
})

export const Application = mongoose.model('Application', ApplicationSchema) 