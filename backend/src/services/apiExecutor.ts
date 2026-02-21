import axios, { AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { HttpProxyAgent } from 'http-proxy-agent';
import { ExecuteRequestPayload, ExecuteRequestResponse, IHeader, IParam } from '../types';

/**
 * Execute an API request
 */
export const executeRequest = async (
  payload: ExecuteRequestPayload
): Promise<ExecuteRequestResponse> => {
  const startTime = Date.now();
  
  console.log(`[API Executor] Starting request: ${payload.method} ${payload.url}`);

  try {
    // Build headers
    const headers: { [key: string]: string } = {};
    payload.headers?.forEach((header: IHeader) => {
      if (header.enabled && header.key && header.value) {
        headers[header.key] = header.value;
      }
    });

    // Build query params
    const params: { [key: string]: string } = {};
    payload.params?.forEach((param: IParam) => {
      if (param.enabled && param.key && param.value) {
        params[param.key] = param.value;
      }
    });

    // Build request body
    let requestBody: any = undefined;
    if (payload.body && payload.body.type !== 'none') {
      if (payload.body.type === 'json') {
        requestBody =
          typeof payload.body.content === 'string'
            ? JSON.parse(payload.body.content)
            : payload.body.content;
        headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      } else if (payload.body.type === 'x-www-form-urlencoded') {
        const formData = new URLSearchParams();
        const content =
          typeof payload.body.content === 'string'
            ? JSON.parse(payload.body.content)
            : payload.body.content;
        Object.entries(content).forEach(([key, value]) => {
          formData.append(key, String(value));
        });
        requestBody = formData.toString();
        headers['Content-Type'] =
          headers['Content-Type'] || 'application/x-www-form-urlencoded';
      } else if (payload.body.type === 'raw') {
        requestBody = payload.body.content;
        headers['Content-Type'] = headers['Content-Type'] || 'text/plain';
      } else if (payload.body.type === 'graphql') {
        requestBody =
          typeof payload.body.content === 'string'
            ? JSON.parse(payload.body.content)
            : payload.body.content;
        headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      } else {
        requestBody = payload.body.content;
      }
    }

    // Handle authentication
    if (payload.auth && payload.auth.type !== 'none') {
      if (payload.auth.type === 'bearer') {
        const token = payload.auth.credentials['token'] || payload.auth.credentials['bearerToken'];
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
      } else if (payload.auth.type === 'basic') {
        const username = payload.auth.credentials['username'];
        const password = payload.auth.credentials['password'];
        if (username && password) {
          const encoded = Buffer.from(`${username}:${password}`).toString('base64');
          headers['Authorization'] = `Basic ${encoded}`;
        }
      } else if (payload.auth.type === 'api-key') {
        const key = payload.auth.credentials['key'];
        const value = payload.auth.credentials['value'];
        const addTo = payload.auth.credentials['addTo'] || 'header';
        
        if (key && value) {
          if (addTo === 'header') {
            headers[key] = value;
          } else if (addTo === 'query') {
            params[key] = value;
          }
        }
      }
    }

    // Configure proxy if provided
    let httpAgent;
    let httpsAgent;
    
    if ((payload as any).proxy?.enabled && (payload as any).proxy?.host) {
      const proxyUrl = `http://${(payload as any).proxy.host}:${(payload as any).proxy.port}`;
      console.log(`[API Executor] Using proxy: ${proxyUrl}`);
      
      httpAgent = new HttpProxyAgent(proxyUrl);
      httpsAgent = new HttpsProxyAgent(proxyUrl);
    }

    // Axios configuration
    const config: AxiosRequestConfig = {
      method: payload.method.toLowerCase(),
      url: payload.url,
      headers,
      params,
      data: requestBody,
      validateStatus: () => true, // Accept all status codes
      maxRedirects: 5,
      timeout: 30000, // 30 seconds
      httpAgent,
      httpsAgent,
      proxy: false, // Disable default proxy, use agents instead
    };

    // Execute request with fresh axios instance
    const response: AxiosResponse = await axios.request(config);
    const endTime = Date.now();
    
    console.log(`[API Executor] Request completed: ${response.status} in ${endTime - startTime}ms`);

    // Calculate response size
    const responseSize = JSON.stringify(response.data).length;

    // Build response headers
    const responseHeaders: { [key: string]: string } = {};
    Object.entries(response.headers).forEach(([key, value]) => {
      responseHeaders[key] = String(value);
    });

    return {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
      data: response.data,
      time: endTime - startTime,
      size: responseSize,
    };
  } catch (error: any) {
    const endTime = Date.now();

    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;

      if (axiosError.response) {
        // Request was made and server responded
        const responseHeaders: { [key: string]: string } = {};
        Object.entries(axiosError.response.headers || {}).forEach(([key, value]) => {
          responseHeaders[key] = String(value);
        });

        return {
          status: axiosError.response.status,
          statusText: axiosError.response.statusText,
          headers: responseHeaders,
          data: axiosError.response.data,
          time: endTime - startTime,
          size: JSON.stringify(axiosError.response.data).length,
        };
      } else if (axiosError.request) {
        // Request was made but no response
        if (axiosError.code === 'ECONNABORTED' || axiosError.code === 'ETIMEDOUT') {
          throw new Error('Request timed out after 30 seconds. The server took too long to respond.');
        }
        throw new Error('No response received from server. Check if the URL is correct and the server is reachable.');
      }
    }

    // Other errors
    throw new Error(error.message || 'Failed to execute request');
  }
};

