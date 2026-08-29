import express from 'express';
import { getLogs, syncLogs } from '../controllers/logController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Audit trail is sensitive - require an authenticated user.
router.route('/').get(protect, getLogs);
router.route('/sync').post(protect, syncLogs);

export default router;
