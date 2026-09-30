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

const appsDir = path.join(process.cwd(), 'apps');
let changedImports = 0;
walkDir(appsDir, (filePath) => {
  const content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('@/shared/')) {
    const updated = content.replace(/@\/shared\//g, '@cheerfully/shared/');
    fs.writeFileSync(filePath, updated, 'utf8');
    changedImports++;
  }
});
console.log(`Replaced @/shared/ imports in ${changedImports} files.`);

const zones = ['main-zone', 'shop-zone', 'content-zone', 'admin-zone'];
zones.forEach(zone => {
  const configPath = path.join(appsDir, zone, 'next.config.ts');
  if (fs.existsSync(configPath)) {
    let content = fs.readFileSync(configPath, 'utf8');
    if (!content.includes('transpilePackages')) {
      content = content.replace('const nextConfig: NextConfig = {', "const nextConfig: NextConfig = {\n  transpilePackages: ['@cheerfully/shared'],");
      fs.writeFileSync(configPath, content, 'utf8');
      console.log(`Updated next.config.ts in ${zone}`);
    }
  }
});
