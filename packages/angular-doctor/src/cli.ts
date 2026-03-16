// shebang is injected by tsup banner — do not duplicate here
import { existsSync } from 'node:fs';
import path from 'node:path';
import { Command } from 'commander';
import { analyzeProject } from './analyzer/index.js';
import { renderConsoleReport } from './reporter/console.js';
import { createLogger } from './utils/logger.js';

const shellCwd = process.env.INIT_CWD ?? process.cwd();

// pnpm scripts forward a standalone `--` before forwarded args; strip it so Commander can parse flags.
const sanitizeArgv = (argv: string[]): string[] => {
  if (argv.length === 0 || argv[0] !== '--') {
    return argv;
  }

  const nextToken = argv[1];
  if (!nextToken || !nextToken.startsWith('-')) {
    return argv;
  }

  return argv.slice(1);
};

const resolveProjectRoot = (projectPath?: string): string => {
  if (!projectPath) {
    return shellCwd;
  }

  if (path.isAbsolute(projectPath)) {
    return projectPath;
  }

  const fromShell = path.resolve(shellCwd, projectPath);
  if (existsSync(fromShell)) {
    return fromShell;
  }

  const fromProcess = path.resolve(process.cwd(), projectPath);
  if (existsSync(fromProcess)) {
    return fromProcess;
  }

  return fromShell;
};

const program = new Command();

program
  .name('angular-doctor')
  .description('Detect Angular antipatterns, architectural smells, and performance issues using static analysis.')
  .option('-p, --project <path>', 'Path to the Angular workspace root')
  .option('-c, --config <path>', 'Path to a custom .angular-doctor.json file')
  .option('-t, --tsconfig <path>', 'Path to the tsconfig used for analysis', 'tsconfig.json')
  .option('-g, --templates <globs...>', 'Override the glob(s) used to locate Angular templates')
  .option('--json', 'Emit a JSON report instead of pretty console output', false)
  .action(async (options) => {
    const logger = createLogger('cli');
    const projectRoot = resolveProjectRoot(options.project);
    logger.info('Analyzing project root:', projectRoot);

    try {
      const report = await analyzeProject({
        projectRoot,
        configPath: options.config,
        tsconfigPath: options.tsconfig,
        templateGlobs: options.templates
      });

      if (options.json) {
        console.log(JSON.stringify(report, null, 2));
      } else {
        renderConsoleReport(report);
      }

      process.exit(report.summary.error > 0 ? 1 : 0);
    } catch (error) {
      logger.error('Angular Doctor failed to execute.', error);
      process.exit(2);
    }
  });

const normalizedArgv = [process.argv[0], process.argv[1], ...sanitizeArgv(process.argv.slice(2))];

program.parseAsync(normalizedArgv).catch((error) => {
  const logger = createLogger('cli');
  logger.error('Unexpected CLI failure', error);
  process.exit(2);
});
