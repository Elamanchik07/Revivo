export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5001/api/v1';
export const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'http://localhost:5001';
export const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';

export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
    ME: '/auth/me',
    LOGOUT: '/auth/logout',
  },
  LISTINGS: {
    BASE: '/listings',
    FEATURED: '/listings/featured',
    TRENDING: '/listings/trending',
    CATEGORIES: '/listings/categories',
    MY: '/listings/my',
    SEARCH: '/listings/search',
  },
  MESSAGES: {
    CONVERSATIONS: '/messages',
    CREATE: '/messages/conversation',
    UNREAD: '/messages/unread',
  },
  USERS: {
    PROFILE: '/users',
    SAVED: '/users/saved',
    AVATAR: '/users/avatar',
  },
  PAYMENTS: {
    INTENT: '/payments/create-intent',
    CONFIRM: '/payments/confirm',
    WALLET: '/payments/wallet',
    TRANSACTIONS: '/payments/transactions',
  },
  NOTIFICATIONS: {
    BASE: '/notifications',
    READ_ALL: '/notifications/read-all',
  }
};
