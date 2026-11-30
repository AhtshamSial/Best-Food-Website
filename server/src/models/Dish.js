import mongoose from 'mongoose'
import { CATEGORIES } from '../constants.js'

const dishSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], unique: true, trim: true, minlength: 2, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    price: { type: Number, required: [true, 'Price is required'], min: [0.01, 'Price must be greater than 0'] },
    category: { type: String, enum: CATEGORIES, required: [true, 'Category is required'] },
    image: { type: String, required: [true, 'Image is required'], trim: true },
    spotlightImage: { type: String, trim: true, default: '' },   // transparent cut-out for the menu carousel
    isAvailable: { type: Boolean, default: true },               // hidden from the menu when false
    isFeatured: { type: Boolean, default: false },               // shown on the home page
  },
  { timestamps: true }
)

dishSchema.index({ category: 1, isAvailable: 1 })

dishSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v
    return ret
  },
})

export default mongoose.model('Dish', dishSchema)
