import { IVariable } from '../types';

/**
 * Resolves variables in a string using {{variableName}} syntax
 * @param text - The text containing variables
 * @param variables - Array of variables to resolve
 * @returns Resolved text
 */
export const resolveVariables = (
  text: string,
  variables: IVariable[]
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

/**
 * Resolves variables in an object recursively
 * @param obj - The object containing variables
 * @param variables - Array of variables to resolve
 * @returns Resolved object
 */
export const resolveVariablesInObject = (
  obj: any,
  variables: IVariable[]
): any => {
  if (typeof obj === 'string') {
    return resolveVariables(obj, variables);
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => resolveVariablesInObject(item, variables));
  }

  if (obj !== null && typeof obj === 'object') {
    const resolved: any = {};
    for (const key in obj) {
      resolved[key] = resolveVariablesInObject(obj[key], variables);
    }
    return resolved;
  }

  return obj;
};

