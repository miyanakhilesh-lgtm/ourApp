import mongoose from 'mongoose'

/**
 * Glossary model
 *
 * Stores lists of canonical values used across the application such as
 * skills, locations, experience ranges, domains and functional areas.  A
 * single document with key 'default' holds these arrays.  Additional keys
 * could be used in future to support per‑tenant glossaries.
 */
const GlossarySchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  skills: { type: [String], default: [] },
  locations: { type: [String], default: [] },
  experience: { type: [String], default: [] },
  domains: { type: [String], default: [] },
  functions: { type: [String], default: [] }
}, { timestamps: true })

GlossarySchema.set('toJSON', {
  virtuals: false,
  versionKey: false,
  transform: function (doc, ret) {
    ret.id = String(ret._id)
    delete ret._id
    if (ret.createdAt instanceof Date) ret.createdAt = ret.createdAt.toISOString()
    if (ret.updatedAt instanceof Date) ret.updatedAt = ret.updatedAt.toISOString()
    return ret
  }
})

export const Glossary = mongoose.model('Glossary', GlossarySchema)