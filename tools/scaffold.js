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
    console.error("ERROR: No template for runtime '" + runtime + "'");
    process.exit(1);
  }

  if (fs.existsSync(targetDir)) {
    console.error("ERROR: Service '" + name + "' already exists");
    process.exit(1);
  }

  // Copy template
  fs.cpSync(templateDir, targetDir, { recursive: true });

  // Replace placeholders in all files
  function replaceInFile(filePath) {
    if (!fs.statSync(filePath).isFile()) return;
    const ext = path.extname(filePath);
    if ([".json", ".gs", ".js", ".py", ".ps1", ".sh", ".md"].indexOf(ext) === -1) return;
    let content = fs.readFileSync(filePath, "utf-8");
    content = content.replace(/new-service/g, name);
    content = content.replace(/New GAppScript service|New Python service|New PowerShell service|New Bash service/g, description);
    fs.writeFileSync(filePath, content);
  }
  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else replaceInFile(full);
    }
  }
  walk(targetDir);

  // Update service.json (ensure consistency)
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

  console.log("\n✅ Service '" + name + "' created at services/" + name + "/");
  console.log("   Runtime: " + runtime);
  console.log("   Registry: updated");
}

main();
