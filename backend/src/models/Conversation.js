import mongoose from 'mongoose'

const MessageSchema = new mongoose.Schema({
  _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
  sender: { type: String, required: true },
  body: { type: String, required: true },
  ts: { type: Date, default: Date.now },
  readBy: { type: [String], default: [] }
}, { _id: false })

const ConversationSchema = new mongoose.Schema({
  participants: { type: [String], index: true },
  lastTs: { type: Date, default: Date.now },
  messages: { type: [MessageSchema], default: [] }
}, { timestamps: true })

ConversationSchema.set('toJSON', {
  virtuals: false,
  versionKey: false,
  transform: function(doc, ret){
    ret.id = String(ret._id)
    delete ret._id
    if(ret.lastTs instanceof Date) ret.lastTs = ret.lastTs.toISOString()
    if(Array.isArray(ret.messages)){
      ret.messages = ret.messages.map(m=>({
        id: String(m._id || ''),
        sender: m.sender,
        body: m.body,
        ts: (m.ts instanceof Date) ? m.ts.toISOString() : m.ts,
        readBy: m.readBy || []
      }))
    }
    return ret
  }
})

export const Conversation = mongoose.model('Conversation', ConversationSchema) 