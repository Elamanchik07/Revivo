import { Request, Response, NextFunction } from 'express';
import Stripe from 'stripe';
import config from '../config';
import { Payment, Transaction } from '../models/Payment';
import Listing from '../models/Listing';
import User from '../models/User';
import { AppError } from '../middleware/error';

const stripe = new Stripe(config.stripe.secretKey);

// ── Create Payment Intent ───────────────────
export const createPaymentIntent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { listingId } = req.body;
    const buyerId = req.userId!;

    const listing = await Listing.findById(listingId).populate('seller');
    if (!listing) throw new AppError('Listing not found', 404);
    if (listing.status !== 'active') throw new AppError('Listing is no longer available', 400);
    if (listing.seller.toString() === buyerId) throw new AppError('Cannot buy your own listing', 400);

    const amount = Math.round(listing.price * 100); // cents
    const platformFee = Math.round(amount * (config.stripe.platformFeePercent / 100));
    const sellerAmount = amount - platformFee;

    // Create Stripe PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: listing.currency.toLowerCase(),
      metadata: {
        listingId: listing._id.toString(),
        buyerId,
        sellerId: listing.seller.toString(),
      },
    });

    // Create payment record
    const payment = await Payment.create({
      buyer: buyerId,
      seller: listing.seller,
      listing: listing._id,
      amount: listing.price,
      platformFee: platformFee / 100,
      sellerAmount: sellerAmount / 100,
      currency: listing.currency,
      status: 'pending',
      stripePaymentIntentId: paymentIntent.id,
    });

    res.json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
        paymentId: payment._id,
        amount: listing.price,
        platformFee: platformFee / 100,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Confirm Payment ─────────────────────────
export const confirmPayment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { paymentId } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) throw new AppError('Payment not found', 404);
    if (payment.buyer.toString() !== req.userId) throw new AppError('Not authorized', 403);

    // Verify with Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(payment.stripePaymentIntentId);

    if (paymentIntent.status === 'succeeded') {
      payment.status = 'escrow';
      await payment.save();

      // Update listing status
      await Listing.findByIdAndUpdate(payment.listing, {
        status: 'sold',
        buyer: payment.buyer,
      });

      // Create transaction records
      await Transaction.create([
        {
          user: payment.buyer,
          type: 'purchase',
          amount: -payment.amount,
          currency: payment.currency,
          description: `Purchase: Listing #${payment.listing}`,
          relatedPayment: payment._id,
          status: 'completed',
        },
        {
          user: payment.seller,
          type: 'sale',
          amount: payment.sellerAmount,
          currency: payment.currency,
          description: `Sale: Listing #${payment.listing} (pending release)`,
          relatedPayment: payment._id,
          status: 'pending',
        },
      ]);

      // Update user stats
      await User.findByIdAndUpdate(payment.buyer, { $inc: { 'stats.totalPurchases': 1 } });
      await User.findByIdAndUpdate(payment.seller, { $inc: { 'stats.totalSales': 1 } });

      res.json({
        success: true,
        data: { payment },
        message: 'Payment successful. Funds held in escrow.',
      });
    } else {
      payment.status = 'failed';
      await payment.save();
      throw new AppError('Payment was not successful', 400);
    }
  } catch (error) {
    next(error);
  }
};

// ── Release Escrow ──────────────────────────
export const releaseEscrow = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { paymentId } = req.params;

    const payment = await Payment.findById(paymentId);
    if (!payment) throw new AppError('Payment not found', 404);
    if (payment.status !== 'escrow') throw new AppError('Payment is not in escrow', 400);

    // Only buyer or admin can release
    if (payment.buyer.toString() !== req.userId && req.user?.role !== 'admin') {
      throw new AppError('Not authorized', 403);
    }

    // Credit seller wallet
    await User.findByIdAndUpdate(payment.seller, {
      $inc: { 'wallet.balance': payment.sellerAmount },
    });

    // Update transaction
    await Transaction.findOneAndUpdate(
      { relatedPayment: payment._id, user: payment.seller },
      { status: 'completed' }
    );

    payment.status = 'completed';
    payment.escrowReleasedAt = new Date();
    await payment.save();

    res.json({
      success: true,
      data: { payment },
      message: 'Escrow released. Seller has been paid.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Request Refund ──────────────────────────
export const requestRefund = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { paymentId } = req.params;
    const { reason } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) throw new AppError('Payment not found', 404);
    if (payment.buyer.toString() !== req.userId) throw new AppError('Not authorized', 403);
    if (!['escrow', 'completed'].includes(payment.status)) {
      throw new AppError('Cannot refund this payment', 400);
    }

    // Process Stripe refund
    await stripe.refunds.create({
      payment_intent: payment.stripePaymentIntentId,
    });

    // If already released, deduct from seller wallet
    if (payment.status === 'completed') {
      await User.findByIdAndUpdate(payment.seller, {
        $inc: { 'wallet.balance': -payment.sellerAmount },
      });
    }

    payment.status = 'refunded';
    payment.refundReason = reason;
    await payment.save();

    // Reactivate listing
    await Listing.findByIdAndUpdate(payment.listing, { status: 'active', buyer: null });

    // Create refund transactions
    await Transaction.create([
      {
        user: payment.buyer,
        type: 'refund',
        amount: payment.amount,
        currency: payment.currency,
        description: `Refund: Listing #${payment.listing}`,
        relatedPayment: payment._id,
        status: 'completed',
      },
    ]);

    res.json({
      success: true,
      data: { payment },
      message: 'Refund processed successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Get Transaction History ─────────────────
export const getTransactions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const type = req.query.type as string;

    const filter: Record<string, any> = { user: req.userId };
    if (type) filter.type = type;

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate({
          path: 'relatedPayment',
          populate: {
            path: 'listing',
            select: 'title price images seller description status'
          }
        }),
      Transaction.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: { transactions },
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

// ── Get Wallet ──────────────────────────────
export const getWallet = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = await User.findById(req.userId).select('wallet');
    if (!user) throw new AppError('User not found', 404);

    const recentTransactions = await Transaction.find({ user: req.userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate({
        path: 'relatedPayment',
        populate: {
          path: 'listing',
          select: 'title price images seller description status'
        }
      });

    res.json({
      success: true,
      data: {
        wallet: user.wallet,
        recentTransactions,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Stripe Webhook ──────────────────────────
export const stripeWebhook = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const sig = req.headers['stripe-signature'] as string;
    const event = stripe.webhooks.constructEvent(req.body, sig, config.stripe.webhookSecret);

    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await Payment.findOneAndUpdate(
          { stripePaymentIntentId: paymentIntent.id },
          { status: 'escrow' }
        );
        break;
      }
      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await Payment.findOneAndUpdate(
          { stripePaymentIntentId: paymentIntent.id },
          { status: 'failed' }
        );
        break;
      }
    }

    res.json({ received: true });
  } catch (error) {
    next(error);
  }
};

// ── Withdraw Funds ──────────────────────────
export const withdrawFunds = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { amount } = req.body;
    const userId = req.userId!;

    const withdrawAmount = Number(amount);
    if (isNaN(withdrawAmount) || withdrawAmount <= 0) {
      throw new AppError('Invalid withdrawal amount', 400);
    }

    const user = await User.findById(userId);
    if (!user) throw new AppError('User not found', 404);
    if (user.wallet.balance < withdrawAmount) {
      throw new AppError('Insufficient balance', 400);
    }

    // Deduct balance
    user.wallet.balance -= withdrawAmount;
    await user.save();

    // Create withdrawal transaction record
    const transaction = await Transaction.create({
      user: userId,
      type: 'withdrawal',
      amount: -withdrawAmount,
      currency: user.wallet.currency || 'USD',
      description: 'Withdrawal to bank account / card',
      status: 'completed',
    });

    res.json({
      success: true,
      data: {
        balance: user.wallet.balance,
        transaction,
      },
      message: 'Withdrawal request processed successfully.',
    });
  } catch (error) {
    next(error);
  }
};
