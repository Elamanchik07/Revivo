import mongoose, { Document, Schema, Model } from 'mongoose';

export interface ICategoryDocument extends Document {
  name: string;
  slug: string;
  icon: string;
  color: string;
  image: string;
  description: string;
  listingCount: number;
  isActive: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategoryDocument>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    icon: {
      type: String,
      required: true,
    },
    color: {
      type: String,
      default: '#E53935',
    },
    image: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      default: '',
    },
    listingCount: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

categorySchema.index({ order: 1 });

const Category: Model<ICategoryDocument> = mongoose.model<ICategoryDocument>('Category', categorySchema);
export default Category;
