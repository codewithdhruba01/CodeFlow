# Contributing to CodeFlow

Thank you for your interest in contributing to **CodeFlow**!
CodeFlow is an offline-first, privacy-conscious developer productivity and task-tracking extension.

---

## Development Setup

### Prerequisites

- **Node.js** 20
- **pnpm** 9
- **Git**
- **VS Code** (or a compatible editor such as Cursor, VSCodium, or Windsurf)

### Clone & Install

```bash
git clone https://github.com/codewithdhruba01/CodeFlow.git
cd codeflow
pnpm install
```

### Workspace Scripts

Run these commands from the repository root:

```bash
pnpm build       # Build all packages and bundle the extension + webview
pnpm watch       # Watch mode for extension and webview development
pnpm typecheck   # Strict TypeScript checks across all packages
pnpm lint        # Run ESLint across all TypeScript/TSX sources
pnpm format      # Format code with Prettier
pnpm test        # Run all Vitest unit tests
```

### Launching the Extension

1. Open the repository root in VS Code.
2. Press `F5` (or run **Run CodeFlow Extension** in the Run & Debug panel).
3. Open any project folder inside the `[Extension Development Host]` window.
4. Click the **CodeFlow** icon in the Activity Bar to test your changes.

---

## Architecture & Coding Guidelines

- **Keep core logic editor-agnostic:** Business logic in `packages/shared`, `packages/database`, `apps/extension/src/core`, and `apps/extension/src/tracking` must not depend directly on the `vscode` API.
- **TypeScript strict mode:** Do not bypass type checks with `any` or unsafe assertions.
- **Local-first & timestamp-driven:** Never rely on an in-memory `setInterval` as the source of truth for time tracking; always persist timestamps and derive durations from recorded segments.
- **Privacy first:** Never collect source-code contents, keystrokes, passwords, API keys, environment variables, or terminal command contents.
- **Keep components and services focused:** Prefer small, single-purpose modules and reusable React components.

---

## Pull Request Process

1. Create a focused branch from `main` (e.g., `feat/dashboard-charts`, `fix/idle-threshold`).
2. Follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages:
   - `feat(scope): ...`
   - `fix(scope): ...`
   - `docs(scope): ...`
   - `test(scope): ...`
   - `refactor(scope): ...`
3. Add or update unit tests for any new business logic or bug fixes.
4. Ensure all checks pass before opening a pull request:
   ```bash
   pnpm build
   pnpm typecheck
   pnpm lint
   pnpm test
   ```
5. Open a pull request with a clear summary of your changes and how you tested them.

---

## Reporting Issues

When opening an issue, please include:

- Your editor name and version (VS Code, Cursor, VSCodium, Windsurf)
- Your operating system
- Steps to reproduce the issue
- Any relevant logs from the **CodeFlow** Output channel (`Ctrl+Shift+U` → select **CodeFlow**)
