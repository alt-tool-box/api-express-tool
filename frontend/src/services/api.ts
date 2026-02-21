import axios from 'axios';
import type { AxiosInstance, AxiosError } from 'axios';
import type {
  APIResponse,
  AuthResponse,
  Collection,
  SavedRequest,
  Environment,
  ExecuteRequestPayload,
  ExecuteRequestResponse,
  FirewallAnalysis,
  APIValidation,
  ParameterDiscovery,
  APIMetadata,
  User,
} from '../types/index';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

class APIService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to attach token
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Add response interceptor to handle errors
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError<APIResponse>) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth APIs
  async register(email: string, password: string, name: string): Promise<AuthResponse> {
    const response = await this.client.post<APIResponse<AuthResponse>>('/auth/register', {
      email,
      password,
      name,
    });
    return response.data.data!;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await this.client.post<APIResponse<AuthResponse>>('/auth/login', {
      email,
      password,
    });
    return response.data.data!;
  }

  async getProfile(): Promise<User> {
    const response = await this.client.get<APIResponse<User>>('/auth/me');
    return response.data.data!;
  }

  async updateProfile(name: string, avatar?: string): Promise<User> {
    const response = await this.client.put<APIResponse<User>>('/auth/profile', {
      name,
      avatar,
    });
    return response.data.data!;
  }

  // Collection APIs
  async getCollections(): Promise<{ owned: Collection[]; shared: Collection[] }> {
    const response = await this.client.get<
      APIResponse<{ owned: Collection[]; shared: Collection[] }>
    >('/collections');
    return response.data.data!;
  }

  async getCollection(id: string): Promise<{ collection: Collection; requests: SavedRequest[] }> {
    const response = await this.client.get<
      APIResponse<{ collection: Collection; requests: SavedRequest[] }>
    >(`/collections/${id}`);
    return response.data.data!;
  }

  async createCollection(name: string, description?: string, workspaceId?: string): Promise<Collection> {
    const response = await this.client.post<APIResponse<Collection>>('/collections', {
      name,
      description,
      workspaceId,
    });
    return response.data.data!;
  }

  async updateCollection(
    id: string,
    updates: Partial<Collection>
  ): Promise<Collection> {
    const response = await this.client.put<APIResponse<Collection>>(
      `/collections/${id}`,
      updates
    );
    return response.data.data!;
  }

  async deleteCollection(id: string): Promise<void> {
    await this.client.delete(`/collections/${id}`);
  }

  async shareCollection(
    id: string,
    userEmail: string,
    permission: 'view' | 'edit' | 'manage'
  ): Promise<void> {
    await this.client.post(`/collections/${id}/share`, { userEmail, permission });
  }

  async exportCollection(id: string, format: 'postman' | 'openapi'): Promise<any> {
    const response = await this.client.get(`/collections/${id}/export?format=${format}`);
    return response.data;
  }

  async importCollection(data: any, workspaceId?: string): Promise<any> {
    const response = await this.client.post<APIResponse<any>>('/collections/import', {
      data,
      workspaceId,
    });
    return response.data.data!;
  }

  async createFolder(collectionId: string, name: string, parentId?: string): Promise<any> {
    const response = await this.client.post<APIResponse<any>>(`/collections/${collectionId}/folders`, {
      name,
      parentId,
    });
    return response.data.data!;
  }

  async deleteFolder(collectionId: string, folderId: string): Promise<void> {
    await this.client.delete(`/collections/${collectionId}/folders/${folderId}`);
  }

  // Workspace APIs
  async getWorkspaces(): Promise<{ owned: any[]; shared: any[] }> {
    const response = await this.client.get<APIResponse<{ owned: any[]; shared: any[] }>>(
      '/workspaces'
    );
    return response.data.data!;
  }

  async createWorkspace(name: string, description?: string, type?: string): Promise<any> {
    const response = await this.client.post<APIResponse<any>>('/workspaces', {
      name,
      description,
      type,
    });
    return response.data.data!;
  }

  async shareWorkspace(
    id: string,
    userEmail: string,
    permission: 'view' | 'edit' | 'manage'
  ): Promise<void> {
    await this.client.post(`/workspaces/${id}/share`, { userEmail, permission });
  }

  async deleteWorkspace(id: string): Promise<void> {
    await this.client.delete(`/workspaces/${id}`);
  }

  // Request APIs
  async getRequestsByCollection(collectionId: string): Promise<SavedRequest[]> {
    const response = await this.client.get<APIResponse<SavedRequest[]>>(
      `/requests/collection/${collectionId}`
    );
    return response.data.data!;
  }

  async getRequest(id: string): Promise<SavedRequest> {
    const response = await this.client.get<APIResponse<SavedRequest>>(`/requests/${id}`);
    return response.data.data!;
  }

  async createRequest(request: Partial<SavedRequest>): Promise<SavedRequest> {
    const response = await this.client.post<APIResponse<SavedRequest>>('/requests', request);
    return response.data.data!;
  }

  async updateRequest(id: string, updates: Partial<SavedRequest>): Promise<SavedRequest> {
    const response = await this.client.put<APIResponse<SavedRequest>>(`/requests/${id}`, updates);
    return response.data.data!;
  }

  async deleteRequest(id: string): Promise<void> {
    await this.client.delete(`/requests/${id}`);
  }

  async duplicateRequest(id: string): Promise<SavedRequest> {
    const response = await this.client.post<APIResponse<SavedRequest>>(`/requests/${id}/duplicate`);
    return response.data.data!;
  }

  // Environment APIs
  async getEnvironments(): Promise<Environment[]> {
    const response = await this.client.get<APIResponse<Environment[]>>('/environments');
    return response.data.data!;
  }

  async getEnvironment(id: string): Promise<Environment> {
    const response = await this.client.get<APIResponse<Environment>>(`/environments/${id}`);
    return response.data.data!;
  }

  async createEnvironment(name: string, variables?: any[]): Promise<Environment> {
    const response = await this.client.post<APIResponse<Environment>>('/environments', {
      name,
      variables,
    });
    return response.data.data!;
  }

  async updateEnvironment(id: string, updates: Partial<Environment>): Promise<Environment> {
    const response = await this.client.put<APIResponse<Environment>>(
      `/environments/${id}`,
      updates
    );
    return response.data.data!;
  }

  async deleteEnvironment(id: string): Promise<void> {
    await this.client.delete(`/environments/${id}`);
  }

  async exportEnvironment(id: string, format: 'postman' | 'json'): Promise<any> {
    const response = await this.client.get(`/environments/${id}/export?format=${format}`);
    return response.data;
  }

  async importEnvironment(data: any): Promise<Environment> {
    const response = await this.client.post<APIResponse<Environment>>('/environments/import', {
      data,
    });
    return response.data.data!;
  }

  // API Execution (No auth required for guest mode)
  private cancelTokenSources: Map<string, any> = new Map();

  async executeRequest(payload: ExecuteRequestPayload, requestId?: string): Promise<ExecuteRequestResponse> {
    // Create unique cancel token for this request
    const id = requestId || `req-${Date.now()}`;
    const cancelTokenSource = axios.CancelToken.source();
    this.cancelTokenSources.set(id, cancelTokenSource);

    try {
      const response = await axios.post<APIResponse<ExecuteRequestResponse>>(
        `${API_BASE_URL}/execute`,
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            ...(localStorage.getItem('token') && {
              Authorization: `Bearer ${localStorage.getItem('token')}`,
            }),
          },
          cancelToken: cancelTokenSource.token,
          timeout: 30000, // 30 seconds
        }
      );
      return response.data.data!;
    } catch (error) {
      // Don't throw if request was cancelled
      if (axios.isCancel(error)) {
        throw error; // Still throw cancel errors
      }
      throw error;
    } finally {
      this.cancelTokenSources.delete(id);
    }
  }

  cancelRequest(requestId?: string): void {
    if (requestId) {
      const source = this.cancelTokenSources.get(requestId);
      if (source) {
        source.cancel('Request cancelled by user');
        this.cancelTokenSources.delete(requestId);
      }
    } else {
      // Cancel all pending requests
      this.cancelTokenSources.forEach((source) => {
        source.cancel('Request cancelled by user');
      });
      this.cancelTokenSources.clear();
    }
  }

  // Analysis APIs
  async analyzeFirewall(url: string): Promise<FirewallAnalysis> {
    const response = await axios.post<APIResponse<FirewallAnalysis>>(
      `${API_BASE_URL}/analyze/firewall`,
      { url },
      {
        headers: {
          'Content-Type': 'application/json',
          ...(localStorage.getItem('token') && {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          }),
        },
      }
    );
    return response.data.data!;
  }

  async validateAPI(url: string): Promise<APIValidation> {
    const response = await axios.post<APIResponse<APIValidation>>(
      `${API_BASE_URL}/analyze/validate`,
      { url },
      {
        headers: {
          'Content-Type': 'application/json',
          ...(localStorage.getItem('token') && {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          }),
        },
      }
    );
    return response.data.data!;
  }

  async discoverParameters(url: string): Promise<ParameterDiscovery> {
    const response = await axios.post<APIResponse<ParameterDiscovery>>(
      `${API_BASE_URL}/analyze/parameters`,
      { url },
      {
        headers: {
          'Content-Type': 'application/json',
          ...(localStorage.getItem('token') && {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          }),
        },
      }
    );
    return response.data.data!;
  }

  async extractMetadata(url: string): Promise<APIMetadata> {
    const response = await axios.post<APIResponse<APIMetadata>>(
      `${API_BASE_URL}/analyze/metadata`,
      { url },
      {
        headers: {
          'Content-Type': 'application/json',
          ...(localStorage.getItem('token') && {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          }),
        },
      }
    );
    return response.data.data!;
  }

  // Runner APIs
  async runCollection(
    collectionId: string,
    options: {
      environmentId?: string;
      iterations?: number;
      delay?: number;
      dataFile?: any[];
    }
  ): Promise<{ executionId: string; status: string }> {
    const response = await this.client.post<
      APIResponse<{ executionId: string; status: string }>
    >('/runner/run', {
      collectionId,
      ...options,
    });
    return response.data.data!;
  }

  async getExecutionStatus(executionId: string): Promise<any> {
    const response = await this.client.get<APIResponse<any>>(
      `/runner/execution/${executionId}`
    );
    return response.data.data!;
  }

  async getTestResults(executionId: string): Promise<any[]> {
    const response = await this.client.get<APIResponse<any[]>>(
      `/runner/execution/${executionId}/results`
    );
    return response.data.data!;
  }

  async getExecutionHistory(collectionId?: string, limit?: number): Promise<any[]> {
    const params = new URLSearchParams();
    if (collectionId) params.append('collectionId', collectionId);
    if (limit) params.append('limit', limit.toString());
    
    const response = await this.client.get<APIResponse<any[]>>(
      `/runner/history${params.toString() ? '?' + params.toString() : ''}`
    );
    return response.data.data!;
  }
}

export const api = new APIService();

