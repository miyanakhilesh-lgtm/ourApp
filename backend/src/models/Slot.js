import mongoose from 'mongoose'

/**
 * Slot model
 *
 * Represents an interview slot associated with a particular job.  Slots may
 * be created by the recruiter (job owner) and booked by a candidate.  When
 * booked, the `status` field is set to 'booked' and the `by` field stores
 * the email of the candidate who booked the slot.  An 'open' status
 * indicates the slot is available to be booked.  The `when` field stores
 * the date/time string provided by the scheduler.
 */
const SlotSchema = new mongoose.Schema({
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
  when: { type: String, required: true },
  status: { type: String, enum: ['open', 'booked'], default: 'open' },
  by: { type: String, default: '' }
}, { timestamps: true })

SlotSchema.set('toJSON', {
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

export const Slot = mongoose.model('Slot', SlotSchema)