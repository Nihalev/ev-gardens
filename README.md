# Ev-gardens

A single-page Angular 22 application for managing a plant catalog (add, edit, delete with confirmation, search, sort, and client-side image optimization).

## Prerequisites

- Node.js `>=22.22.3` (see `.nvmrc`)
- npm

## Development

```bash
npm install
npm start
```

Navigate to `http://localhost:4200/`.

## Build

```bash
npm run build
```

Production build output is written to `dist/ev-gardens/browser/`.

## Unit Tests & Formatting

```bash
npm test -- --watch=false
npm run format:check
npm run format
```

Tests run with Vitest via `@angular/build:unit-test`.

## Deployment

- `vercel.json` is configured with `npm ci`, `npm run build`, output directory `dist/ev-gardens/browser`, and SPA rewrites.
- Bootstrap CSS is bundled locally (no external CDN dependency).

## API Configuration

The API endpoint is configured in:

- `src/environments/environment.ts` (production)
- `src/environments/environment.development.ts` (development)

## Supported Node.js version

Angular 22 requires Node.js `22.22.3` or newer. The project declares this requirement in
`.nvmrc` and `package.json`.
