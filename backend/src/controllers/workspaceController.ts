import { Response } from 'express';
import { Workspace, SharedWorkspace, Collection, Request as RequestModel } from '../models';
import { AuthRequest } from '../types';

/**
 * Get all workspaces for user
 * GET /api/workspaces
 */
export const getWorkspaces = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    // Get owned workspaces
    const ownedWorkspaces = await Workspace.find({ ownerId: req.user.id });

    // Get shared workspaces
    const sharedWorkspaceIds = await SharedWorkspace.find({
      sharedWith: req.user.id,
    }).distinct('workspaceId');

    const sharedWorkspaces = await Workspace.find({
      _id: { $in: sharedWorkspaceIds },
    });

    res.status(200).json({
      success: true,
      data: {
        owned: ownedWorkspaces,
        shared: sharedWorkspaces,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to get workspaces',
      details: error.message,
    });
  }
};

/**
 * Create workspace
 * POST /api/workspaces
 */
export const createWorkspace = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const { name, description, type } = req.body;

    const workspace = await Workspace.create({
      name,
      description,
      type: type || 'personal',
      ownerId: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Workspace created successfully',
      data: workspace,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to create workspace',
      details: error.message,
    });
  }
};

/**
 * Share workspace
 * POST /api/workspaces/:id/share
 */
export const shareWorkspace = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const workspace = await Workspace.findById(req.params.id);
    if (!workspace) {
      res.status(404).json({ success: false, error: 'Workspace not found' });
      return;
    }

    // Check permission
    const isOwner = workspace.ownerId === req.user.id;
    const hasManageAccess = await SharedWorkspace.findOne({
      workspaceId: workspace._id,
      sharedWith: req.user.id,
      permission: 'manage',
    });

    if (!isOwner && !hasManageAccess) {
      res.status(403).json({ success: false, error: 'Permission denied' });
      return;
    }

    const { userEmail, permission } = req.body;
    const { User } = await import('../models');
    const targetUser = await User.findOne({ email: userEmail });
    
    if (!targetUser) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    // Check if already shared
    const existing = await SharedWorkspace.findOne({
      workspaceId: workspace._id,
      sharedWith: targetUser._id,
    });

    if (existing) {
      existing.permission = permission;
      await existing.save();
    } else {
      await SharedWorkspace.create({
        workspaceId: workspace._id,
        sharedBy: req.user.id,
        sharedWith: targetUser._id,
        permission,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Workspace shared successfully',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to share workspace',
      details: error.message,
    });
  }
};

/**
 * Delete workspace
 * DELETE /api/workspaces/:id
 */
export const deleteWorkspace = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const workspace = await Workspace.findById(req.params.id);
    if (!workspace) {
      res.status(404).json({ success: false, error: 'Workspace not found' });
      return;
    }

    if (workspace.ownerId !== req.user.id) {
      res.status(403).json({ success: false, error: 'Only owner can delete workspace' });
      return;
    }

    // Get all collections in workspace
    const collections = await Collection.find({ workspaceId: workspace._id });
    const collectionIds = collections.map(c => c._id);
    
    // Delete all requests in these collections
    await RequestModel.deleteMany({ collectionId: { $in: collectionIds } });

    // Delete all collections in workspace
    await Collection.deleteMany({ workspaceId: workspace._id });
    
    // Delete all shares
    await SharedWorkspace.deleteMany({ workspaceId: workspace._id });

    await workspace.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Workspace deleted successfully',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to delete workspace',
      details: error.message,
    });
  }
};

