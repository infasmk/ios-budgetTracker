# ios-budgetTracker

Folio is a complete, offline-first personal budget tracker designed with an Apple iOS-inspired interface. All data stays locally on your device using IndexedDB (via Dexie.js) with integer paise precision (`₹`) and full PWA support for iPhone Home Screen, Android, and desktop installation.

## Tech Stack

- **Frontend:** React + Vite + TypeScript + Tailwind CSS
- **UI & Charts:** Custom iOS-styled Radix/shadcn primitives, Lucide React, Recharts
- **Storage:** IndexedDB + Dexie.js (`transactions`, `settings`, `customCategories`)
- **Offline PWA:** `vite-plugin-pwa` (Workbox service worker + Web App Manifest + iOS `apple-touch-icon`)

## Getting Started

```bash
npm install
npm run dev
```

## Build & Verify

```bash
npm test
npm run lint
npm run build
```
