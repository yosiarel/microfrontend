import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const appsDir = path.join(__dirname, 'apps');
let changedFiles = 0;

function walkDir(dir, callback) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const f of files) {
    if (f === 'node_modules' || f === '.next') continue;
    const dirPath = path.join(dir, f);
    const isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory) {
      walkDir(dirPath, callback);
    } else {
      if (dirPath.endsWith('.ts') || dirPath.endsWith('.tsx')) {
        callback(dirPath);
      }
    }
  }
}

walkDir(appsDir, (filePath) => {
  let content = fs.readFileSync(filePath, 'utf8');
  let hasChanges = false;

  // Replace @/shared/ with @cheerfully/shared/
  if (content.includes('@/shared/')) {
    content = content.replace(/['"]@\/shared\//g, (match) => match[0] + '@cheerfully/shared/');
    hasChanges = true;
  }

  // Also replace any cross-domain imports that might be broken if needed.
  // Wait, let's just focus on @/shared/ for now.

  if (hasChanges) {
    fs.writeFileSync(filePath, content, 'utf8');
    changedFiles++;
    console.log(`Updated ${filePath}`);
  }
});

console.log(`Successfully replaced imports in ${changedFiles} files!`);
