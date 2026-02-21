import type { HTTPMethod, Header, Param } from '../types';

interface ParsedCurlCommand {
  method: HTTPMethod;
  url: string;
  headers: Header[];
  params: Param[];
  body: string;
}

/**
 * Parse cURL command and extract request details
 */
export const parseCurlCommand = (curlCommand: string): ParsedCurlCommand => {
  const result: ParsedCurlCommand = {
    method: 'GET',
    url: '',
    headers: [],
    params: [],
    body: '',
  };

  // Keep original for better regex matching
  const originalCommand = curlCommand;

  // Extract method
  const methodMatch = originalCommand.match(/-X\s+(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)|--request\s+(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)/i);
  if (methodMatch) {
    result.method = (methodMatch[1] || methodMatch[2]).toUpperCase() as HTTPMethod;
  }

  // Extract headers using -H flag (handle both single and double quotes)
  const headerPatterns = [
    /-H\s+'([^']+)'/g,
    /-H\s+"([^"]+)"/g,
    /--header\s+'([^']+)'/g,
    /--header\s+"([^"]+)"/g,
  ];

  headerPatterns.forEach(pattern => {
    let match;
    const regex = new RegExp(pattern);
    const commandCopy = originalCommand;
    while ((match = regex.exec(commandCopy)) !== null) {
      const headerLine = match[1];
      const colonIndex = headerLine.indexOf(':');
      if (colonIndex > 0) {
        const key = headerLine.substring(0, colonIndex).trim();
        const value = headerLine.substring(colonIndex + 1).trim();
        
        // Avoid duplicates
        if (!result.headers.find(h => h.key === key)) {
          result.headers.push({
            key,
            value,
            enabled: true,
          });
        }
      }
    }
  });

  // Extract cookies using -b flag
  const cookiePatterns = [
    /-b\s+'([^']+)'/g,
    /-b\s+"([^"]+)"/g,
    /--cookie\s+'([^']+)'/g,
    /--cookie\s+"([^"]+)"/g,
  ];

  cookiePatterns.forEach(pattern => {
    let match;
    const regex = new RegExp(pattern);
    while ((match = regex.exec(originalCommand)) !== null) {
      const cookieValue = match[1];
      
      // Add as Cookie header if not already present
      if (!result.headers.find(h => h.key.toLowerCase() === 'cookie')) {
        result.headers.push({
          key: 'Cookie',
          value: cookieValue,
          enabled: true,
        });
      }
    }
  });

  // Extract data/body (try multiple formats)
  const dataPatterns = [
    /(?:-d|--data|--data-raw|--data-binary)\s+'([^']+)'/,
    /(?:-d|--data|--data-raw|--data-binary)\s+"([^"]+)"/,
    /(?:-d|--data|--data-raw|--data-binary)\s+([^\s-]+)/,
  ];

  for (const pattern of dataPatterns) {
    const dataMatch = originalCommand.match(pattern);
    if (dataMatch) {
      result.body = dataMatch[1]
        .replace(/\\"/g, '"')
        .replace(/\\'/g, "'")
        .replace(/\\n/g, '\n')
        .replace(/\\t/g, '\t')
        .replace(/\\r/g, '\r');
      break;
    }
  }

  // Extract URL - look for URL after curl and before flags
  const urlPatterns = [
    /curl\s+'([^']+)'/,
    /curl\s+"([^"]+)"/,
    /curl\s+(https?:\/\/[^\s]+)/,
  ];

  for (const pattern of urlPatterns) {
    const urlMatch = originalCommand.match(pattern);
    if (urlMatch) {
      let url = urlMatch[1];
      
      // Remove trailing quotes if present
      url = url.replace(/['"]$/g, '');
      
      // Extract query parameters from URL
      try {
        const urlObj = new URL(url);
        urlObj.searchParams.forEach((value, key) => {
          result.params.push({
            key,
            value,
            enabled: true,
          });
        });
        
        // Set URL without query params
        result.url = url.split('?')[0];
      } catch (e) {
        // If URL parsing fails, use as-is
        result.url = url;
      }
      break;
    }
  }

  // Infer method from data if not specified
  if (result.method === 'GET' && result.body) {
    result.method = 'POST';
  }

  return result;
};

/**
 * Validate if string looks like a cURL command
 */
export const isCurlCommand = (str: string): boolean => {
  const normalized = str.trim().toLowerCase();
  return (
    normalized.startsWith('curl ') ||
    str.includes('-X ') ||
    str.includes('--request') ||
    str.includes('-H ') ||
    str.includes('--header')
  );
};
