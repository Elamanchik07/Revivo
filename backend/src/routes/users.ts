import { Router } from 'express';
import * as userController from '../controllers/userController';
import { authenticate } from '../middleware/auth';
import { uploadAvatar } from '../middleware/upload';

const router = Router();

router.get('/saved', authenticate, userController.getSavedListings);
router.put('/profile', authenticate, userController.updateProfile);
router.put('/avatar', authenticate, uploadAvatar, userController.updateAvatar);
router.put('/fcm-token', authenticate, userController.updateFcmToken);
router.get('/:id', userController.getUserProfile);
router.post('/:id/follow', authenticate, userController.followUser);
router.get('/:id/followers', userController.getFollowers);

export default router;
