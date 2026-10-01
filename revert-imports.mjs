import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function walkDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file !== 'node_modules' && file !== '.next') {
        walkDir(fullPath);
      }
    } else {
      if (fullPath.endsWith('.ts') || fullPath.endsWith('.tsx') || fullPath.endsWith('.js') || fullPath.endsWith('.css')) {
        let content = fs.readFileSync(fullPath, 'utf8');
        let hasChanges = false;

        // REVERT back to @/shared/
        if (content.includes('@cheerfully/shared/')) {
          content = content.replace(/['"]@cheerfully\/shared\//g, (match) => match[0] + '@/shared/');
          hasChanges = true;
        }

        if (hasChanges) {
          fs.writeFileSync(fullPath, content, 'utf8');
          console.log(`Reverted imports in ${fullPath}`);
        }
      }
    }
  }
}

console.log("Reverting imports back to @/shared/ ...");
walkDir(path.join(__dirname, 'apps'));
walkDir(path.join(__dirname, 'packages'));
console.log("Done!");
