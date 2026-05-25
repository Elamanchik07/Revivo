import { Router } from 'express';
import * as paymentController from '../controllers/paymentController';
import { authenticate } from '../middleware/auth';
import express from 'express';

const router = Router();

router.post('/create-intent', authenticate, paymentController.createPaymentIntent);
router.post('/confirm', authenticate, paymentController.confirmPayment);
router.post('/release/:paymentId', authenticate, paymentController.releaseEscrow);
router.post('/refund/:paymentId', authenticate, paymentController.requestRefund);
router.get('/transactions', authenticate, paymentController.getTransactions);
router.get('/wallet', authenticate, paymentController.getWallet);
router.post('/withdraw', authenticate, paymentController.withdrawFunds);
router.post('/webhook', express.raw({ type: 'application/json' }), paymentController.stripeWebhook);

export default router;
