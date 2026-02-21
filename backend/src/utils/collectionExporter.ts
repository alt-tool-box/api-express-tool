import { ICollection, IRequest } from '../types';

/**
 * Export collection to Postman Collection v2.1 format
 */
export const exportToPostman = (collection: ICollection, requests: IRequest[]) => {
  // Build folder structure
  const buildFolderStructure = () => {
    const folderMap = new Map<string, any>();
    const rootItems: any[] = [];
    
    // Create folder objects
    collection.folders.forEach((folder) => {
      folderMap.set(folder.id, {
        name: folder.name,
        item: [],
        _postman_id: folder.id,
      });
    });
    
    // Organize folders hierarchically
    collection.folders.forEach((folder) => {
      const folderObj = folderMap.get(folder.id);
      if (folder.parentId && folderMap.has(folder.parentId)) {
        // Add to parent folder
        folderMap.get(folder.parentId).item.push(folderObj);
      } else {
        // Root level folder
        rootItems.push(folderObj);
      }
    });
    
    // Add requests to folders or root
    requests.forEach((req) => {
      // Build event scripts array
      const events: any[] = [];
      if (req.preRequestScript) {
        events.push({
          listen: 'prerequest',
          script: {
            exec: req.preRequestScript.split('\n'),
            type: 'text/javascript',
          },
        });
      }
      if (req.tests) {
        events.push({
          listen: 'test',
          script: {
            exec: req.tests.split('\n'),
            type: 'text/javascript',
          },
        });
      }

      const requestItem: any = {
        name: req.name,
        event: events.length > 0 ? events : undefined,
        request: {
          method: req.method,
          header: req.headers
            .filter((h) => h.enabled)
            .map((h) => ({
              key: h.key,
              value: h.value,
              type: 'text',
            })),
          url: {
            raw: req.url,
            protocol: req.url.startsWith('https') ? 'https' : 'http',
            host: extractHost(req.url),
            path: extractPath(req.url),
            query: req.params
              .filter((p) => p.enabled)
              .map((p) => ({
                key: p.key,
                value: p.value,
              })),
          },
          body:
            req.body.type !== 'none'
              ? {
                  mode: req.body.type === 'json' ? 'raw' : req.body.type,
                  raw:
                    typeof req.body.content === 'string'
                      ? req.body.content
                      : JSON.stringify(req.body.content, null, 2),
                  options: {
                    raw: {
                      language: 'json',
                    },
                  },
                }
              : undefined,
          auth:
            req.auth.type !== 'none'
              ? {
                  type: req.auth.type === 'api-key' ? 'apikey' : req.auth.type,
                  [req.auth.type]: Object.entries(req.auth.credentials).map(([key, value]) => ({
                    key,
                    value,
                    type: 'string',
                  })),
                }
              : { type: 'noauth' },
        },
      };
      
      if (req.folderId && folderMap.has(req.folderId)) {
        // Add to folder
        folderMap.get(req.folderId).item.push(requestItem);
      } else {
        // Add to root
        rootItems.push(requestItem);
      }
    });
    
    return rootItems;
  };

  const postmanCollection = {
    info: {
      name: collection.name,
      description: collection.description || '',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
      _postman_id: collection._id,
    },
    item: buildFolderStructure(),
  };

  return postmanCollection;
};

/**
 * Export collection to OpenAPI 3.0 format
 */
export const exportToOpenAPI = (collection: ICollection, requests: IRequest[]) => {
  const paths: any = {};
  const servers = new Set<string>();

  // Group requests by path and method
  requests.forEach((req) => {
    try {
      const urlObj = new URL(req.url);
      const server = `${urlObj.protocol}//${urlObj.host}`;
      servers.add(server);

      const path = urlObj.pathname || '/';
      const method = req.method.toLowerCase();

      if (!paths[path]) {
        paths[path] = {};
      }

      // Build parameters from query params and headers
      const parameters: any[] = [];

      req.params.forEach((param) => {
        if (param.key) {
          parameters.push({
            name: param.key,
            in: 'query',
            required: false,
            schema: {
              type: 'string',
            },
            example: param.value,
          });
        }
      });

      req.headers.forEach((header) => {
        if (header.key && !['content-type', 'authorization'].includes(header.key.toLowerCase())) {
          parameters.push({
            name: header.key,
            in: 'header',
            required: false,
            schema: {
              type: 'string',
            },
            example: header.value,
          });
        }
      });

      // Build request body
      let requestBody;
      if (req.body.type !== 'none' && ['POST', 'PUT', 'PATCH'].includes(req.method)) {
        requestBody = {
          content: {
            'application/json': {
              schema: {
                type: 'object',
              },
              example:
                typeof req.body.content === 'string'
                  ? tryParseJSON(req.body.content)
                  : req.body.content,
            },
          },
        };
      }

      // Build security if auth is present
      const security: any[] = [];
      if (req.auth.type === 'bearer') {
        security.push({ bearerAuth: [] });
      } else if (req.auth.type === 'basic') {
        security.push({ basicAuth: [] });
      } else if (req.auth.type === 'api-key') {
        security.push({ apiKey: [] });
      }

      paths[path][method] = {
        summary: req.name,
        description: `${req.method} request to ${path}`,
        parameters: parameters.length > 0 ? parameters : undefined,
        requestBody,
        responses: {
          '200': {
            description: 'Successful response',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                },
              },
            },
          },
        },
        security: security.length > 0 ? security : undefined,
      };
    } catch (error) {
      console.error(`Error exporting request ${req.name}:`, error);
    }
  });

  const openApiSpec = {
    openapi: '3.0.0',
    info: {
      title: collection.name,
      description: collection.description || '',
      version: '1.0.0',
    },
    servers: Array.from(servers).map((url) => ({ url })),
    paths,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        basicAuth: {
          type: 'http',
          scheme: 'basic',
        },
        apiKey: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
        },
      },
    },
  };

  return openApiSpec;
};

/**
 * Helper function to extract host from URL
 */
function extractHost(url: string): string[] {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.split('.');
  } catch {
    // If URL uses variables like {{BASE_URL}}, return as-is
    return [url];
  }
}

/**
 * Helper function to extract path from URL
 */
function extractPath(url: string): string[] {
  try {
    const urlObj = new URL(url);
    return urlObj.pathname
      .split('/')
      .filter((segment) => segment.length > 0);
  } catch {
    // If URL uses variables, try to extract path segments
    const pathMatch = url.match(/\/([^?]+)/);
    if (pathMatch) {
      return pathMatch[1].split('/').filter(s => s.length > 0);
    }
    return [];
  }
}

/**
 * Helper function to try parsing JSON
 */
function tryParseJSON(str: string): any {
  try {
    return JSON.parse(str);
  } catch {
    return str;
  }
}
