// Fails when a picture in public/ or src/ is over its size budget (scripts/image-budget.ts). It reads files only,
// so it needs no build. Run: npm run check:images (part of npm run check).
// Node strips the types: keep this file erasable-syntax only.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { checkPicture } from './image-budget.ts';

const FOLDERS = ['public', 'src'];

function* walk(folder: string): Generator<string> {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) {
      yield* walk(path);
    } else {
      yield path;
    }
  }
}

const problems: string[] = [];
let pictures = 0;
for (const folder of FOLDERS) {
  for (const file of walk(folder)) {
    const problem = checkPicture(
      file.split('\\').join('/'),
      statSync(file).size,
    );
    if (problem !== undefined) {
      problems.push(problem);
    }
    if (/\.(png|jpe?g|webp|avif)$/i.test(file)) {
      pictures += 1;
    }
  }
}

if (problems.length > 0) {
  console.error(`check:images FAILED:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`check:images: ${pictures} pictures within budget`);
