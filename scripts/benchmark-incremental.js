/**
 * Benchmark satu iterasi INCREMENTAL BUILD untuk monorepo Micro-Frontend.
 *
 * Berbeda dari `benchmark-build.js` (skenario full build), skrip ini TIDAK
 * menghapus `.next` maupun `.turbo`. Cache dibiarkan hidup supaya Turborepo
 * dapat memulihkan zona yang tidak terpengaruh perubahan.
 *
 * Alur satu iterasi:
 *   1. tulis marker warna baru pada CSS halaman detail produk milik shop-zone;
 *   2. jalankan `turbo run build --summarize` tanpa --force;
 *   3. baca `cache.status` dan durasi tiap task dari .turbo/runs/*.json;
 *   4. catat ukuran .next dan .next/static tiap zona (sama seperti full build);
 *   5. validasi pola cache: shop-zone MISS, tiga zona lain HIT;
 *   6. tambahkan satu baris ke microfrontend-benchmark-incremental-results.csv.
 *
 * Pemakaian:
 *   node scripts/benchmark-incremental.js 0     (warm-up, tidak dicatat)
 *   node scripts/benchmark-incremental.js 1     (iterasi 1..30 dicatat)
 */

const { spawnSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');
const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');
const TURBO_DIR = path.join(ROOT_DIR, '.turbo');
const RUNS_DIR = path.join(TURBO_DIR, 'runs');
const CSV_FILE = path.join(ROOT_DIR, 'microfrontend-benchmark-incremental-results.csv');
const TARGET_FILE = path.join(
  ROOT_DIR,
  'apps',
  'shop-zone',
  'src',
  'app',
  '[locale]',
  '(public)',
  'shop',
  '[slug]',
  'ProductDetailPage.module.css',
);

const ITERATION = parseInt(process.argv[2], 10);
if (Number.isNaN(ITERATION) || ITERATION < 0) {
  console.error('Nomor iterasi wajib diisi, contoh: node scripts/benchmark-incremental.js 1');
  process.exit(1);
}

const CONCURRENCY = process.env.BENCHMARK_CONCURRENCY || '10';
const BASELINE_MARKER = '#f0c84d';
const markerFor = (iteration) => '#C8A0' + String(iteration).padStart(2, '0');
const TARGET_ZONE = 'shop-zone';

const ZONES = [
  { key: 'Main', dir: 'main-zone', taskId: 'main-zone#build' },
  { key: 'Shop', dir: 'shop-zone', taskId: 'shop-zone#build' },
  { key: 'Content', dir: 'content-zone', taskId: 'content-zone#build' },
  { key: 'Admin', dir: 'admin-zone', taskId: 'admin-zone#build' },
];

// Tujuh belas kolom pertama sama dengan CSV full build; sisanya khusus incremental.
const CSV_HEADER = [
  'Iteration',
  'Build_Time_Seconds',
  'Bundle_Size_KB',
  'Total_Static_KB',
  'Sum_Zone_Build_Sec',
  ...ZONES.map((zone) => `${zone.key}_Build_Sec`),
  ...ZONES.map((zone) => `${zone.key}_Size_KB`),
  ...ZONES.map((zone) => `${zone.key}_Static_KB`),
  ...ZONES.map((zone) => `${zone.key}_Cache`),
  'Valid',
  'Marker',
].join(',');

const zoneNextDir = (zone) => path.join(ROOT_DIR, 'apps', zone.dir, '.next');

function dirSizeBytes(dirPath) {
  let totalBytes = 0;
  if (!fs.existsSync(dirPath)) return totalBytes;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) totalBytes += dirSizeBytes(fullPath);
    else if (entry.isFile()) totalBytes += fs.statSync(fullPath).size;
  }
  return totalBytes;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(2)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

/** Menelusuri semua berkas di dalam sebuah direktori, rekursif. */
function walkFiles(dirPath, acc = []) {
  if (!fs.existsSync(dirPath)) return acc;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) walkFiles(fullPath, acc);
    else if (entry.isFile()) acc.push(fullPath);
  }
  return acc;
}

/** Memastikan marker benar-benar ikut terkompilasi ke keluaran zona target. */
function markerArtifacts(marker) {
  const needle = marker.toLowerCase();
  const found = [];
  for (const zone of ZONES) {
    for (const file of walkFiles(path.join(zoneNextDir(zone), 'static'))) {
      if (!/\.(css|js)$/.test(file)) continue;
      if (fs.readFileSync(file, 'utf8').toLowerCase().includes(needle)) {
        found.push(path.relative(ROOT_DIR, file).split(path.sep).join('/'));
      }
    }
  }
  return found;
}

/** Menulis marker baru; nilai lama wajib muncul tepat sekali. */
function applyMarker(iteration) {
  const previous = iteration === 0 ? BASELINE_MARKER : markerFor(iteration - 1);
  const next = markerFor(iteration);
  const content = fs.readFileSync(TARGET_FILE, 'utf8');
  const occurrences = content.split(previous).length - 1;
  if (occurrences !== 1) {
    throw new Error(`Marker ${previous} ditemukan ${occurrences} kali di ${path.relative(ROOT_DIR, TARGET_FILE)}; harus tepat 1.`);
  }
  fs.writeFileSync(TARGET_FILE, content.replace(previous, next), 'utf8');
  return next;
}

function runTurboBuild() {
  const turboBin = path.join(ROOT_DIR, 'node_modules', 'turbo', 'bin', 'turbo');
  const args = ['run', 'build', '--summarize', `--concurrency=${CONCURRENCY}`];
  const result = spawnSync(process.execPath, [turboBin, ...args], {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    env: {
      ...process.env,
      NEXT_TELEMETRY_DISABLED: '1',
      TURBO_TELEMETRY_DISABLED: '1',
      FORCE_COLOR: '0',
    },
  });
  for (const line of (result.stdout ?? '').split('\n')) if (line.trim()) console.log('      ' + line);
  for (const line of (result.stderr ?? '').split('\n')) if (line.trim()) console.error('      ' + line);
  if (result.status !== 0) throw new Error(`turbo run build gagal dengan kode keluar ${result.status}`);
}

function readRunSummary() {
  const candidates = fs
    .readdirSync(RUNS_DIR)
    .filter((name) => name.endsWith('.json'))
    .map((name) => ({ name, mtime: fs.statSync(path.join(RUNS_DIR, name)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  if (candidates.length === 0) throw new Error('Tidak ada ringkasan Turbo di .turbo/runs.');

  const summary = JSON.parse(fs.readFileSync(path.join(RUNS_DIR, candidates[0].name), 'utf8'));
  const tasks = new Map();
  for (const task of summary.tasks ?? []) {
    tasks.set(task.taskId, {
      status: task.cache?.status ?? 'UNKNOWN',
      durationSec: (task.execution?.endTime - task.execution?.startTime) / 1000,
      hash: task.hash ?? '',
    });
  }
  return { file: candidates[0].name, tasks };
}

(function main() {
  console.log('');
  console.log('='.repeat(60));
  console.log(`  INCREMENTAL ITERATION ${ITERATION}${ITERATION === 0 ? ' (warm-up, tidak dicatat)' : ''}`);
  console.log('='.repeat(60));
  console.log('');

  console.log('[1/4] Menulis marker warna pada berkas target...');
  const marker = applyMarker(ITERATION);
  console.log(`      ${path.relative(ROOT_DIR, TARGET_FILE)} -> ${marker}`);
  console.log('');

  console.log(`[2/4] Menjalankan turbo run build --summarize --concurrency=${CONCURRENCY} (tanpa --force)...`);
  const startTime = performance.now();
  runTurboBuild();
  const wallClockSec = (performance.now() - startTime) / 1000;
  console.log(`      Selesai dalam ${wallClockSec.toFixed(3)} detik (wall clock).`);
  console.log('');

  console.log('[3/4] Membaca status cache dan durasi tiap zona...');
  const { file: summaryFile, tasks } = readRunSummary();
  const zoneBuildSec = {};
  const zoneCache = {};
  for (const zone of ZONES) {
    const task = tasks.get(zone.taskId);
    if (!task) throw new Error(`Task ${zone.taskId} tidak ada di ringkasan.`);
    zoneBuildSec[zone.key] = task.durationSec;
    zoneCache[zone.key] = task.status;
    console.log(`      ${zone.dir.padEnd(13)}: ${task.status.padEnd(4)} | ${task.durationSec.toFixed(3)} s | hash ${task.hash.slice(0, 8)}`);
  }
  const sumZoneBuildSec = ZONES.reduce((total, zone) => total + zoneBuildSec[zone.key], 0);

  const unexpected = ZONES.filter((zone) => zone.dir === TARGET_ZONE
    ? zoneCache[zone.key] !== 'MISS'
    : zoneCache[zone.key] !== 'HIT');
  const markerFiles = markerArtifacts(marker);
  const markerInBuild = markerFiles.length > 0;
  const valid = unexpected.length === 0 && markerInBuild;
  console.log(`      jumlah durasi task : ${sumZoneBuildSec.toFixed(3)} s`);
  console.log(`      marker di hasil build: ${markerInBuild ? markerFiles.length + ' berkas, mis. ' + markerFiles[0] : 'TIDAK DITEMUKAN'}`);
  if (ITERATION === 0) {
    console.log('      validasi pola cache: tidak dinilai pada warm-up (semua zona dingin)');
  } else {
    const problems = unexpected.map((zone) => zone.dir + '=' + zoneCache[zone.key]);
    if (!markerInBuild) problems.push('marker tidak ditemukan di hasil build');
    console.log(`      validasi: ${problems.length === 0 ? 'VALID (shop MISS, sisanya HIT, marker terkompilasi)' : 'TIDAK VALID -> ' + problems.join(', ')}`);
  }
  console.log(`      ringkasan turbo    : ${summaryFile}`);
  console.log('');

  console.log('[4/4] Menghitung ukuran .next dan .next/static tiap zona...');
  const zoneSizeKb = {};
  const zoneStaticKb = {};
  for (const zone of ZONES) {
    const nextDir = zoneNextDir(zone);
    const totalBytes = dirSizeBytes(nextDir);
    const staticBytes = dirSizeBytes(path.join(nextDir, 'static'));
    zoneSizeKb[zone.key] = totalBytes / 1024;
    zoneStaticKb[zone.key] = staticBytes / 1024;
    console.log(`      ${zone.dir.padEnd(13)}: total ${formatBytes(totalBytes)} | static ${formatBytes(staticBytes)}`);
  }
  const totalSizeKb = ZONES.reduce((total, zone) => total + zoneSizeKb[zone.key], 0);
  const totalStaticKb = ZONES.reduce((total, zone) => total + zoneStaticKb[zone.key], 0);
  console.log(`      total seluruh zona : ${totalSizeKb.toFixed(2)} KB (total ${formatBytes(totalSizeKb * 1024)})`);
  console.log(`      total aset klien   : ${totalStaticKb.toFixed(2)} KB`);
  console.log('');

  if (ITERATION === 0) {
    console.log('Warm-up selesai; cache dibiarkan hidup dan baris tidak ditulis ke CSV.');
    console.log('');
    return;
  }

  if (ITERATION === 1 || !fs.existsSync(CSV_FILE)) {
    fs.writeFileSync(CSV_FILE, `${CSV_HEADER}\n`, 'utf-8');
    console.log('Header CSV ditulis.');
  }

  const row = [
    ITERATION,
    wallClockSec.toFixed(3),
    totalSizeKb.toFixed(2),
    totalStaticKb.toFixed(2),
    sumZoneBuildSec.toFixed(3),
    ...ZONES.map((zone) => zoneBuildSec[zone.key].toFixed(3)),
    ...ZONES.map((zone) => zoneSizeKb[zone.key].toFixed(2)),
    ...ZONES.map((zone) => zoneStaticKb[zone.key].toFixed(2)),
    ...ZONES.map((zone) => zoneCache[zone.key]),
    valid ? 'TRUE' : 'FALSE',
    marker,
  ].join(',');

  fs.appendFileSync(CSV_FILE, `${row}\n`, 'utf-8');
  console.log(`Baris ditambahkan: ${row}`);
  console.log('');
  console.log('='.repeat(60));
  console.log(`  ITERATION ${ITERATION} SELESAI | wall clock ${wallClockSec.toFixed(3)} s | jumlah task ${sumZoneBuildSec.toFixed(3)} s`);
  console.log('='.repeat(60));
  console.log('');
})();
