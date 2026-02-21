import { Response } from 'express';
import { Request as RequestModel, Collection, SharedCollection } from '../models';
import { AuthRequest } from '../types';

/**
 * Get all requests in a collection
 * GET /api/requests/collection/:collectionId
 */
export const getRequestsByCollection = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const { collectionId } = req.params;

    // Check if user has access to the collection
    const collection = await Collection.findById(collectionId);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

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

    const requests = await RequestModel.find({ collectionId });

    res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error: any) {
    console.error('Get requests error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get requests',
      details: error.message,
    });
  }
};

/**
 * Get a single request by ID
 * GET /api/requests/:id
 */
export const getRequestById = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const request = await RequestModel.findById(req.params.id);
    if (!request) {
      res.status(404).json({ success: false, error: 'Request not found' });
      return;
    }

    // Check if user has access
    const collection = await Collection.findById(request.collectionId);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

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

    res.status(200).json({
      success: true,
      data: request,
    });
  } catch (error: any) {
    console.error('Get request error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get request',
      details: error.message,
    });
  }
};

/**
 * Create a new request
 * POST /api/requests
 */
export const createRequest = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const { name, collectionId, folderId, method, url, headers, params, body, auth } =
      req.body;

    // Check if user has access to the collection
    const collection = await Collection.findById(collectionId);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

    const isOwner = collection.ownerId === req.user.id;
    const hasEditAccess = await SharedCollection.findOne({
      collectionId: collection._id,
      sharedWith: req.user.id,
      permission: { $in: ['edit', 'manage'] },
    });

    if (!isOwner && !hasEditAccess) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to add requests to this collection',
      });
      return;
    }

    const request = await RequestModel.create({
      name,
      collectionId,
      folderId,
      method,
      url,
      headers: headers || [],
      params: params || [],
      body: body || { type: 'none', content: '' },
      auth: auth || { type: 'none', credentials: {} },
    });

    res.status(201).json({
      success: true,
      message: 'Request created successfully',
      data: request,
    });
  } catch (error: any) {
    console.error('Create request error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create request',
      details: error.message,
    });
  }
};

/**
 * Update a request
 * PUT /api/requests/:id
 */
export const updateRequest = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const request = await RequestModel.findById(req.params.id);
    if (!request) {
      res.status(404).json({ success: false, error: 'Request not found' });
      return;
    }

    // Check if user has edit access
    const collection = await Collection.findById(request.collectionId);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

    const isOwner = collection.ownerId === req.user.id;
    const hasEditAccess = await SharedCollection.findOne({
      collectionId: collection._id,
      sharedWith: req.user.id,
      permission: { $in: ['edit', 'manage'] },
    });

    if (!isOwner && !hasEditAccess) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to edit this request',
      });
      return;
    }

    const { name, folderId, method, url, headers, params, body, auth } = req.body;

    if (name !== undefined) request.name = name;
    if (folderId !== undefined) request.folderId = folderId;
    if (method !== undefined) request.method = method;
    if (url !== undefined) request.url = url;
    if (headers !== undefined) request.headers = headers;
    if (params !== undefined) request.params = params;
    if (body !== undefined) request.body = body;
    if (auth !== undefined) request.auth = auth;

    await request.save();

    res.status(200).json({
      success: true,
      message: 'Request updated successfully',
      data: request,
    });
  } catch (error: any) {
    console.error('Update request error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update request',
      details: error.message,
    });
  }
};

/**
 * Delete a request
 * DELETE /api/requests/:id
 */
export const deleteRequest = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const request = await RequestModel.findById(req.params.id);
    if (!request) {
      res.status(404).json({ success: false, error: 'Request not found' });
      return;
    }

    // Check if user has edit access
    const collection = await Collection.findById(request.collectionId);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

    const isOwner = collection.ownerId === req.user.id;
    const hasEditAccess = await SharedCollection.findOne({
      collectionId: collection._id,
      sharedWith: req.user.id,
      permission: { $in: ['edit', 'manage'] },
    });

    if (!isOwner && !hasEditAccess) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to delete this request',
      });
      return;
    }

    await request.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Request deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete request error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete request',
      details: error.message,
    });
  }
};

/**
 * Duplicate a request
 * POST /api/requests/:id/duplicate
 */
export const duplicateRequest = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const originalRequest = await RequestModel.findById(req.params.id);
    if (!originalRequest) {
      res.status(404).json({ success: false, error: 'Request not found' });
      return;
    }

    // Check if user has edit access
    const collection = await Collection.findById(originalRequest.collectionId);
    if (!collection) {
      res.status(404).json({ success: false, error: 'Collection not found' });
      return;
    }

    const isOwner = collection.ownerId === req.user.id;
    const hasEditAccess = await SharedCollection.findOne({
      collectionId: collection._id,
      sharedWith: req.user.id,
      permission: { $in: ['edit', 'manage'] },
    });

    if (!isOwner && !hasEditAccess) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to duplicate this request',
      });
      return;
    }

    // Create duplicate
    const duplicatedRequest = await RequestModel.create({
      name: `${originalRequest.name} (Copy)`,
      collectionId: originalRequest.collectionId,
      folderId: originalRequest.folderId,
      method: originalRequest.method,
      url: originalRequest.url,
      headers: originalRequest.headers,
      params: originalRequest.params,
      body: originalRequest.body,
      auth: originalRequest.auth,
    });

    res.status(201).json({
      success: true,
      message: 'Request duplicated successfully',
      data: duplicatedRequest,
    });
  } catch (error: any) {
    console.error('Duplicate request error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to duplicate request',
      details: error.message,
    });
  }
};

