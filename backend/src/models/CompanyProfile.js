import mongoose from 'mongoose'

/**
 * CompanyProfile model
 *
 * Unified image asset schema supports both base64 (dataUrl) and cloud (url+key)
 * storage backends. Quota fields enforce per-user limits.
 */
const ImageAssetSchema = new mongoose.Schema({
  source: { type: String, enum: ['base64', 'cloud'], required: true },
  dataUrl: { type: String, default: '' },
  url: { type: String, default: '' },
  provider: { type: String, default: 's3' },
  key: { type: String, default: '' },
  bytes: { type: Number, default: 0 },
  width: { type: Number },
  height: { type: Number },
  format: { type: String },
  alt: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
}, { _id: false })

const CompanyProfileSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, index: true },
  name: { type: String, default: '' },
  tagline: { type: String, default: '' },
  website: { type: String, default: '' },
  about: { type: String, default: '' },

  logo: { type: ImageAssetSchema, default: null },
  gallery: { type: [ImageAssetSchema], default: [] },

  // Quotas
  bytesUsed: { type: Number, default: 0 },
  galleryMax: { type: Number, default: 5 }
}, { timestamps: true })

CompanyProfileSchema.set('toJSON', {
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

export const CompanyProfile = mongoose.model('CompanyProfile', CompanyProfileSchema)