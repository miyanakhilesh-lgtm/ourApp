import mongoose from 'mongoose'

/**
 * Notification model
 *
 * Represents a message delivered to a user.  Notifications are keyed by the
 * recipient's email.  Each notification has a type (info, application, etc.),
 * a title, body, optional link and a read flag.  The `when` field stores
 * when the notification was generated.
 */
const NotificationSchema = new mongoose.Schema({
  to: { type: String, required: true, index: true },
  type: { type: String, default: 'info' },
  title: { type: String, required: true },
  body: { type: String, default: '' },
  link: { type: String, default: '' },
  read: { type: Boolean, default: false },
  when: { type: Date, default: Date.now }
}, { timestamps: true })

NotificationSchema.set('toJSON', {
  virtuals: false,
  versionKey: false,
  transform: function (doc, ret) {
    ret.id = String(ret._id)
    delete ret._id
    // convert date fields to ISO strings
    if (ret.when instanceof Date) ret.when = ret.when.toISOString()
    if (ret.createdAt instanceof Date) ret.createdAt = ret.createdAt.toISOString()
    if (ret.updatedAt instanceof Date) ret.updatedAt = ret.updatedAt.toISOString()
    return ret
  }
})

export const Notification = mongoose.model('Notification', NotificationSchema)