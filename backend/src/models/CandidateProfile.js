import mongoose from 'mongoose'

/**
 * CandidateProfile model
 *
 * Stores extended profile information for a candidate beyond what is kept on
 * the core User record.  Each document is keyed by the candidate's email.
 * Resume data is persisted here as a base64 encoded data URL via the
 * `resumeDataUrl` field.  Skills are stored as an array of strings.
 */
const CandidateProfileSchema = new mongoose.Schema({
  // candidate email.  This field is indexed and unique to ensure each
  // candidate has at most one profile document.
  email: { type: String, required: true, unique: true, index: true },
  name: { type: String, default: '' },
  title: { type: String, default: '' },
  skills: { type: [String], default: [] },
  location: { type: String, default: '' },
  phone: { type: String, default: '' },
  summary: { type: String, default: '' },
  // base64 encoded resume content (e.g. data URL)
  resumeDataUrl: { type: String, default: '' }
}, { timestamps: true })

// Transform output to hide internal MongoDB fields and expose id
CandidateProfileSchema.set('toJSON', {
  virtuals: false,
  versionKey: false,
  transform: function (doc, ret) {
    ret.id = String(ret._id)
    delete ret._id
    // convert date objects to ISO strings for consistency
    if (ret.createdAt instanceof Date) ret.createdAt = ret.createdAt.toISOString()
    if (ret.updatedAt instanceof Date) ret.updatedAt = ret.updatedAt.toISOString()
    return ret
  }
})

export const CandidateProfile = mongoose.model('CandidateProfile', CandidateProfileSchema)