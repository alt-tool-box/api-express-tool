import { useState } from 'react';
import { Play, X, AlertCircle, CheckCircle, Clock, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { useAppStore } from '../store/appStore';

interface RunnerProps {
  collectionId: string;
  onClose: () => void;
  onError?: (message: string) => void;
}

interface TestResult {
  _id: string;
  requestId: string;
  status: 'passed' | 'failed' | 'error';
  duration: number;
  assertions: { name: string; passed: boolean; error?: string }[];
  response: any;
  logs: string[];
}

export default function CollectionRunner({ collectionId, onClose, onError }: RunnerProps) {
  const { environments, activeEnvironment } = useAppStore();
  const [selectedEnvId, setSelectedEnvId] = useState(activeEnvironment?._id || '');
  const [iterations, setIterations] = useState(1);
  const [delay, setDelay] = useState(0);
  const [running, setRunning] = useState(false);
  const [executionId, setExecutionId] = useState<string | null>(null);
  const [results, setResults] = useState<TestResult[]>([]);
  const [execution, setExecution] = useState<any>(null);

  const handleRun = async () => {
    setRunning(true);
    setResults([]);
    
    try {
      const response = await api.runCollection(collectionId, {
        environmentId: selectedEnvId || undefined,
        iterations,
        delay,
      });

      setExecutionId(response.executionId);
      
      // Poll for results
      pollResults(response.executionId);
    } catch (error: any) {
      onError?.('Failed to run collection: ' + (error.response?.data?.error || error.message));
      setRunning(false);
    }
  };

  const pollResults = async (execId: string) => {
    const interval = setInterval(async () => {
      try {
        const exec = await api.getExecutionStatus(execId);
        setExecution(exec);

        if (exec.status === 'completed' || exec.status === 'failed') {
          clearInterval(interval);
          const testResults = await api.getTestResults(execId);
          setResults(testResults);
          setRunning(false);
        }
      } catch (error) {
        clearInterval(interval);
        setRunning(false);
      }
    }, 1000);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Run Collection
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-700 dark:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Configuration */}
        {!running && !executionId && (
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Environment
              </label>
              <select
                value={selectedEnvId}
                onChange={(e) => setSelectedEnvId(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">No Environment</option>
                {environments.map((env) => (
                  <option key={env._id} value={env._id}>
                    {env.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Iterations
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={iterations}
                  onChange={(e) => setIterations(parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Delay (ms)
                </label>
                <input
                  type="number"
                  min="0"
                  max="10000"
                  step="100"
                  value={delay}
                  onChange={(e) => setDelay(parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <button
              onClick={handleRun}
              className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-lg"
            >
              <Play className="w-5 h-5" />
              <span>Run Collection</span>
            </button>
          </div>
        )}

        {/* Progress */}
        {running && execution && (
          <div className="p-6">
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Progress: {execution.completedRequests} / {execution.totalRequests}
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {Math.round((execution.completedRequests / execution.totalRequests) * 100)}%
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${(execution.completedRequests / execution.totalRequests) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {execution.passedTests}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Passed</div>
              </div>
              <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                  {execution.failedTests}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Failed</div>
              </div>
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {execution.completedRequests}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Completed</div>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {!running && results.length > 0 && (
          <div className="flex-1 overflow-y-auto p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Test Results
            </h3>
            <div className="space-y-3">
              {results.map((result) => (
                <div
                  key={result._id}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      {result.status === 'passed' ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : result.status === 'failed' ? (
                        <XCircle className="w-5 h-5 text-red-600" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-orange-600" />
                      )}
                      <span className="font-medium text-gray-900 dark:text-white">
                        Request {result.requestId.slice(-6)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                      <Clock className="w-4 h-4" />
                      <span>{result.duration}ms</span>
                    </div>
                  </div>

                  {result.assertions.length > 0 && (
                    <div className="mt-3 space-y-1">
                      {result.assertions.map((assertion, idx) => (
                        <div
                          key={idx}
                          className={`text-sm flex items-center space-x-2 ${
                            assertion.passed
                              ? 'text-green-600 dark:text-green-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          <span>{assertion.passed ? '✓' : '✗'}</span>
                          <span>{assertion.name}</span>
                          {assertion.error && (
                            <span className="text-xs">({assertion.error})</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {result.logs.length > 0 && (
                    <details className="mt-3">
                      <summary className="text-sm text-gray-600 dark:text-gray-400 cursor-pointer">
                        Logs ({result.logs.length})
                      </summary>
                      <div className="mt-2 text-xs font-mono bg-gray-50 dark:bg-gray-900 p-2 rounded">
                        {result.logs.map((log, idx) => (
                          <div key={idx}>{log}</div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

