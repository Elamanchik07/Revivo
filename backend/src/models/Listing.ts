import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IListingDocument extends Document {
  title: string;
  description: string;
  price: number;
  originalPrice: number;
  currency: string;
  category: mongoose.Types.ObjectId;
  seller: mongoose.Types.ObjectId;
  buyer: mongoose.Types.ObjectId;
  images: string[];
  condition: 'new' | 'like_new' | 'good' | 'fair';
  status: 'active' | 'sold' | 'expired' | 'draft' | 'suspended' | 'pending';
  tags: string[];
  location: {
    type: string;
    coordinates: [number, number];
    address: string;
    city: string;
    country: string;
  };
  expiryDate: Date;
  transferMethod: 'digital' | 'physical' | 'both';
  details: Map<string, string>;
  stats: {
    views: number;
    favorites: number;
    shares: number;
  };
  isFeatured: boolean;
  isPromoted: boolean;
  promotedUntil: Date;
  favoritedBy: mongoose.Types.ObjectId[];
  reportCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const listingSchema = new Schema<IListingDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
      index: 'text',
    },
    description: {
      type: String,
      required: true,
      maxlength: 5000,
      index: 'text',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    originalPrice: {
      type: Number,
      min: 0,
      default: 0,
    },
    currency: {
      type: String,
      default: 'USD',
      enum: ['USD', 'EUR', 'GBP', 'KZT', 'RUB'],
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    seller: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    buyer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    images: {
      type: [String],
      validate: {
        validator: (v: string[]) => v.length <= 10,
        message: 'Maximum 10 images allowed',
      },
    },
    condition: {
      type: String,
      enum: ['new', 'like_new', 'good', 'fair'],
      default: 'good',
    },
    status: {
      type: String,
      enum: ['active', 'sold', 'expired', 'draft', 'suspended', 'pending'],
      default: 'active',
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
      },
      address: { type: String, default: '' },
      city: { type: String, default: '' },
      country: { type: String, default: '' },
    },
    expiryDate: {
      type: Date,
    },
    transferMethod: {
      type: String,
      enum: ['digital', 'physical', 'both'],
      default: 'digital',
    },
    details: {
      type: Map,
      of: String,
      default: {},
    },
    stats: {
      views: { type: Number, default: 0 },
      favorites: { type: Number, default: 0 },
      shares: { type: Number, default: 0 },
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isPromoted: {
      type: Boolean,
      default: false,
    },
    promotedUntil: {
      type: Date,
    },
    favoritedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    reportCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        const r = ret as any;
        delete r.__v;
        delete r.favoritedBy;
        return r;
      },
    },
  }
);

// ── Indexes ─────────────────────────────────
listingSchema.index({ 'location.coordinates': '2dsphere' });
listingSchema.index({ price: 1 });
listingSchema.index({ createdAt: -1 });
listingSchema.index({ status: 1, category: 1, price: 1 });
listingSchema.index({ seller: 1, status: 1 });
listingSchema.index({ '$**': 'text' });

// ── Virtuals ────────────────────────────────
listingSchema.virtual('discount').get(function () {
  if (this.originalPrice && this.originalPrice > this.price) {
    return Math.round(((this.originalPrice - this.price) / this.originalPrice) * 100);
  }
  return 0;
});

listingSchema.set('toJSON', { virtuals: true });
listingSchema.set('toObject', { virtuals: true });

const Listing: Model<IListingDocument> = mongoose.model<IListingDocument>('Listing', listingSchema);
export default Listing;
