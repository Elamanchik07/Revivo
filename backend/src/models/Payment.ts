import mongoose, { Document, Schema, Model } from 'mongoose';

// ── Payment ─────────────────────────────────
export interface IPaymentDocument extends Document {
  buyer: mongoose.Types.ObjectId;
  seller: mongoose.Types.ObjectId;
  listing: mongoose.Types.ObjectId;
  amount: number;
  platformFee: number;
  sellerAmount: number;
  currency: string;
  status: 'pending' | 'processing' | 'escrow' | 'completed' | 'failed' | 'refunded' | 'cancelled';
  stripePaymentIntentId: string;
  stripeTransferId: string;
  escrowReleasedAt: Date;
  refundReason: string;
  metadata: Map<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPaymentDocument>(
  {
    buyer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    seller: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    listing: {
      type: Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    platformFee: {
      type: Number,
      default: 0,
    },
    sellerAmount: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'escrow', 'completed', 'failed', 'refunded', 'cancelled'],
      default: 'pending',
      index: true,
    },
    stripePaymentIntentId: {
      type: String,
      default: '',
    },
    stripeTransferId: {
      type: String,
      default: '',
    },
    escrowReleasedAt: {
      type: Date,
    },
    refundReason: {
      type: String,
      default: '',
    },
    metadata: {
      type: Map,
      of: String,
      default: {},
    },
  },
  { timestamps: true }
);

paymentSchema.index({ createdAt: -1 });

export const Payment: Model<IPaymentDocument> = mongoose.model<IPaymentDocument>(
  'Payment',
  paymentSchema
);

// ── Transaction ─────────────────────────────
export interface ITransactionDocument extends Document {
  user: mongoose.Types.ObjectId;
  type: 'deposit' | 'withdrawal' | 'sale' | 'purchase' | 'refund' | 'fee' | 'payout';
  amount: number;
  currency: string;
  description: string;
  reference: string;
  relatedPayment: mongoose.Types.ObjectId;
  status: 'pending' | 'completed' | 'failed';
  createdAt: Date;
}

const transactionSchema = new Schema<ITransactionDocument>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['deposit', 'withdrawal', 'sale', 'purchase', 'refund', 'fee', 'payout'],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    description: {
      type: String,
      required: true,
    },
    reference: {
      type: String,
      default: '',
    },
    relatedPayment: {
      type: Schema.Types.ObjectId,
      ref: 'Payment',
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'completed',
    },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, createdAt: -1 });

export const Transaction: Model<ITransactionDocument> = mongoose.model<ITransactionDocument>(
  'Transaction',
  transactionSchema
);
