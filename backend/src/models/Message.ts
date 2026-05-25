import mongoose, { Document, Schema, Model } from 'mongoose';

// ── Conversation ────────────────────────────
export interface IConversationDocument extends Document {
  participants: mongoose.Types.ObjectId[];
  listing: mongoose.Types.ObjectId;
  lastMessage: mongoose.Types.ObjectId;
  lastMessageAt: Date;
  unreadCounts: Map<string, number>;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversationDocument>(
  {
    participants: [{
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    }],
    listing: {
      type: Schema.Types.ObjectId,
      ref: 'Listing',
    },
    lastMessage: {
      type: Schema.Types.ObjectId,
      ref: 'Message',
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });
conversationSchema.index({ participants: 1, listing: 1 }, { unique: true });

export const Conversation: Model<IConversationDocument> = mongoose.model<IConversationDocument>(
  'Conversation',
  conversationSchema
);

// ── Message ─────────────────────────────────
export interface IMessageDocument extends Document {
  conversation: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  content: string;
  type: 'text' | 'image' | 'system' | 'offer';
  metadata: {
    imageUrl: string;
    offerAmount: number;
    listingId: mongoose.Types.ObjectId;
  };
  readBy: mongoose.Types.ObjectId[];
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessageDocument>(
  {
    conversation: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 5000,
    },
    type: {
      type: String,
      enum: ['text', 'image', 'system', 'offer'],
      default: 'text',
    },
    metadata: {
      imageUrl: { type: String, default: '' },
      offerAmount: { type: Number, default: 0 },
      listingId: { type: Schema.Types.ObjectId, ref: 'Listing' },
    },
    readBy: [{
      type: Schema.Types.ObjectId,
      ref: 'User',
    }],
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

messageSchema.index({ conversation: 1, createdAt: -1 });

export const Message: Model<IMessageDocument> = mongoose.model<IMessageDocument>(
  'Message',
  messageSchema
);
