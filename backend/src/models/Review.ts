import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IReviewDocument extends Document {
  reviewer: mongoose.Types.ObjectId;
  reviewee: mongoose.Types.ObjectId;
  listing: mongoose.Types.ObjectId;
  transaction: mongoose.Types.ObjectId;
  rating: number;
  comment: string;
  images: string[];
  isVerified: boolean;
  helpfulCount: number;
  response: string;
  respondedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReviewDocument>(
  {
    reviewer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reviewee: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    listing: {
      type: Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
    },
    transaction: {
      type: Schema.Types.ObjectId,
      ref: 'Payment',
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    images: [{ type: String }],
    isVerified: {
      type: Boolean,
      default: false,
    },
    helpfulCount: {
      type: Number,
      default: 0,
    },
    response: {
      type: String,
      maxlength: 500,
      default: '',
    },
    respondedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

reviewSchema.index({ reviewee: 1, createdAt: -1 });
reviewSchema.index({ listing: 1 });
reviewSchema.index({ reviewer: 1, listing: 1 }, { unique: true });

// Update user stats after review
reviewSchema.post('save', async function () {
  const Review = this.constructor as Model<IReviewDocument>;
  const stats = await Review.aggregate([
    { $match: { reviewee: this.reviewee } },
    {
      $group: {
        _id: '$reviewee',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await mongoose.model('User').findByIdAndUpdate(this.reviewee, {
      'stats.rating': Math.round(stats[0].avgRating * 10) / 10,
      'stats.reviewCount': stats[0].count,
    });
  }
});

const Review: Model<IReviewDocument> = mongoose.model<IReviewDocument>('Review', reviewSchema);
export default Review;
