import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import config from '../config';
import User from '../models/User';
import { AppError } from '../middleware/error';
import { logger } from '../utils/logger';

// ── Generate Tokens ─────────────────────────
const generateAccessToken = (userId: string, role: string): string => {
  return jwt.sign({ userId, role }, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiry,
  } as jwt.SignOptions);
};

const generateRefreshToken = (userId: string): string => {
  return jwt.sign({ userId }, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiry,
  } as jwt.SignOptions);
};

// ── Register ────────────────────────────────
export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, username, firstName, lastName, password } = req.body;

    // Check existing user
    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username }],
    });

    if (existingUser) {
      throw new AppError(
        existingUser.email === email.toLowerCase()
          ? 'Email already registered'
          : 'Username already taken',
        409
      );
    }

    // Create user
    const user = await User.create({
      email: email.toLowerCase(),
      username,
      firstName,
      lastName,
      password,
    });

    // Generate tokens
    const accessToken = generateAccessToken(user._id.toString(), user.role);
    const refreshToken = generateRefreshToken(user._id.toString());

    // Save refresh token
    user.refreshTokens.push(refreshToken);
    await user.save();

    // Generate OTP for email verification
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.otpCode = otpCode;
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min
    await user.save();

    logger.info(`New user registered: ${email}`);

    res.status(201).json({
      success: true,
      data: {
        user: user.toJSON(),
        tokens: {
          accessToken,
          refreshToken,
        },
      },
      message: 'Registration successful. Please verify your email.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Login ───────────────────────────────────
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password } = req.body;

    // Find user with password
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user || !user.password) {
      throw new AppError('Invalid email or password', 401);
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    if (user.isBanned) {
      throw new AppError(`Account banned: ${user.banReason}`, 403);
    }

    // Generate tokens
    const accessToken = generateAccessToken(user._id.toString(), user.role);
    const refreshToken = generateRefreshToken(user._id.toString());

    // Save refresh token (keep max 5)
    user.refreshTokens = [...user.refreshTokens.slice(-4), refreshToken];
    user.lastSeen = new Date();
    await user.save();

    logger.info(`User logged in: ${email}`);

    res.json({
      success: true,
      data: {
        user: user.toJSON(),
        tokens: {
          accessToken,
          refreshToken,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Google Login ────────────────────────────
export const googleLogin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { idToken, email, firstName, lastName, avatar, providerId } = req.body;

    let user = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { providerId, provider: 'google' }],
    });

    if (!user) {
      // Create new user
      const username = email.split('@')[0] + '_' + Math.random().toString(36).slice(2, 6);
      user = await User.create({
        email: email.toLowerCase(),
        username,
        firstName,
        lastName,
        avatar: avatar || '',
        provider: 'google',
        providerId,
        isEmailVerified: true,
      });
    }

    if (user.isBanned) {
      throw new AppError('Account has been banned', 403);
    }

    const accessToken = generateAccessToken(user._id.toString(), user.role);
    const refreshToken = generateRefreshToken(user._id.toString());

    user.refreshTokens = [...user.refreshTokens.slice(-4), refreshToken];
    user.lastSeen = new Date();
    await user.save();

    res.json({
      success: true,
      data: {
        user: user.toJSON(),
        tokens: { accessToken, refreshToken },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Apple Login ─────────────────────────────
export const appleLogin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { identityToken, email, firstName, lastName, providerId } = req.body;

    let user = await User.findOne({
      $or: [
        { email: email?.toLowerCase() },
        { providerId, provider: 'apple' },
      ].filter(Boolean),
    });

    if (!user) {
      const username = (email?.split('@')[0] || 'apple_user') + '_' + Math.random().toString(36).slice(2, 6);
      user = await User.create({
        email: email?.toLowerCase() || `apple_${providerId}@revivo.app`,
        username,
        firstName: firstName || 'Apple',
        lastName: lastName || 'User',
        provider: 'apple',
        providerId,
        isEmailVerified: true,
      });
    }

    if (user.isBanned) {
      throw new AppError('Account has been banned', 403);
    }

    const accessToken = generateAccessToken(user._id.toString(), user.role);
    const refreshToken = generateRefreshToken(user._id.toString());

    user.refreshTokens = [...user.refreshTokens.slice(-4), refreshToken];
    user.lastSeen = new Date();
    await user.save();

    res.json({
      success: true,
      data: {
        user: user.toJSON(),
        tokens: { accessToken, refreshToken },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Refresh Token ───────────────────────────
export const refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      throw new AppError('Refresh token is required', 400);
    }

    const decoded = jwt.verify(token, config.jwt.refreshSecret) as { userId: string };

    const user = await User.findById(decoded.userId);

    if (!user || !user.refreshTokens.includes(token)) {
      throw new AppError('Invalid refresh token', 401);
    }

    // Rotate tokens
    const newAccessToken = generateAccessToken(user._id.toString(), user.role);
    const newRefreshToken = generateRefreshToken(user._id.toString());

    user.refreshTokens = user.refreshTokens
      .filter((t) => t !== token)
      .concat(newRefreshToken)
      .slice(-5);
    await user.save();

    res.json({
      success: true,
      data: {
        tokens: {
          accessToken: newAccessToken,
          refreshToken: newRefreshToken,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Verify OTP ──────────────────────────────
export const verifyOTP = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, otpCode } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    if (user.otpCode !== otpCode || !user.otpExpiry || user.otpExpiry < new Date()) {
      throw new AppError('Invalid or expired OTP', 400);
    }

    user.isEmailVerified = true;
    user.otpCode = '';
    user.otpExpiry = undefined as any;
    await user.save();

    res.json({
      success: true,
      message: 'Email verified successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Forgot Password ────────────────────────
export const forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Don't reveal if email exists
      res.json({
        success: true,
        message: 'If an account exists, a reset link has been sent.',
      });
      return;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    user.resetPasswordExpiry = new Date(Date.now() + 30 * 60 * 1000); // 30 min
    await user.save();

    // TODO: Send email with reset token
    logger.info(`Password reset requested for: ${email}, token: ${resetToken}`);

    res.json({
      success: true,
      message: 'If an account exists, a reset link has been sent.',
      ...(process.env.NODE_ENV === 'development' && { resetToken }),
    });
  } catch (error) {
    next(error);
  }
};

// ── Reset Password ──────────────────────────
export const resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { token, newPassword } = req.body;

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpiry: { $gt: new Date() },
    });

    if (!user) {
      throw new AppError('Invalid or expired reset token', 400);
    }

    user.password = newPassword;
    user.resetPasswordToken = '';
    user.resetPasswordExpiry = undefined as any;
    user.refreshTokens = [];
    await user.save();

    res.json({
      success: true,
      message: 'Password reset successful.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Logout ──────────────────────────────────
export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { refreshToken: token } = req.body;

    if (req.user && token) {
      req.user.refreshTokens = req.user.refreshTokens.filter((t) => t !== token);
      await req.user.save();
    }

    res.json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Get Current User ────────────────────────
export const getMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json({
      success: true,
      data: { user: req.user?.toJSON() },
    });
  } catch (error) {
    next(error);
  }
};
