# Ev-gardens

A single-page Angular 22 application for managing a plant catalog (add, edit, delete, and search plants with image previews).

## Prerequisites

- Node.js `^22.22.3 || ^24.15.0 || >=26.0.0`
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

## Unit Tests

```bash
npm test
```

Tests run with Vitest via `@angular/build:unit-test`.

## API Configuration

The API endpoint is configured in:
- `src/environments/environment.ts` (production)
- `src/environments/environment.development.ts` (development)
