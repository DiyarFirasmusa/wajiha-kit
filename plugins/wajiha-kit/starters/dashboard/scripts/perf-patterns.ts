export type Finding = { line: number; rule: string; text: string };

type Rule = (path: string, source: string) => Finding[];

const SCRIPT = /\.tsx?$/;
const MARKUP = /\.(tsx|html)$/;
const LAZY_FILE = /\.lazy\.tsx?$/;
const STATIC_IMPORT =
  /^[ \t]*(?:import|export)[ \t]+(?!type[ \t{])(?:[\w*{}\s,$]+?[ \t\n]from[ \t]+)?['"]([^'"]+)['"]/gm;
const NEVER = /^(?:moment|lodash)$/;
const LAZY_ONLY =
  /^(?:three|@react-three\/[\w-]+|recharts|echarts|chart\.js|xlsx|exceljs|jspdf|gsap|lottie-web|lottie-react)(?:\/|$)/;

const PAIRS: [RegExp, RegExp, string][] = [
  [
    /\.addEventListener\(/,
    /removeEventListener|\bsignal\b|\bonce\s*:\s*true/,
    'leak-listener',
  ],
  [/\bsetInterval\(/, /\bclearInterval\(/, 'leak-interval'],
  [
    /\bnew\s+(?:Resize|Intersection|Mutation)Observer\(/,
    /\.disconnect\(/,
    'leak-observer',
  ],
  [/\bURL\.createObjectURL\(/, /\brevokeObjectURL\(/, 'leak-object-url'],
  [
    /\bnew\s+(?:WebSocket|EventSource|BroadcastChannel)\(/,
    /\.close\(/,
    'leak-connection',
  ],
];

const finding = (
  source: string,
  index: number,
  rule: string,
  text: string,
): Finding => ({
  line: source.slice(0, index).split('\n').length,
  rule,
  text,
});

const matches = (source: string, pattern: RegExp, rule: string): Finding[] =>
  [...source.matchAll(pattern)].map((match) =>
    finding(source, match.index, rule, match[0].trim()),
  );

function closing(source: string, open: number): number {
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === '(') {
      depth += 1;
    } else if (source[index] === ')') {
      depth -= 1;
      if (depth === 0) {
        return index;
      }
    }
  }
  return source.length;
}

function tags(source: string, name: string): { index: number; tag: string }[] {
  const found: { index: number; tag: string }[] = [];
  for (const match of source.matchAll(new RegExp(`<${name}(?=[\\s/>])`, 'g'))) {
    let depth = 0;
    let index = match.index;
    for (; index < source.length; index += 1) {
      const char = source[index];
      if (char === '{') {
        depth += 1;
      } else if (char === '}') {
        depth -= 1;
      } else if (char === '>' && depth === 0) {
        break;
      }
    }
    found.push({
      index: match.index,
      tag: source.slice(match.index, index + 1),
    });
  }
  return found;
}

const heavyImports: Rule = (path, source) => {
  if (!SCRIPT.test(path)) {
    return [];
  }
  const found: Finding[] = [];
  for (const match of source.matchAll(STATIC_IMPORT)) {
    const name = match[1] ?? '';
    if (NEVER.test(name)) {
      found.push(finding(source, match.index, 'banned-library', name));
    } else if (!LAZY_FILE.test(path) && LAZY_ONLY.test(name)) {
      found.push(finding(source, match.index, 'heavy-import', name));
    } else if (!LAZY_FILE.test(path) && /\.lazy(?:\.tsx?)?$/.test(name)) {
      found.push(
        finding(source, match.index, 'lazy-imported-statically', name),
      );
    }
  }
  return found;
};

const threeRules: Rule = (path, source) => {
  if (
    !SCRIPT.test(path) ||
    !/['"](?:three|@react-three\/fiber)(?:\/[^'"]*)?['"]/.test(source)
  ) {
    return [];
  }
  const found: Finding[] = [];
  for (const { index, tag } of tags(source, 'Canvas')) {
    for (const prop of ['frameloop', 'dpr']) {
      if (!new RegExp(`\\s${prop}=`).test(tag)) {
        found.push(
          finding(source, index, `canvas-${prop}`, `<Canvas> without ${prop}`),
        );
      }
    }
  }
  for (const match of source.matchAll(/\buseFrame\s*\(/g)) {
    const open = match.index + match[0].length - 1;
    const body = source.slice(open, closing(source, open));
    const bad =
      /(?<![.\w])set[A-Z]\w*\s*\(|\bnew\s+(?:THREE\.)?(?:Vector[234]|Matrix[34]|Quaternion|Color|Euler)\b/.exec(
        body,
      );
    if (bad !== null) {
      found.push(finding(source, open + bad.index, 'frame-work', bad[0]));
    }
  }
  const created =
    /\bnew\s+(?:THREE\.)?\w*(?:Geometry|Material|Texture|RenderTarget|WebGLRenderer)\s*\(/.exec(
      source,
    );
  if (created !== null && !source.includes('.dispose(')) {
    found.push(finding(source, created.index, 'no-dispose', created[0]));
  }
  return found;
};

const memoryRules: Rule = (path, source) => {
  if (!SCRIPT.test(path)) {
    return [];
  }
  const found: Finding[] = [
    ...matches(
      source,
      /\bgcTime\s*:\s*(?:Number\.POSITIVE_INFINITY|Infinity)\b/g,
      'gc-forever',
    ),
    ...matches(
      source,
      /\brefetchIntervalInBackground\s*:\s*true\b/g,
      'background-polling',
    ),
    ...matches(
      source,
      /addEventListener\(\s*['"](?:before)?unload['"]/g,
      'unload-listener',
    ),
  ];
  for (const [opens, releases, rule] of PAIRS) {
    const match = opens.exec(source);
    if (match !== null && !releases.test(source)) {
      found.push(finding(source, match.index, rule, match[0]));
    }
  }
  for (const match of source.matchAll(/\brefetchInterval\s*:\s*([\d_]+)\b/g)) {
    if (Number((match[1] ?? '').replaceAll('_', '')) < 30_000) {
      found.push(finding(source, match.index, 'fast-polling', match[0]));
    }
  }
  const infinite = /\buseInfiniteQuery\s*\(/.exec(source);
  const unbounded =
    infinite !== null && !/\bmaxPages\s*:/.test(source) ? [infinite] : [];
  for (const match of unbounded) {
    found.push(
      finding(
        source,
        match.index,
        'infinite-pages',
        'useInfiniteQuery without maxPages',
      ),
    );
  }
  for (const match of source.matchAll(
    /^(?:export\s+)?const\s+(\w+)[^=\n]*=\s*new\s+(?:Map|Set)\b/gm,
  )) {
    const name = match[1] ?? '';
    if (
      new RegExp(`\\b${name}\\.(?:set|add)\\(`).test(source) &&
      !new RegExp(`\\b${name}\\.(?:delete|clear)\\(`).test(source)
    ) {
      found.push(finding(source, match.index, 'unbounded-cache', name));
    }
  }
  return found;
};

const markupRules: Rule = (path, source) => {
  if (!MARKUP.test(path)) {
    return [];
  }
  const found: Finding[] = [];
  for (const { index, tag } of tags(source, 'img')) {
    const sized =
      (/\swidth=/.test(tag) && /\sheight=/.test(tag)) ||
      /\b(?:aspect-|size-full\b)/.test(tag);
    if (!sized && !tag.includes('{...')) {
      found.push(
        finding(source, index, 'image-size', '<img> without width and height'),
      );
    }
    if (
      /loading=['"]lazy['"]/.test(tag) &&
      /fetchpriority=['"]high['"]/i.test(tag)
    ) {
      found.push(
        finding(
          source,
          index,
          'lazy-priority-image',
          '<img> both lazy and high priority',
        ),
      );
    }
  }
  for (const { index, tag } of tags(source, 'video')) {
    if (/\sautoplay\b/i.test(tag) && !/\sposter=/.test(tag)) {
      found.push(
        finding(
          source,
          index,
          'video-poster',
          '<video autoPlay> without poster',
        ),
      );
    }
  }
  for (const name of ['button', 'a', 'Link']) {
    for (const { index, tag } of tags(source, name)) {
      const small = /(?<![\w:-])(?:size|h)-(?:[1-3]\.5|[1-5])(?![\w.[/-])/.exec(
        tag,
      );
      if (
        small !== null &&
        !/(?<![\w-])(?:after:|before:|min-[hw]-|p[xy]?-)/.test(tag)
      ) {
        found.push(
          finding(
            source,
            index,
            'touch-target',
            `<${name}> ${small[0]} is under 24px`,
          ),
        );
      }
    }
  }
  found.push(
    ...matches(
      source,
      /fonts\.googleapis\.com\/css(?![^'"\s]*display=)/g,
      'font-display',
    ),
  );
  return found;
};

const cssRules = (source: string): Finding[] => [
  ...[...source.matchAll(/@font-face\s*\{[^}]*\}/g)]
    .filter((match) => !match[0].includes('font-display'))
    .map((match) =>
      finding(
        source,
        match.index,
        'font-display',
        '@font-face without font-display',
      ),
    ),
  ...matches(
    source,
    /\btransition(?:-property)?\s*:\s*all\b/g,
    'transition-all',
  ),
  ...matches(
    source,
    /\btransition(?:-property)?\s*:[^;{}]*(?<![\w-])(?:width|height|top|left|right|bottom|margin|padding|inset)\b/g,
    'layout-animation',
  ),
];

const focusRemoved = (source: string): Finding[] =>
  ['input', 'button', 'a', 'textarea', 'select', 'Link']
    .flatMap((name) => tags(source, name))
    .filter(
      ({ tag }) =>
        /(?<![\w:-])outline-(?:none|hidden)(?![\w-])/.test(tag) &&
        !/focus(?:-visible|-within)?:/.test(tag),
    )
    .map(({ index }) =>
      finding(
        source,
        index,
        'focus-removed',
        'outline removed with no focus style',
      ),
    );

const styleRules: Rule = (path, source) => [
  ...(path.endsWith('.css') ? cssRules(source) : []),
  ...matches(source, /(?<![\w-])transition-all(?![\w-])/g, 'transition-all'),
  ...matches(source, /(?<![\w-])z-\[9{3,}\]/g, 'z-index'),
  ...(path.endsWith('.tsx')
    ? [
        ...matches(
          source,
          /(?<![\w-])-?tracking-(?:tighter|tight|wide|wider|widest|\[)/g,
          'arabic-tracking',
        ),
        ...focusRemoved(source),
      ]
    : []),
];

const RULES: Rule[] = [
  heavyImports,
  threeRules,
  memoryRules,
  markupRules,
  styleRules,
];

export const perfFindings = (path: string, source: string): Finding[] =>
  RULES.flatMap((rule) => rule(path, source));
