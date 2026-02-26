# Engineering OS

A polyglot monorepo for managing automation services across
Google Apps Script, Python, PowerShell, and Bash.

## Quick Start

```bash
npm run list                    # List all services
npm run bundle:lead-hubspot      # Bundle shared code for lead-hubspot-sync
npm run deploy:lead-hubspot      # Deploy lead-hubspot-sync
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
| lead-hubspot-sync | GAppScript | HubSpot ↔ Sheets CRM sync |

## GAppScript Deployment (lead-hubspot-sync)

1. Install clasp: `npm install -g @google/clasp`
2. Login: `clasp login`
3. Create `.clasp.json` in `services/lead-hubspot-sync/` (copy from `.clasp.json.example`, add your scriptId)
4. Validate: `npm run validate:clasp` (checks .clasp.json, scriptId, bundle)
5. Deploy: `cd services/lead-hubspot-sync && npm run deploy`

See [docs/architecture.md](docs/architecture.md) for full details.
