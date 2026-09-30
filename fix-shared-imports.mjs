import fs from 'fs';
import path from 'path';

function walkDir(dir, callback) {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory) {
      walkDir(dirPath, callback);
    } else {
      if (dirPath.endsWith('.ts') || dirPath.endsWith('.tsx') || dirPath.endsWith('.css') || dirPath.endsWith('.json')) {
        callback(dirPath);
      }
    }
  });
}

const sharedDir = path.join(process.cwd(), 'packages', 'shared', 'src');
let changedImports = 0;
walkDir(sharedDir, (filePath) => {
  const content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('@/shared/')) {
    const updated = content.replace(/@\/shared\//g, '@cheerfully/shared/');
    fs.writeFileSync(filePath, updated, 'utf8');
    changedImports++;
  }
});
console.log(`Replaced @/shared/ imports in ${changedImports} files in packages/shared/src.`);
