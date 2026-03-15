import path from "node:path";
import ts from "typescript";
import { resolveFromRoot } from "../utils/fs.js";

export interface ProgramContext {
  program: ts.Program | null;
  configPath: string | null;
}

/**
 * Parses a tsconfig file and returns file names + compiler options.
 * Returns null if the config cannot be read or parsed.
 */
const parseTsConfig = (resolvedTsconfig: string) => {
  const configFile = ts.readConfigFile(resolvedTsconfig, ts.sys.readFile);
  if (configFile.error) return null;

  return ts.parseJsonConfigFileContent(
    configFile.config,
    ts.sys,
    path.dirname(resolvedTsconfig),
    undefined,
    resolvedTsconfig,
  );
};

/**
 * Collects all root file names from a tsconfig, following project references
 * when the tsconfig itself declares no files (common in Angular workspaces that
 * use `"files": []` + `"references"` in the root tsconfig).
 */
const collectFileNames = (
  resolvedTsconfig: string,
): { fileNames: string[]; options: ts.CompilerOptions } => {
  const parsed = parseTsConfig(resolvedTsconfig);
  if (!parsed) return { fileNames: [], options: {} };

  if (parsed.fileNames.length > 0) {
    return { fileNames: parsed.fileNames, options: parsed.options };
  }

  // No files directly — follow project references (e.g. tsconfig.app.json)
  const references: readonly ts.ProjectReference[] =
    parsed.projectReferences ?? [];
  const allFileNames: string[] = [];
  let mergedOptions = parsed.options;

  for (const ref of references) {
    const refPath = ts.resolveProjectReferencePath(ref);
    const refParsed = parseTsConfig(refPath);
    if (refParsed && refParsed.fileNames.length > 0) {
      allFileNames.push(...refParsed.fileNames);
      mergedOptions = { ...mergedOptions, ...refParsed.options };
    }
  }

  return { fileNames: allFileNames, options: mergedOptions };
};

/**
 * Returns only the user project source files, excluding node_modules,
 * declaration files, and test files (.spec.ts).
 */
export const getProjectSourceFiles = (
  program: ts.Program,
): readonly ts.SourceFile[] =>
  program
    .getSourceFiles()
    .filter(
      (sf) =>
        !sf.isDeclarationFile &&
        !sf.fileName.includes("node_modules") 
        // &&
        // !sf.fileName.endsWith(".spec.ts"),
    );

/**
 * Creates a TypeScript program based on the provided tsconfig path. If the tsconfig cannot be read or parsed, returns null for the program.
 * When the root tsconfig uses project references with no direct files (Angular's default setup),
 * the referenced configs are followed automatically to collect source files.
 * @param projectRoot The root directory of the project.
 * @param tsconfigPath The path to the tsconfig file.
 * @returns An object containing the TypeScript program and the resolved config path.
 */
export const createTsProgram = (
  projectRoot: string,
  tsconfigPath: string,
): ProgramContext => {
  const resolvedTsconfig = resolveFromRoot(projectRoot, tsconfigPath);
  const configFile = ts.readConfigFile(resolvedTsconfig, ts.sys.readFile);

  if (configFile.error) {
    return { program: null, configPath: resolvedTsconfig };
  }

  const { fileNames, options } = collectFileNames(resolvedTsconfig);

  if (fileNames.length === 0) {
    return { program: null, configPath: resolvedTsconfig };
  }

  const program = ts.createProgram({
    rootNames: fileNames,
    options,
  });

  return { program, configPath: resolvedTsconfig };
};
