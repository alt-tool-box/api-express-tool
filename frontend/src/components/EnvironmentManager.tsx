import { useState } from 'react';
import { X, Plus, Trash2, Save, Eye, EyeOff } from 'lucide-react';
import { api } from '../services/api';
import { useAppStore } from '../store/appStore';
import ConfirmDialog from './ConfirmDialog';
import type { Environment, Variable } from '../types/index';

interface EnvironmentManagerProps {
  onClose: () => void;
  onSuccess?: (message: string) => void;
  onError?: (message: string) => void;
}

export default function EnvironmentManager({ onClose, onSuccess, onError }: EnvironmentManagerProps) {
  const { environments, setEnvironments, activeEnvironment, setActiveEnvironment } = useAppStore();
  const [selectedEnv, setSelectedEnv] = useState<Environment | null>(activeEnvironment);
  const [showCreateNew, setShowCreateNew] = useState(false);
  const [newEnvName, setNewEnvName] = useState('');
  const [variables, setVariables] = useState<Variable[]>(
    selectedEnv?.variables || [{ key: '', value: '', enabled: true, type: 'default' }]
  );
  const [showConfirm, setShowConfirm] = useState(false);
  const [envToDelete, setEnvToDelete] = useState<Environment | null>(null);

  const handleSelectEnvironment = (env: Environment) => {
    setSelectedEnv(env);
    setVariables(env.variables);
    setShowCreateNew(false);
  };

  const handleCreateNew = () => {
    setShowCreateNew(true);
    setSelectedEnv(null);
    setNewEnvName('');
    setVariables([{ key: '', value: '', enabled: true, type: 'default' }]);
  };

  const handleSave = async () => {
    try {
      if (showCreateNew) {
        // Create new environment
        if (!newEnvName.trim()) {
          onError?.('Environment name is required');
          return;
        }
        const newEnv = await api.createEnvironment(newEnvName, variables);
        const updated = await api.getEnvironments();
        setEnvironments(updated);
        setSelectedEnv(newEnv);
        setShowCreateNew(false);
        onSuccess?.('Environment created successfully!');
      } else if (selectedEnv) {
        // Update existing environment
        await api.updateEnvironment(selectedEnv._id, { variables });
        const updated = await api.getEnvironments();
        setEnvironments(updated);
        const updatedEnv = updated.find(e => e._id === selectedEnv._id);
        if (updatedEnv) setSelectedEnv(updatedEnv);
        onSuccess?.('Environment updated successfully!');
      }
    } catch (error: any) {
      onError?.('Failed to save environment: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDelete = () => {
    if (!selectedEnv) return;
    setEnvToDelete(selectedEnv);
    setShowConfirm(true);
  };

  const confirmDelete = async () => {
    if (!envToDelete) return;

    try {
      await api.deleteEnvironment(envToDelete._id);
      const updated = await api.getEnvironments();
      setEnvironments(updated);
      if (activeEnvironment?._id === envToDelete._id) {
        setActiveEnvironment(null);
      }
      setSelectedEnv(null);
      setVariables([{ key: '', value: '', enabled: true, type: 'default' }]);
      onSuccess?.('Environment deleted successfully!');
      setShowConfirm(false);
      setEnvToDelete(null);
    } catch (error: any) {
      onError?.('Failed to delete environment: ' + (error.response?.data?.error || error.message));
      setShowConfirm(false);
      setEnvToDelete(null);
    }
  };

  const handleSetActive = () => {
    setActiveEnvironment(selectedEnv);
  };

  const addVariable = () => {
    setVariables([...variables, { key: '', value: '', enabled: true, type: 'default' }]);
  };

  const updateVariable = (index: number, field: keyof Variable, value: any) => {
    const newVars = [...variables];
    newVars[index] = { ...newVars[index], [field]: value };
    setVariables(newVars);
  };

  const removeVariable = (index: number) => {
    setVariables(variables.filter((_, i) => i !== index));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] flex">
        {/* Left Sidebar - Environment List */}
        <div className="w-64 border-r border-gray-200 dark:border-gray-700 flex flex-col">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Environments</h3>
            <button
              onClick={handleCreateNew}
              className="w-full flex items-center justify-center space-x-2 px-3 py-2 bg-primary-500 hover:bg-primary-600 text-white text-sm rounded-lg"
            >
              <Plus className="w-4 h-4" />
              <span>New Environment</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {environments.map((env) => (
              <button
                key={env._id}
                onClick={() => handleSelectEnvironment(env)}
                className={`w-full text-left px-3 py-2 rounded-lg mb-1 ${
                  selectedEnv?._id === env._id
                    ? 'bg-primary-500 text-white'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm">{env.name}</span>
                  {activeEnvironment?._id === env._id && (
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  )}
                </div>
              </button>
            ))}
            
            {environments.length === 0 && (
              <div className="text-center py-8 text-sm text-gray-500 dark:text-gray-400">
                No environments yet
              </div>
            )}
          </div>
        </div>

        {/* Right Panel - Environment Editor */}
        <div className="flex-1 flex flex-col">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {showCreateNew ? (
                <input
                  type="text"
                  value={newEnvName}
                  onChange={(e) => setNewEnvName(e.target.value)}
                  placeholder="Environment name"
                  className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  autoFocus
                />
              ) : (
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {selectedEnv?.name || 'Select an environment'}
                </h2>
              )}
            </div>

            <div className="flex items-center space-x-2">
              {selectedEnv && !showCreateNew && (
                <>
                  <button
                    onClick={handleSetActive}
                    className="px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white text-sm rounded-lg"
                  >
                    Set Active
                  </button>
                  <button
                    onClick={handleDelete}
                    className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </>
              )}
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-700 dark:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {(selectedEnv || showCreateNew) && (
            <div className="flex-1 overflow-y-auto p-6">
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                  Variables
                </h3>
                <div className="space-y-2">
                  {variables.map((variable, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={variable.enabled}
                        onChange={(e) => updateVariable(index, 'enabled', e.target.checked)}
                        className="mt-2"
                      />
                      <input
                        type="text"
                        value={variable.key}
                        onChange={(e) => updateVariable(index, 'key', e.target.value)}
                        placeholder="Variable name"
                        className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                      />
                      <div className="flex-1 relative">
                        <input
                          type={variable.type === 'secret' ? 'password' : 'text'}
                          value={variable.value}
                          onChange={(e) => updateVariable(index, 'value', e.target.value)}
                          placeholder="Value"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                        />
                      </div>
                      <button
                        onClick={() => updateVariable(index, 'type', variable.type === 'secret' ? 'default' : 'secret')}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                        title={variable.type === 'secret' ? 'Show value' : 'Hide value (secret)'}
                      >
                        {variable.type === 'secret' ? (
                          <EyeOff className="w-4 h-4 text-gray-500" />
                        ) : (
                          <Eye className="w-4 h-4 text-gray-500" />
                        )}
                      </button>
                      <button
                        onClick={() => removeVariable(index)}
                        className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={addVariable}
                  className="mt-3 text-sm text-primary-500 hover:text-primary-600"
                >
                  + Add Variable
                </button>
              </div>

              <div className="flex space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={handleSave}
                  className="flex items-center space-x-2 px-6 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg"
                >
                  <Save className="w-4 h-4" />
                  <span>Save</span>
                </button>
                <button
                  onClick={onClose}
                  className="px-6 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          {!selectedEnv && !showCreateNew && (
            <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <div className="text-4xl mb-2">🌍</div>
                <p>Select or create an environment</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirm Delete Dialog */}
      {showConfirm && envToDelete && (
        <ConfirmDialog
          title="Delete Environment"
          message={`Are you sure you want to delete "${envToDelete.name}"? This will remove all variables. This action cannot be undone.`}
          type="danger"
          confirmText="Delete"
          onConfirm={confirmDelete}
          onCancel={() => {
            setShowConfirm(false);
            setEnvToDelete(null);
          }}
        />
      )}
    </div>
  );
}

