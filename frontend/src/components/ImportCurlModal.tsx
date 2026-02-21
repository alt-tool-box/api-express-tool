import { useState } from 'react';
import { X, Terminal, AlertCircle } from 'lucide-react';
import { parseCurlCommand, isCurlCommand } from '../utils/curlParser';

interface ImportCurlModalProps {
  onClose: () => void;
  onImport: (data: any) => void;
}

export default function ImportCurlModal({ onClose, onImport }: ImportCurlModalProps) {
  const [curlCommand, setCurlCommand] = useState('');
  const [error, setError] = useState('');

  const handleImport = () => {
    setError('');

    if (!curlCommand.trim()) {
      setError('Please paste a cURL command');
      return;
    }

    if (!isCurlCommand(curlCommand)) {
      setError('This does not appear to be a valid cURL command');
      return;
    }

    try {
      const parsed = parseCurlCommand(curlCommand);
      
      if (!parsed.url) {
        setError('Could not extract URL from cURL command');
        return;
      }

      onImport(parsed);
      onClose();
    } catch (err: any) {
      setError('Failed to parse cURL command: ' + err.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl w-full max-w-3xl flex flex-col max-h-[80vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <Terminal className="w-6 h-6 text-primary-500" />
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Import from cURL
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Paste a cURL command to create a new request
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                cURL Command
              </label>
              <textarea
                value={curlCommand}
                onChange={(e) => setCurlCommand(e.target.value)}
                placeholder={`curl 'https://api.example.com/endpoint' \\
  -H 'Authorization: Bearer token' \\
  -H 'Content-Type: application/json' \\
  -d '{"key": "value"}'`}
                rows={12}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono text-sm resize-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                autoFocus
              />
            </div>

            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-start space-x-2">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}

            {/* Example */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-2">
                💡 Example:
              </h4>
              <pre className="text-xs text-blue-800 dark:text-blue-300 font-mono overflow-x-auto">
{`curl 'https://api.github.com/users/octocat' \\
  -H 'Accept: application/json' \\
  -H 'User-Agent: MyApp/1.0'`}
              </pre>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <div className="flex space-x-3 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={handleImport}
              disabled={!curlCommand.trim()}
              className="px-6 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg"
            >
              Import
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

