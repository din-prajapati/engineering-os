# hubspot-sync

> Syncs CRM contacts between HubSpot and Google Sheets.

## Runtime

- **Type:** gas
- **Deploy:** clasp
- **Owner:** yourname

## Setup

### Prerequisites

- Node.js
- [clasp](https://github.com/google/clasp) (`npm install -g @google/clasp`)
- Google account with Apps Script access
- HubSpot API key (for production)

### Local Development

1. Copy `.clasp.json.example` to `.clasp.json`
2. Add your GAS script ID to `.clasp.json`
3. Run `clasp login` (one-time)
4. Bundle and push: `npm run deploy`

### Configuration

Set these in GAS Script Properties (File → Project properties → Script properties):

| Property         | Description      |
|------------------|------------------|
| HUBSPOT_API_KEY  | HubSpot API key  |
| TARGET_SHEET_ID  | Google Sheet ID  |

## Usage

Run `main()` from the GAS editor or via trigger.

## Deployment

```bash
npm run deploy
```

This bundles shared code and runs `clasp push`.
