import { useState } from 'react';
import { ChevronRight, ChevronDown, Folder, FolderOpen, Plus, Trash2, FileText } from 'lucide-react';
import type { Collection, SavedRequest, Folder as FolderType } from '../types';

interface FolderTreeProps {
  collection: Collection;
  requests: SavedRequest[];
  onRequestClick: (request: SavedRequest, forceNewTab: boolean) => void;
  onDeleteRequest: (requestId: string, collectionId: string, requestName: string) => void;
  onCreateFolder: (collectionId: string, parentId?: string) => void;
  onDeleteFolder: (collectionId: string, folderId: string, folderName: string) => void;
}

export default function FolderTree({
  collection,
  requests,
  onRequestClick,
  onDeleteRequest,
  onCreateFolder,
  onDeleteFolder,
}: FolderTreeProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());

  const toggleFolder = (folderId: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderId)) {
      newExpanded.delete(folderId);
    } else {
      newExpanded.add(folderId);
    }
    setExpandedFolders(newExpanded);
  };

  // Build folder hierarchy
  const buildFolderTree = (parentId: string | null = null): FolderType[] => {
    return collection.folders.filter(f => f.parentId === parentId);
  };

  // Render folder recursively
  const renderFolder = (folder: FolderType, level: number = 0) => {
    const isExpanded = expandedFolders.has(folder.id);
    const folderRequests = requests.filter(r => r.folderId === folder.id);
    const childFolders = buildFolderTree(folder.id);

    return (
      <div key={folder.id} className="select-none">
        <div
          className={`flex items-center space-x-2 px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded cursor-pointer group`}
          style={{ paddingLeft: `${12 + level * 16}px` }}
        >
          <button
            onClick={() => toggleFolder(folder.id)}
            className="p-0 hover:bg-transparent"
          >
            {isExpanded ? (
              <ChevronDown className="w-3 h-3 text-gray-400" />
            ) : (
              <ChevronRight className="w-3 h-3 text-gray-400" />
            )}
          </button>
          {isExpanded ? (
            <FolderOpen className="w-3 h-3 text-yellow-500" />
          ) : (
            <Folder className="w-3 h-3 text-yellow-500" />
          )}
          <span
            onClick={() => toggleFolder(folder.id)}
            className="text-xs text-gray-700 dark:text-gray-300 flex-1"
          >
            {folder.name}
          </span>
          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onCreateFolder(collection._id, folder.id);
              }}
              className="p-1 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded"
              title="Add subfolder"
            >
              <Plus className="w-3 h-3 text-primary-500" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteFolder(collection._id, folder.id, folder.name);
              }}
              className="p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
              title="Delete folder"
            >
              <Trash2 className="w-3 h-3 text-red-500" />
            </button>
          </div>
        </div>

        {isExpanded && (
          <div>
            {/* Child folders */}
            {childFolders.map(childFolder => renderFolder(childFolder, level + 1))}
            
            {/* Requests in this folder */}
            {folderRequests.map((req) => (
              <div
                key={req._id}
                className="w-full flex items-center space-x-2 px-3 py-1 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded group"
                style={{ paddingLeft: `${28 + (level + 1) * 16}px` }}
              >
                <FileText className="w-3 h-3 text-gray-400" />
                <button
                  onClick={() => onRequestClick(req, false)}
                  className="flex-1 flex items-center space-x-2 text-left"
                >
                  <span
                    className={`text-xs font-semibold px-1.5 py-0.5 rounded ${
                      req.method === 'GET'
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : req.method === 'POST'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                        : req.method === 'PUT'
                        ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                        : req.method === 'DELETE'
                        ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                    }`}
                  >
                    {req.method}
                  </span>
                  <span className="text-xs text-gray-700 dark:text-gray-300 truncate">
                    {req.name}
                  </span>
                </button>
                <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100">
                  <button
                    onClick={() => onRequestClick(req, true)}
                    className="p-1 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded"
                    title="Open in new tab"
                  >
                    <Plus className="w-3 h-3 text-primary-500" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteRequest(req._id, req.collectionId, req.name);
                    }}
                    className="p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                    title="Delete request"
                  >
                    <Trash2 className="w-3 h-3 text-red-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Get root folders
  const rootFolders = buildFolderTree(null);
  // Get root requests (requests without folder)
  const rootRequests = requests.filter(r => !r.folderId);

  return (
    <div>
      {/* Root folders */}
      {rootFolders.map(folder => renderFolder(folder, 0))}
      
      {/* Root requests (no folder) */}
      {rootRequests.map((req) => (
        <div
          key={req._id}
          className="w-full flex items-center space-x-2 px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded group"
        >
          <button
            onClick={() => onRequestClick(req, false)}
            className="flex-1 flex items-center space-x-2 text-left"
          >
            <span
              className={`text-xs font-semibold px-1.5 py-0.5 rounded ${
                req.method === 'GET'
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                  : req.method === 'POST'
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                  : req.method === 'PUT'
                  ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                  : req.method === 'DELETE'
                  ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                  : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
              }`}
            >
              {req.method}
            </span>
            <span className="text-xs text-gray-700 dark:text-gray-300 truncate">
              {req.name}
            </span>
          </button>
          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100">
            <button
              onClick={() => onRequestClick(req, true)}
              className="p-1 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded"
              title="Open in new tab"
            >
              <Plus className="w-3 h-3 text-primary-500" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteRequest(req._id, req.collectionId, req.name);
              }}
              className="p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
              title="Delete request"
            >
              <Trash2 className="w-3 h-3 text-red-500" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

