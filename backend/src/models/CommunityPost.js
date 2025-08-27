import mongoose from 'mongoose'

/**
 * CommunityPost model
 *
 * Represents a forum post in the community section.  Posts have a title,
 * body, optional category and author email.  Each post maintains a list
 * of comments where each comment stores the author and the comment text.
 * A like count is maintained to track engagement.  The default
 * Mongoose _id is converted to a string id on JSON output.
 */
const CommentSchema = new mongoose.Schema({
  author: { type: String, default: '' },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: false })

const CommunityPostSchema = new mongoose.Schema({
  title: { type: String, required: true },
  body: { type: String, required: true },
  category: { type: String, default: '' },
  author: { type: String, default: '' },
  likes: { type: Number, default: 0 },
  comments: { type: [CommentSchema], default: [] }
}, { timestamps: true })

CommunityPostSchema.set('toJSON', {
  virtuals: false,
  versionKey: false,
  transform: function (doc, ret) {
    ret.id = String(ret._id)
    delete ret._id
    // transform comment ids if present (comments do not have own _id)
    if (ret.comments) {
      ret.comments = ret.comments.map(c => {
        return {
          author: c.author,
          text: c.text,
          createdAt: (c.createdAt instanceof Date) ? c.createdAt.toISOString() : c.createdAt
        }
      })
    }
    if (ret.createdAt instanceof Date) ret.createdAt = ret.createdAt.toISOString()
    if (ret.updatedAt instanceof Date) ret.updatedAt = ret.updatedAt.toISOString()
    return ret
  }
})

export const CommunityPost = mongoose.model('CommunityPost', CommunityPostSchema)