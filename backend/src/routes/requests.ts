import { Router } from 'express';
import { body } from 'express-validator';
import {
  getRequestsByCollection,
  getRequestById,
  createRequest,
  updateRequest,
  deleteRequest,
  duplicateRequest,
} from '../controllers/requestController';
import { authenticateToken } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// Get all requests in a collection
router.get('/collection/:collectionId', getRequestsByCollection);

// Get a single request
router.get('/:id', getRequestById);

// Create a request
router.post(
  '/',
  validate([
    body('name').notEmpty().withMessage('Request name is required'),
    body('collectionId').notEmpty().withMessage('Collection ID is required'),
    body('method')
      .isIn(['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'])
      .withMessage('Invalid HTTP method'),
    body('url').notEmpty().withMessage('URL is required'),
  ]),
  createRequest
);

// Update a request
router.put('/:id', updateRequest);

// Delete a request
router.delete('/:id', deleteRequest);

// Duplicate a request
router.post('/:id/duplicate', duplicateRequest);

export default router;

