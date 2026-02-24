import path from 'node:path';
import { readJsonFile, resolveFromRoot } from './utils/fs.js';
import type { RuleConfigMap } from './rules/index.js';

export interface DoctorConfig {
  templates?: string[];
  rules?: RuleConfigMap;
}

const DEFAULT_CONFIG: Required<DoctorConfig> = {
  templates: ['src/**/*.html'],
  rules: {}
};

export const loadDoctorConfig = async (
  projectRoot: string,
  configPath?: string
): Promise<DoctorConfig> => {
  const resolvedPath = configPath
    ? resolveFromRoot(projectRoot, configPath)
    : path.join(projectRoot, '.angular-doctor.json');

  const configFromDisk = await readJsonFile<DoctorConfig>(resolvedPath);
  return {
    templates: configFromDisk?.templates ?? DEFAULT_CONFIG.templates,
    rules: configFromDisk?.rules ?? DEFAULT_CONFIG.rules
  };
};
