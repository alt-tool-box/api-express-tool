import { Router } from 'express';
import authRoutes from './auth';
import workspaceRoutes from './workspaces';
import collectionRoutes from './collections';
import requestRoutes from './requests';
import environmentRoutes from './environments';
import apiRoutes from './api';
import runnerRoutes from './runner';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API Express Backend is running',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    features: [
      'Collections & Requests',
      'Environments & Variables',
      'Pre/Post Request Scripts',
      'Testing & Assertions',
      'Collection Runner',
      'API Analysis',
      'Version Control',
      'Audit Logging',
    ],
  });
});

// Mount routes
router.use('/auth', authRoutes);
router.use('/workspaces', workspaceRoutes);
router.use('/collections', collectionRoutes);
router.use('/requests', requestRoutes);
router.use('/environments', environmentRoutes);
router.use('/runner', runnerRoutes);
router.use('/', apiRoutes);

export default router;

