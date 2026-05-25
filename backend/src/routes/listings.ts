import { Router } from 'express';
import * as listingController from '../controllers/listingController';
import { authenticate, optionalAuth } from '../middleware/auth';
import { uploadMultiple } from '../middleware/upload';

const router = Router();

router.get('/categories', listingController.getCategories);
router.get('/featured', listingController.getFeaturedListings);
router.get('/trending', listingController.getTrendingListings);
router.get('/search', optionalAuth, listingController.searchListings);
router.get('/my', authenticate, listingController.getMyListings);
router.get('/', optionalAuth, listingController.getListings);
router.get('/:id', optionalAuth, listingController.getListing);
router.post('/', authenticate, uploadMultiple, listingController.createListing);
router.put('/:id', authenticate, uploadMultiple, listingController.updateListing);
router.delete('/:id', authenticate, listingController.deleteListing);
router.post('/:id/favorite', authenticate, listingController.toggleFavorite);

export default router;
