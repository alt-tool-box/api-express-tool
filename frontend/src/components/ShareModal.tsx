import { useState } from 'react';
import { X, Share2, Users } from 'lucide-react';

interface ShareModalProps {
  title: string;
  itemName: string;
  onShare: (email: string, permission: 'view' | 'edit' | 'manage') => Promise<void>;
  onClose: () => void;
}

export default function ShareModal({ title, itemName, onShare, onClose }: ShareModalProps) {
  const [email, setEmail] = useState('');
  const [permission, setPermission] = useState<'view' | 'edit' | 'manage'>('view');
  const [loading, setLoading] = useState(false);

  const handleShare = async () => {
    if (!email.trim()) return;

    setLoading(true);
    try {
      await onShare(email, permission);
      setEmail('');
      onClose();
    } catch (error) {
      // Error handled by parent
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg mx-4">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Share2 className="w-5 h-5 text-primary-500" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-700 dark:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <p className="text-sm text-blue-700 dark:text-blue-300">
              <strong>Sharing:</strong> {itemName}
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Permission Level
              </label>
              <select
                value={permission}
                onChange={(e) => setPermission(e.target.value as any)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="view">View Only - Can view but not edit</option>
                <option value="edit">Can Edit - Can view and modify</option>
                <option value="manage">Can Manage - Full access including sharing</option>
              </select>
            </div>

            <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg space-y-2">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                Permission Details:
              </h4>
              <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                <li>• <strong>View:</strong> Can see and execute requests</li>
                <li>• <strong>Edit:</strong> Can create and modify requests</li>
                <li>• <strong>Manage:</strong> Can share and delete</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex space-x-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg"
          >
            Cancel
          </button>
          <button
            onClick={handleShare}
            disabled={!email.trim() || loading}
            className="flex-1 px-4 py-2 bg-primary-500 hover:bg-primary-600 disabled:bg-gray-400 text-white rounded-lg flex items-center justify-center space-x-2"
          >
            <Users className="w-4 h-4" />
            <span>{loading ? 'Sharing...' : 'Share'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

