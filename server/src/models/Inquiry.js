import mongoose from 'mongoose'
import { INQUIRY_TYPES, INQUIRY_STATUSES } from '../constants.js'

// One model for every public form: contact messages, catering requests and chef applications
const inquirySchema = new mongoose.Schema(
  {
    type: { type: String, enum: INQUIRY_TYPES, required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },   // extra fields that depend on the type
    status: { type: String, enum: INQUIRY_STATUSES, default: 'new' },
  },
  { timestamps: true }
)

inquirySchema.index({ createdAt: -1 })

inquirySchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v
    return ret
  },
})

export default mongoose.model('Inquiry', inquirySchema)
