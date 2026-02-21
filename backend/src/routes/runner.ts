import { Router } from 'express';
import { body } from 'express-validator';
import {
  runCollection,
  getExecutionStatus,
  getTestResults,
  getExecutionHistory,
} from '../controllers/runnerController';
import { authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// Run a collection
router.post(
  '/run',
  validate([
    body('collectionId').notEmpty().withMessage('Collection ID is required'),
    body('environmentId').optional().isString(),
    body('iterations').optional().isInt({ min: 1, max: 100 }),
    body('delay').optional().isInt({ min: 0 }),
    body('dataFile').optional().isArray(),
  ]),
  runCollection
);

// Get execution status
router.get('/execution/:id', getExecutionStatus);

// Get test results for an execution
router.get('/execution/:id/results', getTestResults);

// Get execution history
router.get('/history', getExecutionHistory);

export default router;

