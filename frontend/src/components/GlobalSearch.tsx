import { useState, useEffect, useRef } from 'react';
import { Search, X, FileText, FolderIcon, FolderOpen } from 'lucide-react';
import type { Collection, SavedRequest } from '../types';

interface SearchResult {
  type: 'collection' | 'folder' | 'request';
  id: string;
  name: string;
  collectionName?: string;
  folderName?: string;
  method?: string;
  url?: string;
  path?: string;
  item?: any;
}

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
  collections: Collection[];
  requests: SavedRequest[];
  onSelectRequest: (request: SavedRequest) => void;
  onSelectCollection: (collectionId: string) => void;
}

export default function GlobalSearch({
  isOpen,
  onClose,
  collections,
  requests,
  onSelectRequest,
  onSelectCollection,
}: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Build search index
  const searchResults = (): SearchResult[] => {
    if (!query.trim()) return [];

    const results: SearchResult[] = [];
    const searchText = query.toLowerCase();

    // Search collections
    collections.forEach((collection) => {
      if (
        collection.name.toLowerCase().includes(searchText) ||
        collection.description?.toLowerCase().includes(searchText)
      ) {
        results.push({
          type: 'collection',
          id: collection._id,
          name: collection.name,
          item: collection,
        });
      }

      // Search folders within collection
      collection.folders?.forEach((folder) => {
        if (folder.name.toLowerCase().includes(searchText)) {
          results.push({
            type: 'folder',
            id: folder.id,
            name: folder.name,
            collectionName: collection.name,
            item: { ...folder, collectionId: collection._id },
          });
        }
      });
    });

    // Search requests
    requests.forEach((request) => {
      const collection = collections.find((c) => c._id === request.collectionId);
      const folder = collection?.folders?.find((f) => f.id === request.folderId);

      if (
        request.name.toLowerCase().includes(searchText) ||
        request.url.toLowerCase().includes(searchText) ||
        request.method.toLowerCase().includes(searchText)
      ) {
        results.push({
          type: 'request',
          id: request._id,
          name: request.name,
          method: request.method,
          url: request.url,
          collectionName: collection?.name,
          folderName: folder?.name,
          path: [collection?.name, folder?.name].filter(Boolean).join(' / '),
          item: request,
        });
      }
    });

    return results;
  };

  const results = searchResults();

  // Reset selected index when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSelect(results[selectedIndex]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex]);

  // Scroll selected item into view
  useEffect(() => {
    if (listRef.current) {
      const selectedElement = listRef.current.querySelector(`[data-index="${selectedIndex}"]`);
      selectedElement?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedIndex]);

  const handleSelect = (result?: SearchResult) => {
    if (!result) return;

    if (result.type === 'request') {
      onSelectRequest(result.item);
    } else if (result.type === 'collection') {
      onSelectCollection(result.id);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 z-50"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl w-full max-w-3xl max-h-[600px] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <Search className="w-5 h-5 text-gray-400" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search collections, folders, and requests..."
              className="flex-1 bg-transparent outline-none text-gray-900 dark:text-white placeholder-gray-400"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-400"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Results */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-2">
          {query.trim() === '' ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Start typing to search across all collections and requests</p>
              <p className="text-xs mt-2">Search by name, URL, method, or description</p>
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              No results found for "{query}"
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((result, index) => {
                const isSelected = index === selectedIndex;

                return (
                  <button
                    key={`${result.type}-${result.id}`}
                    data-index={index}
                    onClick={() => handleSelect(result)}
                    className={`w-full px-3 py-3 rounded-lg flex items-center space-x-3 text-left transition-colors ${
                      isSelected
                        ? 'bg-primary-50 dark:bg-primary-900/20 border-l-2 border-primary-500'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {/* Icon */}
                    <div className={`flex-shrink-0 ${isSelected ? 'text-primary-500' : 'text-gray-400'}`}>
                      {result.type === 'collection' && <FolderOpen className="w-5 h-5" />}
                      {result.type === 'folder' && <FolderIcon className="w-5 h-5" />}
                      {result.type === 'request' && <FileText className="w-5 h-5" />}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        {result.method && (
                          <span
                            className={`text-xs font-semibold px-1.5 py-0.5 rounded ${
                              result.method === 'GET'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                : result.method === 'POST'
                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                : result.method === 'PUT'
                                ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                                : result.method === 'DELETE'
                                ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                            }`}
                          >
                            {result.method}
                          </span>
                        )}
                        <span
                          className={`text-sm font-medium truncate ${
                            isSelected ? 'text-primary-600 dark:text-primary-400' : 'text-gray-900 dark:text-white'
                          }`}
                        >
                          {result.name}
                        </span>
                      </div>
                      {result.url && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 truncate mt-1">
                          {result.url}
                        </div>
                      )}
                      {result.path && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 truncate mt-1">
                          {result.path}
                        </div>
                      )}
                      {result.collectionName && !result.path && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 truncate mt-1">
                          {result.collectionName}
                        </div>
                      )}
                    </div>

                    {/* Type Badge */}
                    <div className="flex-shrink-0">
                      <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded">
                        {result.type}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <div className="flex items-center justify-center space-x-4 text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center space-x-1">
              <kbd className="px-2 py-1 bg-white dark:bg-gray-800 rounded">↑↓</kbd>
              <span>Navigate</span>
            </div>
            <div className="flex items-center space-x-1">
              <kbd className="px-2 py-1 bg-white dark:bg-gray-800 rounded">Enter</kbd>
              <span>Open</span>
            </div>
            <div className="flex items-center space-x-1">
              <kbd className="px-2 py-1 bg-white dark:bg-gray-800 rounded">ESC</kbd>
              <span>Close</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

