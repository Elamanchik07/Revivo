import { Request, Response, NextFunction } from 'express';
import User from '../models/User';
import Listing from '../models/Listing';
import Report from '../models/Report';
import { Payment, Transaction } from '../models/Payment';
import Review from '../models/Review';
import Category from '../models/Category';
import { AppError } from '../middleware/error';

// ── Dashboard Stats ─────────────────────────
export const getDashboard = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers, newUsersThisMonth, totalListings, activeListings,
      totalRevenue, pendingReports, recentPayments, categoryStats,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Listing.countDocuments(),
      Listing.countDocuments({ status: 'active' }),
      Payment.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$platformFee' } } },
      ]),
      Report.countDocuments({ status: 'pending' }),
      Payment.find({ status: 'completed' })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('buyer', 'username avatar')
        .populate('seller', 'username avatar')
        .populate('listing', 'title'),
      Category.aggregate([
        { $project: { name: 1, slug: 1, listingCount: 1 } },
        { $sort: { listingCount: -1 } },
      ]),
    ]);

    // Revenue over time (last 30 days)
    const revenueByDay = await Payment.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$platformFee' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // User growth
    const userGrowth = await User.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      success: true,
      data: {
        overview: {
          totalUsers,
          newUsersThisMonth,
          totalListings,
          activeListings,
          totalRevenue: totalRevenue[0]?.total || 0,
          pendingReports,
        },
        revenueByDay,
        userGrowth,
        recentPayments,
        categoryStats,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Manage Users ────────────────────────────
export const getUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = req.query.search as string;
    const role = req.query.role as string;
    const banned = req.query.banned as string;

    const filter: Record<string, any> = {};
    if (search) {
      filter.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { firstName: { $regex: search, $options: 'i' } },
      ];
    }
    if (role) filter.role = role;
    if (banned === 'true') filter.isBanned = true;
    if (banned === 'false') filter.isBanned = false;

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-refreshTokens -otpCode -resetPasswordToken'),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: { users },
      pagination: {
        page, limit, total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Ban/Unban User ──────────────────────────
export const banUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { userId } = req.params;
    const { reason, ban } = req.body;

    const user = await User.findById(userId);
    if (!user) throw new AppError('User not found', 404);
    if (user.role === 'admin') throw new AppError('Cannot ban admin', 400);

    user.isBanned = ban !== false;
    user.banReason = ban !== false ? (reason || 'Violation of terms') : '';
    await user.save();

    // Suspend all active listings if banning
    if (user.isBanned) {
      await Listing.updateMany(
        { seller: userId, status: 'active' },
        { status: 'suspended' }
      );
    }

    res.json({
      success: true,
      message: user.isBanned ? 'User banned successfully.' : 'User unbanned.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Update User Role ────────────────────────
export const updateUserRole = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!['user', 'moderator', 'admin'].includes(role)) {
      throw new AppError('Invalid role', 400);
    }

    await User.findByIdAndUpdate(userId, { role });
    res.json({ success: true, message: 'Role updated.' });
  } catch (error) {
    next(error);
  }
};

// ── Manage Reports ──────────────────────────
export const getReports = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string;

    const filter: Record<string, any> = {};
    if (status) filter.status = status;

    const [reports, total] = await Promise.all([
      Report.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('reporter', 'username email avatar')
        .populate('reportedUser', 'username email avatar')
        .populate('reportedListing', 'title images price'),
      Report.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: { reports },
      pagination: {
        page, limit, total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Resolve Report ──────────────────────────
export const resolveReport = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { reportId } = req.params;
    const { status, adminNote } = req.body;

    const report = await Report.findByIdAndUpdate(
      reportId,
      {
        status,
        adminNote,
        resolvedBy: req.userId,
        resolvedAt: new Date(),
      },
      { new: true }
    );

    if (!report) throw new AppError('Report not found', 404);

    res.json({
      success: true,
      data: { report },
      message: 'Report resolved.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Manage Listings ─────────────────────────
export const adminGetListings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string;

    const filter: Record<string, any> = {};
    if (status) filter.status = status;

    const [listings, total] = await Promise.all([
      Listing.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('category', 'name slug')
        .populate('seller', 'username email avatar'),
      Listing.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: { listings },
      pagination: {
        page, limit, total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Suspend / Activate Listing ──────────────
export const adminUpdateListingStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { listingId } = req.params;
    const { status } = req.body;

    const listing = await Listing.findByIdAndUpdate(listingId, { status }, { new: true });
    if (!listing) throw new AppError('Listing not found', 404);

    res.json({
      success: true,
      data: { listing },
      message: `Listing ${status}.`,
    });
  } catch (error) {
    next(error);
  }
};

// ── Manage Categories ───────────────────────
export const createCategory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const category = await Category.create(req.body);
    res.status(201).json({ success: true, data: { category } });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!category) throw new AppError('Category not found', 404);
    res.json({ success: true, data: { category } });
  } catch (error) {
    next(error);
  }
};
