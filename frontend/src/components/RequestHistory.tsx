import { useState, useEffect } from 'react';
import { Clock, Trash2, X, ExternalLink } from 'lucide-react';
import { formatRelativeTime } from '../utils/format';
import type { ExecuteRequestResponse, HTTPMethod } from '../types/index';

interface HistoryItem {
  id: string;
  method: HTTPMethod;
  url: string;
  status?: number;
  time?: number;
  timestamp: Date;
}

interface RequestHistoryProps {
  onClose?: () => void;
  onLoadRequest?: (method: HTTPMethod, url: string) => void;
}

export default function RequestHistory({ onClose, onLoadRequest }: RequestHistoryProps) {
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = () => {
    const stored = localStorage.getItem('requestHistory');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setHistory(parsed.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp),
        })));
      } catch (e) {
        console.error('Failed to load history:', e);
      }
    }
  };

  const clearHistory = () => {
    localStorage.removeItem('requestHistory');
    setHistory([]);
  };

  const removeItem = (id: string) => {
    const newHistory = history.filter((item) => item.id !== id);
    setHistory(newHistory);
    localStorage.setItem('requestHistory', JSON.stringify(newHistory));
  };

  if (history.length === 0) {
    return (
      <div className="h-full flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
          <h3 className="font-semibold text-gray-900 dark:text-white">Request History</h3>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        <div className="flex-1 flex items-center justify-center p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
        No request history yet
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
        <h3 className="font-semibold text-gray-900 dark:text-white">Request History</h3>
        <div className="flex items-center space-x-2">
        <button
          onClick={clearHistory}
            className="text-xs text-red-500 hover:text-red-600 px-2 py-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
        >
          Clear All
        </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {history.map((item) => (
          <div
            key={item.id}
            className="p-3 border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 group cursor-pointer transition-colors"
            onClick={() => onLoadRequest?.(item.method, item.url)}
            title="Click to open in new tab"
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center space-x-2">
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded ${
                    item.method === 'GET'
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : item.method === 'POST'
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                      : item.method === 'PUT'
                      ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                      : item.method === 'DELETE'
                      ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                  }`}
                >
                  {item.method}
                </span>
                {item.status && (
                  <span
                    className={`text-xs font-medium ${
                      item.status >= 200 && item.status < 300
                        ? 'text-green-600 dark:text-green-400'
                        : item.status >= 400
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-orange-600 dark:text-orange-400'
                    }`}
                  >
                    {item.status}
                  </span>
                )}
                <ExternalLink className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100" />
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeItem(item.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
              >
                <Trash2 className="w-3 h-3 text-red-500" />
              </button>
            </div>

            <div className="text-xs text-gray-900 dark:text-white truncate mb-1">
              {item.url}
            </div>

            <div className="flex items-center space-x-3 text-xs text-gray-500 dark:text-gray-400">
              {item.time && (
                <span className="flex items-center space-x-1">
                  <Clock className="w-3 h-3" />
                  <span>{item.time}ms</span>
                </span>
              )}
              <span>{formatRelativeTime(item.timestamp)}</span>
            </div>
          </div>
        ))}
      </div>
      
      {/* Helper text */}
      <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex-shrink-0">
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
          💡 Click any request to open in a new tab
        </p>
      </div>
    </div>
  );
}

// Helper to save request to history
export const saveToHistory = (
  method: HTTPMethod,
  url: string,
  response?: ExecuteRequestResponse
) => {
  const history = JSON.parse(localStorage.getItem('requestHistory') || '[]');
  
  const newItem: HistoryItem = {
    id: Date.now().toString(),
    method,
    url,
    status: response?.status,
    time: response?.time,
    timestamp: new Date(),
  };

  history.unshift(newItem);
  
  // Keep only last 50 items
  const trimmed = history.slice(0, 50);
  
  localStorage.setItem('requestHistory', JSON.stringify(trimmed));
};

