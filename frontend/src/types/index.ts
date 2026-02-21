// User Types
export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// Collection Types
export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
}

export interface Collection {
  _id: string;
  name: string;
  description?: string;
  ownerId: string;
  workspaceId?: string;
  folders: Folder[];
  createdAt: string;
  updatedAt: string;
}

// Request Types
export interface Header {
  key: string;
  value: string;
  enabled: boolean;
}

export interface Param {
  key: string;
  value: string;
  enabled: boolean;
}

export type RequestBodyType = 'none' | 'json' | 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary' | 'graphql';

export interface RequestBody {
  type: RequestBodyType;
  content: string | object;
}

export type AuthType = 'none' | 'bearer' | 'basic' | 'api-key' | 'oauth2' | 'digest';

export interface Auth {
  type: AuthType;
  credentials: {
    [key: string]: string;
  };
}

export type HTTPMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';

export interface SavedRequest {
  _id: string;
  name: string;
  collectionId: string;
  folderId?: string;
  method: HTTPMethod;
  url: string;
  headers: Header[];
  params: Param[];
  body: RequestBody;
  auth: Auth;
  createdAt: string;
  updatedAt: string;
}

// Environment Types
export interface Variable {
  key: string;
  value: string;
  enabled: boolean;
  type: 'default' | 'secret';
}

export interface Environment {
  _id: string;
  name: string;
  userId: string;
  variables: Variable[];
  createdAt: string;
  updatedAt: string;
}

// API Execution Types
export interface ExecuteRequestPayload {
  method: HTTPMethod;
  url: string;
  headers?: Header[];
  params?: Param[];
  body?: RequestBody;
  auth?: Auth;
  preRequestScript?: string;
  tests?: string;
  environmentId?: string;
}

export interface ExecuteRequestResponse {
  status: number;
  statusText: string;
  headers: { [key: string]: string };
  data: any;
  time: number;
  size: number;
  scriptLogs?: string[];
  testResults?: { name: string; passed: boolean; error?: string }[];
}

// Analysis Types
export interface FirewallAnalysis {
  isBlocked: boolean;
  detectedFirewalls: string[];
  rateLimited: boolean;
  corsIssues: boolean;
  sslIssues: boolean;
  sslEnabled?: boolean;
  recommendations: string[];
  error?: string;
}

export interface APIValidation {
  isAccessible: boolean;
  statusCode: number | null;
  responseTime: number;
  contentType: string | null;
  hasValidJSON: boolean;
  recommendations: string[];
  error?: string;
}

export interface ParameterDiscovery {
  supportedMethods: { method: string; statusCode: number }[];
  allowedMethods?: string[];
  corsAllowedMethods?: string[];
  commonParameters: { name: string; description: string }[];
  securityHeaders: { [key: string]: string };
  recommendations: string[];
}

export interface APIMetadata {
  server: string | null;
  poweredBy: string | null;
  apiVersion: string | null;
  technologies: string[];
  responseHeaders: { [key: string]: string };
  rateLimiting?: { [key: string]: string };
  contentType?: string;
  recommendations: string[];
  error?: string;
}

// Shared Collection Types
export interface SharedCollection {
  _id: string;
  collectionId: string;
  sharedBy: string;
  sharedWith: string;
  permission: 'view' | 'edit' | 'manage';
  createdAt: string;
}

// API Response Types
export interface APIResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

