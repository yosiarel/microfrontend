/**
 * Benchmark satu iterasi build untuk monorepo Micro-Frontend (Turborepo).
 *
 * Langkah yang dijalankan, sengaja dibuat sejajar dengan harness monolith:
 *   1. hapus `.next` keempat zona dan `.turbo` supaya build benar-benar dingin;
 *   2. ukur wall-clock `turbo run build --force --summarize`;
 *   3. baca durasi tiap zona dari ringkasan JSON Turbo, bukan dari parsing teks;
 *   4. hitung ukuran `.next` tiap zona dan subfolder `static`-nya;
 *   5. tambahkan satu baris ke microfrontend-benchmark-results.csv.
 *
 * Pemakaian:
 *   node scripts/benchmark-build.js 1
 *
 * Variabel lingkungan opsional:
 *   BENCHMARK_CONCURRENCY  concurrency Turbo (default 10)
 */

const { spawnSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');
const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');
const TURBO_DIR = path.join(ROOT_DIR, '.turbo');
const RUNS_DIR = path.join(TURBO_DIR, 'runs');
const CSV_FILE = path.join(ROOT_DIR, 'microfrontend-benchmark-results.csv');
const ITERATION = parseInt(process.argv[2], 10) || 1;
const CONCURRENCY = process.env.BENCHMARK_CONCURRENCY || '10';

const ZONES = [
  { key: 'Main', packageName: 'main-zone', dir: 'main-zone', taskId: 'main-zone#build' },
  { key: 'Shop', packageName: 'shop-zone', dir: 'shop-zone', taskId: 'shop-zone#build' },
  { key: 'Content', packageName: 'content-zone', dir: 'content-zone', taskId: 'content-zone#build' },
  { key: 'Admin', packageName: 'admin-zone', dir: 'admin-zone', taskId: 'admin-zone#build' },
];

// Tiga kolom pertama sama persis dengan monolith-benchmark-results.csv supaya
// kedua berkas dapat disandingkan baris per baris.
const CSV_HEADER = [
  'Iteration',
  'Build_Time_Seconds',
  'Bundle_Size_KB',
  'Total_Static_KB',
  'Sum_Zone_Build_Sec',
  ...ZONES.map((zone) => `${zone.key}_Build_Sec`),
  ...ZONES.map((zone) => `${zone.key}_Size_KB`),
  ...ZONES.map((zone) => `${zone.key}_Static_KB`),
].join(',');

function zoneNextDir(zone) {
  return path.join(ROOT_DIR, 'apps', zone.dir, '.next');
}

/** Total ukuran berkas di dalam sebuah direktori, rekursif. */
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

/** Hapus cache build keempat zona plus cache Turborepo. */
function cleanCaches() {
  let removed = 0;
  for (const target of [...ZONES.map(zoneNextDir), TURBO_DIR]) {
    if (!target.startsWith(ROOT_DIR + path.sep)) {
      console.error('Dilewati karena di luar direktori proyek:', target);
      continue;
    }
    if (!fs.existsSync(target)) continue;
    fs.rmSync(target, { recursive: true, force: true });
    console.log('      dihapus:', path.relative(ROOT_DIR, target));
    removed += 1;
  }
  if (removed === 0) console.log('      tidak ada cache yang tersisa.');
}

/** Jalankan turbo run build dan kembalikan keluaran teksnya. */
function runTurboBuild() {
  const turboBin = path.join(ROOT_DIR, 'node_modules', 'turbo', 'bin', 'turbo');
  const args = ['run', 'build', '--force', '--summarize', `--concurrency=${CONCURRENCY}`];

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

  const stdout = result.stdout ?? '';
  const stderr = result.stderr ?? '';
  for (const line of stdout.split('\n')) if (line.trim()) console.log('      ' + line);
  for (const line of stderr.split('\n')) if (line.trim()) console.error('      ' + line);

  if (result.status !== 0) {
    throw new Error(`turbo run build gagal dengan kode keluar ${result.status}`);
  }
  return stdout;
}

/**
 * Durasi tiap task diambil dari ringkasan JSON Turbo (`--summarize`).
 * Format Turbo 2.x: task.execution.startTime dan task.execution.endTime (milidetik).
 */
function readTaskDurations() {
  if (!fs.existsSync(RUNS_DIR)) throw new Error('Direktori .turbo/runs tidak ditemukan; ringkasan Turbo tidak dibuat.');

  const candidates = fs
    .readdirSync(RUNS_DIR)
    .filter((name) => name.endsWith('.json'))
    .map((name) => ({ name, mtime: fs.statSync(path.join(RUNS_DIR, name)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);

  if (candidates.length === 0) throw new Error('Tidak ada berkas ringkasan Turbo di .turbo/runs.');

  const summaryPath = path.join(RUNS_DIR, candidates[0].name);
  const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
  const durations = {};

  for (const task of summary.tasks ?? []) {
    const execution = task.execution ?? {};
    if (typeof execution.startTime !== 'number' || typeof execution.endTime !== 'number') continue;
    durations[task.taskId] = (execution.endTime - execution.startTime) / 1000;
  }

  return { summaryPath, summary, durations };
}

/** Cross-check informatif: waktu kompilasi Next yang tercetak di log Turbo. */
function parseCompileTimes(stdout) {
  const times = {};
  for (const match of stdout.matchAll(/^(\S+):build:.*Compiled successfully in ([\d.]+)s/gm)) {
    times[`${match[1]}#build`] = parseFloat(match[2]);
  }
  return times;
}

(function main() {
  console.log('');
  console.log('='.repeat(60));
  console.log(`  BENCHMARK ITERATION ${ITERATION}`);
  console.log('='.repeat(60));
  console.log('');

  console.log('[1/5] Membersihkan cache (.next tiap zona dan .turbo)...');
  cleanCaches();
  console.log('');

  console.log(`[2/5] Menjalankan turbo run build --force --concurrency=${CONCURRENCY}...`);
  const startTime = performance.now();
  const stdout = runTurboBuild();
  const buildTimeSec = (performance.now() - startTime) / 1000;
  console.log(`      Build selesai dalam ${buildTimeSec.toFixed(3)} detik.`);
  console.log('');

  console.log('[3/5] Membaca durasi tiap zona dari ringkasan Turbo...');
  const { summaryPath, summary, durations } = readTaskDurations();
  const compileTimes = parseCompileTimes(stdout);

  const missing = ZONES.filter((zone) => typeof durations[zone.taskId] !== 'number');
  if (missing.length > 0) {
    throw new Error(`Durasi tidak ditemukan untuk: ${missing.map((zone) => zone.taskId).join(', ')}`);
  }

  const zoneBuildSec = {};
  for (const zone of ZONES) {
    const duration = durations[zone.taskId];
    zoneBuildSec[zone.key] = duration;
    const compile = compileTimes[zone.taskId];
    const suffix = typeof compile === 'number' ? ` (kompilasi Next ${compile.toFixed(3)} s)` : '';
    console.log(`      ${zone.packageName.padEnd(13)}: ${duration.toFixed(3)} s${suffix}`);
  }
  const sumZoneBuildSec = ZONES.reduce((total, zone) => total + zoneBuildSec[zone.key], 0);
  console.log(`      jumlah durasi zona (kerja serial): ${sumZoneBuildSec.toFixed(3)} s`);
  console.log(`      ringkasan Turbo: ${path.relative(ROOT_DIR, summaryPath)}`);
  console.log(`      turboVersion: ${summary.turboVersion ?? '(tidak tercatat)'}`);
  console.log('');

  console.log('[4/5] Menghitung ukuran .next dan .next/static tiap zona...');
  const zoneSizeKb = {};
  const zoneStaticKb = {};
  for (const zone of ZONES) {
    const nextDir = zoneNextDir(zone);
    const totalBytes = dirSizeBytes(nextDir);
    const staticBytes = dirSizeBytes(path.join(nextDir, 'static'));
    zoneSizeKb[zone.key] = totalBytes / 1024;
    zoneStaticKb[zone.key] = staticBytes / 1024;
    console.log(
      `      ${zone.packageName.padEnd(13)}: total ${formatBytes(totalBytes)} | static ${formatBytes(staticBytes)}`,
    );
  }
  const totalSizeKb = ZONES.reduce((total, zone) => total + zoneSizeKb[zone.key], 0);
  const totalStaticKb = ZONES.reduce((total, zone) => total + zoneStaticKb[zone.key], 0);
  console.log(`      total seluruh zona: ${totalSizeKb.toFixed(2)} KB`);
  console.log(`      total aset klien  : ${totalStaticKb.toFixed(2)} KB (${formatBytes(totalStaticKb * 1024)})`);
  console.log('');

  console.log('[5/5] Menulis hasil ke CSV...');
  if (ITERATION === 1 || !fs.existsSync(CSV_FILE)) {
    fs.writeFileSync(CSV_FILE, `${CSV_HEADER}\n`, 'utf-8');
    console.log('      header CSV ditulis ulang untuk memulai rangkaian baru.');
  }

  const row = [
    ITERATION,
    buildTimeSec.toFixed(3),
    totalSizeKb.toFixed(2),
    totalStaticKb.toFixed(2),
    sumZoneBuildSec.toFixed(3),
    ...ZONES.map((zone) => zoneBuildSec[zone.key].toFixed(3)),
    ...ZONES.map((zone) => zoneSizeKb[zone.key].toFixed(2)),
    ...ZONES.map((zone) => zoneStaticKb[zone.key].toFixed(2)),
  ].join(',');

  fs.appendFileSync(CSV_FILE, `${row}\n`, 'utf-8');
  console.log(`      baris ditambahkan: ${row}`);
  console.log('');
  console.log('='.repeat(60));
  console.log(`  ITERATION ${ITERATION} SELESAI`);
  console.log(`  Build (wall clock) : ${buildTimeSec.toFixed(3)} s`);
  console.log(`  Jumlah durasi zona : ${sumZoneBuildSec.toFixed(3)} s`);
  console.log(`  Total bundle       : ${totalSizeKb.toFixed(2)} KB (${formatBytes(totalSizeKb * 1024)})`);
  console.log(`  Total aset klien   : ${totalStaticKb.toFixed(2)} KB (${formatBytes(totalStaticKb * 1024)})`);
  console.log('='.repeat(60));
  console.log('');
})();
