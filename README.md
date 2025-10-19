# 聊天宝桌面端 (Chatbao Desktop)

Monorepo scaffolding for the Chatbao Electron + React + TypeScript desktop application.

This repository uses Yarn Workspaces to manage the app(s) under `apps/*`. The first app is `apps/chatbao`, which bundles an Electron main process (TypeScript) and a Vite + React + TypeScript renderer.

## Project Structure

- apps/
  - chatbao/
    - src/
      - main/ — Electron main process (TypeScript, compiled with `tsc`)
      - renderer/ — Vite + React + TypeScript UI
    - dist/ — Build output (generated)
    - build/ — App resources (e.g., icons for installers)
    - package.json — App-level scripts and electron-builder config
- .github/workflows/ — CI (lint + typecheck)
- .husky/ — Git hooks (pre-commit: lint-staged)
- .eslintrc.cjs, .prettierrc.json — Code style configuration
- package.json — Workspace root scripts and shared dev config

## Requirements

- Node.js >= 18
- Yarn 1.x (Classic)

## Getting Started

1. Install dependencies

   yarn install

2. Start development (Electron + Vite)

   yarn dev

   - Vite dev server runs on http://localhost:5173
   - Electron main process is compiled with `tsc -w` and auto-reloaded when the compiled output changes

3. Lint and type-check

   - Lint: yarn lint
   - Typecheck: yarn typecheck

4. Build production assets (app only)

   yarn workspace @chatbao/desktop build

5. Package for Windows (x64): NSIS installer and Portable exe

   yarn workspace @chatbao/desktop package:win

   Outputs will be placed in `apps/chatbao/release`.

## Development Scripts (root)

- dev — Runs the Chatbao app in development mode (Vite + Electron)
- build — Runs `build` script for all workspaces
- lint — ESLint across the repo
- typecheck — TypeScript type checks for the Chatbao app
- format — Prettier auto-format

## Development Scripts (apps/chatbao)

- dev — Concurrently starts Vite and Electron (after Vite is ready)
- build — Builds main (tsc) and renderer (vite)
- build:main — Compiles Electron main to `dist/main`
- build:renderer — Compiles React renderer to `dist/renderer`
- package:win — Builds and packages Windows x64 NSIS installer and Portable exe via electron-builder

## Code Quality

- ESLint and Prettier are configured at the repo root.
- Husky + lint-staged will format and lint staged files on commit.

## CI

A minimal GitHub Actions workflow runs ESLint and TypeScript type-checks on pushes and pull requests.

## Contribution Guidelines

- Use feature branches and open PRs to `main`.
- Ensure `yarn lint` and `yarn typecheck` pass locally before pushing.
- Keep changes focused; include tests later when the project adds a test harness.
- Follow the existing TypeScript, ESLint, and Prettier rules.

## License

MIT (c) Chatbao contributors
