import mongoose, { Document, Schema, Model } from 'mongoose';

export interface INotificationDocument extends Document {
  user: mongoose.Types.ObjectId;
  type: 'message' | 'listing_sold' | 'listing_liked' | 'price_drop' | 'new_review' | 'payment_received' | 'payment_sent' | 'system' | 'promotion' | 'follow';
  title: string;
  body: string;
  data: Map<string, string>;
  imageUrl: string;
  isRead: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<INotificationDocument>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['message', 'listing_sold', 'listing_liked', 'price_drop', 'new_review', 'payment_received', 'payment_sent', 'system', 'promotion', 'follow'],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    body: {
      type: String,
      required: true,
    },
    data: {
      type: Map,
      of: String,
      default: {},
    },
    imageUrl: {
      type: String,
      default: '',
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, isRead: 1 });

const Notification: Model<INotificationDocument> = mongoose.model<INotificationDocument>(
  'Notification',
  notificationSchema
);
export default Notification;
