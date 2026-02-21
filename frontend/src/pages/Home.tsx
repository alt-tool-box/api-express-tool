import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useAppStore } from '../store/appStore';
import { api } from '../services/api';
import axios from 'axios';
import { useToast } from '../hooks/useToast';
import logo from '../assets/logo.png';
import {
  Send,
  Moon,
  Sun,
  User,
  LogOut,
  Plus,
  FolderPlus,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  Settings,
  Save,
  Play,
  History,
  Code,
  Trash2,
  Share2,
  Briefcase,
  Microscope,
  ArrowDownUp,
  Search,
  Upload,
  FileText,
} from 'lucide-react';
import type { HTTPMethod, Header, Param, ExecuteRequestResponse } from '../types/index';
import ScriptEditor from '../components/ScriptEditor';
import CollectionRunner from '../components/CollectionRunner';
import RequestHistory from '../components/RequestHistory';
import ResponseViewer from '../components/ResponseViewer';
import BodyEditor from '../components/BodyEditor';
import EnvironmentManager from '../components/EnvironmentManager';
import VariableInput from '../components/VariableInput';
import ConfirmDialog from '../components/ConfirmDialog';
import ShareModal from '../components/ShareModal';
import APIAnalyzer from '../components/APIAnalyzer';
import ImportExportModal from '../components/ImportExportModal';
import FolderTree from '../components/FolderTree';
import CommandPalette, { type CommandAction } from '../components/CommandPalette';
import ImportCurlModal from '../components/ImportCurlModal';
import CodeGeneratorModal from '../components/CodeGeneratorModal';
import GlobalSearch from '../components/GlobalSearch';
import AuditLogViewer from '../components/AuditLogViewer';
import { saveToHistory } from '../components/RequestHistory';
import { useKeyboardShortcuts, type KeyboardShortcut } from '../hooks/useKeyboardShortcuts';

export default function Home() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const { 
    theme, 
    toggleTheme, 
    collections, 
    environments, 
    activeEnvironment, 
    setCollections, 
    setEnvironments, 
    setActiveEnvironment, 
    requests, 
    setRequests,
    tabs,
    activeTabId,
    addTab,
    closeTab,
    setActiveTab,
    updateTab,
  } = useAppStore();
  const navigate = useNavigate();
  const toast = useToast();

  // UI State
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showCreateCollection, setShowCreateCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionWorkspaceId, setNewCollectionWorkspaceId] = useState('');
  const [showRunner, setShowRunner] = useState(false);
  const [selectedCollectionForRun, setSelectedCollectionForRun] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showEnvironments, setShowEnvironments] = useState(false);
  const [showSaveRequest, setShowSaveRequest] = useState(false);
  const [showAPIAnalyzer, setShowAPIAnalyzer] = useState(false);
  const [showImportExport, setShowImportExport] = useState(false);
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedCollectionForFolder, setSelectedCollectionForFolder] = useState<string>('');
  const [selectedParentFolder, setSelectedParentFolder] = useState<string>('');
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showImportCurl, setShowImportCurl] = useState(false);
  const [showCodeGenerator, setShowCodeGenerator] = useState(false);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const [showAuditLogs, setShowAuditLogs] = useState(false);
  const [requestName, setRequestName] = useState('New Request');
  const [selectedCollectionId, setSelectedCollectionId] = useState('');
  const [expandedCollections, setExpandedCollections] = useState<Set<string>>(new Set());
  const [confirmDialog, setConfirmDialog] = useState<{
    show: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type?: 'danger' | 'warning' | 'info';
  } | null>(null);
  const [shareModalData, setShareModalData] = useState<{
    show: boolean;
    type: 'collection' | 'workspace';
    id: string;
    name: string;
  } | null>(null);
  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<any>(null);
  const [showCreateWorkspace, setShowCreateWorkspace] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [newWorkspaceType, setNewWorkspaceType] = useState<'personal' | 'team'>('personal');

  // UI State
  const [activeRequestTab, setActiveRequestTab] = useState<'params' | 'headers' | 'body' | 'scripts'>('params');
  const [scriptSubTab, setScriptSubTab] = useState<'pre-request' | 'post-response'>('pre-request');
  const [responseHeight, setResponseHeight] = useState(window.innerHeight * 0.5);
  const [isResizing, setIsResizing] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(256); // 256px = w-64
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [historyPanelWidth, setHistoryPanelWidth] = useState(320); // 320px = w-80
  const [isResizingHistory, setIsResizingHistory] = useState(false);

  // Get current tab data
  const currentTab = tabs.find(t => t.id === activeTabId);
  
  // Request state from current tab or defaults
  const method = currentTab?.method || 'GET';
  const url = currentTab?.url || '';
  const headers = currentTab?.headers || [{ key: '', value: '', enabled: true }];
  const params = currentTab?.params || [{ key: '', value: '', enabled: true }];
  const body = (currentTab?.body?.content as string) || '';
  const preRequestScript = (currentTab as any)?.preRequestScript || '';
  const tests = (currentTab as any)?.tests || '';
  const response = currentTab?.response || null;
  const loading = currentTab?.isLoading || false;

  // Update functions that sync with tab state
  const setMethod = (val: HTTPMethod) => {
    if (currentTab) updateTab(currentTab.id, { method: val });
  };
  
  const setUrl = (val: string) => {
    if (currentTab) updateTab(currentTab.id, { url: val });
  };
  
  const setHeaders = (val: Header[]) => {
    if (currentTab) updateTab(currentTab.id, { headers: val });
  };
  
  const setParams = (val: Param[]) => {
    if (currentTab) updateTab(currentTab.id, { params: val });
  };
  
  const setBody = (val: string) => {
    if (currentTab) updateTab(currentTab.id, { body: { type: 'json', content: val } });
  };
  
  const setPreRequestScript = (val: string) => {
    if (currentTab) updateTab(currentTab.id, { ...currentTab, preRequestScript: val } as any);
  };
  
  const setTests = (val: string) => {
    if (currentTab) updateTab(currentTab.id, { ...currentTab, tests: val } as any);
  };
  
  const setResponse = (val: ExecuteRequestResponse | null) => {
    if (currentTab) updateTab(currentTab.id, { response: val });
  };
  
  const setLoading = (val: boolean) => {
    if (currentTab) updateTab(currentTab.id, { isLoading: val });
  };
  
  const [error, setError] = useState('');

  // Load workspaces, collections and environments for authenticated users
  useEffect(() => {
    if (isAuthenticated) {
      loadWorkspaces();
      loadCollections();
      loadEnvironments();
    }
  }, [isAuthenticated]);

  // Sync active environment when environments load
  useEffect(() => {
    if (activeEnvironment && environments.length > 0) {
      // Check if saved environment still exists
      const exists = environments.find(e => e._id === activeEnvironment._id);
      if (!exists) {
        // Environment was deleted, clear it
        setActiveEnvironment(null);
      } else if (JSON.stringify(exists) !== JSON.stringify(activeEnvironment)) {
        // Environment was updated, sync it
        setActiveEnvironment(exists);
      }
    }
  }, [environments]);

  const loadWorkspaces = async () => {
    try {
      const data = await api.getWorkspaces();
      setWorkspaces([...data.owned, ...data.shared]);
      
      // Default to Personal Collections view (no workspace selected)
      // User can manually select a workspace if needed
    } catch (err) {
      console.error('Failed to load workspaces:', err);
    }
  };

  const loadCollections = async () => {
    try {
      const data = await api.getCollections();
      setCollections(data.owned, data.shared);
    } catch (err) {
      console.error('Failed to load collections:', err);
    }
  };

  const loadEnvironments = async () => {
    try {
      const data = await api.getEnvironments();
      setEnvironments(data);
    } catch (err) {
      console.error('Failed to load environments:', err);
    }
  };

  const handleCreateWorkspace = async () => {
    if (!newWorkspaceName.trim()) {
      toast.warning('Workspace name is required');
      return;
    }
    
    try {
      await api.createWorkspace(newWorkspaceName, '', newWorkspaceType);
      await loadWorkspaces();
      setShowCreateWorkspace(false);
      setNewWorkspaceName('');
      setNewWorkspaceType('personal');
      toast.success('Workspace created successfully!');
    } catch (err: any) {
      toast.error('Failed to create workspace: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) {
      toast.warning('Please enter a collection name');
      return;
    }
    
    try {
      const collection = await api.createCollection(
        newCollectionName,
        undefined,
        newCollectionWorkspaceId || undefined
      );
      await loadCollections();
      setShowCreateCollection(false);
      setNewCollectionName('');
      setNewCollectionWorkspaceId('');
      toast.success('Collection created successfully!');
    } catch (err: any) {
      toast.error('Failed to create collection: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      toast.warning('Please enter a folder name');
      return;
    }
    
    try {
      await api.createFolder(
        selectedCollectionForFolder,
        newFolderName,
        selectedParentFolder || undefined
      );
      await loadCollections();
      setShowCreateFolder(false);
      setNewFolderName('');
      setSelectedCollectionForFolder('');
      setSelectedParentFolder('');
      toast.success('Folder created successfully!');
    } catch (err: any) {
      toast.error('Failed to create folder: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleDeleteFolder = async (collectionId: string, folderId: string, folderName: string) => {
    setConfirmDialog({
      show: true,
      title: 'Delete Folder',
      message: `Are you sure you want to delete "${folderName}"? All requests and subfolders will be moved to root. This action cannot be undone.`,
      type: 'danger',
      onConfirm: async () => {
        try {
          await api.deleteFolder(collectionId, folderId);
          await loadCollections();
          toast.success('Folder deleted successfully!');
          setConfirmDialog(null);
        } catch (err: any) {
          toast.error('Failed to delete folder: ' + (err.response?.data?.error || err.message));
          setConfirmDialog(null);
        }
      },
    });
  };

  const handleSaveRequest = async (existingRequestId?: string, collectionId?: string) => {
    // If request is already saved, update it directly
    if (existingRequestId && collectionId) {
      try {
        const validHeaders = headers.filter(h => h.key.trim() && h.value.trim());
        const validParams = params.filter(p => p.key.trim() && p.value.trim());

        await api.updateRequest(existingRequestId, {
          method,
          url,
          headers: validHeaders,
          params: validParams,
          body: { type: 'json', content: body },
          preRequestScript: preRequestScript || undefined,
          tests: tests || undefined,
        } as any);

        toast.success('Request updated successfully!');
        
        // Refresh the collection
        if (expandedCollections.has(collectionId)) {
          const data = await api.getCollection(collectionId);
          const currentRequests = requests.filter(r => r.collectionId !== collectionId);
          setRequests([...currentRequests, ...data.requests]);
        }
      } catch (err: any) {
        toast.error('Failed to update request: ' + (err.response?.data?.error || err.message));
      }
      return;
    }

    // New request - show save dialog
    if (!requestName.trim() || !selectedCollectionId) {
      toast.warning('Please enter request name and select a collection');
      return;
    }

    try {
      const validHeaders = headers.filter(h => h.key.trim() && h.value.trim());
      const validParams = params.filter(p => p.key.trim() && p.value.trim());

      const newRequest = await api.createRequest({
        name: requestName,
        collectionId: selectedCollectionId,
        method,
        url,
        headers: validHeaders,
        params: validParams,
        body: { type: 'json', content: body },
        auth: { type: 'none', credentials: {} },
      });
      
      // Update current tab with saved request info
      if (currentTab) {
        updateTab(currentTab.id, {
          name: requestName,
          savedRequestId: newRequest._id,
        } as any);
      }
      
      setShowSaveRequest(false);
      setRequestName('New Request');
      setSelectedCollectionId('');
      toast.success('Request saved successfully!');
      
      // Refresh the collection
      if (expandedCollections.has(selectedCollectionId)) {
        const data = await api.getCollection(selectedCollectionId);
        const currentRequests = requests.filter(r => r.collectionId !== selectedCollectionId);
        setRequests([...currentRequests, ...data.requests]);
      }
    } catch (err: any) {
      toast.error('Failed to save request: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleDeleteRequest = async (requestId: string, collectionId: string, requestName: string) => {
    setConfirmDialog({
      show: true,
      title: 'Delete Request',
      message: `Are you sure you want to delete "${requestName}"? This action cannot be undone.`,
      type: 'danger',
      onConfirm: async () => {
        try {
          await api.deleteRequest(requestId);
          toast.success('Request deleted successfully!');
          
          // Remove from UI
          setRequests(requests.filter(r => r._id !== requestId));
          
          // Close tab if open
          const tabToClose = tabs.find(t => t.savedRequestId === requestId);
          if (tabToClose) {
            closeTab(tabToClose.id);
          }
          
          setConfirmDialog(null);
        } catch (err: any) {
          toast.error('Failed to delete request: ' + (err.response?.data?.error || err.message));
          setConfirmDialog(null);
        }
      },
    });
  };

  const toggleCollection = async (collectionId: string) => {
    const newExpanded = new Set(expandedCollections);
    
    if (newExpanded.has(collectionId)) {
      newExpanded.delete(collectionId);
    } else {
      newExpanded.add(collectionId);
      // Load requests for this collection
      try {
        const data = await api.getCollection(collectionId);
        // Store requests in app state
        const currentRequests = requests.filter(r => r.collectionId !== collectionId);
        setRequests([...currentRequests, ...data.requests]);
      } catch (err) {
        console.error('Failed to load collection requests:', err);
      }
    }
    
    setExpandedCollections(newExpanded);
  };

  const loadSavedRequest = (request: any, forceNewTab: boolean = false) => {
    // Check if request is already open in a tab
    const existingTab = tabs.find(t => t.savedRequestId === request._id);
    
    if (existingTab && !forceNewTab) {
      // Switch to existing tab
      setActiveTab(existingTab.id);
      return;
    }

    const requestData = {
      name: request.name,
      method: request.method,
      url: request.url,
      headers: request.headers.length > 0 ? request.headers : [{ key: '', value: '', enabled: true }],
      params: request.params.length > 0 ? request.params : [{ key: '', value: '', enabled: true }],
      body: { 
        type: 'json' as const, 
        content: typeof request.body.content === 'string' ? request.body.content : JSON.stringify(request.body.content, null, 2) 
      },
      auth: request.auth || { type: 'none' as const, credentials: {} },
      savedRequestId: request._id,
      preRequestScript: request.preRequestScript || '',
      tests: request.tests || '',
    };

    // Determine where to open
    if (forceNewTab) {
      // User explicitly wants new tab (clicked + button)
      addTab(requestData as any);
    } else if (currentTab && !currentTab.savedRequestId && !currentTab.url && !currentTab.response) {
      // Current tab is empty/unsaved → load here
      updateTab(currentTab.id, requestData as any);
    } else if (currentTab && currentTab.savedRequestId) {
      // Current tab has a saved request → open in new tab
      addTab(requestData as any);
    } else {
      // Default: load in current tab if exists, otherwise new tab
      if (currentTab) {
        updateTab(currentTab.id, requestData as any);
      } else {
        addTab(requestData as any);
      }
    }
  };

  const handleExecute = async () => {
    if (!currentTab) return;
    
    setError('');
    setLoading(true);
    setResponse(null);

    const requestStartTime = Date.now();

    // Get proxy settings from localStorage
    const proxyEnabled = localStorage.getItem('proxy-enabled') === 'true';
    const proxyHost = localStorage.getItem('proxy-host') || '';
    const proxyPort = localStorage.getItem('proxy-port') || '8080';
    
    const proxyConfig = proxyEnabled && proxyHost ? {
      enabled: true,
      host: proxyHost,
      port: parseInt(proxyPort),
    } : undefined;

    try {
      const result = await api.executeRequest({
        method,
        url,
        headers: headers.filter((h) => h.key && h.enabled),
        params: params.filter((p) => p.key && p.enabled),
        body: body ? { type: 'json', content: body } : { type: 'none', content: '' },
        preRequestScript: preRequestScript || undefined,
        tests: tests || undefined,
        environmentId: activeEnvironment?._id || undefined,
        proxy: proxyConfig,
      }, currentTab.id);
      setResponse(result);
      
      // Save to history
      saveToHistory(method, url, result);
    } catch (err: any) {
      const requestEndTime = Date.now();
      
      if (axios.isCancel(err)) {
        setError('Request cancelled by user');
        // Show cancelled response
        setResponse({
          status: 0,
          statusText: 'Cancelled',
          headers: {},
          data: { error: 'Request was cancelled by user' },
          time: requestEndTime - requestStartTime,
          size: 0,
        });
      } else {
        // Show error response in response viewer
        const errorResponse = err.response?.data?.data;
        
        if (errorResponse) {
          // Backend returned error response from API call
          setResponse(errorResponse);
        } else {
          // Network or other error
          const errorMessage = err.response?.data?.error || err.message || 'Failed to execute request';
          setError(errorMessage);
          setResponse({
            status: err.response?.status || 0,
            statusText: err.response?.statusText || 'Error',
            headers: err.response?.headers || {},
            data: { 
              error: errorMessage,
              details: err.code || 'NETWORK_ERROR',
              message: 'The request failed. Please check the URL and try again.',
            },
            time: requestEndTime - requestStartTime,
            size: JSON.stringify({ error: errorMessage }).length,
          });
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (currentTab) {
      api.cancelRequest(currentTab.id);
    }
    setLoading(false);
    setError('Request cancelled');
  };

  const addHeader = () => {
    setHeaders([...headers, { key: '', value: '', enabled: true }]);
  };

  const updateHeader = (index: number, field: keyof Header, value: string | boolean) => {
    const newHeaders = [...headers];
    newHeaders[index] = { ...newHeaders[index], [field]: value };
    setHeaders(newHeaders);
  };

  const removeHeader = (index: number) => {
    setHeaders(headers.filter((_, i) => i !== index));
  };

  const addParam = () => {
    setParams([...params, { key: '', value: '', enabled: true }]);
  };

  const updateParam = (index: number, field: keyof Param, value: string | boolean) => {
    const newParams = [...params];
    newParams[index] = { ...newParams[index], [field]: value };
    setParams(newParams);
  };

  const removeParam = (index: number) => {
    setParams(params.filter((_, i) => i !== index));
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Resize handler
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      
      const windowHeight = window.innerHeight;
      const headerHeight = 60; // Header height
      const minHeight = 200;
      const maxHeight = windowHeight - headerHeight - 200; // Leave space for request builder
      
      const newHeight = windowHeight - e.clientY;
      setResponseHeight(Math.max(minHeight, Math.min(maxHeight, newHeight)));
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'ns-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing]);

  // Sidebar resize handler
  const handleSidebarMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizingSidebar(true);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizingSidebar) return;
      
      const minWidth = 200;
      const maxWidth = 600;
      
      const newWidth = e.clientX;
      setSidebarWidth(Math.max(minWidth, Math.min(maxWidth, newWidth)));
    };

    const handleMouseUp = () => {
      setIsResizingSidebar(false);
    };

    if (isResizingSidebar) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'ew-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizingSidebar]);

  // History panel resize handler
  const handleHistoryMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizingHistory(true);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizingHistory) return;
      
      const minWidth = 250;
      const maxWidth = 800;
      
      // Calculate from right edge
      const newWidth = window.innerWidth - e.clientX;
      setHistoryPanelWidth(Math.max(minWidth, Math.min(maxWidth, newWidth)));
    };

    const handleMouseUp = () => {
      setIsResizingHistory(false);
    };

    if (isResizingHistory) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'ew-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizingHistory]);

  // Keyboard shortcuts setup
  const keyboardShortcuts: KeyboardShortcut[] = [
    {
      key: 'k',
      metaKey: true,
      action: () => setShowCommandPalette(true),
      description: 'Open command palette',
      category: 'General',
    },
    {
      key: 'p',
      metaKey: true,
      shiftKey: true,
      action: () => setShowGlobalSearch(true),
      description: 'Global search',
      category: 'General',
    },
    {
      key: 't',
      metaKey: true,
      action: () => addTab(),
      description: 'New tab',
      category: 'Tabs',
    },
    {
      key: 'w',
      metaKey: true,
      action: () => currentTab && closeTab(currentTab.id),
      description: 'Close tab',
      category: 'Tabs',
    },
    {
      key: 'Enter',
      metaKey: true,
      action: () => handleExecute(),
      description: 'Send request',
      category: 'Request',
    },
    {
      key: 's',
      metaKey: true,
      action: () => {
        if (isAuthenticated && currentTab) {
          if (currentTab.savedRequestId) {
            const request = requests.find(r => r._id === currentTab.savedRequestId);
            if (request) {
              handleSaveRequest(currentTab.savedRequestId, request.collectionId);
            }
          } else {
            setShowSaveRequest(true);
          }
        }
      },
      description: 'Save request',
      category: 'Request',
    },
    {
      key: 'i',
      metaKey: true,
      action: () => setShowImportCurl(true),
      description: 'Import from cURL',
      category: 'Import',
    },
    {
      key: 'e',
      metaKey: true,
      shiftKey: true,
      action: () => setShowCodeGenerator(true),
      description: 'Export as code',
      category: 'Export',
    },
  ];

  useKeyboardShortcuts(keyboardShortcuts);

  // Command palette actions
  const commandActions: CommandAction[] = [
    // Request actions
    {
      id: 'new-tab',
      label: 'New Request Tab',
      description: 'Create a new request tab',
      category: 'Request',
      icon: <Plus className="w-4 h-4" />,
      shortcut: '⌘T',
      action: () => addTab(),
    },
    {
      id: 'send-request',
      label: 'Send Request',
      description: 'Execute the current request',
      category: 'Request',
      icon: <Send className="w-4 h-4" />,
      shortcut: '⌘↵',
      action: () => handleExecute(),
    },
    {
      id: 'save-request',
      label: 'Save Request',
      description: 'Save current request to collection',
      category: 'Request',
      icon: <Save className="w-4 h-4" />,
      shortcut: '⌘S',
      action: () => setShowSaveRequest(true),
    },
    // Import/Export
    {
      id: 'import-curl',
      label: 'Import from cURL',
      description: 'Import a request from cURL command',
      category: 'Import',
      icon: <Upload className="w-4 h-4" />,
      shortcut: '⌘I',
      action: () => setShowImportCurl(true),
    },
    {
      id: 'import-export',
      label: 'Import / Export',
      description: 'Import or export collections and environments',
      category: 'Import',
      icon: <ArrowDownUp className="w-4 h-4" />,
      action: () => setShowImportExport(true),
    },
    {
      id: 'code-generator',
      label: 'Generate Code',
      description: 'Export request as code snippet',
      category: 'Export',
      icon: <Code className="w-4 h-4" />,
      shortcut: '⌘⇧E',
      action: () => setShowCodeGenerator(true),
    },
    // View
    {
      id: 'toggle-sidebar',
      label: 'Toggle Sidebar',
      description: 'Show or hide the sidebar',
      category: 'View',
      icon: <Menu className="w-4 h-4" />,
      action: () => setSidebarOpen(!sidebarOpen),
    },
    {
      id: 'toggle-theme',
      label: 'Toggle Theme',
      description: 'Switch between light and dark mode',
      category: 'View',
      icon: theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />,
      action: () => toggleTheme(),
    },
    {
      id: 'request-history',
      label: 'Request History',
      description: 'View request history',
      category: 'View',
      icon: <History className="w-4 h-4" />,
      action: () => setShowHistory(true),
    },
    {
      id: 'global-search',
      label: 'Global Search',
      description: 'Search across all collections and requests',
      category: 'Search',
      icon: <Search className="w-4 h-4" />,
      shortcut: '⌘⇧P',
      action: () => setShowGlobalSearch(true),
    },
    // Collections
    ...(isAuthenticated ? [
      {
        id: 'new-collection',
        label: 'New Collection',
        description: 'Create a new collection',
        category: 'Collections',
        icon: <Plus className="w-4 h-4" />,
        action: () => {
          setShowCreateCollection(true);
          setNewCollectionWorkspaceId(activeWorkspace?._id || '');
        },
      },
      {
        id: 'new-workspace',
        label: 'New Workspace',
        description: 'Create a new workspace',
        category: 'Workspace',
        icon: <Briefcase className="w-4 h-4" />,
        action: () => setShowCreateWorkspace(true),
      },
    ] : []),
    // Analysis
    {
      id: 'api-analyzer',
      label: 'API Analysis Tools',
      description: 'Analyze APIs for security and performance',
      category: 'Tools',
      icon: <Microscope className="w-4 h-4" />,
      action: () => setShowAPIAnalyzer(true),
    },
    {
      id: 'audit-logs',
      label: 'Audit Logs',
      description: 'View activity and audit logs',
      category: 'Tools',
      icon: <FileText className="w-4 h-4" />,
      action: () => setShowAuditLogs(true),
    },
    // Settings
    {
      id: 'settings',
      label: 'Settings',
      description: 'Open settings page',
      category: 'Settings',
      icon: <Settings className="w-4 h-4" />,
      action: () => navigate('/settings'),
    },
  ];

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Toast Container */}
      <toast.ToastContainer />
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <img 
            src={logo} 
            alt="API Express" 
            className="w-12 h-12 object-contain app-logo"
          />
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">API Express</h1>
          {!isAuthenticated && (
            <span className="text-xs px-2 py-1 bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-300 rounded">
              Guest Mode
            </span>
          )}
        </div>

        <div className="flex items-center space-x-3">
          {/* Environment Selector */}
          {isAuthenticated && (
            <div className="flex items-center space-x-2">
              <select
                value={activeEnvironment?._id || ''}
                onChange={(e) => {
                  const env = environments.find((env) => env._id === e.target.value);
                  setActiveEnvironment(env || null);
                }}
                className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">No Environment</option>
                {environments.map((env) => (
                  <option key={env._id} value={env._id}>
                    {env.name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setShowEnvironments(true)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                title="Manage environments"
              >
                <Settings className="w-4 h-4 text-gray-700 dark:text-gray-300" />
              </button>
            </div>
          )}

          {/* Quick Action Buttons */}
          <div className="h-8 w-px bg-gray-300 dark:bg-gray-600"></div>

          <button
            onClick={() => setShowGlobalSearch(true)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            title="Global Search (⌘⇧P)"
          >
            <Search className="w-5 h-5 text-gray-700 dark:text-gray-300" />
          </button>

          <button
            onClick={() => setShowCommandPalette(true)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            title="Command Palette (⌘K)"
          >
            <kbd className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded font-mono">
              ⌘K
            </kbd>
          </button>

          <div className="h-8 w-px bg-gray-300 dark:bg-gray-600"></div>

          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            title="Toggle theme"
          >
            {theme === 'light' ? (
              <Moon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            ) : (
              <Sun className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            )}
          </button>

          <button
            onClick={() => navigate('/settings')}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            title="Settings"
          >
            <Code className="w-5 h-5 text-gray-700 dark:text-gray-300" />
          </button>

          <button
            onClick={() => setShowAPIAnalyzer(true)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            title="API Analysis Tools"
          >
            <Microscope className="w-5 h-5 text-gray-700 dark:text-gray-300" />
          </button>

          {isAuthenticated ? (
            <>
              <div className="flex items-center space-x-2 px-3 py-1.5 bg-gray-100 dark:bg-gray-700 rounded-lg">
                <User className="w-4 h-4 text-gray-700 dark:text-gray-300" />
                <span className="text-sm text-gray-700 dark:text-gray-300">{user?.name}</span>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-sm rounded-lg"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="px-4 py-1.5 bg-primary-500 hover:bg-primary-600 text-white text-sm rounded-lg"
            >
              Login
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        {sidebarOpen && (
          <aside 
            className="bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col"
            style={{ width: `${sidebarWidth}px`, minWidth: '200px', maxWidth: '600px' }}
          >
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              {isAuthenticated && (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                      WORKSPACE
                    </label>
                    <button
                      onClick={() => setShowCreateWorkspace(true)}
                      className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                      title="Create workspace"
                    >
                      <Plus className="w-3 h-3 text-primary-500" />
                    </button>
                  </div>
                  
                  {workspaces.length > 0 ? (
                    <div className="mb-4">
                      <div className="flex items-center space-x-1">
                        <select
                          value={activeWorkspace?._id || ''}
                          onChange={(e) => {
                            if (e.target.value === '') {
                              setActiveWorkspace(null);
                            } else {
                            const ws = workspaces.find(w => w._id === e.target.value);
                              setActiveWorkspace(ws || null);
                            }
                          }}
                          className="flex-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        >
                          <option value="">My Workspace</option>
                          {workspaces.map((ws) => (
                            <option key={ws._id} value={ws._id}>
                              {ws.name} {ws.type === 'team' ? '(Team)' : ''}
                            </option>
                          ))}
                        </select>
                        {activeWorkspace && (
                          <>
                          <button
                            onClick={() => setShareModalData({
                              show: true,
                              type: 'workspace',
                              id: activeWorkspace._id,
                              name: activeWorkspace.name,
                            })}
                            className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                            title="Share workspace"
                          >
                            <Share2 className="w-4 h-4 text-blue-500" />
                          </button>
                            <button
                              onClick={() => {
                                setConfirmDialog({
                                  show: true,
                                  title: 'Delete Workspace',
                                  message: `Are you sure you want to delete "${activeWorkspace.name}"? All collections in this workspace will be deleted. This action cannot be undone.`,
                                  type: 'danger',
                                  onConfirm: async () => {
                                    try {
                                      await api.deleteWorkspace(activeWorkspace._id);
                                      await loadWorkspaces();
                                      await loadCollections(); // Reload collections as they may be affected
                                      setActiveWorkspace(null);
                                      toast.success('Workspace deleted successfully!');
                                      setConfirmDialog(null);
                                    } catch (err: any) {
                                      toast.error('Failed to delete workspace: ' + (err.response?.data?.error || err.message));
                                      setConfirmDialog(null);
                                    }
                                  },
                                });
                              }}
                              className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                              title="Delete workspace"
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-gray-500 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg mb-4">
                      <div className="font-medium mb-1">My Workspace</div>
                      <div>Create team workspaces to collaborate and organize collections</div>
                    </div>
                  )}
                </>
              )}
              
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                COLLECTIONS
              </h2>
                {collections.length > 0 && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {collections.filter(c => activeWorkspace ? c.workspaceId === activeWorkspace._id : !c.workspaceId).length}
                  </span>
                )}
              </div>
              {isAuthenticated ? (
                <div className="space-y-2">
                <button
                    onClick={() => {
                      setShowCreateCollection(true);
                      // Pre-select active workspace if one is selected
                      setNewCollectionWorkspaceId(activeWorkspace?._id || '');
                    }}
                  className="w-full flex items-center justify-center space-x-2 px-3 py-2 bg-primary-500 hover:bg-primary-600 text-white text-sm rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Collection</span>
                </button>
                  <button
                    onClick={() => setShowImportExport(true)}
                    className="w-full flex items-center justify-center space-x-2 px-3 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white text-sm rounded-lg"
                  >
                    <ArrowDownUp className="w-4 h-4" />
                    <span>Import / Export</span>
                  </button>
                </div>
              ) : (
                <div className="text-xs text-gray-500 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                  Login to create and save collections
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {isAuthenticated ? (
                (() => {
                  // Filter collections based on active workspace
                  const filteredCollections = collections.filter(collection => {
                    // If a workspace is selected, show only collections belonging to that workspace
                    if (activeWorkspace) {
                      return collection.workspaceId === activeWorkspace._id;
                    }
                    // If no workspace is selected, show only personal collections (no workspace)
                    return !collection.workspaceId;
                  });

                  return filteredCollections.length > 0 ? (
                  <div className="space-y-1">
                      {filteredCollections.map((collection) => {
                      const isExpanded = expandedCollections.has(collection._id);
                      const collectionRequests = requests.filter(r => r.collectionId === collection._id);
                      
                      return (
                        <div key={collection._id} className="group">
                          <div className="flex items-center space-x-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg cursor-pointer">
                            <button
                              onClick={() => toggleCollection(collection._id)}
                              className="p-0 hover:bg-transparent"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4 text-gray-400" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-gray-400" />
                              )}
                            </button>
                            <FolderPlus className="w-4 h-4 text-primary-500" />
                            <span
                              onClick={() => toggleCollection(collection._id)}
                              className="text-sm text-gray-700 dark:text-gray-300 flex-1"
                            >
                              {collection.name}
                                {collection.workspaceId && (
                                  <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                                    <Briefcase className="w-3 h-3 inline mr-1" />
                                    {workspaces.find(w => w._id === collection.workspaceId)?.name || 'Workspace'}
                                  </span>
                                )}
                            </span>
                            <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedCollectionForFolder(collection._id);
                                    setShowCreateFolder(true);
                                  }}
                                  className="p-1 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"
                                  title="Add folder"
                                >
                                  <FolderPlus className="w-3 h-3 text-green-500" />
                                </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShareModalData({
                                    show: true,
                                    type: 'collection',
                                    id: collection._id,
                                    name: collection.name,
                                  });
                                }}
                                className="p-1 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                                title="Share collection"
                              >
                                <Share2 className="w-3 h-3 text-blue-500" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedCollectionForRun(collection._id);
                                  setShowRunner(true);
                                }}
                                className="p-1 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded"
                                title="Run collection"
                              >
                                <Play className="w-4 h-4 text-primary-500" />
                              </button>
                            </div>
                          </div>

                            {/* Folders and Requests in collection */}
                            {isExpanded && (
                              <div className="ml-3">
                                <FolderTree
                                  collection={collection}
                                  requests={collectionRequests}
                                  onRequestClick={loadSavedRequest}
                                  onDeleteRequest={handleDeleteRequest}
                                  onCreateFolder={(colId, parentId) => {
                                    setSelectedCollectionForFolder(colId);
                                    setSelectedParentFolder(parentId || '');
                                    setShowCreateFolder(true);
                                  }}
                                  onDeleteFolder={handleDeleteFolder}
                                />
                                {collectionRequests.length === 0 && collection.folders.length === 0 && (
                                  <div className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400">
                                    No folders or requests yet
                            </div>
                          )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
                      {activeWorkspace 
                        ? `No collections in "${activeWorkspace.name}" workspace yet.`
                        : 'No collections yet. Create one to get started!'}
                  </div>
                  );
                })()
              ) : (
                <div className="space-y-2">
                  <div className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
                    <p className="mb-2">🚀 Quick Start</p>
                    <p className="text-xs">Enter a URL and click Send to test any API</p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="w-full flex items-center justify-center space-x-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm rounded-lg"
              >
                <History className="w-4 h-4" />
                <span>Request History</span>
              </button>
              {isAuthenticated && (
                <button
                  onClick={() => setShowAuditLogs(true)}
                  className="w-full flex items-center justify-center space-x-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm rounded-lg"
                >
                  <FileText className="w-4 h-4" />
                  <span>Audit Logs</span>
                </button>
              )}
            </div>

          </aside>
        )}

        {/* Sidebar Resize Handle */}
        {sidebarOpen && (
          <div
            className={`w-1 bg-gray-200 dark:bg-gray-700 hover:bg-primary-400 dark:hover:bg-primary-600 cursor-ew-resize flex items-center justify-center transition-colors ${
              isResizingSidebar ? 'bg-primary-500' : ''
            }`}
            onMouseDown={handleSidebarMouseDown}
          >
            <div className="h-12 w-0.5 bg-gray-400 dark:bg-gray-500 rounded-full pointer-events-none"></div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {!isAuthenticated && (
            <div className="mx-6 mt-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
              <p className="text-sm text-blue-700 dark:text-blue-300">
                👋 You're in <strong>Guest Mode</strong>. You can test APIs but can't save requests.{' '}
                <button
                  onClick={() => navigate('/login')}
                  className="underline font-semibold hover:text-blue-800 dark:hover:text-blue-200"
                >
                  Login
                </button>{' '}
                to unlock all features.
              </p>
            </div>
          )}

          {/* Split Pane Layout */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Request Builder (Top) */}
            <div 
              className="flex-1 overflow-hidden pb-0"
              style={{ 
                minHeight: '300px',
                height: `calc(100% - ${responseHeight}px)`
              }}
            >
              {tabs.length === 0 ? (
                /* Empty State - No Tabs */
                <div className="h-full flex items-center justify-center bg-white dark:bg-gray-800">
                  <div className="text-center">
                    <div className="text-6xl mb-4">🚀</div>
                    <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                      Welcome to API Express
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                      Create a new request to get started
                    </p>
                    <button
                      onClick={() => addTab()}
                      className="flex items-center space-x-2 px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-lg mx-auto"
                    >
                      <Plus className="w-5 h-5" />
                      <span>New Request</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
              {/* Tabs Bar */}
              <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center px-4 overflow-x-auto">
                {tabs.map((tab) => (
                  <div
                    key={tab.id}
                    className={`flex items-center space-x-2 px-4 py-3 border-b-2 cursor-pointer group ${
                      activeTabId === tab.id
                        ? 'border-primary-500 bg-gray-50 dark:bg-gray-900'
                        : 'border-transparent hover:bg-gray-50 dark:hover:bg-gray-900'
                    }`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    <span
                      className={`text-xs font-semibold px-1.5 py-0.5 rounded ${
                        tab.method === 'GET'
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                          : tab.method === 'POST'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                          : tab.method === 'PUT'
                          ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                          : tab.method === 'DELETE'
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                      }`}
                    >
                      {tab.method}
                    </span>
                    <span className="text-sm text-gray-700 dark:text-gray-300 max-w-[150px] truncate">
                      {tab.name}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        closeTab(tab.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                
                {/* Add Tab Button */}
                <button
                  onClick={() => addTab()}
                  className="px-3 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                  title="New request tab"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

            <div className="bg-white dark:bg-gray-800 flex flex-col h-full">
              {/* Request Name Banner (like Postman) */}
              {currentTab && (
                <div className="px-6 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between bg-gray-50 dark:bg-gray-900">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {currentTab.name}
                    </span>
                    {currentTab.savedRequestId && (
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        • Saved
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setShowImportCurl(true)}
                      className="flex items-center space-x-1 px-3 py-1.5 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded"
                      title="Import from cURL (⌘I)"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Import cURL</span>
                    </button>
                    <button
                      onClick={() => setShowCodeGenerator(true)}
                      className="flex items-center space-x-1 px-3 py-1.5 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded"
                      title="Generate Code (⌘⇧E)"
                    >
                      <Code className="w-3 h-3" />
                      <span>Code</span>
                    </button>
                    {isAuthenticated && (
                      <button
                        onClick={() => {
                          if (currentTab?.savedRequestId) {
                            // Update existing request directly
                            const request = requests.find(r => r._id === currentTab.savedRequestId);
                            if (request) {
                              handleSaveRequest(currentTab.savedRequestId, request.collectionId);
                            }
                          } else {
                            // Show save dialog for new request
                            setShowSaveRequest(true);
                          }
                        }}
                        className="flex items-center space-x-1 px-3 py-1.5 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded"
                        title={currentTab?.savedRequestId ? 'Update saved request (⌘S)' : 'Save request to collection (⌘S)'}
                      >
                        <Save className="w-3 h-3" />
                        <span>{currentTab?.savedRequestId ? 'Update' : 'Save'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
              
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">

                {/* URL Bar */}
                <div className="flex space-x-2">
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as HTTPMethod)}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-semibold"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="DELETE">DELETE</option>
                    <option value="PATCH">PATCH</option>
                    <option value="HEAD">HEAD</option>
                    <option value="OPTIONS">OPTIONS</option>
                  </select>

                  <VariableInput
                    value={url}
                    onChange={setUrl}
                    placeholder="Enter request URL (use {{variable}})"
                  />

                  {loading ? (
                    <button
                      onClick={handleCancel}
                      className="px-6 py-2 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg flex items-center space-x-2"
                    >
                      <X className="w-5 h-5" />
                      <span>Cancel</span>
                    </button>
                  ) : (
                    <button
                      onClick={handleExecute}
                      disabled={!url}
                      className="px-6 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-gray-400 text-white font-semibold rounded-lg flex items-center space-x-2 disabled:cursor-not-allowed"
                    >
                      <Send className="w-5 h-5" />
                      <span>Send</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Tabs and Content */}
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Parent Tabs */}
                <div className="border-b border-gray-200 dark:border-gray-700 px-6">
                  <div className="flex space-x-6">
                    {[
                      { key: 'params', label: 'Params', hasContent: params.some(p => p.key) },
                      { key: 'headers', label: 'Headers', hasContent: headers.some(h => h.key), count: headers.filter(h => h.key).length },
                      { key: 'body', label: 'Body', hasContent: !!body },
                      { key: 'scripts', label: 'Scripts', hasContent: !!(preRequestScript || tests) },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setActiveRequestTab(tab.key as any)}
                        className={`pb-3 px-1 border-b-2 font-medium transition-colors flex items-center space-x-2 ${
                          activeRequestTab === tab.key
                            ? 'border-primary-500 text-primary-500'
                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                        }`}
                      >
                        <span>{tab.label}</span>
                        {tab.hasContent && (
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                        )}
                        {tab.count && tab.count > 0 && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">({tab.count})</span>
                        )}
                      </button>
                    ))}
                  </div>
                  
                  {/* Sub-tabs for Scripts */}
                  {activeRequestTab === 'scripts' && (
                    <div className="flex space-x-2 mt-2 pb-2">
                      <button
                        onClick={() => setScriptSubTab('pre-request')}
                        className={`px-3 py-1 text-xs font-medium rounded ${
                          scriptSubTab === 'pre-request'
                            ? 'bg-gray-700 dark:bg-gray-600 text-white'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                        }`}
                      >
                        Pre-Request
                      </button>
                      <button
                        onClick={() => setScriptSubTab('post-response')}
                        className={`px-3 py-1 text-xs font-medium rounded ${
                          scriptSubTab === 'post-response'
                            ? 'bg-gray-700 dark:bg-gray-600 text-white'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                        }`}
                      >
                        Post-Response
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                  {/* Params Tab */}
                  {activeRequestTab === 'params' && (
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          Query Params
                        </h3>
                      </div>
                      <div className="space-y-2">
                      {params.map((param, index) => (
                        <div key={index} className="flex space-x-2">
                          <input
                            type="checkbox"
                            checked={param.enabled}
                            onChange={(e) => updateParam(index, 'enabled', e.target.checked)}
                            className="mt-2"
                          />
                          <input
                            type="text"
                            value={param.key}
                            onChange={(e) => updateParam(index, 'key', e.target.value)}
                            placeholder="Key"
                            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                          <div className="flex-1">
                            <VariableInput
                              value={param.value}
                              onChange={(val) => updateParam(index, 'value', val)}
                              placeholder="Value (use {{variable}})"
                              className="text-sm"
                            />
                          </div>
                          <button
                            onClick={() => removeParam(index)}
                            className="px-3 py-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-sm"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={addParam}
                        className="text-sm text-primary-500 hover:text-primary-600"
                      >
                        + Add Parameter
                      </button>
                      </div>
                    </div>
                  )}

                  {/* Headers Tab */}
                  {activeRequestTab === 'headers' && (
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          Headers
                        </h3>
                      </div>
                      <div className="space-y-2">
                      {headers.map((header, index) => (
                        <div key={index} className="flex space-x-2">
                          <input
                            type="checkbox"
                            checked={header.enabled}
                            onChange={(e) => updateHeader(index, 'enabled', e.target.checked)}
                            className="mt-2"
                          />
                          <input
                            type="text"
                            value={header.key}
                            onChange={(e) => updateHeader(index, 'key', e.target.value)}
                            placeholder="Header Name"
                            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                          />
                          <div className="flex-1">
                            <VariableInput
                              value={header.value}
                              onChange={(val) => updateHeader(index, 'value', val)}
                              placeholder="Value (use {{variable}})"
                              className="text-sm"
                            />
                          </div>
                          <button
                            onClick={() => removeHeader(index)}
                            className="px-3 py-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-sm"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={addHeader}
                        className="text-sm text-primary-500 hover:text-primary-600"
                      >
                        + Add Header
                      </button>
                      </div>
                    </div>
                  )}

                  {/* Body Tab */}
                  {activeRequestTab === 'body' && (
                    <BodyEditor value={body} onChange={setBody} />
                  )}

                  {/* Scripts Tab with Sub-tabs */}
                  {activeRequestTab === 'scripts' && (
                    <div>
                      {/* Pre-Request Sub-tab */}
                      {scriptSubTab === 'pre-request' && (
                        <div>
                          <ScriptEditor
                            value={preRequestScript}
                            onChange={setPreRequestScript}
                            height="350px"
                            placeholder="// Pre-request script - runs before the request
                            // Example:
                            pm.environment.set('timestamp', Date.now());
                            pm.variables.set('userId', 12345);
                            console.log('Running pre-request script...');"
                          />
                          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            Pre-request scripts run before sending the request. Use pm.environment.set() to set variables.
                          </p>
                        </div>
                      )}

                      {/* Post-Response Sub-tab */}
                      {scriptSubTab === 'post-response' && (
                        <div>
                          <ScriptEditor
                            value={tests}
                            onChange={setTests}
                            height="350px"
                            placeholder="// Post-response script - runs after receiving response
                              // Example:
                              pm.test('Status code is 200', function() {
                                  pm.expect(pm.response.code).to.equal(200);
                              });

                              pm.test('Response has data', function() {
                                  pm.expect(pm.response.json()).to.have.property('data');
                              });

                              console.log('Response received:', pm.response.code);"
                          />
                          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            Post-response scripts run after receiving the response. Use pm.test() to write test assertions.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
              </>
            )}
            </div>

            {/* Resize Handle - only show if tabs exist */}
            {tabs.length > 0 && (
              <div
                className={`h-2 bg-gray-200 dark:bg-gray-700 hover:bg-primary-400 dark:hover:bg-primary-600 cursor-ns-resize flex items-center justify-center transition-colors ${
                  isResizing ? 'bg-primary-500' : ''
                }`}
                onMouseDown={handleMouseDown}
              >
                <div className="w-12 h-1 bg-gray-400 dark:bg-gray-500 rounded-full"></div>
              </div>
            )}

            {/* Response Panel (Bottom - Always Visible) */}
            {tabs.length > 0 && (
              <div
                className="overflow-hidden bg-gray-50 dark:bg-gray-900"
                style={{ height: `${responseHeight}px`, minHeight: '200px' }}
              >
                <div className="h-full p-6">
                  {error && (
                    <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded-lg p-4">
                      {error}
                    </div>
                  )}

                  {response ? (
                    <div className="h-full">
                      <ResponseViewer response={response} />
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center bg-white dark:bg-gray-800 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600">
                      <div className="text-center">
                        <div className="text-4xl mb-2">🚀</div>
                        <p className="text-gray-500 dark:text-gray-400 font-medium">
                          Response will appear here
                        </p>
                        <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                          Click Send to execute the request
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Create Workspace Modal */}
      {showCreateWorkspace && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Create New Workspace
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Workspace Name
                </label>
                <input
                  type="text"
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  placeholder="My Workspace"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Type
                </label>
                <select
                  value={newWorkspaceType}
                  onChange={(e) => setNewWorkspaceType(e.target.value as any)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="personal">Personal - Just for you</option>
                  <option value="team">Team - Collaborate with others</option>
                </select>
              </div>
            </div>
            <div className="flex space-x-3 mt-6">
              <button
                onClick={handleCreateWorkspace}
                className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg"
              >
                Create
              </button>
              <button
                onClick={() => {
                  setShowCreateWorkspace(false);
                  setNewWorkspaceName('');
                }}
                className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Collection Modal */}
      {showCreateCollection && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Create New Collection
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Collection Name <span className="text-red-500">*</span>
                </label>
            <input
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleCreateCollection();
                    }
                  }}
                  placeholder="My Collection"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              autoFocus
                  required
            />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Workspace <span className="text-red-500">*</span>
                </label>
                <select
                  value={newCollectionWorkspaceId}
                  onChange={(e) => setNewCollectionWorkspaceId(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  required
                >
                  <option value="">My Workspace</option>
                  {workspaces.map((ws) => (
                    <option key={ws._id} value={ws._id}>
                      {ws.name} {ws.type === 'team' ? '(Team)' : '(Personal)'}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Default: My Workspace. Select a team workspace to collaborate with others.
                </p>
              </div>
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={handleCreateCollection}
                disabled={!newCollectionName.trim()}
                className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                Create
              </button>
              <button
                onClick={() => {
                  setShowCreateCollection(false);
                  setNewCollectionName('');
                  setNewCollectionWorkspaceId('');
                }}
                className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Folder Modal */}
      {showCreateFolder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Create New Folder
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Folder Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleCreateFolder();
                    }
                  }}
                  placeholder="New Folder"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  autoFocus
                  required
                />
              </div>
              
              {selectedParentFolder && (
                <div className="text-xs text-gray-500 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/20 p-3 rounded">
                  This will be created as a subfolder
                </div>
              )}
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={handleCreateFolder}
                disabled={!newFolderName.trim()}
                className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                Create
              </button>
              <button
                onClick={() => {
                  setShowCreateFolder(false);
                  setNewFolderName('');
                  setSelectedCollectionForFolder('');
                  setSelectedParentFolder('');
                }}
                className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collection Runner Modal */}
      {showRunner && selectedCollectionForRun && (
        <CollectionRunner
          collectionId={selectedCollectionForRun}
          onClose={() => {
            setShowRunner(false);
            setSelectedCollectionForRun(null);
          }}
          onError={toast.error}
        />
      )}

      {/* Request History Panel */}
      {showHistory && (
        <div 
          className="fixed right-0 top-0 h-full bg-white dark:bg-gray-800 shadow-2xl z-40 border-l border-gray-200 dark:border-gray-700 flex"
          style={{ width: `${historyPanelWidth}px` }}
        >
          {/* Resize Handle */}
          <div
            className={`w-1 bg-gray-200 dark:bg-gray-700 hover:bg-primary-400 dark:hover:bg-primary-600 cursor-ew-resize flex items-center justify-center transition-colors flex-shrink-0 ${
              isResizingHistory ? 'bg-primary-500' : ''
            }`}
            onMouseDown={handleHistoryMouseDown}
          >
            <div className="h-12 w-0.5 bg-gray-400 dark:bg-gray-500 rounded-full pointer-events-none"></div>
            </div>

          {/* Panel Content */}
          <div className="flex-1 min-w-0">
            <RequestHistory 
              onClose={() => setShowHistory(false)}
              onLoadRequest={(method, url) => {
                // Create a new tab with the request from history
                addTab({
                  name: `${method} Request`,
                  method,
                  url,
                  headers: [{ key: '', value: '', enabled: true }],
                  params: [{ key: '', value: '', enabled: true }],
                  body: { type: 'json' as const, content: '' },
                  auth: { type: 'none' as const, credentials: {} },
                } as any);
                setShowHistory(false); // Close history panel after loading
              }}
            />
          </div>
        </div>
      )}

      {/* Environment Manager Modal */}
      {showEnvironments && (
        <EnvironmentManager
          onClose={() => setShowEnvironments(false)}
          onSuccess={toast.success}
          onError={toast.error}
        />
      )}

      {/* Save Request Modal */}
      {showSaveRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Save Request
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Request Name
                </label>
                <input
                  type="text"
                  value={requestName}
                  onChange={(e) => setRequestName(e.target.value)}
                  placeholder="My Request"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Collection
                </label>
                <select
                  value={selectedCollectionId}
                  onChange={(e) => setSelectedCollectionId(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select a collection</option>
                  {collections.map((col) => (
                    <option key={col._id} value={col._id}>
                      {col.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900 p-3 rounded">
                <p className="mb-1"><strong>URL:</strong> {url}</p>
                <p><strong>Method:</strong> {method}</p>
              </div>
            </div>

            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => handleSaveRequest()}
                className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setShowSaveRequest(false);
                  setRequestName('New Request');
                  setSelectedCollectionId('');
                }}
                className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmDialog && (
        <ConfirmDialog
          title={confirmDialog.title}
          message={confirmDialog.message}
          type={confirmDialog.type}
          confirmText="Delete"
          onConfirm={confirmDialog.onConfirm}
          onCancel={() => setConfirmDialog(null)}
        />
      )}

      {/* Share Modal */}
      {shareModalData && (
        <ShareModal
          title={`Share ${shareModalData.type === 'workspace' ? 'Workspace' : 'Collection'}`}
          itemName={shareModalData.name}
          onShare={async (email, permission) => {
            try {
              if (shareModalData.type === 'workspace') {
                await api.shareWorkspace(shareModalData.id, email, permission);
              } else {
                await api.shareCollection(shareModalData.id, email, permission);
              }
              toast.success(`${shareModalData.type === 'workspace' ? 'Workspace' : 'Collection'} shared successfully!`);
            } catch (err: any) {
              toast.error(`Failed to share: ${err.response?.data?.error || err.message}`);
              throw err;
            }
          }}
          onClose={() => setShareModalData(null)}
        />
      )}

      {/* API Analyzer */}
      {showAPIAnalyzer && (
        <APIAnalyzer
          onClose={() => setShowAPIAnalyzer(false)}
          initialUrl={url}
        />
      )}

      {/* Import/Export Modal */}
      {showImportExport && (
        <ImportExportModal
          onClose={() => setShowImportExport(false)}
          onSuccess={toast.success}
          onError={toast.error}
          collections={collections}
          environments={environments}
          workspaces={workspaces}
          activeWorkspace={activeWorkspace}
          onImportComplete={async () => {
            await loadCollections();
            await loadEnvironments();
          }}
        />
      )}

      {/* Command Palette */}
      {showCommandPalette && (
        <CommandPalette
          isOpen={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
          actions={commandActions}
        />
      )}

      {/* Import from cURL */}
      {showImportCurl && (
        <ImportCurlModal
          onClose={() => setShowImportCurl(false)}
          onImport={(parsedData) => {
            if (currentTab) {
              updateTab(currentTab.id, {
                method: parsedData.method,
                url: parsedData.url,
                headers: parsedData.headers.length > 0 ? parsedData.headers : [{ key: '', value: '', enabled: true }],
                params: parsedData.params.length > 0 ? parsedData.params : [{ key: '', value: '', enabled: true }],
                body: { type: 'json' as const, content: parsedData.body },
              } as any);
            } else {
              addTab({
                name: `${parsedData.method} Request`,
                method: parsedData.method,
                url: parsedData.url,
                headers: parsedData.headers.length > 0 ? parsedData.headers : [{ key: '', value: '', enabled: true }],
                params: parsedData.params.length > 0 ? parsedData.params : [{ key: '', value: '', enabled: true }],
                body: { type: 'json' as const, content: parsedData.body },
                auth: { type: 'none' as const, credentials: {} },
              } as any);
            }
            toast.success('Request imported from cURL successfully!');
          }}
        />
      )}

      {/* Code Generator */}
      {showCodeGenerator && currentTab && (
        <CodeGeneratorModal
          onClose={() => setShowCodeGenerator(false)}
          method={method}
          url={url}
          headers={headers}
          params={params}
          body={body}
          activeEnvironment={activeEnvironment}
          theme={theme}
        />
      )}

      {/* Global Search */}
      {showGlobalSearch && (
        <GlobalSearch
          isOpen={showGlobalSearch}
          onClose={() => setShowGlobalSearch(false)}
          collections={collections}
          requests={requests}
          onSelectRequest={(request) => loadSavedRequest(request, true)}
          onSelectCollection={(collectionId) => {
            toggleCollection(collectionId);
            setShowGlobalSearch(false);
          }}
        />
      )}

      {/* Audit Logs */}
      {showAuditLogs && (
        <AuditLogViewer
          onClose={() => setShowAuditLogs(false)}
        />
      )}
    </div>
  );
}
