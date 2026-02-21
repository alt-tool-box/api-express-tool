import type { HTTPMethod, Header, Param } from '../types';

interface RequestData {
  method: HTTPMethod;
  url: string;
  headers: Header[];
  params: Param[];
  body: string;
}

export type CodeLanguage = 'curl' | 'javascript' | 'python' | 'go' | 'java' | 'php' | 'ruby' | 'csharp' | 'swift';

/**
 * Generate code snippet for a request in various languages
 */
export const generateCode = (data: RequestData, language: CodeLanguage): string => {
  const generators: Record<CodeLanguage, (data: RequestData) => string> = {
    curl: generateCurl,
    javascript: generateJavaScript,
    python: generatePython,
    go: generateGo,
    java: generateJava,
    php: generatePHP,
    ruby: generateRuby,
    csharp: generateCSharp,
    swift: generateSwift,
  };

  return generators[language](data);
};

// Build URL with params
const buildFullUrl = (data: RequestData): string => {
  const enabledParams = data.params.filter(p => p.enabled && p.key);
  if (enabledParams.length === 0) return data.url;
  
  const queryString = enabledParams
    .map(p => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
    .join('&');
  
  return `${data.url}?${queryString}`;
};

// cURL
const generateCurl = (data: RequestData): string => {
  const parts: string[] = [`curl '${buildFullUrl(data)}'`];
  
  if (data.method !== 'GET') {
    parts.push(`  -X ${data.method}`);
  }
  
  data.headers.filter(h => h.enabled && h.key).forEach(header => {
    parts.push(`  -H '${header.key}: ${header.value}'`);
  });
  
  if (data.body) {
    const escapedBody = data.body.replace(/'/g, "'\\''");
    parts.push(`  -d '${escapedBody}'`);
  }
  
  return parts.join(' \\\n');
};

// JavaScript (Fetch API)
const generateJavaScript = (data: RequestData): string => {
  const url = buildFullUrl(data);
  const options: string[] = [`method: '${data.method}'`];
  
  const enabledHeaders = data.headers.filter(h => h.enabled && h.key);
  if (enabledHeaders.length > 0) {
    const headersObj = enabledHeaders
      .map(h => `    '${h.key}': '${h.value}'`)
      .join(',\n');
    options.push(`headers: {\n${headersObj}\n  }`);
  }
  
  if (data.body) {
    options.push(`body: ${data.body}`);
  }
  
  return `fetch('${url}', {
  ${options.join(',\n  ')}
})
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error('Error:', error));`;
};

// Python (Requests library)
const generatePython = (data: RequestData): string => {
  const url = buildFullUrl(data);
  const lines: string[] = ['import requests', ''];
  
  lines.push(`url = '${url}'`);
  
  const enabledHeaders = data.headers.filter(h => h.enabled && h.key);
  if (enabledHeaders.length > 0) {
    lines.push('headers = {');
    enabledHeaders.forEach(h => {
      lines.push(`    '${h.key}': '${h.value}',`);
    });
    lines.push('}');
  }
  
  if (data.body) {
    lines.push(`data = ${data.body}`);
  }
  
  const args: string[] = ['url'];
  if (enabledHeaders.length > 0) args.push('headers=headers');
  if (data.body) args.push('json=data');
  
  lines.push('');
  lines.push(`response = requests.${data.method.toLowerCase()}(${args.join(', ')})`);
  lines.push('print(response.json())');
  
  return lines.join('\n');
};

// Go
const generateGo = (data: RequestData): string => {
  const url = buildFullUrl(data);
  const lines: string[] = [
    'package main',
    '',
    'import (',
    '    "bytes"',
    '    "fmt"',
    '    "io"',
    '    "net/http"',
    ')',
    '',
    'func main() {',
  ];
  
  if (data.body) {
    lines.push(`    jsonData := []byte(\`${data.body}\`)`);
    lines.push(`    req, err := http.NewRequest("${data.method}", "${url}", bytes.NewBuffer(jsonData))`);
  } else {
    lines.push(`    req, err := http.NewRequest("${data.method}", "${url}", nil)`);
  }
  
  lines.push('    if err != nil {');
  lines.push('        panic(err)');
  lines.push('    }');
  lines.push('');
  
  data.headers.filter(h => h.enabled && h.key).forEach(header => {
    lines.push(`    req.Header.Set("${header.key}", "${header.value}")`);
  });
  
  lines.push('');
  lines.push('    client := &http.Client{}');
  lines.push('    resp, err := client.Do(req)');
  lines.push('    if err != nil {');
  lines.push('        panic(err)');
  lines.push('    }');
  lines.push('    defer resp.Body.Close()');
  lines.push('');
  lines.push('    body, _ := io.ReadAll(resp.Body)');
  lines.push('    fmt.Println(string(body))');
  lines.push('}');
  
  return lines.join('\n');
};

// Java (HttpURLConnection)
const generateJava = (data: RequestData): string => {
  const url = buildFullUrl(data);
  return `import java.net.HttpURLConnection;
import java.net.URL;
import java.io.*;

public class APIRequest {
    public static void main(String[] args) throws Exception {
        URL url = new URL("${url}");
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("${data.method}");
        ${data.headers.filter(h => h.enabled && h.key).map(h => 
          `conn.setRequestProperty("${h.key}", "${h.value}");`
        ).join('\n        ')}
        ${data.body ? `
        conn.setDoOutput(true);
        OutputStream os = conn.getOutputStream();
        byte[] input = ${JSON.stringify(data.body)}.getBytes("utf-8");
        os.write(input, 0, input.length);` : ''}
        
        BufferedReader br = new BufferedReader(
            new InputStreamReader(conn.getInputStream(), "utf-8"));
        StringBuilder response = new StringBuilder();
        String responseLine;
        while ((responseLine = br.readLine()) != null) {
            response.append(responseLine.trim());
        }
        System.out.println(response.toString());
    }
}`;
};

// PHP (cURL)
const generatePHP = (data: RequestData): string => {
  const url = buildFullUrl(data);
  const lines: string[] = [
    '<?php',
    '',
    '$ch = curl_init();',
    '',
    `curl_setopt($ch, CURLOPT_URL, '${url}');`,
    'curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);',
  ];
  
  if (data.method !== 'GET') {
    lines.push(`curl_setopt($ch, CURLOPT_CUSTOMREQUEST, '${data.method}');`);
  }
  
  const enabledHeaders = data.headers.filter(h => h.enabled && h.key);
  if (enabledHeaders.length > 0) {
    lines.push('curl_setopt($ch, CURLOPT_HTTPHEADER, [');
    enabledHeaders.forEach((h, i) => {
      const comma = i < enabledHeaders.length - 1 ? ',' : '';
      lines.push(`    '${h.key}: ${h.value}'${comma}`);
    });
    lines.push(']);');
  }
  
  if (data.body) {
    lines.push(`curl_setopt($ch, CURLOPT_POSTFIELDS, '${data.body.replace(/'/g, "\\'")}');`);
  }
  
  lines.push('');
  lines.push('$response = curl_exec($ch);');
  lines.push('curl_close($ch);');
  lines.push('');
  lines.push('echo $response;');
  lines.push('?>');
  
  return lines.join('\n');
};

// Ruby
const generateRuby = (data: RequestData): string => {
  const url = buildFullUrl(data);
  const lines: string[] = [
    'require "net/http"',
    'require "json"',
    '',
    `uri = URI('${url}')`,
  ];
  
  if (data.body) {
    lines.push(`data = ${data.body}`);
  }
  
  lines.push('');
  lines.push(`request = Net::HTTP::${data.method.charAt(0) + data.method.slice(1).toLowerCase()}.new(uri)`);
  
  data.headers.filter(h => h.enabled && h.key).forEach(header => {
    lines.push(`request['${header.key}'] = '${header.value}'`);
  });
  
  if (data.body) {
    lines.push('request.body = data.to_json');
  }
  
  lines.push('');
  lines.push('response = Net::HTTP.start(uri.hostname, uri.port, use_ssl: uri.scheme == "https") do |http|');
  lines.push('  http.request(request)');
  lines.push('end');
  lines.push('');
  lines.push('puts response.body');
  
  return lines.join('\n');
};

// C# (HttpClient)
const generateCSharp = (data: RequestData): string => {
  const url = buildFullUrl(data);
  return `using System;
using System.Net.Http;
using System.Text;
using System.Threading.Tasks;

class Program
{
    static async Task Main()
    {
        using var client = new HttpClient();
        ${data.headers.filter(h => h.enabled && h.key).map(h => 
          `client.DefaultRequestHeaders.Add("${h.key}", "${h.value}");`
        ).join('\n        ')}
        
        ${data.body ? `var content = new StringContent(${JSON.stringify(data.body)}, Encoding.UTF8, "application/json");
        var response = await client.${data.method.charAt(0) + data.method.slice(1).toLowerCase()}Async("${url}", content);` : 
        `var response = await client.${data.method.charAt(0) + data.method.slice(1).toLowerCase()}Async("${url}");`}
        
        var result = await response.Content.ReadAsStringAsync();
        Console.WriteLine(result);
    }
}`;
};

// Swift (URLSession)
const generateSwift = (data: RequestData): string => {
  const url = buildFullUrl(data);
  const lines: string[] = [
    'import Foundation',
    '',
    `let url = URL(string: "${url}")!`,
    'var request = URLRequest(url: url)',
    `request.httpMethod = "${data.method}"`,
  ];
  
  data.headers.filter(h => h.enabled && h.key).forEach(header => {
    lines.push(`request.setValue("${header.value}", forHTTPHeaderField: "${header.key}")`);
  });
  
  if (data.body) {
    lines.push('');
    lines.push(`let jsonData = ${JSON.stringify(data.body)}.data(using: .utf8)!`);
    lines.push('request.httpBody = jsonData');
  }
  
  lines.push('');
  lines.push('let task = URLSession.shared.dataTask(with: request) { data, response, error in');
  lines.push('    if let data = data {');
  lines.push('        let str = String(data: data, encoding: .utf8)');
  lines.push('        print(str ?? "")');
  lines.push('    }');
  lines.push('}');
  lines.push('task.resume()');
  
  return lines.join('\n');
};

export const languageLabels: Record<CodeLanguage, string> = {
  curl: 'cURL',
  javascript: 'JavaScript (Fetch)',
  python: 'Python (Requests)',
  go: 'Go',
  java: 'Java',
  php: 'PHP',
  ruby: 'Ruby',
  csharp: 'C#',
  swift: 'Swift',
};

