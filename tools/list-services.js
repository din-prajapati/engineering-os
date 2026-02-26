const fs = require("fs");
const path = require("path");

const registryPath = path.join(__dirname, "..", "services.json");

if (!fs.existsSync(registryPath)) {
  console.error("ERROR: services.json not found");
  process.exit(1);
}

const registry = JSON.parse(fs.readFileSync(registryPath, "utf-8"));

console.log("\n📋 Engineering OS — Registered Services\n");
console.log("  Name                    Runtime      Deploy    Description");
console.log("  " + "─".repeat(75));

Object.entries(registry).forEach(([name, meta]) => {
  const n = name.padEnd(24);
  const r = (meta.runtime || "").padEnd(12);
  const d = (meta.deploy || "manual").padEnd(9);
  console.log("  " + n + r + d + " " + (meta.description || ""));
});

console.log("\n  Total: " + Object.keys(registry).length + " services\n");
