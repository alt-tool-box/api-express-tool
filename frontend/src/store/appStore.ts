import { create } from 'zustand';
import type {
  Collection,
  SavedRequest,
  Environment,
  ExecuteRequestResponse,
  HTTPMethod,
  Header,
  Param,
  RequestBody,
  Auth,
} from '../types/index';

interface RequestTab {
  id: string;
  name: string;
  method: HTTPMethod;
  url: string;
  headers: Header[];
  params: Param[];
  body: RequestBody;
  auth: Auth;
  response?: ExecuteRequestResponse;
  isLoading?: boolean;
  savedRequestId?: string;
  preRequestScript?: string;
  tests?: string;
}

interface AppState {
  // Collections
  collections: Collection[];
  sharedCollections: Collection[];
  currentCollection: Collection | null;
  setCollections: (owned: Collection[], shared: Collection[]) => void;
  setCurrentCollection: (collection: Collection | null) => void;
  addCollection: (collection: Collection) => void;
  updateCollection: (id: string, updates: Partial<Collection>) => void;
  removeCollection: (id: string) => void;

  // Requests
  requests: SavedRequest[];
  setRequests: (requests: SavedRequest[]) => void;
  addRequest: (request: SavedRequest) => void;
  updateRequest: (id: string, updates: Partial<SavedRequest>) => void;
  removeRequest: (id: string) => void;

  // Environments
  environments: Environment[];
  activeEnvironment: Environment | null;
  setEnvironments: (environments: Environment[]) => void;
  setActiveEnvironment: (environment: Environment | null) => void;
  addEnvironment: (environment: Environment) => void;
  updateEnvironment: (id: string, updates: Partial<Environment>) => void;
  removeEnvironment: (id: string) => void;

  // Tabs
  tabs: RequestTab[];
  activeTabId: string | null;
  addTab: (tab?: Partial<RequestTab>) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  updateTab: (id: string, updates: Partial<RequestTab>) => void;

  // Theme
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // Sidebar
  sidebarOpen: boolean;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  // Collections
  collections: [],
  sharedCollections: [],
  currentCollection: null,
  setCollections: (owned, shared) =>
    set({ collections: owned, sharedCollections: shared }),
  setCurrentCollection: (collection) => set({ currentCollection: collection }),
  addCollection: (collection) =>
    set((state) => ({ collections: [...state.collections, collection] })),
  updateCollection: (id, updates) =>
    set((state) => ({
      collections: state.collections.map((c) =>
        c._id === id ? { ...c, ...updates } : c
      ),
    })),
  removeCollection: (id) =>
    set((state) => ({
      collections: state.collections.filter((c) => c._id !== id),
    })),

  // Requests
  requests: [],
  setRequests: (requests) => set({ requests }),
  addRequest: (request) =>
    set((state) => ({ requests: [...state.requests, request] })),
  updateRequest: (id, updates) =>
    set((state) => ({
      requests: state.requests.map((r) =>
        r._id === id ? { ...r, ...updates } : r
      ),
    })),
  removeRequest: (id) =>
    set((state) => ({
      requests: state.requests.filter((r) => r._id !== id),
    })),

  // Environments
  environments: [],
  activeEnvironment: (() => {
    try {
      const saved = localStorage.getItem('api-express-active-environment');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  })(),
  setEnvironments: (environments) => set({ environments }),
  setActiveEnvironment: (environment) => {
    if (environment) {
      localStorage.setItem('api-express-active-environment', JSON.stringify(environment));
    } else {
      localStorage.removeItem('api-express-active-environment');
    }
    set({ activeEnvironment: environment });
  },
  addEnvironment: (environment) =>
    set((state) => ({ environments: [...state.environments, environment] })),
  updateEnvironment: (id, updates) =>
    set((state) => ({
      environments: state.environments.map((e) =>
        e._id === id ? { ...e, ...updates } : e
      ),
    })),
  removeEnvironment: (id) =>
    set((state) => ({
      environments: state.environments.filter((e) => e._id !== id),
    })),

  // Tabs - Load from localStorage on init
  tabs: (() => {
    try {
      const saved = localStorage.getItem('api-express-tabs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  })(),
  activeTabId: (() => {
    try {
      const saved = localStorage.getItem('api-express-active-tab');
      return saved || null;
    } catch {
      return null;
    }
  })(),
  addTab: (tab) => {
    const newTab: RequestTab = {
      id: `tab-${Date.now()}-${Math.random()}`,
      name: tab?.name || 'New Request',
      method: tab?.method || 'GET',
      url: tab?.url || '',
      headers: tab?.headers || [],
      params: tab?.params || [],
      body: tab?.body || { type: 'none', content: '' },
      auth: tab?.auth || { type: 'none', credentials: {} },
      savedRequestId: tab?.savedRequestId,
    };
    set((state) => {
      const newTabs = [...state.tabs, newTab];
      localStorage.setItem('api-express-tabs', JSON.stringify(newTabs));
      localStorage.setItem('api-express-active-tab', newTab.id);
      return {
        tabs: newTabs,
        activeTabId: newTab.id,
      };
    });
  },
  closeTab: (id) => {
    const state = get();
    const newTabs = state.tabs.filter((t) => t.id !== id);
    let newActiveTabId = state.activeTabId;

    if (state.activeTabId === id && newTabs.length > 0) {
      const closedIndex = state.tabs.findIndex((t) => t.id === id);
      newActiveTabId = newTabs[Math.max(0, closedIndex - 1)]?.id || newTabs[0]?.id;
    } else if (newTabs.length === 0) {
      newActiveTabId = null;
    }

    localStorage.setItem('api-express-tabs', JSON.stringify(newTabs));
    if (newActiveTabId) {
      localStorage.setItem('api-express-active-tab', newActiveTabId);
    } else {
      localStorage.removeItem('api-express-active-tab');
    }

    set({ tabs: newTabs, activeTabId: newActiveTabId });
  },
  setActiveTab: (id) => {
    localStorage.setItem('api-express-active-tab', id);
    set({ activeTabId: id });
  },
  updateTab: (id, updates) =>
    set((state) => {
      const newTabs = state.tabs.map((t) => (t.id === id ? { ...t, ...updates } : t));
      localStorage.setItem('api-express-tabs', JSON.stringify(newTabs));
      return { tabs: newTabs };
    }),

  // Theme
  theme: (localStorage.getItem('theme') as 'light' | 'dark') || 'light',
  toggleTheme: () => {
    const newTheme = get().theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    set({ theme: newTheme });
  },

  // Sidebar
  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}));

