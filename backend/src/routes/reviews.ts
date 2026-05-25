import { Router } from 'express';
import * as reviewController from '../controllers/reviewController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, reviewController.createReview);
router.get('/user/:userId', reviewController.getUserReviews);
router.put('/:id/respond', authenticate, reviewController.respondToReview);

export default router;
