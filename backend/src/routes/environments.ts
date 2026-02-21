import { Router } from 'express';
import { body } from 'express-validator';
import {
  getEnvironments,
  getEnvironmentById,
  createEnvironment,
  updateEnvironment,
  deleteEnvironment,
  exportEnvironment,
  importEnvironment,
} from '../controllers/environmentController';
import { authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// Get all environments
router.get('/', getEnvironments);

// Get a single environment
router.get('/:id', getEnvironmentById);

// Create an environment
router.post(
  '/',
  validate([
    body('name').notEmpty().withMessage('Environment name is required'),
    body('variables').optional().isArray(),
  ]),
  createEnvironment
);

// Update an environment
router.put('/:id', updateEnvironment);

// Delete an environment
router.delete('/:id', deleteEnvironment);

// Export environment
router.get('/:id/export', exportEnvironment);

// Import environment
router.post('/import', validate([
  body('data').notEmpty().withMessage('Environment data is required'),
]), importEnvironment);

export default router;

