import { Request, Response, NextFunction } from 'express';
import User from '../models/User';
import Listing from '../models/Listing';
import { AppError } from '../middleware/error';
import cloudinary from '../config/cloudinary';

// ── Get User Profile ────────────────────────
export const getUserProfile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = await User.findById(req.params.id)
      .select('-refreshTokens -otpCode -otpExpiry -resetPasswordToken -resetPasswordExpiry');

    if (!user) {
      throw new AppError('User not found', 404);
    }

    const listings = await Listing.find({ seller: user._id, status: 'active' })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('category', 'name slug icon');

    res.json({
      success: true,
      data: {
        user: user.toPublicProfile(),
        listings,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Update Profile ──────────────────────────
export const updateProfile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const allowedUpdates = ['firstName', 'lastName', 'bio', 'phone', 'location', 'preferences'];
    const updates: Record<string, any> = {};

    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.json({
      success: true,
      data: { user: user.toJSON() },
      message: 'Profile updated successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Update Avatar ───────────────────────────
export const updateAvatar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.file) {
      throw new AppError('No image file provided', 400);
    }

    // Upload to Cloudinary
    const b64 = Buffer.from(req.file.buffer).toString('base64');
    const dataURI = `data:${req.file.mimetype};base64,${b64}`;

    let avatarUrl = dataURI;
    try {
      const result = await cloudinary.uploader.upload(dataURI, {
        folder: 'revivo/avatars',
        width: 400,
        height: 400,
        crop: 'fill',
        gravity: 'face',
        quality: 'auto',
        format: 'webp',
      });
      avatarUrl = result.secure_url;

      // Delete old avatar if exists and was stored in Cloudinary
      if (req.user?.avatar && req.user.avatar.includes('cloudinary')) {
        const publicId = req.user.avatar.split('/').slice(-2).join('/').split('.')[0];
        await cloudinary.uploader.destroy(publicId).catch(() => {});
      }
    } catch (uploadError) {
      // Fallback: avatarUrl remains dataURI (raw base64 stored directly in MongoDB Atlas)
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { avatar: avatarUrl },
      { new: true }
    );

    res.json({
      success: true,
      data: { avatar: avatarUrl, user: user?.toJSON() },
      message: 'Avatar updated successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Follow User ─────────────────────────────
export const followUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.userId!;

    if (targetUserId === currentUserId) {
      throw new AppError('You cannot follow yourself', 400);
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      throw new AppError('User not found', 404);
    }

    const alreadyFollowing = req.user!.following.some(
      (id) => id.toString() === targetUserId
    );

    if (alreadyFollowing) {
      // Unfollow
      await User.findByIdAndUpdate(currentUserId, {
        $pull: { following: targetUserId },
        $inc: { 'stats.followingCount': -1 },
      });
      await User.findByIdAndUpdate(targetUserId, {
        $pull: { followers: currentUserId },
        $inc: { 'stats.followersCount': -1 },
      });

      res.json({ success: true, data: { isFollowing: false }, message: 'Unfollowed successfully.' });
    } else {
      // Follow
      await User.findByIdAndUpdate(currentUserId, {
        $addToSet: { following: targetUserId },
        $inc: { 'stats.followingCount': 1 },
      });
      await User.findByIdAndUpdate(targetUserId, {
        $addToSet: { followers: currentUserId },
        $inc: { 'stats.followersCount': 1 },
      });

      res.json({ success: true, data: { isFollowing: true }, message: 'Followed successfully.' });
    }
  } catch (error) {
    next(error);
  }
};

// ── Get Followers ───────────────────────────
export const getFollowers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const user = await User.findById(req.params.id)
      .populate({
        path: 'followers',
        select: 'username firstName lastName avatar isVerified stats.rating',
        options: { skip: (page - 1) * limit, limit },
      });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.json({
      success: true,
      data: { followers: user.followers },
      pagination: {
        page,
        limit,
        total: user.stats.followersCount,
        totalPages: Math.ceil(user.stats.followersCount / limit),
        hasMore: page * limit < user.stats.followersCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Get Saved Listings ──────────────────────
export const getSavedListings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const user = await User.findById(req.userId)
      .populate({
        path: 'savedListings',
        populate: [
          { path: 'category', select: 'name slug icon' },
          { path: 'seller', select: 'username firstName lastName avatar isVerified' },
        ],
        options: { skip: (page - 1) * limit, limit, sort: { createdAt: -1 } },
      });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.json({
      success: true,
      data: { listings: user.savedListings },
      pagination: {
        page,
        limit,
        total: user.savedListings.length,
        totalPages: Math.ceil(user.savedListings.length / limit),
        hasMore: false,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Update FCM Token ────────────────────────
export const updateFcmToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    await User.findByIdAndUpdate(req.userId, { fcmToken: req.body.token });

    res.json({
      success: true,
      message: 'FCM token updated.',
    });
  } catch (error) {
    next(error);
  }
};
