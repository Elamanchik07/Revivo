import { Request, Response, NextFunction } from 'express';
import Listing from '../models/Listing';
import Category from '../models/Category';
import User from '../models/User';
import { AppError } from '../middleware/error';
import cloudinary from '../config/cloudinary';

// ── Create Listing ──────────────────────────
export const createListing = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, description, price, originalPrice, currency, category, condition, tags, expiryDate, transferMethod, details } = req.body;

    // location / tags / details may arrive as JSON strings via multipart FormData,
    // since FormData only supports string values. Parse them back into objects/arrays here.
    const parseMaybeJson = (val: any): any => {
      if (val == null || typeof val !== 'string') return val;
      const trimmed = val.trim();
      if (!trimmed) return undefined;
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try { return JSON.parse(trimmed); } catch { return val; }
      }
      return val;
    };

    const location: any = parseMaybeJson(req.body.location);
    const parsedTags: any = Array.isArray(tags) ? tags : parseMaybeJson(tags);
    const parsedDetails: any = parseMaybeJson(details);

    // Verify category exists
    const categoryDoc = await Category.findById(category);
    if (!categoryDoc) {
      throw new AppError('Invalid category', 400);
    }

    // Upload images to Cloudinary
    const imageUrls: string[] = [];
    if (req.files && Array.isArray(req.files)) {
      for (const file of req.files) {
        const b64 = Buffer.from(file.buffer).toString('base64');
        const dataURI = `data:${file.mimetype};base64,${b64}`;
        try {
          const result = await cloudinary.uploader.upload(dataURI, {
            folder: 'revivo/listings',
            width: 1200,
            height: 900,
            crop: 'fill',
            quality: 'auto',
            format: 'webp',
          });
          imageUrls.push(result.secure_url);
        } catch (uploadError) {
          // Fallback: save raw base64 dataURI inside MongoDB Atlas
          imageUrls.push(dataURI);
        }
      }
    }

    // Also handle image URLs from body
    if (req.body.images && Array.isArray(req.body.images)) {
      imageUrls.push(...req.body.images);
    }

    // Normalize coordinates — might be array or JSON-stringified array
    const rawCoords: any = location?.coordinates;
    let coords: number[] = [0, 0];
    if (Array.isArray(rawCoords)) {
      coords = rawCoords.map((n: any) => Number(n) || 0);
    } else if (typeof rawCoords === 'string') {
      try {
        const parsed = JSON.parse(rawCoords);
        if (Array.isArray(parsed)) coords = parsed.map((n: any) => Number(n) || 0);
      } catch { /* keep default */ }
    }

    const listing = await Listing.create({
      title,
      description,
      price,
      originalPrice: originalPrice || 0,
      currency: currency || 'USD',
      category,
      seller: req.userId,
      images: imageUrls,
      condition: condition || 'good',
      tags: parsedTags || [],
      location: location ? {
        type: 'Point',
        coordinates: coords,
        address: location.address || '',
        city: location.city || '',
        country: location.country || '',
      } : undefined,
      expiryDate,
      transferMethod: transferMethod || 'digital',
      details: parsedDetails || {},
    });

    // Update category listing count
    await Category.findByIdAndUpdate(category, { $inc: { listingCount: 1 } });
    await User.findByIdAndUpdate(req.userId, { $inc: { 'stats.totalListings': 1 } });

    const populatedListing = await Listing.findById(listing._id)
      .populate('category', 'name slug icon color')
      .populate('seller', 'username firstName lastName avatar isVerified stats.rating');

    res.status(201).json({
      success: true,
      data: { listing: populatedListing },
      message: 'Listing created successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Get All Listings ────────────────────────
export const getListings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    // Build filter query
    const filter: Record<string, any> = { status: 'active' };

    if (req.query.category) {
      const cat = await Category.findOne({ slug: req.query.category as string });
      if (cat) filter.category = cat._id;
    }

    if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};
      if (req.query.minPrice) filter.price.$gte = parseFloat(req.query.minPrice as string);
      if (req.query.maxPrice) filter.price.$lte = parseFloat(req.query.maxPrice as string);
    }

    if (req.query.condition) {
      filter.condition = req.query.condition;
    }

    if (req.query.search) {
      filter.$text = { $search: req.query.search as string };
    }

    // Sort options
    let sort: Record<string, any> = { createdAt: -1 };
    switch (req.query.sort) {
      case 'price_asc':
        sort = { price: 1 };
        break;
      case 'price_desc':
        sort = { price: -1 };
        break;
      case 'popular':
        sort = { 'stats.views': -1, 'stats.favorites': -1 };
        break;
      case 'oldest':
        sort = { createdAt: 1 };
        break;
      default:
        sort = { isFeatured: -1, isPromoted: -1, createdAt: -1 };
    }

    const [listings, total] = await Promise.all([
      Listing.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('category', 'name slug icon color')
        .populate('seller', 'username firstName lastName avatar isVerified stats.rating')
        .lean(),
      Listing.countDocuments(filter),
    ]);

    // Add isFavorited flag if user is authenticated
    let processedListings = listings;
    if (req.userId) {
      const user = await User.findById(req.userId).select('savedListings');
      const savedIds = new Set(user?.savedListings.map((id) => id.toString()) || []);
      processedListings = listings.map((l) => ({
        ...l,
        isFavorited: savedIds.has(l._id.toString()),
      }));
    }

    res.json({
      success: true,
      data: { listings: processedListings },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Get Single Listing ──────────────────────
export const getListing = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const listing = await Listing.findById(req.params.id)
      .populate('category', 'name slug icon color')
      .populate('seller', 'username firstName lastName avatar bio isVerified stats');

    if (!listing) {
      throw new AppError('Listing not found', 404);
    }

    // Increment view count
    await Listing.findByIdAndUpdate(req.params.id, { $inc: { 'stats.views': 1 } });

    let isFavorited = false;
    if (req.userId) {
      const user = await User.findById(req.userId).select('savedListings');
      isFavorited = user?.savedListings.some((id) => id.toString() === listing._id.toString()) || false;
    }

    res.json({
      success: true,
      data: {
        listing: { ...listing.toJSON(), isFavorited },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Update Listing ──────────────────────────
export const updateListing = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing) {
      throw new AppError('Listing not found', 404);
    }

    if (listing.seller.toString() !== req.userId && req.user?.role !== 'admin') {
      throw new AppError('Not authorized to update this listing', 403);
    }

    const allowedUpdates = ['title', 'description', 'price', 'originalPrice', 'condition', 'tags', 'location', 'expiryDate', 'transferMethod', 'details', 'status'];
    const updates: Record<string, any> = {};

    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    // Handle new image uploads
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      const newImageUrls: string[] = [];
      for (const file of req.files) {
        const b64 = Buffer.from(file.buffer).toString('base64');
        const dataURI = `data:${file.mimetype};base64,${b64}`;
        try {
          const result = await cloudinary.uploader.upload(dataURI, {
            folder: 'revivo/listings',
            width: 1200,
            height: 900,
            crop: 'fill',
            quality: 'auto',
            format: 'webp',
          });
          newImageUrls.push(result.secure_url);
        } catch (uploadError) {
          // Fallback: save raw base64 dataURI inside MongoDB Atlas
          newImageUrls.push(dataURI);
        }
      }
      updates.images = [...(listing.images || []), ...newImageUrls];
    }

    const updatedListing = await Listing.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate('category', 'name slug icon color')
      .populate('seller', 'username firstName lastName avatar isVerified stats.rating');

    res.json({
      success: true,
      data: { listing: updatedListing },
      message: 'Listing updated successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Delete Listing ──────────────────────────
export const deleteListing = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing) {
      throw new AppError('Listing not found', 404);
    }

    if (listing.seller.toString() !== req.userId && req.user?.role !== 'admin') {
      throw new AppError('Not authorized to delete this listing', 403);
    }

    // Delete images from Cloudinary
    for (const imageUrl of listing.images) {
      try {
        const publicId = imageUrl.split('/').slice(-2).join('/').split('.')[0];
        await cloudinary.uploader.destroy(`revivo/listings/${publicId}`);
      } catch {}
    }

    await Listing.findByIdAndDelete(req.params.id);
    await Category.findByIdAndUpdate(listing.category, { $inc: { listingCount: -1 } });
    await User.findByIdAndUpdate(listing.seller, { $inc: { 'stats.totalListings': -1 } });

    res.json({
      success: true,
      message: 'Listing deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Toggle Favorite ─────────────────────────
export const toggleFavorite = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const listingId = req.params.id;
    const userId = req.userId!;

    const listing = await Listing.findById(listingId);
    if (!listing) {
      throw new AppError('Listing not found', 404);
    }

    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const isFavorited = user.savedListings.some((id) => id.toString() === listingId);

    if (isFavorited) {
      await User.findByIdAndUpdate(userId, { $pull: { savedListings: listingId } });
      await Listing.findByIdAndUpdate(listingId, {
        $pull: { favoritedBy: userId },
        $inc: { 'stats.favorites': -1 },
      });
    } else {
      await User.findByIdAndUpdate(userId, { $addToSet: { savedListings: listingId } });
      await Listing.findByIdAndUpdate(listingId, {
        $addToSet: { favoritedBy: userId },
        $inc: { 'stats.favorites': 1 },
      });
    }

    res.json({
      success: true,
      data: { isFavorited: !isFavorited },
      message: isFavorited ? 'Removed from favorites.' : 'Added to favorites.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Get Featured Listings ───────────────────
export const getFeaturedListings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const listings = await Listing.find({ isFeatured: true, status: 'active' })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('category', 'name slug icon color')
      .populate('seller', 'username firstName lastName avatar isVerified');

    res.json({
      success: true,
      data: { listings },
    });
  } catch (error) {
    next(error);
  }
};

// ── Get Trending Listings ───────────────────
export const getTrendingListings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const listings = await Listing.find({ status: 'active' })
      .sort({ 'stats.views': -1, 'stats.favorites': -1 })
      .limit(10)
      .populate('category', 'name slug icon color')
      .populate('seller', 'username firstName lastName avatar isVerified');

    res.json({
      success: true,
      data: { listings },
    });
  } catch (error) {
    next(error);
  }
};

// ── Get My Listings ─────────────────────────
export const getMyListings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string;

    const filter: Record<string, any> = { seller: req.userId };
    if (status) filter.status = status;

    const [listings, total] = await Promise.all([
      Listing.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('category', 'name slug icon color'),
      Listing.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: { listings },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Get Categories ──────────────────────────
export const getCategories = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ order: 1 });

    res.json({
      success: true,
      data: { categories },
    });
  } catch (error) {
    next(error);
  }
};

// ── Search Listings ─────────────────────────
export const searchListings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { q, category, minPrice, maxPrice, condition, sort: sortParam } = req.query;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const filter: Record<string, any> = { status: 'active' };

    if (q) {
      filter.$or = [
        { title: { $regex: q as string, $options: 'i' } },
        { description: { $regex: q as string, $options: 'i' } },
        { tags: { $in: [(q as string).toLowerCase()] } },
      ];
    }

    if (category) {
      const cat = await Category.findOne({ slug: category as string });
      if (cat) filter.category = cat._id;
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseFloat(minPrice as string);
      if (maxPrice) filter.price.$lte = parseFloat(maxPrice as string);
    }

    if (condition) filter.condition = condition;

    let sort: Record<string, any> = { createdAt: -1 };
    switch (sortParam) {
      case 'price_asc': sort = { price: 1 }; break;
      case 'price_desc': sort = { price: -1 }; break;
      case 'popular': sort = { 'stats.views': -1 }; break;
    }

    const [listings, total] = await Promise.all([
      Listing.find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('category', 'name slug icon color')
        .populate('seller', 'username firstName lastName avatar isVerified'),
      Listing.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: { listings },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      },
    });
  } catch (error) {
    next(error);
  }
};
