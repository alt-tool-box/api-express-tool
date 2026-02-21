import { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useAppStore } from '../store/appStore';
import ScriptEditor from './ScriptEditor';

interface BodyEditorProps {
  value: string;
  onChange: (value: string) => void;
}

type BodyType = 'json' | 'text' | 'javascript' | 'xml' | 'html';

export default function BodyEditor({ value, onChange }: BodyEditorProps) {
  const { theme } = useAppStore();
  const [bodyType, setBodyType] = useState<BodyType>('json');
  const [useEditor, setUseEditor] = useState(true);
  const [jsonError, setJsonError] = useState('');

  const formatJSON = () => {
    try {
      const parsed = JSON.parse(value);
      onChange(JSON.stringify(parsed, null, 2));
      setJsonError('');
    } catch (e: any) {
      setJsonError('Invalid JSON: ' + e.message);
      setTimeout(() => setJsonError(''), 3000);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex space-x-2">
          {(['json', 'text', 'javascript', 'xml', 'html'] as BodyType[]).map((type) => (
            <button
              key={type}
              onClick={() => setBodyType(type)}
              className={`px-3 py-1 text-xs font-medium rounded uppercase ${
                bodyType === type
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
        
        <div className="flex space-x-2">
          {bodyType === 'json' && (
            <button
              onClick={formatJSON}
              className="px-3 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              Beautify
            </button>
          )}
          <button
            onClick={() => setUseEditor(!useEditor)}
            className="px-3 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
          >
            {useEditor ? 'Use Textarea' : 'Use Editor'}
          </button>
        </div>
      </div>

      {useEditor ? (
        <ScriptEditor
          value={value}
          onChange={onChange}
          language={bodyType === 'json' ? 'json' : bodyType === 'javascript' ? 'javascript' : bodyType}
          height="350px"
          placeholder={`// Enter ${bodyType.toUpperCase()} body here...`}
        />
      ) : (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Enter ${bodyType.toUpperCase()} body`}
          rows={14}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm font-mono"
        />
      )}

      {jsonError ? (
        <p className="mt-2 text-xs text-red-600 dark:text-red-400">
          {jsonError}
        </p>
      ) : (
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          {bodyType === 'json'
            ? 'Enter JSON body for POST, PUT, PATCH requests. Click "Beautify" to format.'
            : `Enter ${bodyType.toUpperCase()} content for the request body.`}
        </p>
      )}
    </div>
  );
}

