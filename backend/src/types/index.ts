import { Request } from 'express';
import { Document } from 'mongoose';

// User Types
export interface IUser extends Document {
  _id: string;
  email: string;
  password: string;
  name: string;
  avatar?: string;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export interface IUserPayload {
  id: string;
  email: string;
  name: string;
}

export interface AuthRequest extends Request {
  user?: IUserPayload;
}

// Collection Types
export interface IFolder {
  id: string;
  name: string;
  parentId: string | null;
}

export interface ICollection extends Document {
  _id: string;
  name: string;
  description?: string;
  ownerId: string;
  workspaceId?: string;
  folders: IFolder[];
  createdAt: Date;
  updatedAt: Date;
}

// Request Types
export interface IHeader {
  key: string;
  value: string;
  enabled: boolean;
}

export interface IParam {
  key: string;
  value: string;
  enabled: boolean;
}

export interface IRequestBody {
  type: 'none' | 'json' | 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary' | 'graphql';
  content: string | object;
}

export interface IAuth {
  type: 'none' | 'bearer' | 'basic' | 'api-key' | 'oauth2' | 'digest';
  credentials: {
    [key: string]: string;
  };
}

export interface IRequest extends Document {
  _id: string;
  name: string;
  collectionId: string;
  folderId?: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';
  url: string;
  headers: IHeader[];
  params: IParam[];
  body: IRequestBody;
  auth: IAuth;
  createdAt: Date;
  updatedAt: Date;
}

// Environment Types
export interface IVariable {
  key: string;
  value: string;
  enabled: boolean;
  type: 'default' | 'secret';
}

export interface IEnvironment extends Document {
  _id: string;
  name: string;
  userId: string;
  variables: IVariable[];
  createdAt: Date;
  updatedAt: Date;
}

// Shared Collection Types
export interface ISharedCollection extends Document {
  _id: string;
  collectionId: string;
  sharedBy: string;
  sharedWith: string;
  permission: 'view' | 'edit' | 'manage';
  createdAt: Date;
}

// API Analysis Types
export interface IAPIAnalysisReport extends Document {
  _id: string;
  userId: string;
  url: string;
  analysisType: 'firewall' | 'validation' | 'parameters' | 'metadata';
  results: {
    [key: string]: any;
  };
  createdAt: Date;
}

// API Response Types
export interface APIResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

// Proxy Configuration
export interface ProxyConfig {
  enabled: boolean;
  host: string;
  port: number;
  auth?: {
    username: string;
    password: string;
  };
}

// Request Execution Types
export interface ExecuteRequestPayload {
  method: string;
  url: string;
  headers?: IHeader[];
  params?: IParam[];
  body?: IRequestBody;
  auth?: IAuth;
  proxy?: ProxyConfig;
}

export interface ExecuteRequestResponse {
  status: number;
  statusText: string;
  headers: { [key: string]: string };
  data: any;
  time: number;
  size: number;
}

