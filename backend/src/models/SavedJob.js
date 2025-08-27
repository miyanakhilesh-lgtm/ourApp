import mongoose from 'mongoose'

/**
 * SavedJob model
 *
 * Represents a mapping between a candidate email and a job that they have
 * favourited/saved.  The combination of email and jobId is unique to prevent
 * duplicates.  Removing a SavedJob document effectively unsaves the job.
 */
const SavedJobSchema = new mongoose.Schema({
  email: { type: String, required: true, index: true },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, index: true }
}, { timestamps: true })

// Ensure a user cannot save the same job twice
SavedJobSchema.index({ email: 1, jobId: 1 }, { unique: true })

SavedJobSchema.set('toJSON', {
  virtuals: false,
  versionKey: false,
  transform: function (doc, ret) {
    ret.id = String(ret._id)
    ret.jobId = String(ret.jobId)
    delete ret._id
    if (ret.createdAt instanceof Date) ret.createdAt = ret.createdAt.toISOString()
    if (ret.updatedAt instanceof Date) ret.updatedAt = ret.updatedAt.toISOString()
    return ret
  }
})

export const SavedJob = mongoose.model('SavedJob', SavedJobSchema)