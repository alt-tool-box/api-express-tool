import { useState } from 'react';
import { X, Shield, CheckCircle, Search, Info, Loader2, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';
import type { 
  FirewallAnalysis, 
  APIValidation, 
  ParameterDiscovery, 
  APIMetadata 
} from '../types';

interface APIAnalyzerProps {
  onClose: () => void;
  initialUrl?: string;
}

type AnalysisTab = 'firewall' | 'validation' | 'parameters' | 'metadata';

export default function APIAnalyzer({ onClose, initialUrl = '' }: APIAnalyzerProps) {
  const [activeTab, setActiveTab] = useState<AnalysisTab>('firewall');
  const [url, setUrl] = useState(initialUrl);
  const [loading, setLoading] = useState(false);
  
  // Results state
  const [firewallResults, setFirewallResults] = useState<FirewallAnalysis | null>(null);
  const [validationResults, setValidationResults] = useState<APIValidation | null>(null);
  const [parameterResults, setParameterResults] = useState<ParameterDiscovery | null>(null);
  const [metadataResults, setMetadataResults] = useState<APIMetadata | null>(null);

  const handleAnalyze = async () => {
    if (!url.trim()) return;
    
    setLoading(true);
    try {
      switch (activeTab) {
        case 'firewall':
          const fw = await api.analyzeFirewall(url);
          setFirewallResults(fw);
          break;
        case 'validation':
          const val = await api.validateAPI(url);
          setValidationResults(val);
          break;
        case 'parameters':
          const params = await api.discoverParameters(url);
          setParameterResults(params);
          break;
        case 'metadata':
          const meta = await api.extractMetadata(url);
          setMetadataResults(meta);
          break;
      }
    } catch (err: any) {
      console.error('Analysis error:', err);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'firewall' as AnalysisTab, label: 'Firewall Detection', icon: Shield },
    { id: 'validation' as AnalysisTab, label: 'API Validation', icon: CheckCircle },
    { id: 'parameters' as AnalysisTab, label: 'Parameter Discovery', icon: Search },
    { id: 'metadata' as AnalysisTab, label: 'Metadata Extraction', icon: Info },
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              API Analysis Tools
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Analyze APIs for security, performance, and compatibility
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-700 dark:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* URL Input */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            API URL to Analyze
          </label>
          <div className="flex space-x-2">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAnalyze()}
              placeholder="https://api.example.com/endpoint"
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
            <button
              onClick={handleAnalyze}
              disabled={!url.trim() || loading}
              className="px-6 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-gray-400 text-white rounded-lg flex items-center space-x-2 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <span>Analyze</span>
              )}
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700 px-6">
          <div className="flex space-x-4 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-4 py-3 border-b-2 font-medium transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-primary-500 text-primary-500'
                      : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Area */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'firewall' && (
            <FirewallResults results={firewallResults} loading={loading} />
          )}
          {activeTab === 'validation' && (
            <ValidationResults results={validationResults} loading={loading} />
          )}
          {activeTab === 'parameters' && (
            <ParameterResults results={parameterResults} loading={loading} />
          )}
          {activeTab === 'metadata' && (
            <MetadataResults results={metadataResults} loading={loading} />
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              💡 Tip: These tools help identify security issues, performance bottlenecks, and API capabilities
            </p>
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

// Firewall Detection Results
function FirewallResults({ results, loading }: { results: FirewallAnalysis | null; loading: boolean }) {
  if (loading) return <LoadingState />;
  if (!results) return <EmptyState message="Enter a URL and click Analyze to detect firewalls and security measures" />;

  return (
    <div className="space-y-6">
      {/* Status Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatusCard
          label="Blocked"
          value={results.isBlocked ? 'Yes' : 'No'}
          status={results.isBlocked ? 'error' : 'success'}
        />
        <StatusCard
          label="Rate Limited"
          value={results.rateLimited ? 'Yes' : 'No'}
          status={results.rateLimited ? 'warning' : 'success'}
        />
        <StatusCard
          label="CORS Issues"
          value={results.corsIssues ? 'Yes' : 'No'}
          status={results.corsIssues ? 'warning' : 'success'}
        />
        <StatusCard
          label="SSL Enabled"
          value={results.sslEnabled ? 'Yes' : 'No'}
          status={results.sslEnabled ? 'success' : 'warning'}
        />
      </div>

      {/* Detected Firewalls */}
      {results.detectedFirewalls && results.detectedFirewalls.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
            Detected Firewalls/WAF
          </h3>
          <div className="flex flex-wrap gap-2">
            {results.detectedFirewalls.map((fw, idx) => (
              <span
                key={idx}
                className="px-3 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-full text-sm"
              >
                {fw}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {results.recommendations && results.recommendations.length > 0 && (
        <RecommendationsList recommendations={results.recommendations} />
      )}

      {/* Error */}
      {results.error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-700 dark:text-red-300">{results.error}</p>
        </div>
      )}
    </div>
  );
}

// API Validation Results
function ValidationResults({ results, loading }: { results: APIValidation | null; loading: boolean }) {
  if (loading) return <LoadingState />;
  if (!results) return <EmptyState message="Enter a URL and click Analyze to validate the API endpoint" />;

  return (
    <div className="space-y-6">
      {/* Status Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatusCard
          label="Accessible"
          value={results.isAccessible ? 'Yes' : 'No'}
          status={results.isAccessible ? 'success' : 'error'}
        />
        <StatusCard
          label="Status Code"
          value={results.statusCode?.toString() || 'N/A'}
          status={results.statusCode && results.statusCode >= 200 && results.statusCode < 300 ? 'success' : 'error'}
        />
        <StatusCard
          label="Response Time"
          value={`${results.responseTime}ms`}
          status={results.responseTime < 500 ? 'success' : results.responseTime < 1000 ? 'warning' : 'error'}
        />
        <StatusCard
          label="Valid JSON"
          value={results.hasValidJSON ? 'Yes' : 'No'}
          status={results.hasValidJSON ? 'success' : 'info'}
        />
      </div>

      {/* Content Type */}
      {results.contentType && (
        <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Content Type</h3>
          <code className="text-sm text-gray-700 dark:text-gray-300">{results.contentType}</code>
        </div>
      )}

      {/* Recommendations */}
      {results.recommendations && results.recommendations.length > 0 && (
        <RecommendationsList recommendations={results.recommendations} />
      )}

      {/* Error */}
      {results.error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-700 dark:text-red-300">{results.error}</p>
        </div>
      )}
    </div>
  );
}

// Parameter Discovery Results
function ParameterResults({ results, loading }: { results: ParameterDiscovery | null; loading: boolean }) {
  if (loading) return <LoadingState />;
  if (!results) return <EmptyState message="Enter a URL and click Analyze to discover supported HTTP methods, security headers, and get parameter suggestions" />;

  return (
    <div className="space-y-6">
      {/* Summary of discoveries */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
          🔍 Discovery Summary
        </h3>
        <div className="text-sm text-blue-800 dark:text-blue-300 space-y-1">
          <p>• Found {results.supportedMethods?.length || 0} supported HTTP methods</p>
          <p>• Detected {Object.keys(results.securityHeaders || {}).length} security headers</p>
          <p>• {results.allowedMethods?.length ? `OPTIONS header lists ${results.allowedMethods.length} allowed methods` : 'OPTIONS method not available'}</p>
        </div>
      </div>

      {/* Supported Methods */}
      {results.supportedMethods && results.supportedMethods.length > 0 && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
          <h3 className="font-semibold text-green-900 dark:text-green-300 mb-3">
            ✅ Discovered HTTP Methods
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {results.supportedMethods.map((method, idx) => (
              <div
                key={idx}
                className="px-3 py-2 bg-green-100 dark:bg-green-900/40 rounded-lg text-center"
              >
                <div className="font-semibold text-green-700 dark:text-green-300">{method.method}</div>
                <div className="text-xs text-green-600 dark:text-green-400">Status: {method.statusCode}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Allowed Methods from OPTIONS */}
      {results.allowedMethods && results.allowedMethods.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">
            ✅ Allowed Methods (from OPTIONS Header)
          </h3>
          <div className="flex flex-wrap gap-2">
            {results.allowedMethods.map((method, idx) => (
              <span
                key={idx}
                className="px-3 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-full text-sm font-mono"
              >
                {method}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Security Headers - move before suggestions */}
      {results.securityHeaders && Object.keys(results.securityHeaders).length > 0 && (
        <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
          <h3 className="font-semibold text-purple-900 dark:text-purple-300 mb-3">
            ✅ Security Headers Detected
          </h3>
          <div className="space-y-2">
            {Object.entries(results.securityHeaders).map(([key, value]) => (
              <div key={key} className="flex flex-col space-y-1 text-sm">
                <code className="font-semibold text-purple-700 dark:text-purple-300">{key}</code>
                <span className="text-gray-600 dark:text-gray-400 pl-4">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Suggested Parameters - moved to bottom */}
      {results.commonParameters && results.commonParameters.length > 0 && (
        <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  Suggested Parameters to Try
                </h3>
                <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs rounded-full">
                  Suggestions
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                💡 These are commonly used API parameters you might want to test (not discovered from this endpoint)
              </p>
            </div>
          </div>
          <div className="space-y-2">
            {results.commonParameters.map((param, idx) => (
              <div key={idx} className="flex items-start space-x-3 text-sm">
                <code className="px-2 py-1 bg-gray-200 dark:bg-gray-800 rounded text-gray-900 dark:text-white font-mono">
                  {param.name}
                </code>
                <span className="text-gray-600 dark:text-gray-400">{param.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {results.recommendations && results.recommendations.length > 0 && (
        <RecommendationsList recommendations={results.recommendations} />
      )}
    </div>
  );
}

// Metadata Extraction Results
function MetadataResults({ results, loading }: { results: APIMetadata | null; loading: boolean }) {
  if (loading) return <LoadingState />;
  if (!results) return <EmptyState message="Enter a URL and click Analyze to extract API metadata and technology information" />;

  return (
    <div className="space-y-6">
      {/* Basic Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {results.server && (
          <InfoCard label="Server" value={results.server} />
        )}
        {results.poweredBy && (
          <InfoCard label="Powered By" value={results.poweredBy} />
        )}
        {results.apiVersion && (
          <InfoCard label="API Version" value={results.apiVersion} />
        )}
      </div>

      {/* Technologies */}
      {results.technologies && results.technologies.length > 0 && (
        <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg p-4">
          <h3 className="font-semibold text-indigo-900 dark:text-indigo-300 mb-2">
            Detected Technologies
          </h3>
          <div className="flex flex-wrap gap-2">
            {results.technologies.map((tech, idx) => (
              <span
                key={idx}
                className="px-3 py-1 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded-full text-sm"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Rate Limiting */}
      {results.rateLimiting && Object.keys(results.rateLimiting).length > 0 && (
        <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4">
          <h3 className="font-semibold text-orange-900 dark:text-orange-300 mb-3">
            Rate Limit Information
          </h3>
          <div className="space-y-2">
            {Object.entries(results.rateLimiting).map(([key, value]) => (
              <div key={key} className="flex justify-between text-sm">
                <code className="text-orange-700 dark:text-orange-300">{key}</code>
                <span className="text-gray-600 dark:text-gray-400">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Content Type */}
      {results.contentType && (
        <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Content Type</h3>
          <code className="text-sm text-gray-700 dark:text-gray-300">{results.contentType}</code>
        </div>
      )}

      {/* All Response Headers */}
      {results.responseHeaders && Object.keys(results.responseHeaders).length > 0 && (
        <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
            All Response Headers
          </h3>
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {Object.entries(results.responseHeaders).map(([key, value]) => (
              <div key={key} className="flex flex-col space-y-1 text-xs">
                <code className="font-semibold text-gray-700 dark:text-gray-300">{key}</code>
                <span className="text-gray-600 dark:text-gray-400 pl-4 break-all">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {results.recommendations && results.recommendations.length > 0 && (
        <RecommendationsList recommendations={results.recommendations} />
      )}

      {/* Error */}
      {results.error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-700 dark:text-red-300">{results.error}</p>
        </div>
      )}
    </div>
  );
}

// Helper Components
function StatusCard({ label, value, status }: { label: string; value: string; status: 'success' | 'error' | 'warning' | 'info' }) {
  const colors = {
    success: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300',
    error: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300',
    warning: 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-300',
    info: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300',
  };

  return (
    <div className={`border rounded-lg p-4 ${colors[status]}`}>
      <div className="text-xs font-medium opacity-75 mb-1">{label}</div>
      <div className="text-lg font-bold">{value}</div>
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
      <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</div>
      <div className="text-sm font-semibold text-gray-900 dark:text-white">{value}</div>
    </div>
  );
}

function RecommendationsList({ recommendations }: { recommendations: string[] }) {
  return (
    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
      <div className="flex items-center space-x-2 mb-3">
        <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
        <h3 className="font-semibold text-yellow-900 dark:text-yellow-300">
          Recommendations
        </h3>
      </div>
      <ul className="space-y-2">
        {recommendations.map((rec, idx) => (
          <li key={idx} className="text-sm text-yellow-800 dark:text-yellow-300 flex items-start space-x-2">
            <span className="mt-0.5">•</span>
            <span>{rec}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 space-y-4">
      <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
      <p className="text-gray-500 dark:text-gray-400">Analyzing API...</p>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 space-y-4">
      <div className="text-6xl">🔍</div>
      <p className="text-gray-500 dark:text-gray-400 text-center max-w-md">{message}</p>
    </div>
  );
}

