import { Router } from 'express';
import { body } from 'express-validator';
import {
  getCollections,
  getCollectionById,
  createCollection,
  updateCollection,
  deleteCollection,
  shareCollection,
  revokeAccess,
  exportCollection,
  importCollection,
  createFolder,
  deleteFolder,
} from '../controllers/collectionController';
import { authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// Get all collections
router.get('/', getCollections);

// Get a single collection
router.get('/:id', getCollectionById);

// Create a collection
router.post(
  '/',
  validate([
    body('name').notEmpty().withMessage('Collection name is required'),
    body('description').optional().isString(),
  ]),
  createCollection
);

// Update a collection
router.put(
  '/:id',
  validate([
    body('name').optional().notEmpty().withMessage('Collection name cannot be empty'),
    body('description').optional().isString(),
    body('folders').optional().isArray(),
  ]),
  updateCollection
);

// Delete a collection
router.delete('/:id', deleteCollection);

// Share a collection
router.post(
  '/:id/share',
  validate([
    body('userEmail').isEmail().withMessage('Valid email is required'),
    body('permission')
      .isIn(['view', 'edit', 'manage'])
      .withMessage('Permission must be view, edit, or manage'),
  ]),
  shareCollection
);

// Revoke access
router.delete('/:id/share/:shareId', revokeAccess);

// Export collection
router.get('/:id/export', exportCollection);

// Import collection
router.post('/import', validate([
  body('data').notEmpty().withMessage('Collection data is required'),
  body('workspaceId').optional().isString(),
]), importCollection);

// Create folder
router.post('/:id/folders', validate([
  body('name').notEmpty().withMessage('Folder name is required'),
  body('parentId').optional().isString(),
]), createFolder);

// Delete folder
router.delete('/:id/folders/:folderId', deleteFolder);

export default router;

