# CITE-ATLAS

CITE-ATLAS is an offline-first research reference manager and citation workspace. The repository targets a pure JavaScript + Svelte 5 web application, with Capacitor planned for Android packaging.

## Current implementation status

This repository is being built in stages. The current foundation includes:
- Svelte 5 + Vite workspace and responsive desktop/mobile live frame preview.
- Local IndexedDB vault with exactly five stores: `references`, `collections`, `notes`, `attachments`, and `vaultState`.
- Manual reference capture, local search, JSON export, basic citation preview, theme/role/preset controls, and a local vault diagnostics view.
- DOI normalization/format checks, ISBN checksum validation, title normalization, completeness, and deterministic duplicate fingerprint helpers.
- Zero-TypeScript source gate and source composition audit.

Features not yet implemented must not be treated as active: full RIS/BibTeX/CSL JSON import, production CSL style processing, duplicate merge review, notes/attachments, encrypted backups, CRDT sync, Python parity service, native Android bridge, and verified APK publishing.

## Development

Requires Node.js 22.

```sh
npm install
npm run check:no-typescript
npm run test
npm run build
npm run dev
```

## Privacy

The initial library is empty. Captured records are stored in this browser profile using IndexedDB. IndexedDB is not encrypted at rest by this app. No account or sync endpoint is configured. No metadata lookup is performed automatically.

## Deployment

Vercel serves the static Vite output from `dist/` with SPA fallback. Android packaging and native functionality are not yet available in this initial foundation.

## License

Project source licensing and third-party notices must be finalized before public distribution.