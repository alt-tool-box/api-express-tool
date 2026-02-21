import { useState } from 'react';
import { X, Code, Copy, Check } from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { generateCode, languageLabels, type CodeLanguage } from '../utils/codeGenerator';
import { resolveVariables } from '../utils/variableResolver';
import type { Environment, Header, Param, HTTPMethod } from '../types';

interface CodeGeneratorModalProps {
  onClose: () => void;
  method: string;
  url: string;
  headers: Header[];
  params: Param[];
  body: string;
  activeEnvironment?: Environment | null;
  theme: 'light' | 'dark';
}

export default function CodeGeneratorModal({
  onClose,
  method,
  url,
  headers,
  params,
  body,
  activeEnvironment,
  theme,
}: CodeGeneratorModalProps) {
  const [selectedLanguage, setSelectedLanguage] = useState<CodeLanguage>('curl');
  const [copied, setCopied] = useState(false);

  // Resolve variables in request data
  const variables = activeEnvironment?.variables || [];
  
  const resolvedUrl = resolveVariables(url, variables);
  const resolvedHeaders = headers.map(h => ({
    ...h,
    value: resolveVariables(h.value, variables),
  }));
  const resolvedParams = params.map(p => ({
    ...p,
    value: resolveVariables(p.value, variables),
  }));
  const resolvedBody = resolveVariables(body, variables);

  const requestData = {
    method: method as HTTPMethod,
    url: resolvedUrl,
    headers: resolvedHeaders,
    params: resolvedParams,
    body: resolvedBody,
  };

  const code = generateCode(requestData, selectedLanguage);

  // Get appropriate syntax highlighter language
  const getSyntaxLanguage = (lang: CodeLanguage): string => {
    const mapping: Record<CodeLanguage, string> = {
      curl: 'bash',
      javascript: 'javascript',
      python: 'python',
      go: 'go',
      java: 'java',
      php: 'php',
      ruby: 'ruby',
      csharp: 'csharp',
      swift: 'swift',
    };
    return mapping[lang];
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const languages: CodeLanguage[] = [
    'curl',
    'javascript',
    'python',
    'go',
    'java',
    'php',
    'ruby',
    'csharp',
    'swift',
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl w-full max-w-4xl h-[55vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <Code className="w-6 h-6 text-primary-500" />
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Code Generator
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Export this request as code in your preferred language
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-700 dark:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language Selector */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <div className="flex items-center space-x-2 overflow-x-auto">
            {languages.map((lang) => (
              <button
                key={lang}
                onClick={() => setSelectedLanguage(lang)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedLanguage === lang
                    ? 'bg-primary-500 text-white'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                {languageLabels[lang]}
              </button>
            ))}
          </div>
        </div>

        {/* Code Display */}
        <div className="p-6" style={{ height: '500px' }}>
          <div className="relative h-full">
            <button
              onClick={handleCopy}
              className={`absolute top-2 right-2 px-3 py-1.5 rounded-lg text-sm font-medium flex items-center space-x-2 transition-colors z-10 ${
                copied
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <div className="h-full overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
              <SyntaxHighlighter
                language={getSyntaxLanguage(selectedLanguage)}
                style={theme === 'dark' ? vscDarkPlus : vs}
                customStyle={{
                  margin: 0,
                  minHeight: '100%',
                  fontSize: '14px',
                  borderRadius: '0.5rem',
                  padding: '1rem',
                  fontFamily: "'Monaco', 'Menlo', 'Consolas', 'Courier New', monospace",
                  fontWeight: 'normal',
                  lineHeight: 1.5,
                }}
                codeTagProps={{
                  style: {
                    fontFamily: "'Monaco', 'Menlo', 'Consolas', 'Courier New', monospace",
                    fontSize: '14px',
                  }
                }}
                showLineNumbers
                wrapLines
                wrapLongLines
              >
                {code}
              </SyntaxHighlighter>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                💡 Tip: These code snippets are ready to use in your projects
              </p>
              {activeEnvironment && variables.length > 0 && (
                <div className="text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-3 py-1.5 rounded flex items-center space-x-2">
                  <span className="font-medium">✓ {variables.filter(v => v.enabled).length} variables resolved</span>
                  <span className="text-green-500 dark:text-green-500">•</span>
                  <span>from "{activeEnvironment.name}"</span>
                </div>
              )}
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

