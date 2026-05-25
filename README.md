# REVIVO Marketplace

A premium mobile-first marketplace for reselling bookings, tickets, subscriptions, and services.

## Tech Stack

- **Mobile App**: React Native, Expo, NativeWind (Tailwind CSS v4), Zustand, Socket.IO Client, Stripe React Native
- **Backend**: Node.js, Express, TypeScript, MongoDB (Atlas), Mongoose, Socket.IO, Stripe, Cloudinary
- **Shared**: TypeScript Types

## Folder Structure

```
revivo-marketplace/
├── backend/          # Node.js API
├── mobile/           # React Native App (Expo)
├── admin-panel/      # Web dashboard (Planned)
└── shared/           # Shared TS types
```

## Setup Instructions

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI, Cloudinary, and Stripe keys
npm run dev
```

**To seed the database with mock data:**
```bash
npm run seed
```

### 2. Mobile App Setup

```bash
cd mobile
npm install
cp .env.example .env
# Edit .env with API URLs
npx expo start
```

## Features Implemented

- ✅ Premium UI/UX Design (Red/White minimalistic theme)
- ✅ JWT Authentication Flow
- ✅ Real-time Chat via Socket.IO
- ✅ Listings & Categories
- ✅ Search & Filtering
- ✅ Profile & Saved Items
- ✅ Secure Payment Intents (Stripe)
- ✅ Full MongoDB schema and controllers

## Deployment

The backend is configured for deployment on any Node.js hosting platform (Render, Heroku, AWS). Ensure MongoDB Atlas allows IP access from the hosting provider.
The mobile app can be built using EAS Build:
```bash
eas build -p ios
eas build -p android
```
