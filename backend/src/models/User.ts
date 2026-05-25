import mongoose, { Document, Schema, Model } from 'mongoose';
import bcrypt from 'bcryptjs';

// ── Interface ───────────────────────────────
export interface IUserDocument extends Document {
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  password?: string;
  avatar: string;
  bio: string;
  phone: string;
  role: 'user' | 'admin' | 'moderator';
  isVerified: boolean;
  isEmailVerified: boolean;
  isBanned: boolean;
  banReason: string;
  provider: 'local' | 'google' | 'apple';
  providerId: string;
  location: {
    type: string;
    coordinates: [number, number];
    address: string;
    city: string;
    country: string;
  };
  wallet: {
    balance: number;
    currency: string;
    stripeCustomerId: string;
    stripeConnectAccountId: string;
  };
  stats: {
    totalListings: number;
    totalSales: number;
    totalPurchases: number;
    rating: number;
    reviewCount: number;
    followersCount: number;
    followingCount: number;
  };
  preferences: {
    language: string;
    currency: string;
    darkMode: boolean;
    pushNotifications: boolean;
    emailNotifications: boolean;
  };
  followers: mongoose.Types.ObjectId[];
  following: mongoose.Types.ObjectId[];
  savedListings: mongoose.Types.ObjectId[];
  fcmToken: string;
  refreshTokens: string[];
  otpCode: string;
  otpExpiry: Date;
  resetPasswordToken: string;
  resetPasswordExpiry: Date;
  lastSeen: Date;
  createdAt: Date;
  updatedAt: Date;
  
  comparePassword(candidatePassword: string): Promise<boolean>;
  toPublicProfile(): any;
}

// ── Schema ──────────────────────────────────
const userSchema = new Schema<IUserDocument>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      index: true,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    password: {
      type: String,
      minlength: 8,
      select: false,
    },
    avatar: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      maxlength: 500,
      default: '',
    },
    phone: {
      type: String,
      default: '',
    },
    role: {
      type: String,
      enum: ['user', 'admin', 'moderator'],
      default: 'user',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
    banReason: {
      type: String,
      default: '',
    },
    provider: {
      type: String,
      enum: ['local', 'google', 'apple'],
      default: 'local',
    },
    providerId: {
      type: String,
      default: '',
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
    wallet: {
      balance: { type: Number, default: 0 },
      currency: { type: String, default: 'USD' },
      stripeCustomerId: { type: String, default: '' },
      stripeConnectAccountId: { type: String, default: '' },
    },
    stats: {
      totalListings: { type: Number, default: 0 },
      totalSales: { type: Number, default: 0 },
      totalPurchases: { type: Number, default: 0 },
      rating: { type: Number, default: 0, min: 0, max: 5 },
      reviewCount: { type: Number, default: 0 },
      followersCount: { type: Number, default: 0 },
      followingCount: { type: Number, default: 0 },
    },
    preferences: {
      language: { type: String, default: 'en' },
      currency: { type: String, default: 'USD' },
      darkMode: { type: Boolean, default: false },
      pushNotifications: { type: Boolean, default: true },
      emailNotifications: { type: Boolean, default: true },
    },
    followers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    savedListings: [{ type: Schema.Types.ObjectId, ref: 'Listing' }],
    fcmToken: { type: String, default: '' },
    refreshTokens: [{ type: String }],
    otpCode: { type: String, default: '' },
    otpExpiry: { type: Date },
    resetPasswordToken: { type: String, default: '' },
    resetPasswordExpiry: { type: Date },
    lastSeen: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        const r = ret as any;
        delete r.password;
        delete r.refreshTokens;
        delete r.otpCode;
        delete r.otpExpiry;
        delete r.resetPasswordToken;
        delete r.resetPasswordExpiry;
        delete r.__v;
        return r;
      },
    },
  }
);

// ── Indexes ─────────────────────────────────
userSchema.index({ 'location.coordinates': '2dsphere' });
userSchema.index({ createdAt: -1 });
userSchema.index({ 'stats.rating': -1 });

// ── Pre-save Hook ───────────────────────────
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ── Methods ─────────────────────────────────
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toPublicProfile = function () {
  return {
    _id: this._id,
    username: this.username,
    firstName: this.firstName,
    lastName: this.lastName,
    avatar: this.avatar,
    bio: this.bio,
    isVerified: this.isVerified,
    stats: this.stats,
    createdAt: this.createdAt,
  };
};

// ── Model ───────────────────────────────────
const User: Model<IUserDocument> = mongoose.model<IUserDocument>('User', userSchema);
export default User;
