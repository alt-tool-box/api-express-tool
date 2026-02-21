import { Response } from 'express';
import { AuthRequest } from '../types';
import { CollectionRunner } from '../services/collectionRunner';
import { ExecutionRun, TestResult } from '../models';

/**
 * Run a collection
 * POST /api/runner/run
 */
export const runCollection = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const { collectionId, environmentId, iterations, delay, dataFile } = req.body;

    const runner = new CollectionRunner({
      collectionId,
      environmentId,
      userId: req.user.id,
      iterations: iterations || 1,
      delay: delay || 0,
      dataFile,
    });

    // Run in background and return execution ID immediately
    const executionRun = await runner.run();

    res.status(200).json({
      success: true,
      data: {
        executionId: executionRun._id,
        status: executionRun.status,
      },
    });
  } catch (error: any) {
    console.error('Run collection error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to run collection',
      details: error.message,
    });
  }
};

/**
 * Get execution run status
 * GET /api/runner/execution/:id
 */
export const getExecutionStatus = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const execution = await ExecutionRun.findById(req.params.id);

    if (!execution) {
      res.status(404).json({ success: false, error: 'Execution not found' });
      return;
    }

    if (execution.userId !== req.user.id) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    res.status(200).json({
      success: true,
      data: execution,
    });
  } catch (error: any) {
    console.error('Get execution status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get execution status',
      details: error.message,
    });
  }
};

/**
 * Get test results for an execution
 * GET /api/runner/execution/:id/results
 */
export const getTestResults = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const execution = await ExecutionRun.findById(req.params.id);

    if (!execution) {
      res.status(404).json({ success: false, error: 'Execution not found' });
      return;
    }

    if (execution.userId !== req.user.id) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    const results = await TestResult.find({ executionId: req.params.id });

    res.status(200).json({
      success: true,
      data: results,
    });
  } catch (error: any) {
    console.error('Get test results error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get test results',
      details: error.message,
    });
  }
};

/**
 * Get execution history
 * GET /api/runner/history
 */
export const getExecutionHistory = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const { collectionId, limit = 20 } = req.query;

    const filter: any = { userId: req.user.id };
    if (collectionId) {
      filter.collectionId = collectionId;
    }

    const executions = await ExecutionRun.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      data: executions,
    });
  } catch (error: any) {
    console.error('Get execution history error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get execution history',
      details: error.message,
    });
  }
};

