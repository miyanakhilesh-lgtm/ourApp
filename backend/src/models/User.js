import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['candidate','employer','admin'], default: 'candidate' },
  name: { type: String, default: '' },
  company: { type: String, default: '' }
}, { timestamps: true })

UserSchema.methods.verifyPassword = function(password){
  return bcrypt.compare(password, this.passwordHash)
}

UserSchema.statics.hashPassword = async function(password){
  const salt = await bcrypt.genSalt(10)
  return bcrypt.hash(password, salt)
}

UserSchema.set('toJSON', {
  virtuals: false,
  versionKey: false,
  transform: function(doc, ret){
    ret.id = String(ret._id)
    delete ret._id
    delete ret.passwordHash
    return ret
  }
})

export const User = mongoose.model('User', UserSchema) 