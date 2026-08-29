import express from 'express';
import { getGroups, syncGroups } from '../controllers/groupController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Group data is sensitive financial data - require an authenticated user.
router.route('/').get(protect, getGroups);
router.route('/sync').post(protect, syncGroups);

export default router;
