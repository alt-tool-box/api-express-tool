import Editor from '@monaco-editor/react';
import { useAppStore } from '../store/appStore';

interface ScriptEditorProps {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  height?: string;
  placeholder?: string;
}

export default function ScriptEditor({
  value,
  onChange,
  language = 'javascript',
  height = '300px',
  placeholder = '// Write your script here...',
}: ScriptEditorProps) {
  const { theme } = useAppStore();

  const handleEditorChange = (value: string | undefined) => {
    onChange(value || '');
  };

  return (
    <div className="border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
      <Editor
        height={height}
        language={language}
        theme={theme === 'dark' ? 'vs-dark' : 'light'}
        value={value || placeholder}
        onChange={handleEditorChange}
        options={{
          minimap: { enabled: false },
          fontSize: 13,
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: 'on',
        }}
      />
    </div>
  );
}

