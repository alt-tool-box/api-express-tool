/**
 * Import collection from Postman Collection v2.1 format
 */
export const importFromPostman = (postmanData: any, userId: string, workspaceId?: string) => {
  const folders: any[] = [];
  const requests: any[] = [];
  
  // Recursive function to parse items (folders and requests)
  const parseItems = (items: any[], parentFolderId: string | null = null) => {
    items.forEach((item: any) => {
      // Check if item is a folder (has 'item' array) or a request
      if (item.item && Array.isArray(item.item)) {
        // This is a folder
        const folderId = item._postman_id || `folder_${Date.now()}_${Math.random()}`;
        folders.push({
          id: folderId,
          name: item.name || 'Unnamed Folder',
          parentId: parentFolderId,
        });
        
        // Recursively parse folder items
        parseItems(item.item, folderId);
      } else {
        // This is a request
        parseItems.requestIndex = (parseItems.requestIndex || 0) + 1;
        const parsedRequest = parseRequest(item, parseItems.requestIndex, parentFolderId);
        if (parsedRequest) {
          requests.push(parsedRequest);
        }
      }
    });
  };
  
  // Helper function to parse a single request
  const parseRequest = (item: any, index: number, folderId: string | null = null) => {
    try {
    const req = item.request || {};
    
    // Parse URL
    let url = '';
    if (typeof req.url === 'string') {
      url = req.url;
    } else if (req.url?.raw) {
      url = req.url.raw;
    }

    // Parse headers (only include with non-empty key)
    const headers = (req.header || [])
      .filter((h: any) => h.key && h.key.trim())
      .map((h: any) => ({
        key: h.key,
        value: h.value || '',
        enabled: h.disabled !== true,
      }));

    // Parse query parameters (only include with non-empty key)
    const params = (req.url?.query || [])
      .filter((q: any) => q.key && q.key.trim())
      .map((q: any) => ({
        key: q.key,
        value: q.value || '',
        enabled: q.disabled !== true,
      }));

    // Parse body
    let body = { type: 'none' as const, content: '' };
    if (req.body) {
      if (req.body.mode === 'raw') {
        body = {
          type: 'json' as const,
          content: req.body.raw || '',
        };
      } else if (req.body.mode === 'formdata') {
        body = {
          type: 'form-data' as const,
          content: JSON.stringify(req.body.formdata || []),
        };
      }
    }

    // Parse scripts from events
    let preRequestScript = '';
    let tests = '';
    if (item.event && Array.isArray(item.event)) {
      item.event.forEach((event: any) => {
        if (event.listen === 'prerequest' && event.script?.exec) {
          preRequestScript = Array.isArray(event.script.exec) 
            ? event.script.exec.join('\n') 
            : event.script.exec;
        } else if (event.listen === 'test' && event.script?.exec) {
          tests = Array.isArray(event.script.exec) 
            ? event.script.exec.join('\n') 
            : event.script.exec;
        }
      });
    }

    // Parse auth
    let auth = { type: 'none' as const, credentials: {} };
    if (req.auth && req.auth.type) {
      let authType = req.auth.type;
      const credentials: any = {};
      
      // Map Postman auth types to our schema types
      const authTypeMap: { [key: string]: string } = {
        'noauth': 'none',
        'bearer': 'bearer',
        'basic': 'basic',
        'apikey': 'api-key',
        'oauth2': 'oauth2',
        'digest': 'digest',
      };
      
      authType = authTypeMap[authType.toLowerCase()] || 'none';
      
      if (req.auth[req.auth.type]) {
        req.auth[req.auth.type].forEach((item: any) => {
          credentials[item.key] = item.value;
        });
      }
      
      auth = {
        type: authType as any,
        credentials,
      };
    }

    // Validate and normalize method
    const validMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];
    const method = req.method?.toUpperCase() || 'GET';
    
    return {
      name: item.name || `Request ${index + 1}`,
      method: validMethods.includes(method) ? method : 'GET',
      url: url || 'http://localhost',
      headers,
      params,
      body,
      auth,
      folderId,
      preRequestScript: preRequestScript || undefined,
      tests: tests || undefined,
    };
    } catch (error) {
      console.error(`Error parsing request at index ${index}:`, error);
      // Return null on error to skip this request
      return null;
    }
  };

  // Start parsing from root level
  parseItems(postmanData.item || []);

  const collection = {
    name: postmanData.info?.name || 'Imported Collection',
    description: postmanData.info?.description || '',
    ownerId: userId,
    workspaceId: workspaceId || undefined,
    folders,
  };

  return { collection, requests };
};

/**
 * Import collection from OpenAPI 3.0 format
 */
export const importFromOpenAPI = (openApiData: any, userId: string, workspaceId?: string) => {
  const collection = {
    name: openApiData.info?.title || 'Imported API Collection',
    description: openApiData.info?.description || '',
    ownerId: userId,
    workspaceId: workspaceId || undefined,
    folders: [],
  };

  const baseUrl = openApiData.servers?.[0]?.url || 'http://localhost';
  const requests: any[] = [];

  // Iterate through paths
  Object.entries(openApiData.paths || {}).forEach(([path, pathItem]: [string, any]) => {
    // Iterate through methods
    Object.entries(pathItem).forEach(([method, operation]: [string, any]) => {
      if (['get', 'post', 'put', 'delete', 'patch', 'head', 'options'].includes(method.toLowerCase())) {
        // Parse parameters (only include with valid names)
        const headers: any[] = [];
        const params: any[] = [];

        (operation.parameters || []).forEach((param: any) => {
          if (param.in === 'query' && param.name && param.name.trim()) {
            params.push({
              key: param.name,
              value: param.example?.toString() || param.schema?.example?.toString() || '',
              enabled: param.required || false,
            });
          } else if (param.in === 'header' && param.name && param.name.trim()) {
            headers.push({
              key: param.name,
              value: param.example?.toString() || param.schema?.example?.toString() || '',
              enabled: param.required || false,
            });
          }
        });

        // Parse request body
        let body = { type: 'none' as const, content: '' };
        if (operation.requestBody?.content?.['application/json']) {
          const example = operation.requestBody.content['application/json'].example;
          body = {
            type: 'json' as const,
            content: example ? JSON.stringify(example, null, 2) : '',
          };
        }

        // Parse auth
        let auth = { type: 'none' as const, credentials: {} };
        try {
          if (operation.security && operation.security.length > 0) {
            const securityScheme = Object.keys(operation.security[0])[0];
            const schemeDetails = openApiData.components?.securitySchemes?.[securityScheme];
            
            if (schemeDetails) {
              if (schemeDetails.type === 'http' && schemeDetails.scheme === 'bearer') {
                auth = { type: 'bearer' as const, credentials: { token: '' } };
              } else if (schemeDetails.type === 'http' && schemeDetails.scheme === 'basic') {
                auth = { type: 'basic' as const, credentials: { username: '', password: '' } };
              } else if (schemeDetails.type === 'apiKey') {
                auth = { type: 'api-key' as const, credentials: { key: '', value: '' } };
              }
            }
          }
        } catch (error) {
          // If auth parsing fails, default to none
          console.error('Error parsing auth for operation:', error);
        }

        // Validate method
        const validMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];
        const normalizedMethod = method.toUpperCase();
        
        if (validMethods.includes(normalizedMethod)) {
          requests.push({
            name: operation.summary || `${normalizedMethod} ${path}`,
            method: normalizedMethod,
            url: `${baseUrl}${path}`,
            headers,
            params,
            body,
            auth,
          });
        }
      }
    });
  });

  return { collection, requests };
};

/**
 * Detect import format
 */
export const detectFormat = (data: any): 'postman' | 'openapi' | 'unknown' => {
  if (data.info && data.item) {
    return 'postman';
  } else if (data.openapi && data.paths) {
    return 'openapi';
  }
  return 'unknown';
};

