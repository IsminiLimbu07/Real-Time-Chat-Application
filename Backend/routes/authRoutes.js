// routes/authRoutes.js
import express from 'express';
import { register, login, logout } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateInput, validateRegistration, validateLogin } from '../middleware/validation.js';

const router = express.Router();

router.post('/register', validateInput, validateRegistration, register);
router.post('/login', validateInput, validateLogin, login);
router.post('/logout', authenticateToken, logout);

export default router;