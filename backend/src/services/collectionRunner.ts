import { ExecutionRun, TestResult, Request as RequestModel } from '../models';
import { executeRequest } from './apiExecutor';
import { ScriptEngine } from './scriptEngine';
import type { IVariable } from '../types';

export interface RunnerOptions {
  collectionId: string;
  environmentId?: string;
  userId: string;
  iterations?: number;
  delay?: number;
  dataFile?: any[];
}

export interface RunnerProgress {
  executionId: string;
  status: string;
  current: number;
  total: number;
  passed: number;
  failed: number;
}

export class CollectionRunner {
  private executionRun: any;
  private progressCallback?: (progress: RunnerProgress) => void;

  constructor(private options: RunnerOptions) {}

  onProgress(callback: (progress: RunnerProgress) => void) {
    this.progressCallback = callback;
  }

  async run(): Promise<any> {
    // Create execution run record
    const requests = await RequestModel.find({ collectionId: this.options.collectionId });
    
    this.executionRun = await ExecutionRun.create({
      collectionId: this.options.collectionId,
      environmentId: this.options.environmentId,
      userId: this.options.userId,
      totalRequests: requests.length * (this.options.iterations || 1),
      iterations: this.options.iterations || 1,
      status: 'running',
    });

    const startTime = Date.now();

    try {
      // Load environment variables
      const envVariables = await this.loadEnvironmentVariables();
      
      // Run iterations
      for (let i = 0; i < (this.options.iterations || 1); i++) {
        const iterationData = this.options.dataFile?.[i] || {};
        
        // Execute each request in the collection
        for (const request of requests) {
          await this.executeRequest(request, envVariables, iterationData);
          
          if (this.options.delay) {
            await new Promise((resolve) => setTimeout(resolve, this.options.delay));
          }
        }
      }

      // Mark as completed
      this.executionRun.status = 'completed';
      this.executionRun.completedAt = new Date();
      this.executionRun.duration = Date.now() - startTime;
      await this.executionRun.save();

      return this.executionRun;
    } catch (error: any) {
      this.executionRun.status = 'failed';
      this.executionRun.completedAt = new Date();
      this.executionRun.duration = Date.now() - startTime;
      await this.executionRun.save();
      throw error;
    }
  }

  private async executeRequest(
    request: any,
    envVariables: Map<string, any>,
    iterationData: any
  ): Promise<void> {
    const requestStartTime = Date.now();
    const scriptEngine = new ScriptEngine(envVariables);

    try {
      // Execute pre-request script
      if (request.preRequestScript) {
        const preResult = await scriptEngine.executePreRequestScript(
          request.preRequestScript,
          request
        );
        // Update variables
        preResult.variables.forEach((value, key) => {
          envVariables.set(key, value);
        });
      }

      // Resolve variables in request
      const resolvedRequest = this.resolveVariables(request, envVariables, iterationData);

      // Execute the request
      const response = await executeRequest({
        method: resolvedRequest.method,
        url: resolvedRequest.url,
        headers: resolvedRequest.headers,
        params: resolvedRequest.params,
        body: resolvedRequest.body,
        auth: resolvedRequest.auth,
      });

      // Execute post-request script / tests
      let testResults: any = { tests: [], logs: [], variables: new Map() };
      if (request.postRequestScript || request.tests) {
        const script = request.tests || request.postRequestScript || '';
        testResults = await scriptEngine.executePostRequestScript(
          script,
          resolvedRequest,
          response
        );

        // Update variables
        testResults.variables.forEach((value: any, key: string) => {
          envVariables.set(key, value);
        });
      }

      // Determine status
      const allTestsPassed = testResults.tests.every((t: any) => t.passed);
      const status = testResults.tests.length === 0 ? 'passed' : (allTestsPassed ? 'passed' : 'failed');

      // Save test result
      await TestResult.create({
        executionId: this.executionRun._id,
        requestId: request._id,
        collectionId: request.collectionId,
        userId: this.options.userId,
        status,
        duration: Date.now() - requestStartTime,
        assertions: testResults.tests,
        response: {
          status: response.status,
          statusText: response.statusText,
          data: response.data,
          headers: response.headers,
          time: response.time,
        },
        logs: testResults.logs,
      });

      // Update execution run stats
      this.executionRun.completedRequests += 1;
      if (status === 'passed') {
        this.executionRun.passedTests += testResults.tests.length;
      } else {
        this.executionRun.failedTests += testResults.tests.filter((t: any) => !t.passed).length;
      }
      await this.executionRun.save();

      // Emit progress
      if (this.progressCallback) {
        this.progressCallback({
          executionId: this.executionRun._id,
          status: this.executionRun.status,
          current: this.executionRun.completedRequests,
          total: this.executionRun.totalRequests,
          passed: this.executionRun.passedTests,
          failed: this.executionRun.failedTests,
        });
      }
    } catch (error: any) {
      // Save error result
      await TestResult.create({
        executionId: this.executionRun._id,
        requestId: request._id,
        collectionId: request.collectionId,
        userId: this.options.userId,
        status: 'error',
        duration: Date.now() - requestStartTime,
        assertions: [],
        response: { error: error.message },
        logs: [`Error: ${error.message}`],
      });

      this.executionRun.completedRequests += 1;
      this.executionRun.failedTests += 1;
      await this.executionRun.save();
    }
  }

  private async loadEnvironmentVariables(): Promise<Map<string, any>> {
    const variables = new Map<string, any>();

    if (this.options.environmentId) {
      const { Environment } = await import('../models');
      const environment = await Environment.findById(this.options.environmentId);
      
      if (environment) {
        environment.variables.forEach((v: IVariable) => {
          if (v.enabled) {
            variables.set(v.key, v.value);
          }
        });
      }
    }

    return variables;
  }

  private resolveVariables(request: any, variables: Map<string, any>, data: any): any {
    const resolved = JSON.parse(JSON.stringify(request));

    const resolve = (str: string): string => {
      return str.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
        const trimmedKey = key.trim();
        // Check iteration data first
        if (data && data[trimmedKey] !== undefined) {
          return data[trimmedKey];
        }
        // Then check variables
        if (variables.has(trimmedKey)) {
          return variables.get(trimmedKey);
        }
        return match;
      });
    };

    // Resolve URL
    resolved.url = resolve(resolved.url);

    // Resolve headers
    resolved.headers = resolved.headers?.map((h: any) => ({
      ...h,
      value: resolve(h.value),
    }));

    // Resolve params
    resolved.params = resolved.params?.map((p: any) => ({
      ...p,
      value: resolve(p.value),
    }));

    // Resolve body
    if (resolved.body && typeof resolved.body.content === 'string') {
      resolved.body.content = resolve(resolved.body.content);
    }

    return resolved;
  }

  async cancel(): Promise<void> {
    if (this.executionRun) {
      this.executionRun.status = 'cancelled';
      this.executionRun.completedAt = new Date();
      await this.executionRun.save();
    }
  }
}

