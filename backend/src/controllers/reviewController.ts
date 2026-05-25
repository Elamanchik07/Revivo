import { Request, Response, NextFunction } from 'express';
import Review from '../models/Review';
import Listing from '../models/Listing';
import { Payment } from '../models/Payment';
import { AppError } from '../middleware/error';

// ── Create Review ───────────────────────────
export const createReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { listingId, rating, comment, images } = req.body;
    const reviewerId = req.userId!;

    const listing = await Listing.findById(listingId);
    if (!listing) {
      throw new AppError('Listing not found', 404);
    }

    // Check for existing review
    const existingReview = await Review.findOne({ reviewer: reviewerId, listing: listingId });
    if (existingReview) {
      throw new AppError('You have already reviewed this listing', 409);
    }

    const review = await Review.create({
      reviewer: reviewerId,
      reviewee: listing.seller,
      listing: listingId,
      rating,
      comment,
      images: images || [],
      isVerified: true,
    });

    const populatedReview = await Review.findById(review._id)
      .populate('reviewer', 'username firstName lastName avatar');

    res.status(201).json({
      success: true,
      data: { review: populatedReview },
      message: 'Review submitted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Get Reviews for User ────────────────────
export const getUserReviews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const [reviews, total] = await Promise.all([
      Review.find({ reviewee: req.params.userId })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('reviewer', 'username firstName lastName avatar')
        .populate('listing', 'title images'),
      Review.countDocuments({ reviewee: req.params.userId }),
    ]);

    res.json({
      success: true,
      data: { reviews },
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

// ── Respond to Review ───────────────────────
export const respondToReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) throw new AppError('Review not found', 404);
    if (review.reviewee.toString() !== req.userId) throw new AppError('Not authorized', 403);
    if (review.response) throw new AppError('Already responded', 400);

    review.response = req.body.response;
    review.respondedAt = new Date();
    await review.save();

    res.json({
      success: true,
      data: { review },
      message: 'Response added.',
    });
  } catch (error) {
    next(error);
  }
};
