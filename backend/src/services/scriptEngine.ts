import { VM } from 'vm2';

export interface ScriptContext {
  pm: {
    environment: {
      get: (key: string) => any;
      set: (key: string, value: any) => void;
      unset: (key: string) => void;
    };
    variables: {
      get: (key: string) => any;
      set: (key: string, value: any) => void;
    };
    request: {
      url: string;
      method: string;
      headers: any;
      body: any;
    };
    response?: {
      code: number;
      status: string;
      headers: any;
      body: any;
      json: () => any;
      text: () => string;
      time: number;
    };
    test: (name: string, fn: () => void) => void;
    expect: any;
  };
  console: {
    log: (...args: any[]) => void;
    error: (...args: any[]) => void;
    warn: (...args: any[]) => void;
  };
  setTimeout: typeof setTimeout;
  setInterval: typeof setInterval;
}

export class ScriptEngine {
  private logs: string[] = [];
  private tests: { name: string; passed: boolean; error?: string }[] = [];
  private variables: Map<string, any> = new Map();

  constructor(private environmentVariables: Map<string, any> = new Map()) {}

  async executePreRequestScript(
    script: string,
    request: any
  ): Promise<{ variables: Map<string, any>; logs: string[] }> {
    this.logs = [];

    const context = this.createContext(request);

    try {
      const vm = new VM({
        timeout: 5000,
        sandbox: context,
      });

      vm.run(script);
    } catch (error: any) {
      this.logs.push(`[ERROR] ${error.message}`);
    }

    return {
      variables: this.variables,
      logs: this.logs,
    };
  }

  async executePostRequestScript(
    script: string,
    request: any,
    response: any
  ): Promise<{
    tests: { name: string; passed: boolean; error?: string }[];
    variables: Map<string, any>;
    logs: string[];
  }> {
    this.logs = [];
    this.tests = [];

    const context = this.createContext(request, response);

    try {
      const vm = new VM({
        timeout: 5000,
        sandbox: context,
      });

      vm.run(script);
    } catch (error: any) {
      this.logs.push(`[ERROR] ${error.message}`);
    }

    return {
      tests: this.tests,
      variables: this.variables,
      logs: this.logs,
    };
  }

  private createContext(request: any, response?: any): ScriptContext {
    const self = this;

    return {
      pm: {
        environment: {
          get: (key: string) => this.environmentVariables.get(key),
          set: (key: string, value: any) => {
            this.environmentVariables.set(key, value);
            this.variables.set(key, value);
          },
          unset: (key: string) => {
            this.environmentVariables.delete(key);
            this.variables.delete(key);
          },
        },
        variables: {
          get: (key: string) => this.variables.get(key),
          set: (key: string, value: any) => this.variables.set(key, value),
        },
        request: {
          url: request.url,
          method: request.method,
          headers: request.headers,
          body: request.body,
        },
        response: response
          ? {
              code: response.status,
              status: response.statusText,
              headers: response.headers,
              body: response.data,
              json: () => response.data,
              text: () => JSON.stringify(response.data),
              time: response.time,
            }
          : undefined,
        test: (name: string, fn: () => void) => {
          try {
            fn();
            self.tests.push({ name, passed: true });
          } catch (error: any) {
            self.tests.push({ name, passed: false, error: error.message });
          }
        },
        expect: (value: any) => ({
          to: {
            equal: (expected: any) => {
              if (value !== expected) {
                throw new Error(`Expected ${value} to equal ${expected}`);
              }
            },
            eql: (expected: any) => {
              if (JSON.stringify(value) !== JSON.stringify(expected)) {
                throw new Error(`Expected ${JSON.stringify(value)} to equal ${JSON.stringify(expected)}`);
              }
            },
            be: {
              a: (type: string) => {
                if (typeof value !== type) {
                  throw new Error(`Expected ${value} to be a ${type}`);
                }
              },
              an: (type: string) => {
                if (typeof value !== type) {
                  throw new Error(`Expected ${value} to be an ${type}`);
                }
              },
              true: () => {
                if (value !== true) {
                  throw new Error(`Expected ${value} to be true`);
                }
              },
              false: () => {
                if (value !== false) {
                  throw new Error(`Expected ${value} to be false`);
                }
              },
            },
            have: {
              status: (code: number) => {
                if (response && response.status !== code) {
                  throw new Error(`Expected status ${code} but got ${response.status}`);
                }
              },
              property: (prop: string) => {
                if (!value || !(prop in value)) {
                  throw new Error(`Expected object to have property ${prop}`);
                }
              },
            },
            include: (substring: string) => {
              if (typeof value === 'string' && !value.includes(substring)) {
                throw new Error(`Expected "${value}" to include "${substring}"`);
              } else if (Array.isArray(value) && !value.includes(substring)) {
                throw new Error(`Expected array to include "${substring}"`);
              }
            },
          },
          not: {
            to: {
              equal: (expected: any) => {
                if (value === expected) {
                  throw new Error(`Expected ${value} not to equal ${expected}`);
                }
              },
            },
          },
        }),
      },
      console: {
        log: (...args: any[]) => {
          self.logs.push(`[LOG] ${args.join(' ')}`);
        },
        error: (...args: any[]) => {
          self.logs.push(`[ERROR] ${args.join(' ')}`);
        },
        warn: (...args: any[]) => {
          self.logs.push(`[WARN] ${args.join(' ')}`);
        },
      },
      setTimeout,
      setInterval,
    };
  }

  getLogs(): string[] {
    return this.logs;
  }

  getTests(): { name: string; passed: boolean; error?: string }[] {
    return this.tests;
  }

  getVariables(): Map<string, any> {
    return this.variables;
  }
}

// Dynamic variables
export const generateDynamicVariables = (): Map<string, any> => {
  const crypto = require('crypto');
  
  return new Map([
    ['$guid', crypto.randomUUID()],
    ['$timestamp', Date.now()],
    ['$isoTimestamp', new Date().toISOString()],
    ['$randomInt', Math.floor(Math.random() * 1000)],
    ['$randomEmail', `user${Math.floor(Math.random() * 10000)}@example.com`],
    ['$randomFirstName', ['John', 'Jane', 'Bob', 'Alice'][Math.floor(Math.random() * 4)]],
    ['$randomLastName', ['Doe', 'Smith', 'Johnson', 'Williams'][Math.floor(Math.random() * 4)]],
  ]);
};

