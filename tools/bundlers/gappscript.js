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
      console.log("  📦 " + file);
    });
  } else {
    // Copy only declared dependencies
    sharedFiles.forEach(name => {
      const fileName = name + ".gs";
      const src = path.join(sharedDir, fileName);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(targetDir, fileName));
        console.log("  📦 " + fileName);
      } else {
        console.warn("  ⚠️  Shared file '" + fileName + "' not found — skipping");
      }
    });
  }
}

module.exports = { bundle };
