// routes/messageRoutes.js
import express from 'express';
import { getMessages, createMessage, deleteMessage } from '../controllers/messageController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/:room', getMessages);
router.post('/', createMessage);
router.delete('/:messageId', deleteMessage);

export default router;