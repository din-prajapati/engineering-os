const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const servicesDir = path.join(rootDir, "services");
const registryPath = path.join(rootDir, "services.json");

function validate() {
  let hasErrors = false;

  // Check services.json exists
  if (!fs.existsSync(registryPath)) {
    console.error("ERROR: services.json not found at project root");
    hasErrors = true;
  } else {
    const registry = JSON.parse(fs.readFileSync(registryPath, "utf-8"));
    for (const name of Object.keys(registry)) {
      const serviceDir = path.join(servicesDir, name);
      const manifestPath = path.join(serviceDir, "service.json");
      if (!fs.existsSync(serviceDir)) {
        console.error("ERROR: Service directory missing: services/" + name);
        hasErrors = true;
      } else if (!fs.existsSync(manifestPath)) {
        console.error("ERROR: service.json missing for: " + name);
        hasErrors = true;
      }
    }
  }

  if (hasErrors) {
    process.exit(1);
  }
  console.log("✅ Structure validation passed");
}

validate();
