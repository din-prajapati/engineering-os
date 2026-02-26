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
    console.error("ERROR: Service '" + name + "' not found in services.json");
    process.exit(1);
  }

  console.log("\n🚀 Deploying '" + name + "' (" + meta.runtime + ")");

  // Step 1: Bundle
  const bundleCmd = "node tools/bundle.js --service=" + name;
  console.log("  → " + bundleCmd);
  if (!dryRun) execSync(bundleCmd, { cwd: rootDir, stdio: "inherit" });

  // Step 2: Runtime-specific deploy
  const serviceDir = path.join(rootDir, "services", name);

  switch (meta.deploy) {
    case "clasp":
      const claspPath = path.join(serviceDir, ".clasp.json");
      if (!dryRun && !fs.existsSync(claspPath)) {
        console.error("\n❌ .clasp.json not found. GAppScript setup required:");
        console.error("  1. npm install -g @google/clasp");
        console.error("  2. clasp login");
        console.error("  3. clasp create --title \"" + name + "\" --type standalone");
        console.error("  4. Copy .clasp.json.example to .clasp.json and add your scriptId");
        console.error("  5. Run: npm run deploy");
        process.exit(1);
      }
      if (!dryRun) {
        const clasp = JSON.parse(fs.readFileSync(claspPath, "utf-8"));
        if (!clasp.scriptId || clasp.scriptId === "YOUR_SCRIPT_ID_HERE") {
          console.error("\n❌ .clasp.json has invalid scriptId. Edit it and add your GAppScript project ID.");
          process.exit(1);
        }
      }
      const pushCmd = "clasp push";
      console.log("  → " + pushCmd);
      if (!dryRun) execSync(pushCmd, { cwd: serviceDir, stdio: "inherit" });
      break;

    case "make":
      const makeCmd = "make deploy";
      console.log("  → " + makeCmd);
      if (!dryRun) execSync(makeCmd, { cwd: serviceDir, stdio: "inherit" });
      break;

    case "manual":
      console.log("  ℹ️  Manual deployment — run from service directory");
      break;

    case "cron":
      console.log("  ℹ️  Cron deployment — update crontab manually");
      break;

    default:
      console.warn("  ⚠️  Unknown deploy method: '" + meta.deploy + "'");
  }

  console.log("✅ '" + name + "' deploy complete");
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
