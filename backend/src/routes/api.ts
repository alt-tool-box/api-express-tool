import { Router } from 'express';
import { body } from 'express-validator';
import {
  execute,
  analyzeFirewallDetection,
  validateEndpoint,
  discoverAPIParameters,
  getMetadata,
  getAnalysisHistory,
} from '../controllers/apiController';
import { optionalAuth, authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

// Execute request (available to guests and authenticated users)
router.post(
  '/execute',
  optionalAuth,
  validate([
    body('method').notEmpty().withMessage('HTTP method is required'),
    body('url').notEmpty().withMessage('URL is required'),
  ]),
  execute
);

// Analysis endpoints (available to all, but saves history for authenticated users)
router.post(
  '/analyze/firewall',
  optionalAuth,
  validate([body('url').notEmpty().withMessage('URL is required')]),
  analyzeFirewallDetection
);

router.post(
  '/analyze/validate',
  optionalAuth,
  validate([body('url').notEmpty().withMessage('URL is required')]),
  validateEndpoint
);

router.post(
  '/analyze/parameters',
  optionalAuth,
  validate([body('url').notEmpty().withMessage('URL is required')]),
  discoverAPIParameters
);

router.post(
  '/analyze/metadata',
  optionalAuth,
  validate([body('url').notEmpty().withMessage('URL is required')]),
  getMetadata
);

// Analysis history (authenticated only)
router.get('/analyze/history', authenticateToken, getAnalysisHistory);

export default router;

