import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/appStore';

interface VariableInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export default function VariableInput({
  value,
  onChange,
  placeholder = 'Enter URL',
  className = '',
}: VariableInputProps) {
  const { activeEnvironment, theme } = useAppStore();
  const [isFocused, setIsFocused] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [cursorPosition, setCursorPosition] = useState(0);
  const [filteredVariables, setFilteredVariables] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Get available variables from active environment
  const availableVariables = new Set(
    activeEnvironment?.variables
      .filter((v) => v.enabled)
      .map((v) => v.key) || []
  );

  const availableVariablesList = Array.from(availableVariables);

  // Check if cursor is inside {{ and show suggestions
  useEffect(() => {
    if (!isFocused) {
      setShowSuggestions(false);
      return;
    }

    const position = cursorPosition;
    const textBeforeCursor = value.substring(0, position);
    const textAfterCursor = value.substring(position);

    // Check if we're typing inside {{
    const lastOpenBraces = textBeforeCursor.lastIndexOf('{{');
    const lastCloseBraces = textBeforeCursor.lastIndexOf('}}');

    if (lastOpenBraces > lastCloseBraces && lastOpenBraces !== -1) {
      // We're inside {{ }}
      const searchText = textBeforeCursor.substring(lastOpenBraces + 2);
      const filtered = availableVariablesList.filter((v) =>
        v.toLowerCase().includes(searchText.toLowerCase())
      );
      setFilteredVariables(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setShowSuggestions(false);
    }
  }, [value, cursorPosition, isFocused, availableVariablesList]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showSuggestions && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter')) {
      e.preventDefault();
      // Handle keyboard navigation through suggestions
    }
  };

  const handleSelectVariable = (variableName: string) => {
    const position = cursorPosition;
    const textBeforeCursor = value.substring(0, position);
    const textAfterCursor = value.substring(position);

    // Find the {{ before cursor
    const lastOpenBraces = textBeforeCursor.lastIndexOf('{{');
    
    if (lastOpenBraces !== -1) {
      const before = value.substring(0, lastOpenBraces);
      const newValue = `${before}{{${variableName}}}${textAfterCursor}`;
      onChange(newValue);
      setShowSuggestions(false);

      // Set cursor after the inserted variable
      setTimeout(() => {
        if (inputRef.current) {
          const newPosition = lastOpenBraces + variableName.length + 4; // 4 for {{ and }}
          inputRef.current.setSelectionRange(newPosition, newPosition);
          inputRef.current.focus();
        }
      }, 0);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
    setCursorPosition(e.target.selectionStart || 0);
  };

  const handleClick = (e: React.MouseEvent<HTMLInputElement>) => {
    setCursorPosition((e.target as HTMLInputElement).selectionStart || 0);
  };

  // Parse and validate variables in the text
  const parseText = (text: string) => {
    const parts: Array<{ text: string; type: 'text' | 'valid' | 'invalid' | 'malformed' }> = [];
    let currentIndex = 0;

    // Regex to find {{variable}} patterns and malformed ones
    const regex = /\{\{([^}]*)\}\}|\{\{([^}]*)/g;
    let match;

    while ((match = regex.exec(text)) !== null) {
      // Add text before the match
      if (match.index > currentIndex) {
        parts.push({
          text: text.substring(currentIndex, match.index),
          type: 'text',
        });
      }

      // Check if it's a complete variable or malformed
      if (match[1] !== undefined) {
        // Complete variable {{xxx}}
        const varName = match[1].trim();
        const isValid = availableVariables.has(varName);
        parts.push({
          text: match[0],
          type: isValid ? 'valid' : 'invalid',
        });
      } else if (match[2] !== undefined) {
        // Malformed variable {{xxx (missing closing braces)
        parts.push({
          text: match[0],
          type: 'malformed',
        });
      }

      currentIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (currentIndex < text.length) {
      parts.push({
        text: text.substring(currentIndex),
        type: 'text',
      });
    }

    return parts;
  };

  const parts = parseText(value);
  const hasMalformed = parts.some((p) => p.type === 'malformed');

  return (
    <div className="relative flex-1">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={handleInputChange}
        onFocus={() => setIsFocused(true)}
        onBlur={() => {
          // Delay to allow clicking on suggestions
          setTimeout(() => setIsFocused(false), 200);
        }}
        onClick={handleClick}
        onKeyUp={handleClick}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`w-full px-4 py-2 border rounded-lg bg-white dark:bg-gray-700 ${
          isFocused
            ? 'text-gray-900 dark:text-white'
            : parts.length > 1
            ? 'text-transparent'
            : 'text-gray-900 dark:text-white'
        } ${
          hasMalformed
            ? 'border-red-500 dark:border-red-500'
            : 'border-gray-300 dark:border-gray-600'
        } focus:ring-2 ${
          hasMalformed
            ? 'focus:ring-red-500'
            : 'focus:ring-primary-500'
        } focus:border-transparent ${className}`}
        style={{
          caretColor: theme === 'dark' ? '#ffffff' : '#1f2937',
        }}
      />

      {/* Overlay with colored text - only show when not focused */}
      {!isFocused && parts.length > 1 && (
        <div
          className="absolute inset-0 px-4 py-2 pointer-events-none overflow-hidden whitespace-nowrap flex items-center"
        >
        {parts.map((part, idx) => {
          if (part.type === 'text') {
            return (
              <span key={idx} className="text-gray-900 dark:text-white">
                {part.text}
              </span>
            );
          } else if (part.type === 'valid') {
            return (
              <span
                key={idx}
                className="text-green-600 dark:text-green-400 font-medium bg-green-50 dark:bg-green-900/30 px-1 rounded"
              >
                {part.text}
              </span>
            );
          } else if (part.type === 'invalid') {
            return (
              <span
                key={idx}
                className="text-orange-600 dark:text-orange-400 font-medium bg-orange-50 dark:bg-orange-900/30 px-1 rounded"
              >
                {part.text}
              </span>
            );
          } else {
            // malformed
            return (
              <span
                key={idx}
                className="text-red-600 dark:text-red-400 font-medium bg-red-50 dark:bg-red-900/30 px-1 rounded"
              >
                {part.text}
              </span>
            );
          }
        })}
        </div>
      )}

      {/* Variable Suggestions Dropdown */}
      {showSuggestions && filteredVariables.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute top-full left-0 mt-1 w-full max-w-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl z-50 max-h-60 overflow-y-auto"
        >
          <div className="p-2">
            <div className="text-xs text-gray-500 dark:text-gray-400 px-2 py-1 font-semibold">
              Environment Variables
            </div>
            {filteredVariables.map((variable) => (
              <button
                key={variable}
                onClick={() => handleSelectVariable(variable)}
                className="w-full text-left px-3 py-2 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded flex items-center justify-between group"
              >
                <span className="text-sm font-mono text-gray-900 dark:text-white">
                  {variable}
                </span>
                <span className="text-xs text-gray-400 dark:text-gray-500 opacity-0 group-hover:opacity-100">
                  {activeEnvironment?.variables.find((v) => v.key === variable)?.value?.substring(0, 30)}
                  {(activeEnvironment?.variables.find((v) => v.key === variable)?.value?.length || 0) > 30 ? '...' : ''}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Error tooltip for malformed variables */}
      {hasMalformed && isFocused && (
        <div className="absolute top-full left-0 mt-1 px-3 py-2 bg-red-500 text-white text-xs rounded-lg shadow-lg z-10">
          <div className="flex items-center space-x-2">
            <span>⚠️</span>
            <span>Variable syntax error: Missing closing braces {'"}}"'}</span>
          </div>
        </div>
      )}
    </div>
  );
}

