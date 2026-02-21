import axios, { AxiosError } from 'axios';

/**
 * Analyze API for firewall/WAF detection
 */
export const analyzeFirewall = async (url: string): Promise<any> => {
  const results: any = {
    isBlocked: false,
    detectedFirewalls: [],
    rateLimited: false,
    corsIssues: false,
    sslIssues: false,
    recommendations: [],
  };

  try {
    // Test basic request
    const response = await axios.get(url, {
      timeout: 10000,
      validateStatus: () => true,
    });

    // Check for WAF headers
    const headers = response.headers;
    const headerKeys = Object.keys(headers).map((k) => k.toLowerCase());

    // Cloudflare detection
    if (
      headerKeys.includes('cf-ray') ||
      headerKeys.includes('cf-cache-status') ||
      headers['server']?.includes('cloudflare')
    ) {
      results.detectedFirewalls.push('Cloudflare');
    }

    // AWS WAF detection
    if (headerKeys.includes('x-amzn-requestid') || headerKeys.includes('x-amz-cf-id')) {
      results.detectedFirewalls.push('AWS WAF');
    }

    // Akamai detection
    if (headerKeys.includes('x-akamai-request-id') || headers['server']?.includes('AkamaiGHost')) {
      results.detectedFirewalls.push('Akamai');
    }

    // Incapsula detection
    if (headerKeys.includes('x-iinfo') || headerKeys.includes('x-cdn')) {
      results.detectedFirewalls.push('Incapsula');
    }

    // ModSecurity detection
    if (headers['server']?.includes('mod_security') || headers['server']?.includes('NOYB')) {
      results.detectedFirewalls.push('ModSecurity');
    }

    // Check for rate limiting
    if (
      response.status === 429 ||
      headerKeys.includes('x-ratelimit-limit') ||
      headerKeys.includes('retry-after')
    ) {
      results.rateLimited = true;
      results.recommendations.push('API is rate limited. Implement retry logic with exponential backoff.');
    }

    // Check for blocking status codes
    if ([403, 406, 429, 503].includes(response.status)) {
      results.isBlocked = true;
      results.recommendations.push(
        `Request returned status ${response.status}. This might indicate blocking.`
      );
    }

    // Check CORS headers
    if (!headerKeys.includes('access-control-allow-origin')) {
      results.corsIssues = true;
      results.recommendations.push('CORS headers not found. This API might not be accessible from browsers.');
    }

    // SSL/TLS check
    if (url.startsWith('https://')) {
      results.sslEnabled = true;
      results.recommendations.push('SSL/TLS is enabled. Good security practice.');
    } else {
      results.sslEnabled = false;
      results.recommendations.push('SSL/TLS is not enabled. Consider using HTTPS for security.');
    }

    return results;
  } catch (error: any) {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;

      if (axiosError.code === 'ENOTFOUND') {
        results.isBlocked = true;
        results.recommendations.push('Domain not found. Check if the URL is correct.');
      } else if (axiosError.code === 'ECONNREFUSED') {
        results.isBlocked = true;
        results.recommendations.push('Connection refused. Server might be down or blocking connections.');
      } else if (axiosError.code === 'ETIMEDOUT') {
        results.isBlocked = true;
        results.recommendations.push('Request timed out. Server might be slow or unreachable.');
      } else if (axiosError.message.includes('certificate')) {
        results.sslIssues = true;
        results.recommendations.push('SSL certificate issues detected.');
      }
    }

    results.error = error.message;
    return results;
  }
};

/**
 * Validate API endpoint
 */
export const validateAPI = async (url: string): Promise<any> => {
  const results: any = {
    isAccessible: false,
    statusCode: null,
    responseTime: 0,
    contentType: null,
    hasValidJSON: false,
    recommendations: [],
  };

  const startTime = Date.now();

  try {
    const response = await axios.get(url, {
      timeout: 10000,
      validateStatus: () => true,
    });

    const endTime = Date.now();
    results.responseTime = endTime - startTime;
    results.statusCode = response.status;
    results.contentType = response.headers['content-type'];

    // Check if accessible
    if (response.status >= 200 && response.status < 300) {
      results.isAccessible = true;
      results.recommendations.push('✅ API is accessible and responding correctly.');
    } else if (response.status >= 400 && response.status < 500) {
      results.recommendations.push('⚠️ Client error. Check your request parameters.');
    } else if (response.status >= 500) {
      results.recommendations.push('❌ Server error. The API might be experiencing issues.');
    }

    // Validate JSON
    if (results.contentType?.includes('application/json')) {
      try {
        if (typeof response.data === 'object') {
          results.hasValidJSON = true;
          results.recommendations.push('✅ Response contains valid JSON.');
        }
      } catch (e) {
        results.hasValidJSON = false;
        results.recommendations.push('❌ Response is not valid JSON despite Content-Type header.');
      }
    }

    // Performance recommendations
    if (results.responseTime > 1000) {
      results.recommendations.push('⚠️ Slow response time. Consider optimization or caching.');
    } else if (results.responseTime < 200) {
      results.recommendations.push('✅ Excellent response time.');
    }

    return results;
  } catch (error: any) {
    results.error = error.message;
    results.recommendations.push('❌ Failed to validate API. ' + error.message);
    return results;
  }
};

/**
 * Discover API parameters through testing
 */
export const discoverParameters = async (url: string): Promise<any> => {
  const results: any = {
    supportedMethods: [],
    commonParameters: [],
    securityHeaders: {},
    recommendations: [],
  };

  // Test HTTP methods
  const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

  for (const method of methods) {
    try {
      const response = await axios({
        method: method.toLowerCase(),
        url,
        timeout: 5000,
        validateStatus: () => true,
      });

      if (response.status !== 404 && response.status !== 405) {
        results.supportedMethods.push({
          method,
          statusCode: response.status,
        });
      }
    } catch (error) {
      // Method not supported or error occurred
    }
  }

  // Try OPTIONS to get allowed methods
  try {
    const optionsResponse = await axios.options(url, {
      timeout: 5000,
      validateStatus: () => true,
    });

    if (optionsResponse.headers['allow']) {
      results.allowedMethods = optionsResponse.headers['allow'].split(',').map((m: string) => m.trim());
    }

    if (optionsResponse.headers['access-control-allow-methods']) {
      results.corsAllowedMethods = optionsResponse.headers['access-control-allow-methods']
        .split(',')
        .map((m: string) => m.trim());
    }
  } catch (error) {
    // OPTIONS not supported
  }

  // Suggested common parameters (not discovered, just recommendations)
  const commonParams = ['id', 'page', 'limit', 'sort', 'order', 'search', 'filter', 'offset'];

  results.commonParameters = commonParams.map((param) => ({
    name: param,
    description: getParameterDescription(param),
  }));

  // Check security headers
  try {
    const response = await axios.get(url, { timeout: 5000, validateStatus: () => true });
    const securityHeaders = [
      'strict-transport-security',
      'content-security-policy',
      'x-frame-options',
      'x-content-type-options',
      'x-xss-protection',
      'referrer-policy',
    ];

    securityHeaders.forEach((header) => {
      if (response.headers[header]) {
        results.securityHeaders[header] = response.headers[header];
      }
    });

    if (Object.keys(results.securityHeaders).length === 0) {
      results.recommendations.push('⚠️ No security headers detected. Consider adding security headers.');
    } else {
      results.recommendations.push('✅ Security headers are present.');
    }
  } catch (error) {
    // Error checking security headers
  }

  return results;
};

/**
 * Extract API metadata
 */
export const extractMetadata = async (url: string): Promise<any> => {
  const results: any = {
    server: null,
    poweredBy: null,
    apiVersion: null,
    technologies: [],
    responseHeaders: {},
    recommendations: [],
  };

  try {
    const response = await axios.get(url, {
      timeout: 10000,
      validateStatus: () => true,
    });

    // Store all headers
    results.responseHeaders = response.headers;

    // Extract server information
    if (response.headers['server']) {
      results.server = response.headers['server'];
      results.technologies.push(response.headers['server']);
    }

    // Extract powered-by
    if (response.headers['x-powered-by']) {
      results.poweredBy = response.headers['x-powered-by'];
      results.technologies.push(response.headers['x-powered-by']);
    }

    // Try to detect API version
    if (response.headers['api-version']) {
      results.apiVersion = response.headers['api-version'];
    } else if (url.match(/v\d+/)) {
      const versionMatch = url.match(/v(\d+)/);
      if (versionMatch) {
        results.apiVersion = versionMatch[1];
      }
    }

    // Detect technology stack
    if (response.headers['server']?.includes('nginx')) {
      results.technologies.push('Nginx');
    }
    if (response.headers['server']?.includes('Apache')) {
      results.technologies.push('Apache');
    }
    if (response.headers['x-powered-by']?.includes('Express')) {
      results.technologies.push('Express.js');
    }
    if (response.headers['x-powered-by']?.includes('PHP')) {
      results.technologies.push('PHP');
    }

    // Check for rate limiting
    const rateLimitHeaders = Object.keys(response.headers).filter((h) =>
      h.toLowerCase().includes('ratelimit')
    );

    if (rateLimitHeaders.length > 0) {
      results.rateLimiting = {};
      rateLimitHeaders.forEach((header) => {
        results.rateLimiting[header] = response.headers[header];
      });
      results.recommendations.push('✅ Rate limiting is implemented.');
    }

    // Check content type
    if (response.headers['content-type']) {
      results.contentType = response.headers['content-type'];
      
      if (results.contentType.includes('application/json')) {
        results.recommendations.push('✅ API returns JSON responses.');
      }
    }

    return results;
  } catch (error: any) {
    results.error = error.message;
    results.recommendations.push('❌ Failed to extract metadata: ' + error.message);
    return results;
  }
};

/**
 * Helper function to get parameter descriptions
 */
function getParameterDescription(param: string): string {
  const descriptions: { [key: string]: string } = {
    id: 'Unique identifier',
    page: 'Page number for pagination',
    limit: 'Number of items per page',
    sort: 'Field to sort by',
    order: 'Sort order (asc/desc)',
    search: 'Search query string',
    filter: 'Filter criteria',
    offset: 'Offset for pagination',
  };

  return descriptions[param] || 'Common API parameter';
}

