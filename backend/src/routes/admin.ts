import { Router } from 'express';
import * as adminController from '../controllers/adminController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// All admin routes require admin role
router.use(authenticate, authorize('admin', 'moderator'));

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.getUsers);
router.post('/users/:userId/ban', adminController.banUser);
router.put('/users/:userId/role', adminController.updateUserRole);
router.get('/reports', adminController.getReports);
router.put('/reports/:reportId', adminController.resolveReport);
router.get('/listings', adminController.adminGetListings);
router.put('/listings/:listingId/status', adminController.adminUpdateListingStatus);
router.post('/categories', adminController.createCategory);
router.put('/categories/:id', adminController.updateCategory);

export default router;
