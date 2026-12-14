import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { perfFindings } from './perf-patterns.ts';

const ALLOWED: Record<string, string[]> = {
  'src/shared/components/ui/chart-legend.tsx': ['heavy-import'],
  'src/shared/components/ui/chart-tooltip.tsx': ['heavy-import'],
  'src/shared/components/ui/chart.tsx': ['heavy-import'],
  'src/features/dashboard/home/components/home-activity-chart.tsx': [
    'heavy-import',
  ],
  'src/api/auth/session-sync.ts': ['leak-listener'],
  'src/shared/components/ui/switch.tsx': ['transition-all'],
  'src/shared/hooks/use-audit-log.ts': ['infinite-pages'],
  'src/shared/lib/i18n/i18n.ts': ['unbounded-cache'],
};

const rules = (path: string, source: string): string[] =>
  perfFindings(path, source).map((found) => found.rule);

const R3F = "import { Canvas, useFrame } from '@react-three/fiber';\n";

const FIRES: [string, string, string][] = [
  ['banned-library', 'a.ts', "import moment from 'moment';"],
  ['banned-library', 'a.ts', "import { debounce } from 'lodash';"],
  ['heavy-import', 'a.tsx', "import * as THREE from 'three';"],
  ['heavy-import', 'a.tsx', "import {\n  Area,\n} from 'recharts';"],
  [
    'lazy-imported-statically',
    'a.tsx',
    "import { Scene } from './scene.lazy';",
  ],
  ['canvas-frameloop', 's.lazy.tsx', `${R3F}<Canvas dpr={[1, 2]}></Canvas>`],
  ['canvas-dpr', 's.lazy.tsx', `${R3F}<Canvas frameloop="demand"></Canvas>`],
  [
    'frame-work',
    's.lazy.tsx',
    `${R3F}useFrame(() => {\n  setAngle((a) => a + 1);\n});`,
  ],
  [
    'frame-work',
    's.lazy.tsx',
    `${R3F}useFrame(() => ref.current.lookAt(new Vector3()));`,
  ],
  [
    'no-dispose',
    's.lazy.ts',
    "import * as T from 'three';\nconst g = new T.x(new BoxGeometry(1));",
  ],
  ['leak-listener', 'a.ts', "window.addEventListener('resize', onResize);"],
  ['leak-interval', 'a.ts', 'setInterval(tick, 1000);'],
  ['leak-observer', 'a.ts', 'new ResizeObserver(check).observe(node);'],
  ['leak-object-url', 'a.ts', 'img.src = URL.createObjectURL(blob);'],
  [
    'leak-connection',
    'a.ts',
    "const socket = new WebSocket('wss://example.test');",
  ],
  ['gc-forever', 'a.ts', 'const options = { gcTime: Infinity };'],
  [
    'background-polling',
    'a.ts',
    'useQuery({ refetchIntervalInBackground: true });',
  ],
  ['fast-polling', 'a.ts', 'useQuery({ refetchInterval: 5_000 });'],
  ['infinite-pages', 'a.ts', 'useInfiniteQuery({ queryKey });'],
  [
    'unbounded-cache',
    'a.ts',
    'const cache = new Map<string, string>();\ncache.set(key, value);',
  ],
  [
    'unload-listener',
    'a.ts',
    "addEventListener('unload', save, { once: true });",
  ],
  ['image-size', 'a.tsx', '<img src={photo} alt="" />'],
  [
    'lazy-priority-image',
    'a.tsx',
    '<img width={1} height={1} loading="lazy" fetchPriority="high" />',
  ],
  ['video-poster', 'a.tsx', '<video autoPlay muted src={clip} />'],
  [
    'touch-target',
    'a.tsx',
    '<button type="button" onClick={() => close()} className="size-4">',
  ],
  [
    'font-display',
    'a.css',
    "@font-face { font-family: 'A'; src: url(a.woff2); }",
  ],
  [
    'font-display',
    'index.html',
    '<link href="https://fonts.googleapis.com/css2?family=Cairo">',
  ],
  ['transition-all', 'a.tsx', '<div className="transition-all" />'],
  ['transition-all', 'a.css', '.a { transition: all 1s; }'],
  ['layout-animation', 'a.css', '.a { transition: width 200ms; }'],
  ['z-index', 'a.tsx', '<div className="z-[9999]" />'],
  ['arabic-tracking', 'a.tsx', '<p className="tracking-wide" />'],
  ['focus-removed', 'a.tsx', '<input className="outline-none" />'],
];

const CLEAN: [string, string][] = [
  [
    'a.ts',
    "import type { Mesh } from 'three';\nconst three = await import('three');",
  ],
  ['a.lazy.tsx', "import * as THREE from 'three';"],
  ['a.ts', "import debounce from 'lodash/debounce';"],
  [
    's.lazy.tsx',
    `${R3F}useFrame(() => ref.current.position.setScalar(1));\n<Canvas frameloop="demand" dpr={[1, 2]}></Canvas>`,
  ],
  [
    's.lazy.ts',
    "import * as THREE from 'three';\nconst g = new THREE.BoxGeometry(1);\ng.dispose();",
  ],
  [
    'a.ts',
    "el.addEventListener('x', f);\nreturn () => el.removeEventListener('x', f);",
  ],
  ['a.ts', 'const id = setInterval(tick, 1000);\nclearInterval(id);'],
  ['a.ts', 'useQuery({ refetchInterval: 60_000, gcTime: 300_000 });'],
  ['a.ts', 'useInfiniteQuery({ maxPages: 5 });'],
  ['a.ts', 'const cache = new Map();\ncache.set(k, v);\ncache.delete(k);'],
  ['a.ts', "const NAMES = new Set(['a']);\nNAMES.has('a');"],
  ['a.tsx', '<img src={photo} width={40} height={40} alt="" />'],
  ['a.tsx', '<img {...props} />'],
  [
    'a.tsx',
    '<button className="relative size-4 after:absolute after:-inset-2">',
  ],
  [
    'a.tsx',
    '<button className="min-h-11"><Icon className="size-4" /></button>',
  ],
  ['a.tsx', '<input className="outline-none focus-visible:ring-2" />'],
  ['a.tsx', '<p className="tracking-normal transition-transform" />'],
  [
    'a.css',
    "@font-face { font-family: 'A'; font-display: swap; }\n.a { transition: opacity 1s; }",
  ],
  ['a.css', '.a { transition: border-color 1s, background-color 1s; }'],
];

describe('performance and design patterns', () => {
  it.each(FIRES)('%s fires on %s: %s', (rule, path, source) => {
    expect(rules(path, source)).toContain(rule);
  });

  it.each(CLEAN)('%s stays clean: %s', (path, source) => {
    expect(rules(path, source)).toEqual([]);
  });

  it('the project has none', () => {
    const root = process.cwd();
    const files = readdirSync(join(root, 'src'), {
      recursive: true,
      encoding: 'utf8',
    })
      .map((file) => `src/${file.split(sep).join('/')}`)
      .filter(
        (file) =>
          /\.(tsx?|css)$/.test(file) &&
          !/\.test\.tsx?$|\.gen\.ts$|^src\/test\/|(^|\/)mocks\//.test(file),
      );
    const found = files.flatMap((file) =>
      perfFindings(file, readFileSync(join(root, file), 'utf8'))
        .filter((item) => ALLOWED[file]?.includes(item.rule) !== true)
        .map((item) => `${file}:${item.line} ${item.rule}: ${item.text}`),
    );
    expect(found).toEqual([]);
  });
});
