# Engineering OS

A polyglot monorepo for managing automation services across
Google Apps Script, Python, PowerShell, and Bash.

## Quick Start

```bash
npm run list                    # List all services
npm run bundle:hubspot           # Bundle shared code for hubspot-sync
npm run deploy:hubspot           # Deploy hubspot-sync
npm run new                     # Scaffold new service
```

## Architecture

- **services/** — Individual deployable services
- **shared/** — Reusable code per runtime
- **tools/** — Build, bundle, deploy tooling
- **templates/** — Service scaffolding templates
- **docs/** — Architecture docs & ADRs

## Services

| Service      | Runtime | Description              |
|-------------|---------|--------------------------|
| hubspot-sync | GAS    | HubSpot ↔ Sheets CRM sync |

## GAS Deployment (hubspot-sync)

1. Install clasp: `npm install -g @google/clasp`
2. Login: `clasp login`
3. Create `.clasp.json` in `services/hubspot-sync/` (copy from `.clasp.json.example`, add your scriptId)
4. Deploy: `cd services/hubspot-sync && npm run deploy`

See [docs/architecture.md](docs/architecture.md) for full details.
