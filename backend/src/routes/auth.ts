import { Router } from 'express';
import * as authController from '../controllers/authController';
import { authenticate } from '../middleware/auth';

const router = Router();

/**
 * @route POST /api/v1/auth/register
 */
router.post('/register', authController.register);

/**
 * @route POST /api/v1/auth/login
 */
router.post('/login', authController.login);

/**
 * @route POST /api/v1/auth/google
 */
router.post('/google', authController.googleLogin);

/**
 * @route POST /api/v1/auth/apple
 */
router.post('/apple', authController.appleLogin);

/**
 * @route POST /api/v1/auth/refresh
 */
router.post('/refresh', authController.refreshToken);

/**
 * @route POST /api/v1/auth/verify-otp
 */
router.post('/verify-otp', authController.verifyOTP);

/**
 * @route POST /api/v1/auth/forgot-password
 */
router.post('/forgot-password', authController.forgotPassword);

/**
 * @route POST /api/v1/auth/reset-password
 */
router.post('/reset-password', authController.resetPassword);

/**
 * @route POST /api/v1/auth/logout
 */
router.post('/logout', authenticate, authController.logout);

/**
 * @route GET /api/v1/auth/me
 */
router.get('/me', authenticate, authController.getMe);

export default router;
