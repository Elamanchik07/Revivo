import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IReportDocument extends Document {
  reporter: mongoose.Types.ObjectId;
  reportedUser: mongoose.Types.ObjectId;
  reportedListing: mongoose.Types.ObjectId;
  reason: 'spam' | 'fraud' | 'inappropriate' | 'counterfeit' | 'harassment' | 'other';
  description: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  adminNote: string;
  resolvedBy: mongoose.Types.ObjectId;
  resolvedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReportDocument>(
  {
    reporter: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reportedUser: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    reportedListing: {
      type: Schema.Types.ObjectId,
      ref: 'Listing',
    },
    reason: {
      type: String,
      enum: ['spam', 'fraud', 'inappropriate', 'counterfeit', 'harassment', 'other'],
      required: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'resolved', 'dismissed'],
      default: 'pending',
      index: true,
    },
    adminNote: {
      type: String,
      default: '',
    },
    resolvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    resolvedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });

const Report: Model<IReportDocument> = mongoose.model<IReportDocument>('Report', reportSchema);
export default Report;
