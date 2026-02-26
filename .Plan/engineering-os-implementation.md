# Engineering OS — Implementation Guide

> A polyglot monorepo for managing Google Apps Script, PowerShell, Bash, and general-purpose application code under unified orchestration.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Complete Folder Structure](#2-complete-folder-structure)
3. [Phase 1 — Foundation Skeleton](#3-phase-1--foundation-skeleton)
4. [Phase 2 — Shared Layer](#4-phase-2--shared-layer)
5. [Phase 3 — Bundler System](#5-phase-3--bundler-system)
6. [Phase 4 — Service Registry & Orchestration](#6-phase-4--service-registry--orchestration)
7. [Phase 5 — CI/CD Pipeline](#7-phase-5--cicd-pipeline)
8. [Phase 6 — Testing Framework](#8-phase-6--testing-framework)
9. [Deployment Guide](#9-deployment-guide)
10. [README Templates](#10-readme-templates)
11. [Configuration & Secrets](#11-configuration--secrets)
12. [Roadmap](#12-roadmap)

---

## 1. Architecture Overview

### 1.1 System Architecture

```mermaid
graph TB
    subgraph "Engineering OS Monorepo"
        direction TB

        subgraph "Orchestration Layer"
            ROOT["Root package.json"]
            REG["services.json<br/>Service Registry"]
            TOOLS["tools/<br/>Bundler · Deploy · Validate"]
        end

        subgraph "Shared Layer"
            SG["shared/gappscript/<br/>Logger · HttpClient · Retry"]
            SP["shared/powershell/<br/>Common Modules"]
            SB["shared/bash/<br/>Common Functions"]
            SS["shared/schemas/<br/>JSON Schemas · Configs"]
        end

        subgraph "Services Layer"
            S1["lead-hubspot-sync<br/>· GAppScript"]
            S2["email-engine<br/>· GAppScript"]
            S3["data-exporter<br/>· Python"]
            S4["system-maintenance<br/>· PowerShell"]
            S5["log-rotator<br/>· Bash"]
        end

        subgraph "CI/CD Layer"
            GHA["GitHub Actions"]
            CD["Change Detection"]
            MATRIX["Matrix Deploy"]
        end
    end

    ROOT --> TOOLS
    REG --> TOOLS
    TOOLS -->|bundle| SG
    TOOLS -->|bundle| SP
    TOOLS -->|bundle| SB
    SG -->|copied into| S1
    SG -->|copied into| S2
    SP -->|copied into| S4
    SB -->|copied into| S5
    GHA --> CD
    CD --> MATRIX
    MATRIX -->|deploy| S1
    MATRIX -->|deploy| S2
    MATRIX -->|deploy| S3
    MATRIX -->|deploy| S4
    MATRIX -->|deploy| S5
```

### 1.2 Data & Deployment Flow

```mermaid
flowchart LR
    subgraph "Development"
        DEV[Developer] -->|edit| SHARED[Shared Code]
        DEV -->|edit| SVC[Service Code]
    end

    subgraph "Build"
        SHARED --> BUNDLE[Bundler]
        SVC --> BUNDLE
        BUNDLE -->|generates| GEN["generated/<br/>(git-ignored)"]
    end

    subgraph "Deploy Targets"
        GEN -->|clasp push| GAppScript[Google Apps Script]
        SVC -->|make deploy| PYTHON[Python Runtime]
        SVC -->|make deploy| SHELL[Shell / Cron]
        SVC -->|make deploy| PS[PowerShell / Task Scheduler]
    end

    style GEN fill:#f9f,stroke:#333
    style GAppScript fill:#4285F4,color:#fff
    style PYTHON fill:#306998,color:#fff
    style SHELL fill:#2E3440,color:#fff
    style PS fill:#012456,color:#fff
```

### 1.3 Service Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Scaffold: eos new-service
    Scaffold --> Develop: Edit src/
    Develop --> Bundle: npm run bundle
    Bundle --> Test: npm test
    Test --> Deploy: npm run deploy:service
    Deploy --> Monitor: Logging + Alerts
    Monitor --> Develop: Iterate

    state Deploy {
        [*] --> GAppScript_Deploy: type=gappscript
        [*] --> Python_Deploy: type=python
        [*] --> Shell_Deploy: type=shell
        [*] --> PS_Deploy: type=powershell
        GAppScript_Deploy --> clasp_push
        Python_Deploy --> pip_install
        Shell_Deploy --> scp_or_cron
        PS_Deploy --> task_scheduler
    }
```

### 1.4 Design Principles

- **Service isolation** — each service is independently deployable with zero cross-service runtime dependencies
- **Shared code via copy** — no runtime imports; shared utilities are bundled (copied) at build time into each service
- **Runtime-agnostic orchestration** — root commands dispatch to per-runtime tooling (npm, make, scripts)
- **Convention over configuration** — consistent folder layout, naming, and manifest structure across all service types
- **Progressive complexity** — start manual, automate only what's proven

---

## 2. Complete Folder Structure

```
engineering-os/
│
├── README.md                           # Repo-level overview (see §10.1)
├── package.json                        # Root orchestration commands
├── services.json                       # Service registry (see §6)
├── .gitignore                          # Includes **/generated/
├── .editorconfig                       # Consistent formatting
│
├── docs/
│   ├── architecture.md                 # This document
│   ├── onboarding.md                   # New developer guide
│   ├── conventions.md                  # Naming, logging, error formats
│   └── decisions/                      # ADRs (Architecture Decision Records)
│       └── 001-monorepo-over-polyrepo.md
│
├── services/
│   │
│   ├── lead-hubspot-sync/                   # ── GAppScript Service ──
│   │   ├── service.json                # Service manifest
│   │   ├── package.json                # npm scripts: bundle, push, deploy
│   │   ├── README.md                   # Service-level docs (see §10.2)
│   │   ├── appsscript.json             # GAppScript project config
│   │   ├── .clasp.json                 # GAppScript project ID (git-ignored in prod)
│   │   ├── src/
│   │   │   ├── main.gs                 # Entry point
│   │   │   ├── Config.gs               # Service-specific config
│   │   │   ├── HubspotClient.gs        # Domain logic
│   │   │   └── generated/              # ⚠ git-ignored — bundled shared code
│   │   │       ├── Logger.gs
│   │   │       ├── HttpClient.gs
│   │   │       └── Retry.gs
│   │   └── tests/
│   │       └── HubspotClient.test.js   # Jest tests (pure function stubs)
│   │
│   ├── email-engine/                   # ── GAppScript Service ──
│   │   ├── service.json
│   │   ├── package.json
│   │   ├── README.md
│   │   ├── appsscript.json
│   │   ├── .clasp.json
│   │   └── src/
│   │       ├── main.gs
│   │       └── generated/
│   │
│   ├── data-exporter/                  # ── Python Service ──
│   │   ├── service.json
│   │   ├── Makefile                    # make install / run / deploy / test
│   │   ├── README.md
│   │   ├── requirements.txt
│   │   ├── src/
│   │   │   ├── main.py
│   │   │   ├── config.py
│   │   │   └── generated/              # Bundled shared schemas
│   │   └── tests/
│   │       └── test_main.py
│   │
│   ├── system-maintenance/             # ── PowerShell Service ──
│   │   ├── service.json
│   │   ├── Makefile                    # make run / deploy / test
│   │   ├── README.md
│   │   ├── src/
│   │   │   ├── Main.ps1
│   │   │   ├── Config.ps1
│   │   │   └── generated/              # Bundled shared PS modules
│   │   │       └── CommonUtils.psm1
│   │   └── tests/
│   │       └── Main.Tests.ps1          # Pester tests
│   │
│   └── log-rotator/                    # ── Bash Service ──
│       ├── service.json
│       ├── Makefile
│       ├── README.md
│       ├── src/
│       │   ├── main.sh
│       │   └── generated/              # Bundled shared shell functions
│       │       └── common.sh
│       └── tests/
│           └── main.bats               # bats-core tests
│
├── shared/
│   ├── gappscript/                     # GAppScript-compatible utilities (ES5, IIFE)
│   │   ├── Logger.gs
│   │   ├── HttpClient.gs
│   │   └── Retry.gs
│   │
│   ├── powershell/                     # Shared PS modules
│   │   └── CommonUtils.psm1
│   │
│   ├── bash/                           # Shared shell functions
│   │   └── common.sh
│   │
│   └── schemas/                        # Language-agnostic shared assets
│       ├── error-codes.json            # Unified error code registry
│       └── logging-format.json         # Standard log schema
│
├── tools/
│   ├── bundle.js                       # Master bundler dispatcher
│   ├── bundlers/
│   │   ├── gappscript.js               # Copy .gs → generated/
│   │   ├── python.js                   # Copy schemas → generated/
│   │   ├── powershell.js               # Copy .psm1 → generated/
│   │   └── bash.js                     # Copy .sh → generated/
│   ├── deploy.js                       # Reads services.json, dispatches deploy
│   ├── scaffold.js                     # Generate new service from template
│   ├── validate.js                     # Lint + structure validation
│   └── list-services.js                # List all registered services
│
├── templates/                          # Scaffolding templates
│   ├── gappscript/
│   │   ├── service.json
│   │   ├── package.json
│   │   ├── appsscript.json
│   │   └── src/main.gs
│   ├── python/
│   │   ├── service.json
│   │   ├── Makefile
│   │   ├── requirements.txt
│   │   └── src/main.py
│   ├── powershell/
│   │   ├── service.json
│   │   ├── Makefile
│   │   └── src/Main.ps1
│   └── bash/
│       ├── service.json
│       ├── Makefile
│       └── src/main.sh
│
└── .github/
    └── workflows/
        ├── deploy.yml                  # Multi-service matrix deploy
        ├── validate.yml                # PR lint + structure check
        └── test.yml                    # Per-runtime test runner
```

---

## 3. Phase 1 — Foundation Skeleton

> **Goal:** Create the repo, establish conventions, get one GAppScript service working manually.
> **Duration:** Day 1–2

### 3.1 Steps

- [ ] Initialize repo and git
- [ ] Create root `package.json`, `.gitignore`, `.editorconfig`
- [ ] Create `services/lead-hubspot-sync/` with GAppScript boilerplate
- [ ] Create `shared/gappscript/` with Logger stub
- [ ] Create `docs/architecture.md` (this document)
- [ ] Validate: `clasp push` works from service directory

### 3.2 Root `.gitignore`

```gitignore
# Dependencies
node_modules/

# Bundled artifacts (derived, never commit)
**/generated/

# GAppScript credentials
.clasprc.json
services/**/.clasp.json

# Environment
.env
*.local

# OS
.DS_Store
Thumbs.db

# Python
__pycache__/
*.pyc
.venv/

# IDE
.vscode/
.idea/
```

### 3.3 Root `.editorconfig`

```ini
root = true

[*]
indent_style = space
indent_size = 2
end_of_line = lf
charset = utf-8
trim_trailing_whitespace = true
insert_final_newline = true

[*.py]
indent_size = 4

[*.ps1]
indent_size = 4

[*.sh]
indent_size = 2

[Makefile]
indent_style = tab
```

### 3.4 Root `package.json` (Initial)

```json
{
  "name": "engineering-os",
  "version": "0.1.0",
  "private": true,
  "description": "Hybrid monorepo for automation services across GAppScript, Python, PowerShell, and Bash",
  "scripts": {
    "bundle": "node tools/bundle.js",
    "bundle:lead-hubspot": "node tools/bundle.js --service=lead-hubspot-sync",
    "deploy:lead-hubspot": "node tools/deploy.js --service=lead-hubspot-sync",
    "deploy:all": "node tools/deploy.js --all",
    "validate": "node tools/validate.js",
    "list": "node tools/list-services.js",
    "new": "node tools/scaffold.js"
  }
}
```

### 3.5 First Service: `services/lead-hubspot-sync/`

**`service.json`**
```json
{
  "name": "lead-hubspot-sync",
  "description": "Syncs CRM contacts between HubSpot and Google Sheets",
  "runtime": "gappscript",
  "deploy": "clasp",
  "shared": ["Logger", "HttpClient", "Retry"],
  "owner": "yourname",
  "created": "2026-02-26"
}
```

**`package.json`**
```json
{
  "name": "lead-hubspot-sync",
  "private": true,
  "scripts": {
    "bundle": "node ../../tools/bundle.js --service=lead-hubspot-sync",
    "push": "clasp push",
    "deploy": "npm run bundle && clasp push",
    "open": "clasp open"
  }
}
```

**`appsscript.json`**
```json
{
  "timeZone": "America/New_York",
  "dependencies": {},
  "exceptionLogging": "STACKDRIVER",
  "runtimeVersion": "V8"
}
```

**`src/main.gs`**
```javascript
/**
 * lead-hubspot-sync — Entry Point
 * Syncs CRM contacts between HubSpot and Google Sheets.
 */

function main() {
  LoggerUtil.info("lead-hubspot-sync started");

  try {
    var config = getConfig_();
    syncContacts_(config);
    LoggerUtil.info("lead-hubspot-sync completed successfully");
  } catch (e) {
    LoggerUtil.error("lead-hubspot-sync failed: " + e.message);
    throw e;
  }
}

function getConfig_() {
  var props = PropertiesService.getScriptProperties();
  return {
    apiKey: props.getProperty("HUBSPOT_API_KEY"),
    sheetId: props.getProperty("TARGET_SHEET_ID")
  };
}

function syncContacts_(config) {
  // Implementation here
}
```

### 3.6 Phase 1 Validation Checklist

- [ ] `git init` + first commit
- [ ] `cd services/lead-hubspot-sync && clasp push` succeeds
- [ ] Service runs in GAppScript editor without errors
- [ ] `.gitignore` correctly excludes `generated/`, `.clasp.json`

---

## 4. Phase 2 — Shared Layer

> **Goal:** Build reusable shared utilities per runtime. Prove the "write once, bundle everywhere" pattern.
> **Duration:** Day 3–5

### 4.1 Shared Layer Architecture

```mermaid
graph LR
    subgraph "shared/"
        direction TB
        GAppScript["gappscript/<br/>Logger.gs<br/>HttpClient.gs<br/>Retry.gs"]
        PS["powershell/<br/>CommonUtils.psm1"]
        BASH["bash/<br/>common.sh"]
        SCHEMA["schemas/<br/>error-codes.json<br/>logging-format.json"]
    end

    subgraph "Bundler copies into services"
        S1["lead-hubspot-sync/src/generated/"]
        S2["system-maintenance/src/generated/"]
        S3["log-rotator/src/generated/"]
    end

    GAppScript -->|bundle| S1
    PS -->|bundle| S2
    BASH -->|bundle| S3
    SCHEMA -.->|available to all| S1
    SCHEMA -.->|available to all| S2
    SCHEMA -.->|available to all| S3
```

### 4.2 GAppScript Shared Utilities

All GAppScript shared code **must** follow these constraints:
- ES5 syntax only (no `let`, `const`, arrow functions, template literals)
- IIFE pattern for namespacing
- No `import`/`require`/`export`
- Pure functions where possible

**`shared/gappscript/Logger.gs`**
```javascript
/**
 * LoggerUtil — Structured logging for GAppScript services.
 * Usage: LoggerUtil.info("message"), LoggerUtil.error("message", errorObj)
 */
var LoggerUtil = (function () {
  var SERVICE_NAME = "engineering-os";

  function _format(level, message, data) {
    var entry = {
      timestamp: new Date().toISOString(),
      level: level,
      service: SERVICE_NAME,
      message: message
    };
    if (data) {
      entry.data = data;
    }
    return JSON.stringify(entry);
  }

  function info(message, data) {
    Logger.log(_format("INFO", message, data));
  }

  function warn(message, data) {
    Logger.log(_format("WARN", message, data));
  }

  function error(message, data) {
    Logger.log(_format("ERROR", message, data));
  }

  function debug(message, data) {
    Logger.log(_format("DEBUG", message, data));
  }

  return {
    info: info,
    warn: warn,
    error: error,
    debug: debug
  };
})();
```

**`shared/gappscript/HttpClient.gs`**
```javascript
/**
 * HttpClient — Standardized HTTP calls for GAppScript services.
 * Usage: HttpClient.get(url, headers), HttpClient.post(url, payload, headers)
 */
var HttpClient = (function () {

  function _request(method, url, payload, headers) {
    var options = {
      method: method,
      contentType: "application/json",
      muteHttpExceptions: true,
      headers: headers || {}
    };

    if (payload && (method === "post" || method === "put" || method === "patch")) {
      options.payload = JSON.stringify(payload);
    }

    LoggerUtil.debug("HTTP " + method.toUpperCase() + " " + url);

    var response = UrlFetchApp.fetch(url, options);
    var code = response.getResponseCode();
    var body = response.getContentText();

    if (code >= 400) {
      LoggerUtil.error("HTTP " + code + " from " + url, { body: body.substring(0, 500) });
      throw new Error("HTTP " + code + ": " + body.substring(0, 200));
    }

    return {
      code: code,
      body: body,
      json: function () { return JSON.parse(body); }
    };
  }

  return {
    get: function (url, headers) { return _request("get", url, null, headers); },
    post: function (url, payload, headers) { return _request("post", url, payload, headers); },
    put: function (url, payload, headers) { return _request("put", url, payload, headers); },
    patch: function (url, payload, headers) { return _request("patch", url, payload, headers); },
    del: function (url, headers) { return _request("delete", url, null, headers); }
  };
})();
```

**`shared/gappscript/Retry.gs`**
```javascript
/**
 * RetryUtil — Retry logic with exponential backoff for GAppScript services.
 * Usage: RetryUtil.run(function, maxRetries, delayMs)
 */
var RetryUtil = (function () {

  function run(fn, maxRetries, initialDelayMs) {
    var retries = maxRetries || 3;
    var delay = initialDelayMs || 1000;

    for (var attempt = 1; attempt <= retries; attempt++) {
      try {
        return fn();
      } catch (e) {
        LoggerUtil.warn("Attempt " + attempt + "/" + retries + " failed: " + e.message);

        if (attempt === retries) {
          LoggerUtil.error("All " + retries + " attempts exhausted");
          throw e;
        }

        var sleepTime = delay * Math.pow(2, attempt - 1);
        LoggerUtil.debug("Retrying in " + sleepTime + "ms");
        Utilities.sleep(sleepTime);
      }
    }
  }

  return {
    run: run
  };
})();
```

### 4.3 PowerShell Shared Module

**`shared/powershell/CommonUtils.psm1`**
```powershell
<#
.SYNOPSIS
    Common utilities for Engineering OS PowerShell services.
#>

function Write-ServiceLog {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$Message,
        [ValidateSet("INFO","WARN","ERROR","DEBUG")][string]$Level = "INFO",
        [hashtable]$Data = @{}
    )

    $entry = @{
        timestamp = (Get-Date).ToUniversalTime().ToString("o")
        level     = $Level
        service   = $MyInvocation.ScriptName | Split-Path -Leaf
        message   = $Message
    }
    if ($Data.Count -gt 0) { $entry.data = $Data }

    $entry | ConvertTo-Json -Compress | Write-Output
}

function Invoke-WithRetry {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][scriptblock]$ScriptBlock,
        [int]$MaxRetries = 3,
        [int]$InitialDelayMs = 1000
    )

    for ($attempt = 1; $attempt -le $MaxRetries; $attempt++) {
        try {
            return & $ScriptBlock
        }
        catch {
            Write-ServiceLog "Attempt $attempt/$MaxRetries failed: $_" -Level WARN
            if ($attempt -eq $MaxRetries) { throw }
            $sleep = $InitialDelayMs * [math]::Pow(2, $attempt - 1)
            Start-Sleep -Milliseconds $sleep
        }
    }
}

Export-ModuleMember -Function Write-ServiceLog, Invoke-WithRetry
```

### 4.4 Bash Shared Functions

**`shared/bash/common.sh`**
```bash
#!/usr/bin/env bash
# Common utilities for Engineering OS Bash services.
# Source this file: source "$(dirname "$0")/generated/common.sh"

set -euo pipefail

log() {
  local level="${1:-INFO}"
  local message="${2:-}"
  local timestamp
  timestamp=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

  printf '{"timestamp":"%s","level":"%s","service":"%s","message":"%s"}\n' \
    "$timestamp" "$level" "$(basename "$0")" "$message"
}

log_info()  { log "INFO"  "$1"; }
log_warn()  { log "WARN"  "$1"; }
log_error() { log "ERROR" "$1"; }

retry() {
  local max_retries="${1:-3}"
  local delay="${2:-1}"
  shift 2
  local cmd=("$@")

  for attempt in $(seq 1 "$max_retries"); do
    if "${cmd[@]}"; then
      return 0
    fi
    log_warn "Attempt $attempt/$max_retries failed"
    if [ "$attempt" -lt "$max_retries" ]; then
      sleep "$delay"
      delay=$((delay * 2))
    fi
  done

  log_error "All $max_retries attempts exhausted"
  return 1
}
```

### 4.5 Shared Schemas

**`shared/schemas/logging-format.json`**
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "Engineering OS Log Entry",
  "type": "object",
  "required": ["timestamp", "level", "service", "message"],
  "properties": {
    "timestamp": { "type": "string", "format": "date-time" },
    "level": { "type": "string", "enum": ["DEBUG", "INFO", "WARN", "ERROR"] },
    "service": { "type": "string" },
    "message": { "type": "string" },
    "data": { "type": "object" }
  }
}
```

**`shared/schemas/error-codes.json`**
```json
{
  "E1000": "Configuration missing or invalid",
  "E1001": "API key not found in environment/properties",
  "E2000": "HTTP request failed",
  "E2001": "Rate limit exceeded",
  "E2002": "Authentication failed",
  "E3000": "Data validation error",
  "E3001": "Required field missing",
  "E9000": "Unknown / unhandled error"
}
```

---

## 5. Phase 3 — Bundler System

> **Goal:** Build a generic bundler that reads `service.json` and copies the correct shared files per runtime.
> **Duration:** Day 5–7

### 5.1 Bundler Architecture

```mermaid
flowchart TD
    CMD["npm run bundle --service=X"]
    CMD --> DISPATCH["tools/bundle.js<br/>(dispatcher)"]
    DISPATCH -->|reads| SJ["services/X/service.json"]
    SJ -->|runtime: gappscript| BG["bundlers/gappscript.js"]
    SJ -->|runtime: python| BP["bundlers/python.js"]
    SJ -->|runtime: powershell| BPS["bundlers/powershell.js"]
    SJ -->|runtime: bash| BB["bundlers/bash.js"]

    BG -->|copy .gs files| GEN1["services/X/src/generated/"]
    BP -->|copy schemas| GEN2["services/X/src/generated/"]
    BPS -->|copy .psm1 files| GEN3["services/X/src/generated/"]
    BB -->|copy .sh files| GEN4["services/X/src/generated/"]
```

### 5.2 Master Bundler Dispatcher

**`tools/bundle.js`**
```javascript
const fs = require("fs");
const path = require("path");

// ── Parse arguments ──
const args = process.argv.slice(2);
const serviceFlag = args.find(a => a.startsWith("--service="));
const allFlag = args.includes("--all");

const rootDir = path.resolve(__dirname, "..");
const servicesDir = path.join(rootDir, "services");
const registryPath = path.join(rootDir, "services.json");

// ── Load registry ──
function loadRegistry() {
  if (!fs.existsSync(registryPath)) {
    console.error("ERROR: services.json not found at project root.");
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(registryPath, "utf-8"));
}

// ── Load service manifest ──
function loadServiceManifest(serviceName) {
  const manifestPath = path.join(servicesDir, serviceName, "service.json");
  if (!fs.existsSync(manifestPath)) {
    console.error(`ERROR: service.json not found for '${serviceName}'`);
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
}

// ── Bundle one service ──
function bundleService(serviceName) {
  const manifest = loadServiceManifest(serviceName);
  const runtime = manifest.runtime;

  const bundlerPath = path.join(__dirname, "bundlers", `${runtime}.js`);
  if (!fs.existsSync(bundlerPath)) {
    console.error(`ERROR: No bundler found for runtime '${runtime}'`);
    process.exit(1);
  }

  const bundler = require(bundlerPath);
  console.log(`\n⚡ Bundling '${serviceName}' (${runtime})`);
  bundler.bundle(serviceName, manifest, rootDir);
  console.log(`✅ '${serviceName}' bundled successfully`);
}

// ── Main ──
if (serviceFlag) {
  const serviceName = serviceFlag.split("=")[1];
  bundleService(serviceName);
} else if (allFlag) {
  const registry = loadRegistry();
  Object.keys(registry).forEach(bundleService);
} else {
  console.log("Usage:");
  console.log("  node tools/bundle.js --service=<name>");
  console.log("  node tools/bundle.js --all");
  process.exit(1);
}
```

### 5.3 Runtime-Specific Bundlers

**`tools/bundlers/gappscript.js`**
```javascript
const fs = require("fs");
const path = require("path");

function bundle(serviceName, manifest, rootDir) {
  const sharedDir = path.join(rootDir, "shared", "gappscript");
  const targetDir = path.join(rootDir, "services", serviceName, "src", "generated");

  // Clean and recreate
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true });
  }
  fs.mkdirSync(targetDir, { recursive: true });

  // Copy shared GAppScript files
  const sharedFiles = manifest.shared || [];

  if (sharedFiles.length === 0) {
    // Copy all if no filter specified
    fs.readdirSync(sharedDir).forEach(file => {
      fs.copyFileSync(path.join(sharedDir, file), path.join(targetDir, file));
      console.log(`  📦 ${file}`);
    });
  } else {
    // Copy only declared dependencies
    sharedFiles.forEach(name => {
      const fileName = name + ".gs";
      const src = path.join(sharedDir, fileName);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(targetDir, fileName));
        console.log(`  📦 ${fileName}`);
      } else {
        console.warn(`  ⚠️  Shared file '${fileName}' not found — skipping`);
      }
    });
  }
}

module.exports = { bundle };
```

**`tools/bundlers/powershell.js`**
```javascript
const fs = require("fs");
const path = require("path");

function bundle(serviceName, manifest, rootDir) {
  const sharedDir = path.join(rootDir, "shared", "powershell");
  const schemasDir = path.join(rootDir, "shared", "schemas");
  const targetDir = path.join(rootDir, "services", serviceName, "src", "generated");

  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true });
  }
  fs.mkdirSync(targetDir, { recursive: true });

  // Copy PS modules
  if (fs.existsSync(sharedDir)) {
    fs.readdirSync(sharedDir).forEach(file => {
      fs.copyFileSync(path.join(sharedDir, file), path.join(targetDir, file));
      console.log(`  📦 ${file}`);
    });
  }

  // Copy schemas
  if (fs.existsSync(schemasDir)) {
    fs.readdirSync(schemasDir).forEach(file => {
      fs.copyFileSync(path.join(schemasDir, file), path.join(targetDir, file));
      console.log(`  📦 ${file} (schema)`);
    });
  }
}

module.exports = { bundle };
```

**`tools/bundlers/bash.js`**
```javascript
const fs = require("fs");
const path = require("path");

function bundle(serviceName, manifest, rootDir) {
  const sharedDir = path.join(rootDir, "shared", "bash");
  const targetDir = path.join(rootDir, "services", serviceName, "src", "generated");

  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true });
  }
  fs.mkdirSync(targetDir, { recursive: true });

  if (fs.existsSync(sharedDir)) {
    fs.readdirSync(sharedDir).forEach(file => {
      const src = path.join(sharedDir, file);
      const dest = path.join(targetDir, file);
      fs.copyFileSync(src, dest);
      // Preserve executable bit
      fs.chmodSync(dest, 0o755);
      console.log(`  📦 ${file}`);
    });
  }
}

module.exports = { bundle };
```

**`tools/bundlers/python.js`**
```javascript
const fs = require("fs");
const path = require("path");

function bundle(serviceName, manifest, rootDir) {
  const schemasDir = path.join(rootDir, "shared", "schemas");
  const targetDir = path.join(rootDir, "services", serviceName, "src", "generated");

  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true });
  }
  fs.mkdirSync(targetDir, { recursive: true });

  // Python services get shared schemas only
  // (Python has its own package management for shared logic)
  if (fs.existsSync(schemasDir)) {
    fs.readdirSync(schemasDir).forEach(file => {
      fs.copyFileSync(path.join(schemasDir, file), path.join(targetDir, file));
      console.log(`  📦 ${file} (schema)`);
    });
  }
}

module.exports = { bundle };
```

---

## 6. Phase 4 — Service Registry & Orchestration

> **Goal:** Create the service registry and deploy dispatcher so root commands work for all runtimes.
> **Duration:** Day 7–9

### 6.1 Service Registry

**`services.json`**
```json
{
  "lead-hubspot-sync": {
    "runtime": "gappscript",
    "deploy": "clasp",
    "description": "HubSpot ↔ Sheets CRM sync"
  },
  "email-engine": {
    "runtime": "gappscript",
    "deploy": "clasp",
    "description": "Automated email campaigns via Gmail"
  },
  "data-exporter": {
    "runtime": "python",
    "deploy": "manual",
    "description": "Export and transform datasets"
  },
  "system-maintenance": {
    "runtime": "powershell",
    "deploy": "manual",
    "description": "Windows system health checks"
  },
  "log-rotator": {
    "runtime": "bash",
    "deploy": "cron",
    "description": "Rotate and archive log files"
  }
}
```

### 6.2 Deploy Dispatcher

**`tools/deploy.js`**
```javascript
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const serviceFlag = args.find(a => a.startsWith("--service="));
const allFlag = args.includes("--all");
const dryRun = args.includes("--dry-run");

const rootDir = path.resolve(__dirname, "..");
const registryPath = path.join(rootDir, "services.json");
const registry = JSON.parse(fs.readFileSync(registryPath, "utf-8"));

function deployService(name) {
  const meta = registry[name];
  if (!meta) {
    console.error(`ERROR: Service '${name}' not found in services.json`);
    process.exit(1);
  }

  console.log(`\n🚀 Deploying '${name}' (${meta.runtime})`);

  // Step 1: Bundle
  const bundleCmd = `node tools/bundle.js --service=${name}`;
  console.log(`  → ${bundleCmd}`);
  if (!dryRun) execSync(bundleCmd, { cwd: rootDir, stdio: "inherit" });

  // Step 2: Runtime-specific deploy
  const serviceDir = path.join(rootDir, "services", name);

  switch (meta.deploy) {
    case "clasp":
      const pushCmd = "clasp push";
      console.log(`  → ${pushCmd}`);
      if (!dryRun) execSync(pushCmd, { cwd: serviceDir, stdio: "inherit" });
      break;

    case "make":
      const makeCmd = "make deploy";
      console.log(`  → ${makeCmd}`);
      if (!dryRun) execSync(makeCmd, { cwd: serviceDir, stdio: "inherit" });
      break;

    case "manual":
      console.log(`  ℹ️  Manual deployment — run from service directory`);
      break;

    case "cron":
      console.log(`  ℹ️  Cron deployment — update crontab manually`);
      break;

    default:
      console.warn(`  ⚠️  Unknown deploy method: '${meta.deploy}'`);
  }

  console.log(`✅ '${name}' deploy complete`);
}

// ── Main ──
if (serviceFlag) {
  deployService(serviceFlag.split("=")[1]);
} else if (allFlag) {
  Object.keys(registry).forEach(deployService);
} else {
  console.log("Usage:");
  console.log("  node tools/deploy.js --service=<name>");
  console.log("  node tools/deploy.js --all");
  console.log("  node tools/deploy.js --service=<name> --dry-run");
}
```

### 6.3 Service Scaffolder

**`tools/scaffold.js`**
```javascript
const fs = require("fs");
const path = require("path");
const readline = require("readline");

const rootDir = path.resolve(__dirname, "..");
const templatesDir = path.join(rootDir, "templates");
const servicesDir = path.join(rootDir, "services");
const registryPath = path.join(rootDir, "services.json");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise(resolve => rl.question(q, resolve));

async function main() {
  const name = await ask("Service name (kebab-case): ");
  const runtime = await ask("Runtime (gappscript/python/powershell/bash): ");
  const description = await ask("Description: ");
  rl.close();

  const templateDir = path.join(templatesDir, runtime);
  const targetDir = path.join(servicesDir, name);

  if (!fs.existsSync(templateDir)) {
    console.error(`ERROR: No template for runtime '${runtime}'`);
    process.exit(1);
  }

  if (fs.existsSync(targetDir)) {
    console.error(`ERROR: Service '${name}' already exists`);
    process.exit(1);
  }

  // Copy template
  fs.cpSync(templateDir, targetDir, { recursive: true });

  // Update service.json
  const manifestPath = path.join(targetDir, "service.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
  manifest.name = name;
  manifest.description = description;
  manifest.created = new Date().toISOString().split("T")[0];
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  // Update registry
  const registry = JSON.parse(fs.readFileSync(registryPath, "utf-8"));
  registry[name] = { runtime, deploy: manifest.deploy || "manual", description };
  fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2));

  console.log(`\n✅ Service '${name}' created at services/${name}/`);
  console.log(`   Runtime: ${runtime}`);
  console.log(`   Registry: updated`);
}

main();
```

### 6.4 List Services Utility

**`tools/list-services.js`**
```javascript
const fs = require("fs");
const path = require("path");

const registryPath = path.join(__dirname, "..", "services.json");
const registry = JSON.parse(fs.readFileSync(registryPath, "utf-8"));

console.log("\n📋 Engineering OS — Registered Services\n");
console.log("  Name                    Runtime      Deploy    Description");
console.log("  " + "─".repeat(75));

Object.entries(registry).forEach(([name, meta]) => {
  const n = name.padEnd(24);
  const r = meta.runtime.padEnd(12);
  const d = (meta.deploy || "manual").padEnd(9);
  console.log(`  ${n}${r}${d} ${meta.description}`);
});

console.log(`\n  Total: ${Object.keys(registry).length} services\n`);
```

---

## 7. Phase 5 — CI/CD Pipeline

> **Goal:** Automate validation on PR and deployment on merge to `main`.
> **Duration:** Day 10–14

### 7.1 CI Architecture

```mermaid
flowchart TD
    subgraph "PR Event"
        PR[Pull Request] --> VALIDATE["validate.yml<br/>Lint + Structure"]
        PR --> TEST["test.yml<br/>Per-Runtime Tests"]
    end

    subgraph "Push to main"
        PUSH[Merge to main] --> DETECT["Change Detection<br/>git diff"]
        DETECT --> MATRIX["Matrix Deploy"]
        MATRIX --> D1["Deploy GAppScript services"]
        MATRIX --> D2["Deploy Python services"]
        MATRIX --> D3["Deploy Shell services"]
    end
```

### 7.2 Validation Workflow (PRs)

**`.github/workflows/validate.yml`**
```yaml
name: Validate

on:
  pull_request:
    branches: [main]

jobs:
  structure:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Validate structure
        run: node tools/validate.js

      - name: Check generated/ not committed
        run: |
          if find services -name "generated" -type d | grep -q .; then
            echo "ERROR: generated/ directories should not be committed"
            find services -name "generated" -type d
            exit 1
          fi
```

### 7.3 Test Workflow (PRs)

**`.github/workflows/test.yml`**
```yaml
name: Test

on:
  pull_request:
    branches: [main]

jobs:
  detect-changes:
    runs-on: ubuntu-latest
    outputs:
      gappscript: ${{ steps.changes.outputs.gappscript }}
      python: ${{ steps.changes.outputs.python }}
      powershell: ${{ steps.changes.outputs.powershell }}
      bash: ${{ steps.changes.outputs.bash }}
    steps:
      - uses: actions/checkout@v4
      - uses: dorny/paths-filter@v3
        id: changes
        with:
          filters: |
            gappscript:
              - 'services/**/src/**/*.gs'
              - 'shared/gappscript/**'
            python:
              - 'services/**/src/**/*.py'
            powershell:
              - 'services/**/src/**/*.ps1'
              - 'shared/powershell/**'
            bash:
              - 'services/**/src/**/*.sh'
              - 'shared/bash/**'

  test-gappscript:
    needs: detect-changes
    if: needs.detect-changes.outputs.gappscript == 'true'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm install --save-dev jest
      - run: npx jest --passWithNoTests services/**/tests/*.test.js

  test-python:
    needs: detect-changes
    if: needs.detect-changes.outputs.python == 'true'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install pytest
      - run: pytest services/**/tests/ -v

  test-powershell:
    needs: detect-changes
    if: needs.detect-changes.outputs.powershell == 'true'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: |
          Install-Module -Name Pester -Force -Scope CurrentUser
          Invoke-Pester services/**/tests/*.Tests.ps1 -Output Detailed
        shell: pwsh

  test-bash:
    needs: detect-changes
    if: needs.detect-changes.outputs.bash == 'true'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: sudo apt-get install -y bats
      - run: bats services/**/tests/*.bats
```

### 7.4 Deploy Workflow (Main Branch)

**`.github/workflows/deploy.yml`**
```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  detect-services:
    runs-on: ubuntu-latest
    outputs:
      changed: ${{ steps.detect.outputs.services }}
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 2

      - name: Detect changed services
        id: detect
        run: |
          CHANGED=$(git diff --name-only HEAD~1 HEAD | \
            grep "^services/" | \
            cut -d'/' -f2 | \
            sort -u | \
            jq -R -s -c 'split("\n") | map(select(. != ""))')
          echo "services=$CHANGED" >> $GITHUB_OUTPUT
          echo "Changed services: $CHANGED"

  deploy-gappscript:
    needs: detect-services
    if: needs.detect-services.outputs.changed != '[]'
    runs-on: ubuntu-latest
    strategy:
      matrix:
        service: ${{ fromJson(needs.detect-services.outputs.changed) }}
    steps:
      - uses: actions/checkout@v4

      - name: Check if GAppScript service
        id: check
        run: |
          RUNTIME=$(jq -r '.runtime' services/${{ matrix.service }}/service.json 2>/dev/null || echo "unknown")
          echo "runtime=$RUNTIME" >> $GITHUB_OUTPUT

      - name: Setup Node
        if: steps.check.outputs.runtime == 'gappscript'
        uses: actions/setup-node@v4
        with: { node-version: 20 }

      - name: Bundle shared code
        if: steps.check.outputs.runtime == 'gappscript'
        run: node tools/bundle.js --service=${{ matrix.service }}

      - name: Setup clasp credentials
        if: steps.check.outputs.runtime == 'gappscript'
        run: echo '${{ secrets.CLASP_CREDENTIALS }}' > ~/.clasprc.json

      - name: Deploy to GAppScript
        if: steps.check.outputs.runtime == 'gappscript'
        run: |
          npm install -g @google/clasp
          cd services/${{ matrix.service }}
          clasp push
```

---

## 8. Phase 6 — Testing Framework

> **Goal:** Establish one test per shared utility, one test per service. Prove testability.
> **Duration:** Day 12–16

### 8.1 Testing Strategy by Runtime

| Runtime | Framework | Shared Testable? | Service Testable? |
|---------|-----------|-------------------|-------------------|
| GAppScript | Jest | ✅ Pure functions (mock GAppScript globals) | ✅ Logic functions only |
| Python | pytest | ✅ Direct import | ✅ Standard |
| PowerShell | Pester | ✅ Import-Module | ✅ Standard |
| Bash | bats | ✅ Source and call | ✅ Standard |

### 8.2 GAppScript Test Example (Jest)

**`services/lead-hubspot-sync/tests/HubspotClient.test.js`**
```javascript
// Mock GAppScript globals before loading
global.Logger = { log: jest.fn() };
global.UrlFetchApp = { fetch: jest.fn() };
global.PropertiesService = {
  getScriptProperties: () => ({
    getProperty: jest.fn(key => `mock-${key}`)
  })
};
global.Utilities = { sleep: jest.fn() };

// Load shared code (simulates bundle)
eval(require("fs").readFileSync("../../shared/gappscript/Logger.gs", "utf-8"));
eval(require("fs").readFileSync("../../shared/gappscript/Retry.gs", "utf-8"));

describe("RetryUtil", () => {
  test("returns result on first success", () => {
    const result = RetryUtil.run(() => "ok", 3, 100);
    expect(result).toBe("ok");
  });

  test("retries on failure and eventually succeeds", () => {
    let attempts = 0;
    const result = RetryUtil.run(() => {
      attempts++;
      if (attempts < 3) throw new Error("fail");
      return "recovered";
    }, 3, 10);

    expect(result).toBe("recovered");
    expect(attempts).toBe(3);
  });

  test("throws after max retries exhausted", () => {
    expect(() => {
      RetryUtil.run(() => { throw new Error("persistent"); }, 2, 10);
    }).toThrow("persistent");
  });
});
```

### 8.3 PowerShell Test Example (Pester)

**`services/system-maintenance/tests/Main.Tests.ps1`**
```powershell
BeforeAll {
    Import-Module "$PSScriptRoot/../src/generated/CommonUtils.psm1" -Force
}

Describe "Write-ServiceLog" {
    It "outputs valid JSON" {
        $output = Write-ServiceLog -Message "test" -Level "INFO" | ConvertFrom-Json
        $output.level | Should -Be "INFO"
        $output.message | Should -Be "test"
        $output.timestamp | Should -Not -BeNullOrEmpty
    }
}

Describe "Invoke-WithRetry" {
    It "returns on first success" {
        $result = Invoke-WithRetry -ScriptBlock { "ok" } -MaxRetries 3
        $result | Should -Be "ok"
    }

    It "retries and succeeds" {
        $script:count = 0
        $result = Invoke-WithRetry -ScriptBlock {
            $script:count++
            if ($script:count -lt 3) { throw "fail" }
            "recovered"
        } -MaxRetries 3 -InitialDelayMs 10
        $result | Should -Be "recovered"
    }
}
```

---

## 9. Deployment Guide

### 9.1 Deployment Matrix

| Service Type | Tool | Command | Target |
|---|---|---|---|
| GAppScript | clasp | `clasp push` | Google Apps Script |
| Python | pip / manual | `make deploy` | Server / Cloud Function |
| PowerShell | manual | `make deploy` | Task Scheduler / Azure |
| Bash | manual / scp | `make deploy` | Cron / Server |

### 9.2 GAppScript Deployment (Step-by-Step)

**First-Time Setup:**
```bash
# 1. Install clasp globally
npm install -g @google/clasp

# 2. Login to Google account
clasp login

# 3. Navigate to service
cd services/lead-hubspot-sync

# 4. Create or clone GAppScript project
clasp create --title "lead-hubspot-sync" --type standalone
# OR
clasp clone <scriptId>

# 5. Verify .clasp.json exists (git-ignored)
cat .clasp.json
```

**Ongoing Deployment:**
```bash
# From root
npm run deploy:lead-hubspot

# OR from service directory
cd services/lead-hubspot-sync
npm run deploy
```

### 9.3 Python Service Deployment

**`services/data-exporter/Makefile`**
```makefile
.PHONY: install run test deploy clean

install:
	python -m venv .venv
	.venv/bin/pip install -r requirements.txt

run:
	.venv/bin/python src/main.py

test:
	.venv/bin/pytest tests/ -v

deploy:
	@echo "Deploy method: manual / scp / cloud function upload"
	@echo "Override this target per environment"

clean:
	rm -rf .venv __pycache__ src/__pycache__
```

### 9.4 PowerShell Service Deployment

**`services/system-maintenance/Makefile`**
```makefile
.PHONY: run test deploy

run:
	pwsh -File src/Main.ps1

test:
	pwsh -Command "Invoke-Pester tests/ -Output Detailed"

deploy:
	@echo "Deploy: Copy to target machine or register as Scheduled Task"
```

### 9.5 Bash Service Deployment

**`services/log-rotator/Makefile`**
```makefile
.PHONY: run test deploy

run:
	bash src/main.sh

test:
	bats tests/

deploy:
	@echo "Deploy: Install crontab entry"
	@echo "Example: crontab -e"
	@echo "0 2 * * * /path/to/services/log-rotator/src/main.sh"
```

### 9.6 Secret Management

```mermaid
flowchart LR
    subgraph "Local Development"
        ENV[".env files<br/>(git-ignored)"]
        CLASP[".clasp.json<br/>(git-ignored)"]
        PROPS["GAppScript Script Properties<br/>(in GAppScript editor)"]
    end

    subgraph "CI/CD"
        GHS["GitHub Secrets<br/>CLASP_CREDENTIALS<br/>API keys"]
    end

    subgraph "Production"
        SP["GAppScript Script Properties"]
        EV["Environment Variables"]
        KV["Key Vault / SSM"]
    end

    ENV -->|local| PROPS
    CLASP -->|local| PROPS
    GHS -->|CI| SP
    GHS -->|CI| EV
```

| Secret Type | Local | CI/CD | Production |
|---|---|---|---|
| GAppScript Script ID | `.clasp.json` (git-ignored) | GitHub Secret | N/A |
| GAppScript Auth | `~/.clasprc.json` | `CLASP_CREDENTIALS` secret | N/A |
| API Keys | GAppScript Script Properties | GitHub Secrets → Script Properties | Script Properties |
| DB Credentials | `.env` file | GitHub Secrets | Env vars / Key Vault |

---

## 10. README Templates

### 10.1 Root README

**`README.md`**
```markdown
# 🏗 Engineering OS

A polyglot monorepo for managing automation services across
Google Apps Script, Python, PowerShell, and Bash.

## Quick Start

    npm run list                    # List all services
    npm run bundle --service=NAME   # Bundle shared code
    npm run deploy:lead-hubspot          # Deploy specific service
    npm run new                     # Scaffold new service

## Architecture

    services/       Individual deployable services
    shared/         Reusable code per runtime
    tools/          Build, bundle, deploy tooling
    templates/      Service scaffolding templates
    docs/           Architecture docs & ADRs

## Services

| Service | Runtime | Description |
|---------|---------|-------------|
| lead-hubspot-sync | GAppScript | HubSpot ↔ Sheets CRM sync |
| email-engine | GAppScript | Automated email campaigns |
| data-exporter | Python | Dataset export & transform |
| system-maintenance | PowerShell | Windows health checks |
| log-rotator | Bash | Log rotation & archival |

## Adding a New Service

    npm run new

Follow the prompts. The scaffolder creates the folder structure,
service manifest, and updates the registry.

## Deployment

- **GAppScript services** deploy via `clasp push`
- **Python/Shell/PS** deploy via `make deploy` in service directory
- **CI** auto-deploys changed services on merge to `main`

See [docs/architecture.md](docs/architecture.md) for full details.
```

### 10.2 Service README Template

Each service gets a README following this structure:

**`templates/README-template.md`**
```markdown
# {service-name}

> {one-line description}

## Overview

{2-3 sentences explaining what this service does and why it exists.}

## Runtime

- **Type:** {gappscript | python | powershell | bash}
- **Deploy:** {clasp | make | manual | cron}
- **Owner:** {name}

## Setup

### Prerequisites

{list of required tools, accounts, permissions}

### Local Development

    {step-by-step commands to get running locally}

### Configuration

| Property | Source | Description |
|----------|--------|-------------|
| API_KEY | Script Properties | HubSpot API key |

## Usage

    {primary run command}

## Testing

    {test command}

## Deployment

    {deploy command}

## Dependencies

- **Shared:** {list shared modules used}
- **External:** {external APIs or services}
```

---

## 11. Configuration & Secrets

### 11.1 Per-Service Config Convention

Each service manages its own configuration. The convention varies by runtime:

| Runtime | Config Location | Format |
|---|---|---|
| GAppScript | Script Properties (GAppScript editor) | Key-value |
| Python | `.env` + `config.py` | Environment variables |
| PowerShell | `config.json` or parameters | JSON / Params |
| Bash | `.env` or exported vars | Shell variables |

### 11.2 Config Template Example

**GAppScript — `services/lead-hubspot-sync/src/Config.gs`**
```javascript
var Config = (function () {
  function get(key) {
    var value = PropertiesService.getScriptProperties().getProperty(key);
    if (!value) {
      throw new Error("E1001: Config key '" + key + "' not found");
    }
    return value;
  }

  return {
    hubspotApiKey: function () { return get("HUBSPOT_API_KEY"); },
    targetSheetId: function () { return get("TARGET_SHEET_ID"); },
    syncInterval: function () { return get("SYNC_INTERVAL_MINUTES") || "30"; }
  };
})();
```

---

## 12. Roadmap

### Phase Timeline

```mermaid
gantt
    title Engineering OS Build Roadmap
    dateFormat  YYYY-MM-DD
    axisFormat  %b %d

    section Foundation
    Phase 1 - Skeleton           :p1, 2026-02-26, 2d
    Phase 2 - Shared Layer       :p2, after p1, 3d

    section Tooling
    Phase 3 - Bundler System     :p3, after p2, 3d
    Phase 4 - Registry & Orch    :p4, after p3, 3d

    section Automation
    Phase 5 - CI/CD Pipeline     :p5, after p4, 5d
    Phase 6 - Testing Framework  :p6, after p4, 5d

    section Expansion
    Add 2nd GAppScript Service          :e1, after p5, 3d
    Add Python Service           :e2, after e1, 3d
    Add PS/Bash Service          :e3, after e2, 3d

    section Hardening
    Linting & Formatting         :h1, after e3, 2d
    Documentation Polish         :h2, after h1, 2d
    Production Readiness Review  :h3, after h2, 2d
```

### Milestones

| Week | Milestone | Deliverable |
|------|-----------|-------------|
| 1 | Foundation | Repo + 1 GAppScript service + shared layer + bundler |
| 2 | Orchestration | Service registry + deploy dispatcher + scaffolder |
| 3 | Automation | CI/CD pipelines + test stubs per runtime |
| 4 | Expansion | 2nd GAppScript service + Python service reusing shared |
| 5 | Hardening | Linting, docs polish, production readiness |
| 6 | Platform | PS/Bash services + full cross-runtime validation |

### Do NOT Add Yet (Until 5+ Services Exist)

- TypeScript build step for GAppScript
- Turborepo / Nx workspace orchestration
- Versioned shared packages
- Environment promotion (dev → staging → prod)
- Custom CLI framework
- Dashboard or monitoring service

---

*Last updated: February 2026*
*Architecture version: 1.0*
