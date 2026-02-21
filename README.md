## Angular Doctor (Scaffolding)

Early scaffolding for the Angular Doctor CLI and analysis runtime. The repo is a pnpm workspace targeting Node.js LTS and TypeScript strict mode. The codebase is intentionally structured to plug in additional rules and reporters as the project evolves.

### Tooling Stack
- **Language:** TypeScript (strict) targeting ES2022 with NodeNext modules.
- **Runtime:** Node.js LTS (>=18.18).
- **AST & Templates:** TypeScript Compiler API plus `@angular/compiler` for template parsing.
- **CLI:** `commander` for argument parsing and sub-commands.
- **Build:** `tsup` bundles the CLI and library entry points.
- **Testing:** `vitest` ready for unit + integration coverage.
- **FS Utilities:** `fast-glob` powers project + template discovery.
- **Console UX:** `picocolors` for readable terminal output.
- **Package Manager:** pnpm workspace (`pnpm-workspace.yaml`).

### Getting Started
```bash
pnpm install
pnpm build      # bundles the CLI via tsup
pnpm test       # runs Vitest suites
pnpm doctor     # executes the CLI (alias for pnpm --filter @angular-doctor/cli start)
```

### Workspace Layout
- `packages/angular-doctor` – Single-package CLI that currently hosts the analyzer, rule registry, diagnostics, reporters, and utilities. Sub-packages can be factored out later once APIs stabilize.
- `tsconfig.base.json` – Shared compiler defaults (strict, NodeNext) and the `@angular-doctor/*` path alias.
- `.angular-doctor.json` – Example configuration file for enabling/disabling rules and declaring template globs.
- `fixtures/sample-app` – Empty Angular workspace placeholder you can populate with `@angular/cli` to run realistic scans locally.

### Local Fixture Workflow
1. Generate an Angular project directly inside `fixtures/sample-app` using your preferred Angular CLI flags (see the fixture README for a copy-paste command).
2. Install the fixture dependencies (`cd fixtures/sample-app && pnpm install`).
3. Build Angular Doctor: `pnpm --filter @angular-doctor/cli build`.
4. Run the analyzer against the fixture: `pnpm doctor:fixture` (add `-- --json` for structured output).

The fixture ships with its own `.angular-doctor.json`, so you can tailor rule severities for experiments without touching the root config.

### Next Steps
1. Grow the rule suite under `src/rules` (performance, architecture, template health, etc.).
2. Flesh out reporter outputs (JSON, SARIF) alongside the existing console reporter.
3. Wire Vitest suites to validate rule behavior against real Angular fixtures.
4. Automate CI with lint/test/build on pull requests once the rule surface grows.
