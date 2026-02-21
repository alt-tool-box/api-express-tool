import type { Variable } from '../types';

/**
 * Resolves variables in a string using {{variableName}} syntax
 */
export const resolveVariables = (
  text: string,
  variables: Variable[]
): string => {
  if (!text || !variables || variables.length === 0) {
    return text;
  }

  let resolved = text;

  // Create a map of enabled variables
  const variableMap = new Map<string, string>();
  variables.forEach((v) => {
    if (v.enabled) {
      variableMap.set(v.key, v.value);
    }
  });

  // Replace all {{variableName}} occurrences
  const regex = /\{\{([^}]+)\}\}/g;
  resolved = resolved.replace(regex, (match, variableName) => {
    const trimmedName = variableName.trim();
    return variableMap.get(trimmedName) || match;
  });

  return resolved;
};

