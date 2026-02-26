# lead-hubspot-sync

> Syncs CRM contacts between HubSpot and Google Sheets.

## Runtime

- **Type:** gappscript
- **Deploy:** clasp
- **Owner:** yourname

## Setup

### Prerequisites

- Node.js
- [clasp](https://github.com/google/clasp) (`npm install -g @google/clasp`)
- Google account with Apps Script access
- HubSpot API key (for production)

### Local Development

1. Install clasp: `npm install -g @google/clasp`
2. Login (one-time): `clasp login`
3. Create GAppScript project: `clasp create --title "lead-hubspot-sync" --type standalone`
4. Copy `.clasp.json.example` to `.clasp.json` and add your `scriptId` (or use the one clasp created)
5. Validate setup: `npm run validate:clasp` (from repo root)
6. Deploy: `npm run deploy` (from this directory)

### Configuration

Set these in GAppScript Script Properties (File → Project properties → Script properties):

| Property         | Description      |
|------------------|------------------|
| HUBSPOT_API_KEY  | HubSpot API key  |
| TARGET_SHEET_ID  | Google Sheet ID  |

## Usage

Run `main()` from the GAppScript editor or via trigger.

## Deployment

```bash
npm run deploy
```

This bundles shared code and runs `clasp push`.
