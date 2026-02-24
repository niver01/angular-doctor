import path from 'node:path';
import ts from 'typescript';
import { resolveFromRoot } from '../utils/fs.js';

export interface ProgramContext {
  program: ts.Program | null;
  configPath: string | null;
}

/**
 * Creates a TypeScript program based on the provided tsconfig path. If the tsconfig cannot be read or parsed, returns null for the program.
 * @param projectRoot The root directory of the project.
 * @param tsconfigPath The path to the tsconfig file.
 * @returns An object containing the TypeScript program and the resolved config path.
 */
export const createTsProgram = (
  projectRoot: string,
  tsconfigPath: string
): ProgramContext => {
  const resolvedTsconfig = resolveFromRoot(projectRoot, tsconfigPath);
  const configFile = ts.readConfigFile(resolvedTsconfig, ts.sys.readFile);

  if (configFile.error) {
    return { program: null, configPath: resolvedTsconfig };
  }

  const parsedConfig = ts.parseJsonConfigFileContent(
    configFile.config,
    ts.sys,
    path.dirname(resolvedTsconfig),
    undefined,
    resolvedTsconfig
  );

  const program = ts.createProgram({
    rootNames: parsedConfig.fileNames,
    options: parsedConfig.options
  });

  return { program, configPath: resolvedTsconfig };
};
