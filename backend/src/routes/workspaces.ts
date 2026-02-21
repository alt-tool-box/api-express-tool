import { Router } from 'express';
import { body } from 'express-validator';
import {
  getWorkspaces,
  createWorkspace,
  shareWorkspace,
  deleteWorkspace,
} from '../controllers/workspaceController';
import { authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// Get all workspaces
router.get('/', getWorkspaces);

// Create workspace
router.post(
  '/',
  validate([
    body('name').notEmpty().withMessage('Workspace name is required'),
    body('type').optional().isIn(['personal', 'team']),
  ]),
  createWorkspace
);

// Share workspace
router.post(
  '/:id/share',
  validate([
    body('userEmail').isEmail().withMessage('Valid email is required'),
    body('permission')
      .isIn(['view', 'edit', 'manage'])
      .withMessage('Permission must be view, edit, or manage'),
  ]),
  shareWorkspace
);

// Delete workspace
router.delete('/:id', deleteWorkspace);

export default router;

