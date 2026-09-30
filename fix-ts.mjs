import fs from 'fs';
import path from 'path';

const zones = ['main-zone', 'shop-zone', 'content-zone', 'admin-zone'];
zones.forEach(zone => {
  const tsConfigPath = path.join(process.cwd(), 'apps', zone, 'tsconfig.json');
  if (fs.existsSync(tsConfigPath)) {
    let content = fs.readFileSync(tsConfigPath, 'utf8');
    if (!content.includes('@cheerfully/shared/*')) {
      content = content.replace('"@/*": ["./src/*"]', '"@/*": ["./src/*"],\n      "@cheerfully/shared/*": ["../../packages/shared/src/*"]');
      fs.writeFileSync(tsConfigPath, content, 'utf8');
      console.log(`Updated tsconfig.json in ${zone}`);
    }
  }
});
