import { Response } from 'express';
import { Collection, Request as RequestModel, SharedCollection } from '../models';
import { AuthRequest } from '../types';
import { exportToPostman, exportToOpenAPI } from '../utils/collectionExporter';
import { importFromPostman, importFromOpenAPI, detectFormat } from '../utils/collectionImporter';

/**
 * Get all collections for the authenticated user
 * GET /api/collections
 */
export const getCollections = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    // Get owned collections
    const ownedCollections = await Collection.find({ ownerId: req.user.id });

    // Get shared collections
    const sharedCollectionIds = await SharedCollection.find({
      sharedWith: req.user.id,
    }).distinct('collectionId');

    const sharedCollections = await Collection.find({
      _id: { $in: sharedCollectionIds },
    });

    res.status(200).json({
      success: true,
      data: {
        owned: ownedCollections,
        shared: sharedCollections,
      },
    });
  } catch (error: any) {
    console.error('Get collections error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get collections',
      details: error.message,
    });
  }
};

/**
 * Get a single collection by ID
 * GET /api/collections/:id
 */
export const getCollectionById = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const collection = await Collection.findById(req.params.id);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

    // Check if user has access
    const hasAccess =
      collection.ownerId === req.user.id ||
      (await SharedCollection.exists({
        collectionId: collection._id,
        sharedWith: req.user.id,
      }));

    if (!hasAccess) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    // Get all requests in this collection
    const requests = await RequestModel.find({ collectionId: collection._id });

    res.status(200).json({
      success: true,
      data: {
        collection,
        requests,
      },
    });
  } catch (error: any) {
    console.error('Get collection error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get collection',
      details: error.message,
    });
  }
};

/**
 * Create a new collection
 * POST /api/collections
 */
export const createCollection = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const { name, description, workspaceId } = req.body;

    // If workspaceId is provided, verify the user has access to the workspace
    if (workspaceId) {
      const { Workspace, SharedWorkspace } = await import('../models');
      const workspace = await Workspace.findById(workspaceId);
      
      if (!workspace) {
        res.status(404).json({ success: false, error: 'Workspace not found' });
        return;
      }

      // Check if user owns the workspace or has access to it
      const isOwner = workspace.ownerId === req.user.id;
      const hasAccess = await SharedWorkspace.findOne({
        workspaceId: workspace._id,
        sharedWith: req.user.id,
      });

      if (!isOwner && !hasAccess) {
        res.status(403).json({ 
          success: false, 
          error: 'You do not have access to this workspace' 
        });
        return;
      }
    }

    const collection = await Collection.create({
      name,
      description,
      ownerId: req.user.id,
      workspaceId: workspaceId || undefined,
      folders: [],
    });

    res.status(201).json({
      success: true,
      message: 'Collection created successfully',
      data: collection,
    });
  } catch (error: any) {
    console.error('Create collection error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create collection',
      details: error.message,
    });
  }
};

/**
 * Update a collection
 * PUT /api/collections/:id
 */
export const updateCollection = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const collection = await Collection.findById(req.params.id);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

    // Check if user is owner or has edit permission
    const isOwner = collection.ownerId === req.user.id;
    const sharedAccess = await SharedCollection.findOne({
      collectionId: collection._id,
      sharedWith: req.user.id,
      permission: { $in: ['edit', 'manage'] },
    });

    if (!isOwner && !sharedAccess) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to edit this collection',
      });
      return;
    }

    const { name, description, folders } = req.body;
    collection.name = name || collection.name;
    collection.description = description !== undefined ? description : collection.description;
    collection.folders = folders || collection.folders;

    await collection.save();

    res.status(200).json({
      success: true,
      message: 'Collection updated successfully',
      data: collection,
    });
  } catch (error: any) {
    console.error('Update collection error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update collection',
      details: error.message,
    });
  }
};

/**
 * Delete a collection
 * DELETE /api/collections/:id
 */
export const deleteCollection = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const collection = await Collection.findById(req.params.id);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

    // Only owner can delete
    if (collection.ownerId !== req.user.id) {
      res.status(403).json({
        success: false,
        error: 'Only the owner can delete this collection',
      });
      return;
    }

    // Delete all requests in the collection
    await RequestModel.deleteMany({ collectionId: collection._id });

    // Delete all shares
    await SharedCollection.deleteMany({ collectionId: collection._id });

    // Delete the collection
    await collection.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Collection deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete collection error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete collection',
      details: error.message,
    });
  }
};

/**
 * Share a collection with another user
 * POST /api/collections/:id/share
 */
export const shareCollection = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const collection = await Collection.findById(req.params.id);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

    // Check if user is owner or has manage permission
    const isOwner = collection.ownerId === req.user.id;
    const hasManageAccess = await SharedCollection.findOne({
      collectionId: collection._id,
      sharedWith: req.user.id,
      permission: 'manage',
    });

    if (!isOwner && !hasManageAccess) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to share this collection',
      });
      return;
    }

    const { userEmail, permission } = req.body;

    // Find the user to share with
    const { User } = await import('../models');
    const targetUser = await User.findOne({ email: userEmail });
    if (!targetUser) {
      res.status(404).json({
        success: false,
        error: 'User not found with this email',
      });
      return;
    }

    // Check if already shared
    const existingShare = await SharedCollection.findOne({
      collectionId: collection._id,
      sharedWith: targetUser._id,
    });

    if (existingShare) {
      // Update permission
      existingShare.permission = permission;
      await existingShare.save();

      res.status(200).json({
        success: true,
        message: 'Collection share updated successfully',
        data: existingShare,
      });
    } else {
      // Create new share
      const share = await SharedCollection.create({
        collectionId: collection._id,
        sharedBy: req.user.id,
        sharedWith: targetUser._id,
        permission,
      });

      res.status(201).json({
        success: true,
        message: 'Collection shared successfully',
        data: share,
      });
    }
  } catch (error: any) {
    console.error('Share collection error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to share collection',
      details: error.message,
    });
  }
};

/**
 * Revoke collection access
 * DELETE /api/collections/:id/share/:shareId
 */
export const revokeAccess = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const collection = await Collection.findById(req.params.id);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

    // Only owner or manager can revoke access
    const isOwner = collection.ownerId === req.user.id;
    const hasManageAccess = await SharedCollection.findOne({
      collectionId: collection._id,
      sharedWith: req.user.id,
      permission: 'manage',
    });

    if (!isOwner && !hasManageAccess) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to revoke access',
      });
      return;
    }

    await SharedCollection.findByIdAndDelete(req.params.shareId);

    res.status(200).json({
      success: true,
      message: 'Access revoked successfully',
    });
  } catch (error: any) {
    console.error('Revoke access error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to revoke access',
      details: error.message,
    });
  }
};

/**
 * Export collection to Postman or OpenAPI format
 * GET /api/collections/:id/export?format=postman|openapi
 */
export const exportCollection = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const collection = await Collection.findById(req.params.id);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

    // Check if user has access
    const hasAccess =
      collection.ownerId === req.user.id ||
      (await SharedCollection.exists({
        collectionId: collection._id,
        sharedWith: req.user.id,
      }));

    if (!hasAccess) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    // Get all requests in the collection
    const requests = await RequestModel.find({ collectionId: collection._id });

    const format = req.query.format || 'postman';

    let exportData;
    let filename;

    if (format === 'openapi') {
      exportData = exportToOpenAPI(collection, requests);
      filename = `${collection.name.replace(/\s+/g, '_')}_openapi.json`;
    } else {
      exportData = exportToPostman(collection, requests);
      filename = `${collection.name.replace(/\s+/g, '_')}_postman.json`;
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).json(exportData);
  } catch (error: any) {
    console.error('Export collection error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export collection',
      details: error.message,
    });
  }
};

/**
 * Import collection from Postman or OpenAPI format
 * POST /api/collections/import
 */
export const importCollection = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const { data, workspaceId } = req.body;

    if (!data) {
      res.status(400).json({ success: false, error: 'No data provided' });
      return;
    }

    // Detect format
    const format = detectFormat(data);

    if (format === 'unknown') {
      res.status(400).json({
        success: false,
        error: 'Unknown format. Please provide a valid Postman or OpenAPI file',
      });
      return;
    }

    // Import based on format
    let importedData;
    if (format === 'postman') {
      importedData = importFromPostman(data, req.user.id, workspaceId);
    } else {
      importedData = importFromOpenAPI(data, req.user.id, workspaceId);
    }

    // Create collection
    const collection = await Collection.create(importedData.collection);

    // Create requests
    const createdRequests = await Promise.all(
      importedData.requests.map((reqData: any) =>
        RequestModel.create({
          ...reqData,
          collectionId: collection._id,
        })
      )
    );

    res.status(201).json({
      success: true,
      message: `Collection imported successfully from ${format} format`,
      data: {
        collection,
        requests: createdRequests,
        format,
      },
    });
  } catch (error: any) {
    console.error('Import collection error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to import collection',
      details: error.message,
    });
  }
};

/**
 * Create folder in collection
 * POST /api/collections/:id/folders
 */
export const createFolder = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const collection = await Collection.findById(req.params.id);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

    // Check if user has edit access
    const isOwner = collection.ownerId === req.user.id;
    const hasEditAccess = await SharedCollection.findOne({
      collectionId: collection._id,
      sharedWith: req.user.id,
      permission: { $in: ['edit', 'manage'] },
    });

    if (!isOwner && !hasEditAccess) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to edit this collection',
      });
      return;
    }

    const { name, parentId } = req.body;
    const folderId = `folder_${Date.now()}_${Math.random()}`;

    collection.folders.push({
      id: folderId,
      name,
      parentId: parentId || null,
    });

    await collection.save();

    res.status(201).json({
      success: true,
      message: 'Folder created successfully',
      data: { id: folderId, name, parentId: parentId || null },
    });
  } catch (error: any) {
    console.error('Create folder error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create folder',
      details: error.message,
    });
  }
};

/**
 * Delete folder from collection
 * DELETE /api/collections/:id/folders/:folderId
 */
export const deleteFolder = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const collection = await Collection.findById(req.params.id);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

    // Check if user has edit access
    const isOwner = collection.ownerId === req.user.id;
    const hasEditAccess = await SharedCollection.findOne({
      collectionId: collection._id,
      sharedWith: req.user.id,
      permission: { $in: ['edit', 'manage'] },
    });

    if (!isOwner && !hasEditAccess) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to edit this collection',
      });
      return;
    }

    const folderId = req.params.folderId;

    // Remove folder and all child folders
    const foldersToDelete = [folderId];
    let i = 0;
    while (i < foldersToDelete.length) {
      const currentFolderId = foldersToDelete[i];
      const childFolders = collection.folders.filter(f => f.parentId === currentFolderId);
      foldersToDelete.push(...childFolders.map(f => f.id));
      i++;
    }

    collection.folders = collection.folders.filter(f => !foldersToDelete.includes(f.id));

    // Remove folderId from requests
    await RequestModel.updateMany(
      { collectionId: collection._id, folderId: { $in: foldersToDelete } },
      { $unset: { folderId: 1 } }
    );

    await collection.save();

    res.status(200).json({
      success: true,
      message: 'Folder deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete folder error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete folder',
      details: error.message,
    });
  }
};

