// ============================================
// REVIVO Marketplace - Shared Types
// ============================================

// ── User Types ──────────────────────────────
export interface IUser {
  _id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  bio?: string;
  phone?: string;
  role: 'user' | 'admin' | 'moderator';
  isVerified: boolean;
  isEmailVerified: boolean;
  provider: 'local' | 'google' | 'apple';
  providerId?: string;
  location?: {
    type: 'Point';
    coordinates: [number, number];
    address?: string;
    city?: string;
    country?: string;
  };
  wallet: {
    balance: number;
    currency: string;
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
  fcmToken?: string;
  lastSeen?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserPublic {
  _id: string;
  username: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  bio?: string;
  isVerified: boolean;
  stats: IUser['stats'];
  createdAt: Date;
}

// ── Category Types ──────────────────────────
export type CategorySlug =
  | 'travel'
  | 'tickets'
  | 'fitness'
  | 'hotels'
  | 'electronics'
  | 'gaming'
  | 'subscriptions'
  | 'education'
  | 'events'
  | 'others';

export interface ICategory {
  _id: string;
  name: string;
  slug: CategorySlug;
  icon: string;
  color: string;
  description: string;
  listingCount: number;
  isActive: boolean;
}

// ── Listing Types ───────────────────────────
export type ListingStatus = 'active' | 'sold' | 'expired' | 'draft' | 'suspended' | 'pending';
export type ListingCondition = 'new' | 'like_new' | 'good' | 'fair';

export interface IListing {
  _id: string;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  currency: string;
  category: ICategory;
  seller: IUserPublic;
  images: string[];
  condition: ListingCondition;
  status: ListingStatus;
  tags: string[];
  location?: {
    type: 'Point';
    coordinates: [number, number];
    address?: string;
    city?: string;
    country?: string;
  };
  expiryDate?: Date;
  transferMethod: 'digital' | 'physical' | 'both';
  details: Record<string, string>;
  stats: {
    views: number;
    favorites: number;
    shares: number;
  };
  isFeatured: boolean;
  isPromoted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IListingCreate {
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  currency?: string;
  category: string;
  images: string[];
  condition: ListingCondition;
  tags?: string[];
  location?: {
    coordinates: [number, number];
    address?: string;
    city?: string;
    country?: string;
  };
  expiryDate?: string;
  transferMethod: 'digital' | 'physical' | 'both';
  details?: Record<string, string>;
}

// ── Message Types ───────────────────────────
export interface IMessage {
  _id: string;
  conversation: string;
  sender: IUserPublic;
  content: string;
  type: 'text' | 'image' | 'system' | 'offer';
  metadata?: {
    imageUrl?: string;
    offerAmount?: number;
    listingId?: string;
  };
  readBy: string[];
  createdAt: Date;
}

export interface IConversation {
  _id: string;
  participants: IUserPublic[];
  listing?: IListing;
  lastMessage?: IMessage;
  unreadCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ── Review Types ────────────────────────────
export interface IReview {
  _id: string;
  reviewer: IUserPublic;
  reviewee: string;
  listing: string;
  rating: number;
  comment: string;
  images?: string[];
  isVerified: boolean;
  createdAt: Date;
}

// ── Payment Types ───────────────────────────
export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'refunded' | 'cancelled';

export interface IPayment {
  _id: string;
  buyer: string;
  seller: string;
  listing: string;
  amount: number;
  platformFee: number;
  sellerAmount: number;
  currency: string;
  status: PaymentStatus;
  stripePaymentIntentId?: string;
  stripeTransferId?: string;
  escrowReleasedAt?: Date;
  refundReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITransaction {
  _id: string;
  user: string;
  type: 'deposit' | 'withdrawal' | 'sale' | 'purchase' | 'refund' | 'fee' | 'payout';
  amount: number;
  currency: string;
  description: string;
  reference?: string;
  status: 'pending' | 'completed' | 'failed';
  createdAt: Date;
}

// ── Notification Types ──────────────────────
export type NotificationType =
  | 'message'
  | 'listing_sold'
  | 'listing_liked'
  | 'price_drop'
  | 'new_review'
  | 'payment_received'
  | 'payment_sent'
  | 'system'
  | 'promotion';

export interface INotification {
  _id: string;
  user: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, string>;
  imageUrl?: string;
  isRead: boolean;
  createdAt: Date;
}

// ── API Response Types ──────────────────────
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: IUser;
  tokens: AuthTokens;
}

// ── Filter/Search Types ─────────────────────
export interface ListingFilters {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: ListingCondition;
  location?: {
    lat: number;
    lng: number;
    radius: number;
  };
  sort?: 'newest' | 'oldest' | 'price_asc' | 'price_desc' | 'popular';
  search?: string;
  status?: ListingStatus;
  page?: number;
  limit?: number;
}

// ── Socket Event Types ──────────────────────
export interface SocketEvents {
  // Client to Server
  'join:conversation': { conversationId: string };
  'leave:conversation': { conversationId: string };
  'message:send': { conversationId: string; content: string; type: string };
  'message:read': { conversationId: string; messageId: string };
  'typing:start': { conversationId: string };
  'typing:stop': { conversationId: string };
  
  // Server to Client
  'message:new': IMessage;
  'message:read:update': { messageId: string; readBy: string[] };
  'typing:update': { conversationId: string; userId: string; isTyping: boolean };
  'user:online': { userId: string };
  'user:offline': { userId: string };
  'notification:new': INotification;
}
