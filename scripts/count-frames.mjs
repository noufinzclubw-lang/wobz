// Counts the WebP frames in public/frames/{desktop,mobile} and prints the
// numbers to paste into FRAMES in lib/config.ts. Also warns about gaps in the
// numbering and about total size.
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const result = {};

for (const set of ['desktop', 'mobile']) {
  const dir = join(root, 'public', 'frames', set);
  if (!existsSync(dir)) {
    result[set] = 0;
    console.log(`${set}: folder missing (public/frames/${set})`);
    continue;
  }
  const files = readdirSync(dir).filter((f) => /^frame_\d{4}\.webp$/.test(f)).sort();
  let bytes = 0;
  files.forEach((f) => (bytes += statSync(join(dir, f)).size));
  // Frames must run frame_0001 ... frame_N with no gaps.
  const gaps = files.filter((f, i) => f !== `frame_${String(i + 1).padStart(4, '0')}.webp`);
  result[set] = gaps.length ? files.findIndex((f, i) => f !== `frame_${String(i + 1).padStart(4, '0')}.webp`) : files.length;
  const mb = bytes / 1048576;
  const limit = set === 'desktop' ? 40 : 15;
  console.log(`${set}: ${files.length} frames, ${mb.toFixed(1)} MB${mb > limit ? `  <- over the ~${limit} MB budget, lower the quality or frame count` : ''}`);
  if (gaps.length) console.log(`  numbering has a gap: only the first ${result[set]} frames are usable`);
}

console.log('\nPaste into FRAMES in lib/config.ts:\n');
console.log(`  desktop: ${result.desktop},\n  mobile: ${result.mobile},`);
