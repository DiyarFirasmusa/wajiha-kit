/**
 * Writes src/shared/style/theme.css and src/shared/style/preset.css from src/shared/style/tokens.
 * Run with `npm run tokens` (Node 22.18+ runs TypeScript files directly).
 * `tokens.test.ts` fails when the committed CSS is out of date.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  generatePreset,
  generateTheme,
} from '../src/shared/style/tokens/generate-css.ts';

const out = (name: string): string =>
  fileURLToPath(new URL(`../src/shared/style/${name}`, import.meta.url));

writeFileSync(out('theme.css'), generateTheme());
writeFileSync(out('preset.css'), generatePreset());
console.log('wrote src/shared/style/theme.css and src/shared/style/preset.css');
