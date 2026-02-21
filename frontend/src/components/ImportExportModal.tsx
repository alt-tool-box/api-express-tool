import { useState } from 'react';
import { X, Download, Upload, FileJson, FileCode, Leaf } from 'lucide-react';
import { api } from '../services/api';

interface ImportExportModalProps {
  onClose: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  collections: any[];
  environments: any[];
  workspaces: any[];
  activeWorkspace: any;
  onImportComplete: () => void;
}

type Tab = 'export' | 'import';
type DataType = 'collection' | 'environment';

export default function ImportExportModal({
  onClose,
  onSuccess,
  onError,
  collections,
  environments,
  workspaces,
  activeWorkspace,
  onImportComplete,
}: ImportExportModalProps) {
  const [activeTab, setActiveTab] = useState<Tab>('export');
  const [dataType, setDataType] = useState<DataType>('collection');
  const [selectedCollection, setSelectedCollection] = useState('');
  const [selectedEnvironment, setSelectedEnvironment] = useState('');
  const [exportFormat, setExportFormat] = useState<'postman' | 'openapi' | 'json'>('postman');
  const [importFormat, setImportFormat] = useState<'auto' | 'postman' | 'openapi'>('auto');
  const [importData, setImportData] = useState('');
  const [importWorkspaceId, setImportWorkspaceId] = useState(activeWorkspace?._id || '');
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    if (dataType === 'collection' && !selectedCollection) {
      onError('Please select a collection to export');
      return;
    }
    if (dataType === 'environment' && !selectedEnvironment) {
      onError('Please select an environment to export');
      return;
    }

    setLoading(true);
    try {
      let data;
      let fileName;
      
      if (dataType === 'collection') {
        data = await api.exportCollection(selectedCollection, exportFormat as 'postman' | 'openapi');
        const collection = collections.find(c => c._id === selectedCollection);
        fileName = `${collection?.name || 'collection'}_${exportFormat}.json`;
        onSuccess(`Collection exported as ${exportFormat.toUpperCase()} format`);
      } else {
        data = await api.exportEnvironment(selectedEnvironment, exportFormat as 'postman' | 'json');
        const environment = environments.find(e => e._id === selectedEnvironment);
        fileName = exportFormat === 'postman' 
          ? `${environment?.name || 'environment'}.postman_environment.json`
          : `${environment?.name || 'environment'}_environment.json`;
        onSuccess(`Environment exported as ${exportFormat === 'postman' ? 'Postman' : 'JSON'} format`);
      }
      
      // Download as file
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      onClose();
    } catch (err: any) {
      onError(`Failed to export ${dataType}: ` + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!importData.trim()) {
      onError(`Please paste the ${dataType} data`);
      return;
    }

    setLoading(true);
    try {
      const data = JSON.parse(importData);
      
      if (dataType === 'collection') {
        await api.importCollection(data, importWorkspaceId || undefined);
        onSuccess('Collection imported successfully');
      } else {
        await api.importEnvironment(data);
        onSuccess('Environment imported successfully');
      }
      
      onImportComplete();
      onClose();
    } catch (err: any) {
      if (err instanceof SyntaxError) {
        onError('Invalid JSON format. Please check your input.');
      } else {
        onError(`Failed to import ${dataType}: ` + (err.response?.data?.error || err.message));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setImportData(content);
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Import / Export
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Transfer collections and environments between formats
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-700 dark:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700 px-6">
          <div className="flex space-x-4">
            <button
              onClick={() => setActiveTab('export')}
              className={`flex items-center space-x-2 px-4 py-3 border-b-2 font-medium transition-colors ${
                activeTab === 'export'
                  ? 'border-primary-500 text-primary-500'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>
            <button
              onClick={() => setActiveTab('import')}
              className={`flex items-center space-x-2 px-4 py-3 border-b-2 font-medium transition-colors ${
                activeTab === 'import'
                  ? 'border-primary-500 text-primary-500'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>Import</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'export' ? (
            <div className="space-y-6">
              {/* Data Type Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  What do you want to export? <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => {
                      setDataType('collection');
                      setExportFormat('postman');
                    }}
                    className={`p-4 border-2 rounded-lg flex flex-col items-center space-y-2 transition-colors ${
                      dataType === 'collection'
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-300 dark:border-gray-600 hover:border-primary-300'
                    }`}
                  >
                    <FileJson className="w-8 h-8 text-blue-500" />
                    <div className="text-center">
                      <div className="font-semibold text-gray-900 dark:text-white">Collection</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">API Requests & Folders</div>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      setDataType('environment');
                      setExportFormat('postman');
                    }}
                    className={`p-4 border-2 rounded-lg flex flex-col items-center space-y-2 transition-colors ${
                      dataType === 'environment'
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-300 dark:border-gray-600 hover:border-primary-300'
                    }`}
                  >
                    <Leaf className="w-8 h-8 text-green-500" />
                    <div className="text-center">
                      <div className="font-semibold text-gray-900 dark:text-white">Environment</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">Variables & Secrets</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Collection/Environment Selection */}
              {dataType === 'collection' ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Collection <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedCollection}
                  onChange={(e) => setSelectedCollection(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Choose a collection...</option>
                  {collections.map((col) => (
                    <option key={col._id} value={col._id}>
                      {col.name}
                    </option>
                  ))}
                </select>
              </div>
              ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Environment <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedEnvironment}
                  onChange={(e) => setSelectedEnvironment(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Choose an environment...</option>
                  {environments.map((env) => (
                    <option key={env._id} value={env._id}>
                      {env.name}
                    </option>
                  ))}
                </select>
              </div>
              )}

              {/* Export Format */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Export Format <span className="text-red-500">*</span>
                </label>
                {dataType === 'collection' ? (
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setExportFormat('postman')}
                      className={`p-4 border-2 rounded-lg flex flex-col items-center space-y-2 transition-colors ${
                        exportFormat === 'postman'
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                          : 'border-gray-300 dark:border-gray-600 hover:border-primary-300'
                      }`}
                    >
                      <FileJson className="w-8 h-8 text-orange-500" />
                      <div className="text-center">
                        <div className="font-semibold text-gray-900 dark:text-white">Postman</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Collection v2.1</div>
                      </div>
                    </button>
                    <button
                      onClick={() => setExportFormat('openapi')}
                      className={`p-4 border-2 rounded-lg flex flex-col items-center space-y-2 transition-colors ${
                        exportFormat === 'openapi'
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                          : 'border-gray-300 dark:border-gray-600 hover:border-primary-300'
                      }`}
                    >
                      <FileCode className="w-8 h-8 text-green-500" />
                      <div className="text-center">
                        <div className="font-semibold text-gray-900 dark:text-white">OpenAPI</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Swagger 3.0</div>
                      </div>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setExportFormat('postman')}
                      className={`p-4 border-2 rounded-lg flex flex-col items-center space-y-2 transition-colors ${
                        exportFormat === 'postman'
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                          : 'border-gray-300 dark:border-gray-600 hover:border-primary-300'
                      }`}
                    >
                      <FileJson className="w-8 h-8 text-orange-500" />
                      <div className="text-center">
                        <div className="font-semibold text-gray-900 dark:text-white">Postman</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Environment Format</div>
                      </div>
                    </button>
                    <button
                      onClick={() => setExportFormat('json')}
                      className={`p-4 border-2 rounded-lg flex flex-col items-center space-y-2 transition-colors ${
                        exportFormat === 'json'
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                          : 'border-gray-300 dark:border-gray-600 hover:border-primary-300'
                      }`}
                    >
                      <FileCode className="w-8 h-8 text-green-500" />
                      <div className="text-center">
                        <div className="font-semibold text-gray-900 dark:text-white">JSON</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Generic Format</div>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  💡 <strong>Tip:</strong> {dataType === 'collection' 
                    ? 'Use Postman format for importing into Postman or similar tools. Use OpenAPI format for documentation and API gateways.'
                    : 'Use Postman format for importing into Postman. Use JSON format for generic compatibility.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Data Type Selection for Import */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  What do you want to import? <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setDataType('collection')}
                    className={`p-4 border-2 rounded-lg flex flex-col items-center space-y-2 transition-colors ${
                      dataType === 'collection'
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-300 dark:border-gray-600 hover:border-primary-300'
                    }`}
                  >
                    <FileJson className="w-8 h-8 text-blue-500" />
                    <div className="text-center">
                      <div className="font-semibold text-gray-900 dark:text-white">Collection</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">API Requests & Folders</div>
                    </div>
                  </button>
                  <button
                    onClick={() => setDataType('environment')}
                    className={`p-4 border-2 rounded-lg flex flex-col items-center space-y-2 transition-colors ${
                      dataType === 'environment'
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-300 dark:border-gray-600 hover:border-primary-300'
                    }`}
                  >
                    <Leaf className="w-8 h-8 text-green-500" />
                    <div className="text-center">
                      <div className="font-semibold text-gray-900 dark:text-white">Environment</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">Variables & Secrets</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* File Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Upload File
                </label>
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-primary-400 transition-colors">
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className="cursor-pointer flex flex-col items-center space-y-2"
                  >
                    <Upload className="w-12 h-12 text-gray-400" />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Click to upload or drag and drop
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {dataType === 'collection' 
                        ? 'Postman Collection or OpenAPI JSON file'
                        : 'Postman Environment JSON file'}
                    </span>
                  </label>
                </div>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                    or paste JSON
                  </span>
                </div>
              </div>

              {/* Paste JSON */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {dataType === 'collection' ? 'Collection JSON' : 'Environment JSON'}
                </label>
                <textarea
                  value={importData}
                  onChange={(e) => setImportData(e.target.value)}
                  placeholder={dataType === 'collection' 
                    ? 'Paste Postman Collection or OpenAPI JSON here...'
                    : 'Paste Postman Environment JSON here...'}
                  rows={12}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono text-sm"
                />
              </div>

              {/* Workspace Selection - Only for Collections */}
              {dataType === 'collection' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Import to Workspace
                  </label>
                  <select
                    value={importWorkspaceId}
                    onChange={(e) => setImportWorkspaceId(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="">My Workspace</option>
                    {workspaces.map((ws) => (
                      <option key={ws._id} value={ws._id}>
                        {ws.name} {ws.type === 'team' ? '(Team)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Info */}
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <p className="text-sm text-green-800 dark:text-green-300">
                  ✅ <strong>Auto-detection:</strong> The format will be automatically detected
                </p>
              </div>
            </div>
          )}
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
              onClick={activeTab === 'export' ? handleExport : handleImport}
              disabled={loading || (activeTab === 'export' 
                ? (dataType === 'collection' ? !selectedCollection : !selectedEnvironment)
                : !importData.trim())}
              className="px-6 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg flex items-center space-x-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>{activeTab === 'export' ? 'Exporting...' : 'Importing...'}</span>
                </>
              ) : (
                <>
                  {activeTab === 'export' ? (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Export</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>Import</span>
                    </>
                  )}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

