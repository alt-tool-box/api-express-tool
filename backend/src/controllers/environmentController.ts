import { Response } from 'express';
import { Environment } from '../models';
import { AuthRequest } from '../types';
import { exportToPostmanEnvironment, exportToJSON } from '../utils/environmentExporter';
import { importFromPostmanEnvironment, importFromJSON, detectEnvironmentFormat } from '../utils/environmentImporter';

/**
 * Get all environments for the authenticated user
 * GET /api/environments
 */
export const getEnvironments = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const environments = await Environment.find({ userId: req.user.id });

    res.status(200).json({
      success: true,
      data: environments,
    });
  } catch (error: any) {
    console.error('Get environments error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get environments',
      details: error.message,
    });
  }
};

/**
 * Get a single environment by ID
 * GET /api/environments/:id
 */
export const getEnvironmentById = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const environment = await Environment.findById(req.params.id);
    if (!environment) {
      res.status(404).json({ success: false, error: 'Environment not found' });
      return;
    }

    // Check if user owns this environment
    if (environment.userId !== req.user.id) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    res.status(200).json({
      success: true,
      data: environment,
    });
  } catch (error: any) {
    console.error('Get environment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get environment',
      details: error.message,
    });
  }
};

/**
 * Create a new environment
 * POST /api/environments
 */
export const createEnvironment = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const { name, variables } = req.body;

    const environment = await Environment.create({
      name,
      userId: req.user.id,
      variables: variables || [],
    });

    res.status(201).json({
      success: true,
      message: 'Environment created successfully',
      data: environment,
    });
  } catch (error: any) {
    console.error('Create environment error:', error);
    
    // Handle duplicate environment name
    if (error.code === 11000) {
      res.status(400).json({
        success: false,
        error: 'An environment with this name already exists',
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Failed to create environment',
      details: error.message,
    });
  }
};

/**
 * Update an environment
 * PUT /api/environments/:id
 */
export const updateEnvironment = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const environment = await Environment.findById(req.params.id);
    if (!environment) {
      res.status(404).json({ success: false, error: 'Environment not found' });
      return;
    }

    // Check if user owns this environment
    if (environment.userId !== req.user.id) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    const { name, variables } = req.body;

    if (name !== undefined) environment.name = name;
    if (variables !== undefined) environment.variables = variables;

    await environment.save();

    res.status(200).json({
      success: true,
      message: 'Environment updated successfully',
      data: environment,
    });
  } catch (error: any) {
    console.error('Update environment error:', error);
    
    // Handle duplicate environment name
    if (error.code === 11000) {
      res.status(400).json({
        success: false,
        error: 'An environment with this name already exists',
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update environment',
      details: error.message,
    });
  }
};

/**
 * Delete an environment
 * DELETE /api/environments/:id
 */
export const deleteEnvironment = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const environment = await Environment.findById(req.params.id);
    if (!environment) {
      res.status(404).json({ success: false, error: 'Environment not found' });
      return;
    }

    // Check if user owns this environment
    if (environment.userId !== req.user.id) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    await environment.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Environment deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete environment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete environment',
      details: error.message,
    });
  }
};

/**
 * Export environment
 * GET /api/environments/:id/export?format=postman|json
 */
export const exportEnvironment = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const environment = await Environment.findById(req.params.id);
    if (!environment) {
      res.status(404).json({ success: false, error: 'Environment not found' });
      return;
    }

    // Check if user owns this environment
    if (environment.userId !== req.user.id) {
      res.status(403).json({ success: false, error: 'Access denied' });
      return;
    }

    const format = req.query.format || 'postman';
    let exportData;
    let filename;

    if (format === 'json') {
      exportData = exportToJSON(environment);
      filename = `${environment.name.replace(/\s+/g, '_')}_environment.json`;
    } else {
      exportData = exportToPostmanEnvironment(environment);
      filename = `${environment.name.replace(/\s+/g, '_')}.postman_environment.json`;
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).json(exportData);
  } catch (error: any) {
    console.error('Export environment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export environment',
      details: error.message,
    });
  }
};

/**
 * Import environment
 * POST /api/environments/import
 */
export const importEnvironment = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const { data } = req.body;

    if (!data) {
      res.status(400).json({ success: false, error: 'No data provided' });
      return;
    }

    // Detect format
    const format = detectEnvironmentFormat(data);

    if (format === 'unknown') {
      res.status(400).json({
        success: false,
        error: 'Unknown format. Please provide a valid Postman Environment or JSON file',
      });
      return;
    }

    // Import based on format
    let importedData;
    if (format === 'postman') {
      importedData = importFromPostmanEnvironment(data, req.user.id);
    } else {
      importedData = importFromJSON(data, req.user.id);
    }

    // Create environment
    const environment = await Environment.create(importedData);

    res.status(201).json({
      success: true,
      message: `Environment imported successfully from ${format} format`,
      data: environment,
    });
  } catch (error: any) {
    console.error('Import environment error:', error);
    
    if (error.code === 11000) {
      res.status(400).json({
        success: false,
        error: 'An environment with this name already exists. Please rename it before importing.',
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: 'Failed to import environment',
      details: error.message,
    });
  }
};

