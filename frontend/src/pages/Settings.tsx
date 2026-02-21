import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Check } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { useToast } from '../hooks/useToast';

type SettingsSection = 'general' | 'themes' | 'shortcuts' | 'proxy' | 'certificates' | 'about';

export default function Settings() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAppStore();
  const toast = useToast();
  const [activeSection, setActiveSection] = useState<SettingsSection>('general');
  
  // Settings state
  const [requestTimeout, setRequestTimeout] = useState(
    localStorage.getItem('request-timeout') || '30000'
  );
  const [maxResponseSize, setMaxResponseSize] = useState(
    localStorage.getItem('max-response-size') || '50'
  );
  const [sslVerification, setSslVerification] = useState(
    localStorage.getItem('ssl-verification') !== 'false'
  );
  const [followRedirects, setFollowRedirects] = useState(
    localStorage.getItem('follow-redirects') !== 'false'
  );
  const [proxyEnabled, setProxyEnabled] = useState(
    localStorage.getItem('proxy-enabled') === 'true'
  );
  const [proxyHost, setProxyHost] = useState(
    localStorage.getItem('proxy-host') || ''
  );
  const [proxyPort, setProxyPort] = useState(
    localStorage.getItem('proxy-port') || '8080'
  );
  const [proxyAuth, setProxyAuth] = useState(false);
  const [proxyUsername, setProxyUsername] = useState('');
  const [proxyPassword, setProxyPassword] = useState('');
  const [showAddCertificate, setShowAddCertificate] = useState(false);
  const [certificates, setCertificates] = useState<Record<string, string>[]>([]);

  const handleSave = () => {
    localStorage.setItem('request-timeout', requestTimeout);
    localStorage.setItem('max-response-size', maxResponseSize);
    localStorage.setItem('ssl-verification', String(sslVerification));
    localStorage.setItem('follow-redirects', String(followRedirects));
    localStorage.setItem('proxy-enabled', String(proxyEnabled));
    localStorage.setItem('proxy-host', proxyHost);
    localStorage.setItem('proxy-port', proxyPort);
    
    toast.success('Settings saved successfully! Some changes may require a page refresh.');
  };

  const sections = [
    { id: 'general', label: 'General', icon: '⚙️' },
    { id: 'themes', label: 'Themes', icon: '🎨' },
    { id: 'shortcuts', label: 'Shortcuts', icon: '⌨️' },
    { id: 'proxy', label: 'Proxy', icon: '🌐' },
    { id: 'certificates', label: 'Certificates', icon: '🔒' },
    { id: 'about', label: 'About', icon: 'ℹ️' },
  ];

  return (
    <div className="h-screen flex bg-gray-50 dark:bg-gray-900">
      {/* Toast Container */}
      <toast.ToastContainer />
      {/* Sidebar */}
      <div className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Settings</h2>
          <button
            onClick={() => navigate('/')}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-2">
          {sections.map((section) => (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id as SettingsSection)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left ${
                activeSection === section.id
                  ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <span className="text-xl">{section.icon}</span>
              <span className="font-medium">{section.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto p-8">
          {/* General Settings */}
          {activeSection === 'general' && (
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">General</h1>
              
              <div className="space-y-6">
                {/* Request Timeout */}
                <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Request Timeout
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Set how long a request should wait for a response before timing out (in milliseconds)
                  </p>
                  <div className="flex items-center space-x-3">
                    <input
                      type="number"
                      value={requestTimeout}
                      onChange={(e) => setRequestTimeout(e.target.value)}
                      className="w-32 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-400">ms</span>
                  </div>
                </div>

                {/* Max Response Size */}
                <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Max Response Size
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Maximum size of response to download (0 = unlimited)
                  </p>
                  <div className="flex items-center space-x-3">
                    <input
                      type="number"
                      value={maxResponseSize}
                      onChange={(e) => setMaxResponseSize(e.target.value)}
                      className="w-32 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-400">MB</span>
                  </div>
                </div>

                {/* SSL Certificate Verification */}
                <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        SSL Certificate Verification
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Verify SSL certificates when making HTTPS requests
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sslVerification}
                        onChange={(e) => setSslVerification(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                </div>

                {/* Follow Redirects */}
                <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        Follow Redirects
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Automatically follow HTTP redirects (3xx status codes)
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={followRedirects}
                        onChange={(e) => setFollowRedirects(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Themes */}
          {activeSection === 'themes' && (
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Themes</h1>
              
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Color Theme
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => theme === 'dark' && toggleTheme()}
                    className={`p-6 rounded-lg border-2 transition-all ${
                      theme === 'light'
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-300 dark:border-gray-700 hover:border-gray-400'
                    }`}
                  >
                    <div className="text-4xl mb-2">☀️</div>
                    <div className="font-semibold text-gray-900 dark:text-white">Light</div>
                    {theme === 'light' && (
                      <div className="mt-2 text-primary-600 dark:text-primary-400">
                        <Check className="w-5 h-5 mx-auto" />
                      </div>
                    )}
                  </button>

                  <button
                    onClick={() => theme === 'light' && toggleTheme()}
                    className={`p-6 rounded-lg border-2 transition-all ${
                      theme === 'dark'
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-300 dark:border-gray-700 hover:border-gray-400'
                    }`}
                  >
                    <div className="text-4xl mb-2">🌙</div>
                    <div className="font-semibold text-gray-900 dark:text-white">Dark</div>
                    {theme === 'dark' && (
                      <div className="mt-2 text-primary-600 dark:text-primary-400">
                        <Check className="w-5 h-5 mx-auto" />
                      </div>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Shortcuts */}
          {activeSection === 'shortcuts' && (
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Keyboard Shortcuts</h1>
              
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                <div className="space-y-4">
                  {[
                    { action: 'Send Request', shortcut: 'Ctrl/Cmd + Enter' },
                    { action: 'New Request Tab', shortcut: 'Ctrl/Cmd + T' },
                    { action: 'Close Tab', shortcut: 'Ctrl/Cmd + W' },
                    { action: 'Switch Tabs', shortcut: 'Ctrl/Cmd + 1-9' },
                    { action: 'Toggle Sidebar', shortcut: 'Ctrl/Cmd + B' },
                    { action: 'Search Collections', shortcut: 'Ctrl/Cmd + F' },
                    { action: 'Settings', shortcut: 'Ctrl/Cmd + ,' },
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700 last:border-0">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {item.action}
                      </span>
                      <span className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs font-mono rounded">
                        {item.shortcut}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Proxy */}
          {activeSection === 'proxy' && (
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Proxy</h1>
              
              <div className="space-y-6">
                {/* Enable Proxy */}
                <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        Enable Proxy
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Route all requests through a proxy server
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={proxyEnabled}
                        onChange={(e) => setProxyEnabled(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                    </label>
                  </div>

                  {proxyEnabled && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-2">
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Proxy Host
                          </label>
                          <input
                            type="text"
                            value={proxyHost}
                            onChange={(e) => setProxyHost(e.target.value)}
                            placeholder="proxy.example.com"
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Port
                          </label>
                          <input
                            type="number"
                            value={proxyPort}
                            onChange={(e) => setProxyPort(e.target.value)}
                            placeholder="8080"
                            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                          />
                        </div>
                      </div>

                      {/* Proxy Authentication */}
                      <div>
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={proxyAuth}
                            onChange={(e) => setProxyAuth(e.target.checked)}
                            className="rounded"
                          />
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Proxy requires authentication
                          </span>
                        </label>
                      </div>

                      {proxyAuth && (
                        <div className="grid grid-cols-2 gap-4 pl-6">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Username
                            </label>
                            <input
                              type="text"
                              value={proxyUsername}
                              onChange={(e) => setProxyUsername(e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Password
                            </label>
                            <input
                              type="password"
                              value={proxyPassword}
                              onChange={(e) => setProxyPassword(e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Certificates */}
          {activeSection === 'certificates' && (
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Certificates</h1>
              
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Client Certificates
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Add client certificates for secure API authentication
                </p>
                
                {certificates.length > 0 ? (
                  <div className="space-y-2 mb-4">
                    {certificates.map((cert, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {cert.name}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {cert.host}
                          </div>
                        </div>
                        <button
                          onClick={() => setCertificates(certificates.filter((_, i) => i !== idx))}
                          className="text-red-500 hover:text-red-600"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-gray-400 italic mb-4">
                    No certificates added yet
                  </p>
                )}
                
                <button
                  onClick={() => setShowAddCertificate(true)}
                  className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg"
                >
                  Add Certificate
                </button>
              </div>
            </div>
          )}

          {/* About */}
          {activeSection === 'about' && (
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">About</h1>
              
              <div className="bg-white dark:bg-gray-800 rounded-lg p-8 border border-gray-200 dark:border-gray-700 text-center">
                <div className="text-6xl mb-4">⚡</div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  API Express
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Version 2.0.0
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 max-w-md mx-auto mb-6">
                  A modern API testing tool with advanced analysis capabilities. Built with React 19, Node.js 25, and MongoDB.
                </p>
                <div className="flex items-center justify-center space-x-4 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Made with ❤️ for developers</span>
                </div>
              </div>
            </div>
          )}

          {/* Save Button */}
          <div className="mt-8 flex justify-end">
            <button
              onClick={handleSave}
              className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-lg"
            >
              Save Settings
            </button>
          </div>
        </div>
      </div>

      {/* Add Certificate Modal */}
      {showAddCertificate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Add Client Certificate
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Certificate Name
                </label>
                <input
                  type="text"
                  placeholder="My Certificate"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Host
                </label>
                <input
                  type="text"
                  placeholder="api.example.com"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Certificate File (.crt, .pem)
                </label>
                <input
                  type="file"
                  accept=".crt,.pem"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Key File (.key)
                </label>
                <input
                  type="file"
                  accept=".key"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                />
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/20 p-3 rounded">
                💡 Client certificates are used for mTLS (mutual TLS) authentication
              </p>
            </div>

            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => {
                  toast.info('Certificate management coming soon!');
                  setShowAddCertificate(false);
                }}
                className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg"
              >
                Add
              </button>
              <button
                onClick={() => setShowAddCertificate(false)}
                className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

