import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const SRC_ROOT = path.join(ROOT, 'public/assets');
const OUT_ROOT = path.join(ROOT, 'public/assets-m');
const CWEBP_BIN = '/opt/homebrew/bin/cwebp';
const CONCURRENCY = 6;

const PROFILES = [
  { subdir: 'bg', args: ['-resize', '860', '0', '-q', '74', '-m', '6'] },
  { subdir: 'decor', args: ['-resize', '420', '0', '-q', '78', '-alpha_q', '85', '-m', '6'] },
  { subdir: 'characters', args: ['-resize', '360', '0', '-q', '76', '-alpha_q', '85', '-m', '6'] },
  { subdir: 'enemies', args: ['-resize', '460', '0', '-q', '76', '-alpha_q', '85', '-m', '6'] },
  { subdir: 'cards/art', args: ['-resize', '280', '0', '-q', '74', '-m', '6'] },
  { subdir: 'camp', args: ['-resize', '260', '0', '-q', '76', '-alpha_q', '85', '-m', '6'] },
  { subdir: 'checkpoint', args: ['-resize', '260', '0', '-q', '76', '-alpha_q', '85', '-m', '6'] },
  { subdir: 'options', args: ['-resize', '260', '0', '-q', '76', '-alpha_q', '85', '-m', '6'] },
  { subdir: 'relics', args: ['-resize', '112', '0', '-q', '78', '-alpha_q', '85', '-m', '6'] },
];

async function resolveCwebp() {
  try {
    await fs.access(CWEBP_BIN);
    return CWEBP_BIN;
  } catch {
    return 'cwebp';
  }
}

async function listWebps(dir) {
  const results = [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await listWebps(full)));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.webp')) {
      results.push(full);
    }
  }
  return results;
}

function fmtMB(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function fmtKB(bytes) {
  return `${(bytes / 1024).toFixed(0)} KB`;
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const current = items[idx++];
      await worker(current);
    }
  });
  await Promise.all(runners);
}

async function main() {
  const cwebp = await resolveCwebp();
  let grandSrc = 0;
  let grandOut = 0;
  let grandEncoded = 0;
  let grandSkipped = 0;

  for (const profile of PROFILES) {
    const srcDir = path.join(SRC_ROOT, profile.subdir);
    const outDir = path.join(OUT_ROOT, profile.subdir);
    const files = await listWebps(srcDir);
    if (files.length === 0) continue;

    await fs.mkdir(outDir, { recursive: true });
    let dirSrc = 0;
    let dirOut = 0;
    let encoded = 0;
    let skipped = 0;

    await runPool(files, CONCURRENCY, async (srcFile) => {
      const rel = path.relative(srcDir, srcFile);
      const outFile = path.join(outDir, rel);
      await fs.mkdir(path.dirname(outFile), { recursive: true });
      const srcStat = await fs.stat(srcFile);
      dirSrc += srcStat.size;

      try {
        const outStat = await fs.stat(outFile);
        if (outStat.mtimeMs >= srcStat.mtimeMs && outStat.size > 0) {
          dirOut += outStat.size;
          skipped++;
          return;
        }
      } catch {
        // Need to encode
      }

      const tmpFile = `${outFile}.tmp`;
      await execFileAsync(cwebp, [...profile.args, '-quiet', srcFile, '-o', tmpFile]);
      const tmpStat = await fs.stat(tmpFile);
      if (tmpStat.size < srcStat.size) {
        await fs.rename(tmpFile, outFile);
        dirOut += tmpStat.size;
      } else {
        await fs.unlink(tmpFile).catch(() => {});
        await fs.copyFile(srcFile, outFile);
        dirOut += srcStat.size;
      }
      encoded++;
    });

    const pct = dirSrc > 0 ? (((dirSrc - dirOut) / dirSrc) * 100).toFixed(1) : '0.0';
    console.log(
      `[assets-m] ${profile.subdir.padEnd(11)} ${String(files.length).padStart(3)} files | ${fmtKB(dirSrc).padStart(7)} -> ${fmtKB(dirOut).padStart(7)} (-${pct}%) | encoded=${encoded} skipped=${skipped}`
    );
    grandSrc += dirSrc;
    grandOut += dirOut;
    grandEncoded += encoded;
    grandSkipped += skipped;
  }

  const grandPct = grandSrc > 0 ? (((grandSrc - grandOut) / grandSrc) * 100).toFixed(1) : '0.0';
  console.log(
    `[assets-m] TOTAL       ${fmtMB(grandSrc)} -> ${fmtMB(grandOut)} (-${grandPct}%) | encoded=${grandEncoded} skipped=${grandSkipped}`
  );
}

main().catch((err) => {
  console.error('[assets-m] Failed:', err);
  process.exit(1);
});
