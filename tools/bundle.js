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
    console.error("ERROR: service.json not found for '" + serviceName + "'");
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
}

// ── Bundle one service ──
function bundleService(serviceName) {
  const manifest = loadServiceManifest(serviceName);
  const runtime = manifest.runtime;

  const bundlerPath = path.join(__dirname, "bundlers", runtime + ".js");
  if (!fs.existsSync(bundlerPath)) {
    console.error("ERROR: No bundler found for runtime '" + runtime + "'");
    process.exit(1);
  }

  const bundler = require(bundlerPath);
  console.log("\n⚡ Bundling '" + serviceName + "' (" + runtime + ")");
  bundler.bundle(serviceName, manifest, rootDir);
  console.log("✅ '" + serviceName + "' bundled successfully");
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
