import pc from 'picocolors';

export interface Logger {
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
}

const formatScope = (scope: string): string => pc.dim(`[angular-doctor:${scope}]`);

export const createLogger = (scope: string): Logger => {
  const formattedScope = formatScope(scope);
  return {
    info: (...args) => console.log(pc.blue(formattedScope), ...args),
    warn: (...args) => console.warn(pc.yellow(formattedScope), ...args),
    error: (...args) => console.error(pc.red(formattedScope), ...args)
  };
};
