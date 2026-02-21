/**
 * Import environment from Postman Environment format
 */
export const importFromPostmanEnvironment = (postmanData: any, userId: string) => {
  const environment = {
    name: postmanData.name || 'Imported Environment',
    userId,
    variables: (postmanData.values || []).map((v: any) => ({
      key: v.key || '',
      value: v.value || '',
      type: v.type === 'secret' ? 'secret' : 'default',
      enabled: v.enabled !== false,
    })).filter((v: any) => v.key), // Only include variables with keys
  };

  return environment;
};

/**
 * Import environment from generic JSON format
 */
export const importFromJSON = (jsonData: any, userId: string) => {
  const environment = {
    name: jsonData.name || 'Imported Environment',
    userId,
    variables: (jsonData.variables || []).map((v: any) => ({
      key: v.key || '',
      value: v.value || '',
      type: v.type === 'secret' ? 'secret' : 'default',
      enabled: v.enabled !== false,
    })).filter((v: any) => v.key),
  };

  return environment;
};

/**
 * Detect environment import format
 */
export const detectEnvironmentFormat = (data: any): 'postman' | 'json' | 'unknown' => {
  if (data.values && data._postman_variable_scope === 'environment') {
    return 'postman';
  } else if (data.variables && Array.isArray(data.variables)) {
    return 'json';
  }
  return 'unknown';
};

