import { useState, useEffect } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check, ZoomIn, ZoomOut, Download } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { formatTime } from '../utils/format';
import type { ExecuteRequestResponse } from '../types/index';

interface ResponseViewerProps {
  response: ExecuteRequestResponse;
}

type ParentTab = 'pretty' | 'preview' | 'raw' | 'headers' | 'console';
type PrettyFormat = 'json' | 'html' | 'xml' | 'text';
type PreviewFormat = 'image' | 'table' | 'json' | 'html-render';

export default function ResponseViewer({ response }: ResponseViewerProps) {
  const { theme } = useAppStore();
  const [parentTab, setParentTab] = useState<ParentTab>('pretty');
  const [prettyFormat, setPrettyFormat] = useState<PrettyFormat>('json');
  const [previewFormat, setPreviewFormat] = useState<PreviewFormat>('json');
  const [copied, setCopied] = useState(false);
  const [fontSize, setFontSize] = useState(13);

  useEffect(() => {
    // Auto-detect and set appropriate view
    const contentType = response.headers['content-type'] || '';
    
    if (contentType.includes('image/')) {
      setParentTab('preview');
      setPreviewFormat('image');
    } else if (Array.isArray(response.data)) {
      setParentTab('preview');
      setPreviewFormat('table');
    } else if (contentType.includes('text/html')) {
      setParentTab('pretty');
      setPrettyFormat('html');
    } else if (contentType.includes('xml')) {
      setParentTab('pretty');
      setPrettyFormat('xml');
    } else if (contentType.includes('application/json')) {
      setParentTab('pretty');
      setPrettyFormat('json');
    } else {
      setParentTab('pretty');
      setPrettyFormat('text');
    }
  }, [response]);

  const handleCopy = () => {
    const text = typeof response.data === 'string' 
      ? response.data
      : JSON.stringify(response.data, null, 2);
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleZoomIn = () => setFontSize((prev) => Math.min(prev + 2, 24));
  const handleZoomOut = () => setFontSize((prev) => Math.max(prev - 2, 10));

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `response-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getFormattedData = () => {
    try {
      if (prettyFormat === 'json') {
        return JSON.stringify(response.data, null, 2);
      }
      return typeof response.data === 'string' ? response.data : JSON.stringify(response.data, null, 2);
    } catch (e) {
      return String(response.data);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Response</h2>
          </div>
          <div className="flex items-center space-x-4 text-sm">
            <span
              className={`font-semibold px-3 py-1 rounded-full ${
                response.status === 0
                  ? 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                  : response.status >= 200 && response.status < 300
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                  : response.status >= 400 && response.status < 500
                  ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                  : response.status >= 500
                  ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                  : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
              }`}
            >
              {response.status === 0 ? (
                response.statusText === 'Cancelled' ? 'Cancelled' : 'Network Error'
              ) : (
                `${response.status} ${response.statusText}`
              )}
            </span>
            <span className="text-gray-600 dark:text-gray-400">⚡ {formatTime(response.time)}</span>
            <span className="text-gray-600 dark:text-gray-400">
              📦 {(response.size / 1024).toFixed(2)} KB
            </span>
            
            {/* Zoom Controls */}
            <div className="flex items-center space-x-1 border-l border-gray-300 dark:border-gray-600 pl-3">
              <button
                onClick={handleZoomOut}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                title="Zoom out"
              >
                <ZoomOut className="w-4 h-4 text-gray-500" />
              </button>
              <span className="text-xs text-gray-500 dark:text-gray-400 min-w-[40px] text-center">
                {fontSize}px
              </span>
              <button
                onClick={handleZoomIn}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                title="Zoom in"
              >
                <ZoomIn className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-1 border-l border-gray-300 dark:border-gray-600 pl-3">
              <button
                onClick={handleDownload}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                title="Download"
              >
                <Download className="w-4 h-4 text-gray-500" />
              </button>
              <button
                onClick={handleCopy}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                title="Copy response"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-green-500" />
                ) : (
                  <Copy className="w-4 h-4 text-gray-500" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Parent Tabs */}
        <div className="space-y-2">
          {/* Parent Tab Row */}
          <div className="flex space-x-2">
            {(['pretty', 'preview', 'raw', 'headers'] as ParentTab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setParentTab(tab)}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors capitalize ${
                  parentTab === tab
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {tab}
              </button>
            ))}
            
            {/* Console tab only if there are logs or test results */}
            {(response.scriptLogs?.length || response.testResults?.length) && (
              <button
                onClick={() => setParentTab('console')}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors capitalize relative ${
                  parentTab === 'console'
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                Console
                {response.testResults?.some(t => !t.passed) && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
                )}
              </button>
            )}
          </div>

          {/* Sub-options Row (appears below parent) */}
          {(parentTab === 'pretty' || parentTab === 'preview') && (
            <div className="flex space-x-1 pl-2">
              {/* Sub-options for Pretty */}
              {parentTab === 'pretty' && (
                <>
                  {(['json', 'html', 'xml', 'text'] as PrettyFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      onClick={() => setPrettyFormat(fmt)}
                      className={`px-3 py-1.5 text-xs font-medium rounded uppercase ${
                        prettyFormat === fmt
                          ? 'bg-gray-700 dark:bg-gray-600 text-white'
                          : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </>
              )}

              {/* Sub-options for Preview */}
              {parentTab === 'preview' && (
                <>
                  {(['json', 'table', 'image', 'html-render'] as PreviewFormat[]).map((fmt) => {
                    // Hide options that don't make sense
                    if (fmt === 'image' && !response.headers['content-type']?.includes('image/')) return null;
                    if (fmt === 'table' && !Array.isArray(response.data)) return null;
                    
                    return (
                      <button
                        key={fmt}
                        onClick={() => setPreviewFormat(fmt)}
                        className={`px-3 py-1.5 text-xs font-medium rounded capitalize ${
                          previewFormat === fmt
                            ? 'bg-gray-700 dark:bg-gray-600 text-white'
                            : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'
                        }`}
                      >
                        {fmt === 'html-render' ? 'HTML' : fmt}
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        {/* Pretty Tab Content */}
        {parentTab === 'pretty' && (
          <div className="h-full">
            <SyntaxHighlighter
              language={prettyFormat}
              style={theme === 'dark' ? vscDarkPlus : vs}
              customStyle={{
                margin: 0,
                borderRadius: '0.5rem',
                fontSize: `${fontSize}px`,
                height: '100%',
              }}
              showLineNumbers
            >
              {getFormattedData()}
            </SyntaxHighlighter>
          </div>
        )}

        {/* Preview Tab Content */}
        {parentTab === 'preview' && (
          <div className="h-full bg-white dark:bg-gray-900 rounded-lg p-4 overflow-auto">
            {/* Image Preview */}
            {previewFormat === 'image' && (
              <div className="flex items-center justify-center h-full">
                <img
                  src={typeof response.data === 'string' ? response.data : URL.createObjectURL(new Blob([response.data]))}
                  alt="Response"
                  className="max-w-full max-h-full object-contain"
                  style={{ imageRendering: 'auto' }}
                />
              </div>
            )}

            {/* Table Preview for JSON Arrays */}
            {previewFormat === 'table' && Array.isArray(response.data) && (
              <div className="h-full overflow-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                    <tr>
                      {Object.keys(response.data[0] || {}).map((key) => (
                        <th
                          key={key}
                          className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider"
                          style={{ fontSize: `${fontSize}px` }}
                        >
                          {key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                    {response.data.map((row: any, idx: number) => (
                      <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                        {Object.values(row).map((value: any, cellIdx: number) => (
                          <td
                            key={cellIdx}
                            className="px-4 py-3 text-gray-900 dark:text-gray-100"
                            style={{ fontSize: `${fontSize}px` }}
                          >
                            {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* JSON Preview */}
            {previewFormat === 'json' && (
              <div className="h-full overflow-auto">
                <SyntaxHighlighter
                  language="json"
                  style={theme === 'dark' ? vscDarkPlus : vs}
                  customStyle={{
                    margin: 0,
                    borderRadius: '0.5rem',
                    fontSize: `${fontSize}px`,
                  }}
                  showLineNumbers
                >
                  {typeof response.data === 'string' ? response.data : JSON.stringify(response.data, null, 2)}
                </SyntaxHighlighter>
              </div>
            )}

            {/* HTML Render Preview */}
            {previewFormat === 'html-render' && (
              <iframe
                srcDoc={typeof response.data === 'string' ? response.data : JSON.stringify(response.data)}
                className="w-full h-full border-0"
                title="HTML Preview"
              />
            )}
          </div>
        )}

        {/* Raw Tab Content */}
        {parentTab === 'raw' && (
          <pre 
            className="h-full bg-gray-50 dark:bg-gray-900 rounded-lg p-4 font-mono text-gray-900 dark:text-gray-100 overflow-auto"
            style={{ fontSize: `${fontSize}px` }}
          >
            {typeof response.data === 'string' ? response.data : JSON.stringify(response.data)}
          </pre>
        )}

        {/* Headers Tab Content */}
        {parentTab === 'headers' && (
          <div className="h-full overflow-auto space-y-2">
            {Object.entries(response.headers).map(([key, value]) => (
              <div
                key={key}
                className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg"
                style={{ fontSize: `${fontSize}px` }}
              >
                <span className="font-semibold text-gray-700 dark:text-gray-300 min-w-[200px]">
                  {key}:
                </span>
                <span className="text-gray-600 dark:text-gray-400 flex-1 break-all">
                  {String(value)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Console Tab Content */}
        {parentTab === 'console' && (
          <div className="h-full overflow-auto space-y-4">
            {/* Test Results */}
            {response.testResults && response.testResults.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                  Test Results ({response.testResults.filter(t => t.passed).length}/{response.testResults.length} passed)
                </h3>
                <div className="space-y-2">
                  {response.testResults.map((test, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg border ${
                        test.passed
                          ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                          : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                      }`}
                      style={{ fontSize: `${fontSize}px` }}
                    >
                      <div className="flex items-center space-x-2">
                        <span className={test.passed ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
                          {test.passed ? '✓' : '✗'}
                        </span>
                        <span className={`font-medium ${test.passed ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
                          {test.name}
                        </span>
                      </div>
                      {test.error && (
                        <div className="mt-1 text-xs text-red-600 dark:text-red-400 pl-6">
                          {test.error}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Console Logs */}
            {response.scriptLogs && response.scriptLogs.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                  Console Logs
                </h3>
                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3 font-mono space-y-1">
                  {response.scriptLogs.map((log, idx) => (
                    <div
                      key={idx}
                      className={`${
                        log.includes('[ERROR]')
                          ? 'text-red-600 dark:text-red-400'
                          : log.includes('[WARN]')
                          ? 'text-orange-600 dark:text-orange-400'
                          : 'text-gray-700 dark:text-gray-300'
                      }`}
                      style={{ fontSize: `${fontSize}px` }}
                    >
                      {log}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* No logs message */}
            {(!response.scriptLogs || response.scriptLogs.length === 0) && 
             (!response.testResults || response.testResults.length === 0) && (
              <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                <div className="text-center">
                  <div className="text-4xl mb-2">📝</div>
                  <p>No console output</p>
                  <p className="text-xs mt-1">Add scripts to see logs and test results here</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
