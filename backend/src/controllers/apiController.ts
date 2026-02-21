import { Request, Response } from 'express';
import { executeRequest } from '../services/apiExecutor';
import {
  analyzeFirewall,
  validateAPI,
  discoverParameters,
  extractMetadata,
} from '../services/apiAnalyzer';
import { AuthRequest } from '../types';
import { APIAnalysisReport } from '../models';

/**
 * Execute an API request (available to both guest and authenticated users)
 * POST /api/execute
 */
export const execute = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { method, url, headers, params, body, auth, preRequestScript, tests, environmentId } = req.body;

    if (!url || !method) {
      res.status(400).json({
        success: false,
        error: 'URL and method are required',
      });
      return;
    }

    let finalRequest = { method, url, headers, params, body, auth };
    let scriptLogs: string[] = [];
    let testResults: any[] = [];
    let environmentVariables = new Map<string, any>();

    // Load environment variables if environmentId provided
    if (environmentId) {
      const { Environment } = await import('../models');
      const environment = await Environment.findById(environmentId);
      
      if (environment) {
        environment.variables.forEach((v: any) => {
          if (v.enabled) {
            environmentVariables.set(v.key, v.value);
          }
        });
      }
    }

    // Execute pre-request script if provided
    if (preRequestScript) {
      const { ScriptEngine } = await import('../services/scriptEngine');
      const scriptEngine = new ScriptEngine(environmentVariables);
      
      try {
        const preResult = await scriptEngine.executePreRequestScript(
          preRequestScript,
          finalRequest
        );
        scriptLogs = [...scriptLogs, ...preResult.logs];
        
        // Update environment variables from script
        preResult.variables.forEach((value, key) => {
          environmentVariables.set(key, value);
        });
      } catch (error: any) {
        scriptLogs.push(`[ERROR] Pre-request script failed: ${error.message}`);
      }
    }

    // Resolve variables in request using {{variable}} syntax
    const { resolveVariablesInObject } = await import('../utils/variableResolver');
    const variablesArray = Array.from(environmentVariables.entries()).map(([key, value]) => ({
      key,
      value,
      enabled: true,
      type: 'default' as const,
    }));

    finalRequest.url = finalRequest.url.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
      const trimmedKey = key.trim();
      return environmentVariables.get(trimmedKey) || match;
    });

    if (finalRequest.headers) {
      finalRequest.headers = finalRequest.headers.map((h: any) => ({
        ...h,
        value: h.value.replace(/\{\{([^}]+)\}\}/g, (match: string, key: string) => {
          return environmentVariables.get(key.trim()) || match;
        }),
      }));
    }

    if (finalRequest.params) {
      finalRequest.params = finalRequest.params.map((p: any) => ({
        ...p,
        value: p.value.replace(/\{\{([^}]+)\}\}/g, (match: string, key: string) => {
          return environmentVariables.get(key.trim()) || match;
        }),
      }));
    }

    if (finalRequest.body && typeof finalRequest.body.content === 'string') {
      finalRequest.body.content = finalRequest.body.content.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
        return environmentVariables.get(key.trim()) || match;
      });
    }

    const result = await executeRequest(finalRequest);

    // Execute post-request script/tests if provided
    if (tests) {
      const { ScriptEngine } = await import('../services/scriptEngine');
      const scriptEngine = new ScriptEngine(environmentVariables);
      
      try {
        const postResult = await scriptEngine.executePostRequestScript(
          tests,
          finalRequest,
          result
        );
        scriptLogs = [...scriptLogs, ...postResult.logs];
        testResults = postResult.tests;
      } catch (error: any) {
        scriptLogs.push(`[ERROR] Post-response script failed: ${error.message}`);
      }
    }

    res.status(200).json({
      success: true,
      data: {
        ...result,
        scriptLogs: scriptLogs.length > 0 ? scriptLogs : undefined,
        testResults: testResults.length > 0 ? testResults : undefined,
      },
    });
  } catch (error: any) {
    console.error('Execute request error:', error);
    
    // Return error in response format so it can be displayed
    const endTime = Date.now();
    res.status(200).json({
      success: true,
      data: {
        status: 0,
        statusText: 'Error',
        headers: {},
        data: {
          error: error.message || 'Failed to execute request',
          type: 'REQUEST_FAILED',
          details: error.code || error.name,
        },
        time: 0,
        size: 0,
      },
    });
  }
};

/**
 * Analyze API for firewall/WAF detection
 * POST /api/analyze/firewall
 */
export const analyzeFirewallDetection = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { url } = req.body;

    if (!url) {
      res.status(400).json({
        success: false,
        error: 'URL is required',
      });
      return;
    }

    const result = await analyzeFirewall(url);

    // Save analysis report if user is authenticated
    if (req.user) {
      await APIAnalysisReport.create({
        userId: req.user.id,
        url,
        analysisType: 'firewall',
        results: result,
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Firewall analysis error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to analyze firewall',
    });
  }
};

/**
 * Validate API endpoint
 * POST /api/analyze/validate
 */
export const validateEndpoint = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { url } = req.body;

    if (!url) {
      res.status(400).json({
        success: false,
        error: 'URL is required',
      });
      return;
    }

    const result = await validateAPI(url);

    // Save analysis report if user is authenticated
    if (req.user) {
      await APIAnalysisReport.create({
        userId: req.user.id,
        url,
        analysisType: 'validation',
        results: result,
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Validation error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to validate API',
    });
  }
};

/**
 * Discover API parameters
 * POST /api/analyze/parameters
 */
export const discoverAPIParameters = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { url } = req.body;

    if (!url) {
      res.status(400).json({
        success: false,
        error: 'URL is required',
      });
      return;
    }

    const result = await discoverParameters(url);

    // Save analysis report if user is authenticated
    if (req.user) {
      await APIAnalysisReport.create({
        userId: req.user.id,
        url,
        analysisType: 'parameters',
        results: result,
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Parameter discovery error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to discover parameters',
    });
  }
};

/**
 * Extract API metadata
 * POST /api/analyze/metadata
 */
export const getMetadata = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { url } = req.body;

    if (!url) {
      res.status(400).json({
        success: false,
        error: 'URL is required',
      });
      return;
    }

    const result = await extractMetadata(url);

    // Save analysis report if user is authenticated
    if (req.user) {
      await APIAnalysisReport.create({
        userId: req.user.id,
        url,
        analysisType: 'metadata',
        results: result,
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Metadata extraction error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to extract metadata',
    });
  }
};

/**
 * Get analysis history for authenticated user
 * GET /api/analyze/history
 */
export const getAnalysisHistory = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const { type, limit = 50 } = req.query;

    const filter: any = { userId: req.user.id };
    if (type) {
      filter.analysisType = type;
    }

    const reports = await APIAnalysisReport.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      data: reports,
    });
  } catch (error: any) {
    console.error('Get analysis history error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get analysis history',
    });
  }
};

