import { Router } from 'express';
import * as messageController from '../controllers/messageController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, messageController.getConversations);
router.post('/conversation', authenticate, messageController.getOrCreateConversation);
router.get('/unread', authenticate, messageController.getUnreadCount);
router.get('/:conversationId', authenticate, messageController.getMessages);
router.post('/:conversationId', authenticate, messageController.sendMessage);
router.delete('/message/:messageId', authenticate, messageController.deleteMessage);

export default router;
