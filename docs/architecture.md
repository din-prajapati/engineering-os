# Engineering OS — Architecture

> A polyglot monorepo for managing Google Apps Script, PowerShell, Bash, and general-purpose application code under unified orchestration.

For the complete implementation guide, see [../.Plan/engineering-os-implementation.md](../.Plan/engineering-os-implementation.md).

## Design Principles

- **Service isolation** — each service is independently deployable with zero cross-service runtime dependencies
- **Shared code via copy** — no runtime imports; shared utilities are bundled (copied) at build time into each service
- **Runtime-agnostic orchestration** — root commands dispatch to per-runtime tooling (npm, make, scripts)
- **Convention over configuration** — consistent folder layout, naming, and manifest structure across all service types
- **Progressive complexity** — start manual, automate only what's proven

## Folder Structure

```
engineering-os/
├── package.json          # Root orchestration commands
├── services.json         # Service registry
├── services/             # Individual deployable services
├── shared/               # Reusable code per runtime (gas, powershell, bash, schemas)
├── tools/                # Build, bundle, deploy tooling
├── templates/            # Service scaffolding templates
└── docs/                 # Architecture docs & ADRs
```

## Quick Start

```bash
npm run list                    # List all services
npm run bundle:lead-hubspot     # Bundle shared code for lead-hubspot-sync
npm run deploy:lead-hubspot     # Deploy lead-hubspot-sync (bundle + clasp push)
npm run validate                # Validate structure
npm run new                     # Scaffold new service
```

## Phase 1 Status

- [x] Root package.json, .gitignore, .editorconfig
- [x] services/lead-hubspot-sync with GAppScript boilerplate
- [x] shared/gappscript/ with Logger stub
- [x] docs/architecture.md
- [ ] Validate: `clasp push` works — run `npm run validate:clasp` then `npm run deploy` from service dir (requires clasp login + .clasp.json)
