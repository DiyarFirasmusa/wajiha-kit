#!/usr/bin/env node
// Writes the design images of the design scenarios (flat colour blocks, hex labels in a tiny bitmap font), with a
// minimal PNG encoder on node:zlib. No dependencies. The PNGs are committed; run this again only to change them.
//
//   node scripts/setup-eval/make-design-images.mjs
//
// dashboard-gym/screen-1.png  a dashboard screen: purple sidebar, light lilac page, white cards, amber accents
// dashboard-gym/screen-2.png  its style sheet: the four colours with their hex values, soft (12px) corners
// website-florist/style.png   "a style I like": rose, leaf green, cream, dark plum, round (24px) corners
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCENARIOS = path.join(HERE, 'scenarios');

// ---- PNG: 8-bit RGB, one IDAT, filter 0 on every row
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng({ width, height, pixels }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 2, 0, 0, 0], 8); // bit depth 8, colour type RGB, deflate, filter 0, no interlace
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) pixels.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- drawing
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function canvas(width, height, bg) {
  const pixels = Buffer.alloc(width * height * 3);
  const img = { width, height, pixels };
  rect(img, 0, 0, width, height, bg);
  return img;
}
function dot(img, x, y, c) {
  if (x < 0 || y < 0 || x >= img.width || y >= img.height) return;
  img.pixels.set(c, (y * img.width + x) * 3);
}
function rect(img, x, y, w, h, hex, r = 0) {
  const c = rgb(hex);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      // outside a rounded corner: skip
      const cx = i < r ? r - i - 0.5 : i >= w - r ? i - (w - r) + 0.5 : 0;
      const cy = j < r ? r - j - 0.5 : j >= h - r ? j - (h - r) + 0.5 : 0;
      if (cx > 0 && cy > 0 && cx * cx + cy * cy > r * r) continue;
      dot(img, x + i, y + j, c);
    }
}
// 5x7 glyphs, enough for hex values
const GLYPHS = {
  '#': ['01010', '11111', '01010', '01010', '11111', '01010', '00000'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
};
function text(img, x, y, str, hex, scale = 2) {
  const c = rgb(hex);
  [...str].forEach((ch, k) => {
    const g = GLYPHS[ch];
    if (!g) throw new Error(`no glyph for ${ch}`);
    g.forEach((row, j) => {
      [...row].forEach((bit, i) => {
        if (bit !== '1') return;
        for (let dy = 0; dy < scale; dy++)
          for (let dx = 0; dx < scale; dx++) dot(img, x + (k * 6 + i) * scale + dx, y + j * scale + dy, c);
      });
    });
  });
}
const textWidth = (str, scale) => (str.length * 6 - 1) * scale;

// A row of swatches, each labelled with its hex value under it.
function swatches(img, colours, { y, size, radius, ink, border }) {
  const gap = Math.floor((img.width - colours.length * size) / (colours.length + 1));
  colours.forEach((hex, k) => {
    const x = gap + k * (size + gap);
    if (border) rect(img, x - 1, y - 1, size + 2, size + 2, border, radius + 1);
    rect(img, x, y, size, size, hex, radius);
    text(img, x + Math.floor((size - textWidth(hex, 2)) / 2), y + size + 12, hex, ink, 2);
  });
}

// ---- the images
function gymScreen() {
  const P = '#7A3FD1';
  const img = canvas(480, 300, '#F5F3FA');
  rect(img, 0, 0, 112, 300, P); // sidebar
  rect(img, 16, 18, 80, 14, '#EDE5FA', 7); // brand
  for (let k = 0; k < 5; k++) rect(img, 12, 60 + k * 30, 88, 20, k === 0 ? '#9566DD' : P, 10);
  for (let k = 0; k < 5; k++) rect(img, 22, 67 + k * 30, 44, 6, '#EDE5FA', 3);
  rect(img, 112, 0, 368, 44, '#FFFFFF'); // topbar
  rect(img, 128, 15, 120, 14, '#F5F3FA', 7);
  rect(img, 436, 12, 28, 20, '#F2A93B', 10);
  for (let k = 0; k < 3; k++) {
    const x = 128 + k * 114;
    rect(img, x, 60, 102, 68, '#FFFFFF', 12); // KPI cards
    rect(img, x + 12, 74, 40, 6, '#B8AEC8', 3);
    rect(img, x + 12, 92, 56, 14, '#1E1530', 4);
    rect(img, x + 12, 114, 78, 4, k === 1 ? P : '#F2A93B', 2);
  }
  rect(img, 128, 144, 330, 140, '#FFFFFF', 12); // table
  rect(img, 140, 156, 90, 10, '#1E1530', 4);
  rect(img, 372, 152, 74, 22, P, 11); // primary button
  rect(img, 386, 160, 46, 6, '#FFFFFF', 3);
  for (let k = 0; k < 4; k++) {
    rect(img, 140, 190 + k * 22, 306, 1, '#E6E0F0');
    rect(img, 140, 197 + k * 22, 70, 6, '#3A3048', 3);
    rect(img, 260, 197 + k * 22, 50, 6, '#B8AEC8', 3);
    rect(img, 390, 195 + k * 22, 44, 10, k % 2 ? '#FCEBD0' : '#EDE5FA', 5);
  }
  return img;
}
function gymStyle() {
  const img = canvas(480, 300, '#FFFFFF');
  rect(img, 24, 24, 432, 44, '#7A3FD1', 12);
  rect(img, 40, 40, 120, 12, '#FFFFFF', 6);
  swatches(img, ['#7A3FD1', '#F2A93B', '#F5F3FA', '#1E1530'], { y: 104, size: 88, radius: 12, ink: '#1E1530', border: '#E6E0F0' });
  rect(img, 24, 244, 132, 32, '#7A3FD1', 12); // a button and an outline button, soft corners
  rect(img, 172, 244, 132, 32, '#7A3FD1', 12);
  rect(img, 174, 246, 128, 28, '#FFFFFF', 11);
  return img;
}
function floristStyle() {
  const img = canvas(480, 300, '#FFF6EE');
  rect(img, 24, 24, 432, 72, '#B8336A', 24);
  rect(img, 48, 48, 160, 14, '#FFF6EE', 7);
  rect(img, 360, 42, 72, 36, '#4E7D4A', 18);
  swatches(img, ['#B8336A', '#4E7D4A', '#FFF6EE', '#3A2A2E'], { y: 120, size: 88, radius: 24, ink: '#3A2A2E', border: '#E9D9CC' });
  rect(img, 24, 252, 140, 28, '#B8336A', 14);
  return img;
}

const out = [
  ['dashboard-gym/screen-1.png', gymScreen()],
  ['dashboard-gym/screen-2.png', gymStyle()],
  ['website-florist/style.png', floristStyle()],
];
for (const [rel, img] of out) {
  const file = path.join(SCENARIOS, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, encodePng(img));
  console.log(`wrote ${path.relative(process.cwd(), file)} (${img.width}x${img.height})`);
}
