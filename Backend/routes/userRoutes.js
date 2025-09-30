// routes/userRoutes.js
import express from 'express';
import { 
  getOnlineUsers, 
  getAllUsers, 
  getUserProfile, 
  updateUserProfile 
} from '../controllers/userController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

router.get('/online', getOnlineUsers);
router.get('/', getAllUsers);
router.get('/:userId', getUserProfile);
router.put('/profile', updateUserProfile);

export default router;