/**
 * Validates clasp setup for GAppScript services.
 * Run: node tools/validate-clasp.js [--service=lead-hubspot-sync]
 */
const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const serviceFlag = args.find(a => a.startsWith("--service="));
const serviceName = serviceFlag ? serviceFlag.split("=")[1] : "lead-hubspot-sync";

const rootDir = path.resolve(__dirname, "..");
const serviceDir = path.join(rootDir, "services", serviceName);
const claspPath = path.join(serviceDir, ".clasp.json");
const examplePath = path.join(serviceDir, ".clasp.json.example");

function check(name, fn, failMsg) {
  try {
    const ok = fn();
    console.log(ok ? "  ✅ " + name : "  ❌ " + name + ": " + failMsg);
    return ok;
  } catch (e) {
    console.log("  ❌ " + name + ": " + (e.message || failMsg));
    return false;
  }
}

console.log("\n🔍 Validating clasp setup for '" + serviceName + "'\n");

const claspExists = fs.existsSync(claspPath);
let clasp = null;
if (claspExists) {
  try {
    clasp = JSON.parse(fs.readFileSync(claspPath, "utf-8"));
  } catch (e) {
    clasp = {};
  }
}

const checks = [
  check("Service directory exists", () => fs.existsSync(serviceDir), "Service not found"),
  check(".clasp.json exists", () => claspExists, "Copy from .clasp.json.example"),
  check(".clasp.json has valid scriptId", () => clasp && clasp.scriptId && clasp.scriptId !== "YOUR_SCRIPT_ID_HERE", "Edit .clasp.json and add your script ID"),
  check("rootDir points to src", () => clasp && clasp.rootDir === "src", "Set rootDir: \"src\" in .clasp.json"),
  check("src/generated/ has Logger.gs (run bundle first)", () => {
    const genPath = path.join(serviceDir, "src", "generated", "Logger.gs");
    return fs.existsSync(genPath);
  }, "Run: npm run bundle:lead-hubspot")
];

const allPass = checks.every(Boolean);

if (!allPass) {
  console.log("\n📋 Setup steps:");
  console.log("  1. npm install -g @google/clasp");
  console.log("  2. clasp login");
  console.log("  3. cd services/" + serviceName);
  console.log("  4. clasp create --title \"" + serviceName + "\" --type standalone");
  console.log("  5. Copy .clasp.json.example to .clasp.json (or clasp creates it)");
  console.log("  6. npm run deploy");
  console.log("");
  process.exit(1);
}

console.log("\n✅ clasp setup valid. Run: npm run deploy -- --service=" + serviceName + "\n");
process.exit(0);
