import { IEnvironment } from '../types';

/**
 * Export environment to Postman Environment format
 */
export const exportToPostmanEnvironment = (environment: IEnvironment) => {
  const postmanEnv = {
    id: environment._id,
    name: environment.name,
    values: environment.variables.map((v) => ({
      key: v.key,
      value: v.value,
      type: v.type === 'secret' ? 'secret' : 'default',
      enabled: v.enabled,
    })),
    color: null,
    _postman_variable_scope: 'environment',
    _postman_exported_at: new Date().toISOString(),
    _postman_exported_using: 'API Express',
  };

  return postmanEnv;
};

/**
 * Export environment to generic JSON format
 */
export const exportToJSON = (environment: IEnvironment) => {
  return {
    name: environment.name,
    variables: environment.variables.map(v => ({
      key: v.key,
      value: v.value,
      type: v.type,
      enabled: v.enabled,
    })),
    exportedAt: new Date().toISOString(),
    exportedFrom: 'API Express',
  };
};

