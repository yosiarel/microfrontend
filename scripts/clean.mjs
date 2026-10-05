/**
 * Menghapus artefak build dan cache lokal.
 *
 * Dibutuhkan karena dua hal pernah membuat perubahan tidak terlihat:
 * - cache Turborepo (`.turbo`) menyajikan hasil build lama, dan
 * - `.next` menyimpan tipe rute hasil generasi lama setelah rute dihapus.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const zones = ['main-zone', 'shop-zone', 'content-zone', 'admin-zone'];

const targets = [
  path.join(root, '.turbo'),
  ...zones.map((zone) => path.join(root, 'apps', zone, '.next')),
];

let removed = 0;
for (const target of targets) {
  if (!target.startsWith(root + path.sep)) {
    console.error('Dilewati karena di luar direktori proyek:', target);
    continue;
  }
  if (!fs.existsSync(target)) continue;
  fs.rmSync(target, { recursive: true, force: true });
  console.log('dihapus:', path.relative(root, target));
  removed++;
}

console.log(removed === 0 ? 'Tidak ada cache yang perlu dihapus.' : 'Selesai: ' + removed + ' direktori cache dihapus.');
