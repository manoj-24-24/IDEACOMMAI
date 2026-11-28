/**
 * Generates the PWA icon set with no image dependencies.
 *
 * The mark mirrors the in-app header: the indigo→violet brand gradient with a
 * white sparkle glyph. Output is committed, so this only needs to run when the
 * brand colours or glyph change: `node scripts/generate-icons.mjs`
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { deflateSync } from "node:zlib";

const BRAND_FROM = [79, 70, 229]; // #4f46e5
const BRAND_TO = [124, 58, 237]; // #7c3aed

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let crc = -1;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** Encodes straight-alpha RGBA pixels as an 8-bit PNG. */
function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // colour type: RGBA
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const lerp = (a, b, t) => a + (b - a) * t;

/** Diagonal brand gradient, matching the header's bg-brand-gradient. */
function gradientAt(x, y, size) {
  const t = Math.min(1, Math.max(0, (x + y) / (2 * size)));
  return [
    lerp(BRAND_FROM[0], BRAND_TO[0], t),
    lerp(BRAND_FROM[1], BRAND_TO[1], t),
    lerp(BRAND_FROM[2], BRAND_TO[2], t),
  ];
}

function insideRoundedRect(px, py, size, radius) {
  const inset = Math.max(radius - px, px - (size - radius), 0);
  const insetY = Math.max(radius - py, py - (size - radius), 0);
  return inset * inset + insetY * insetY <= radius * radius;
}

/** A four-point sparkle: concave-sided star in normalized icon coordinates. */
function insideStar(nx, ny, cx, cy, radius) {
  const dx = Math.abs(nx - cx) / radius;
  const dy = Math.abs(ny - cy) / radius;
  if (dx > 1 || dy > 1) return false;
  return Math.sqrt(dx) + Math.sqrt(dy) <= 1;
}

function insideGlyph(nx, ny, half) {
  const cx = 0.5;
  const cy = 0.46;
  if (insideStar(nx, ny, cx, cy, half)) return true;
  const small = half * 0.34;
  return insideStar(nx, ny, cx + half * 1.16, cy + half * 1.14, small);
}

function render({ size, rounded, glyphHalf }) {
  const SS = 4; // supersampling factor for smooth edges
  const radius = rounded ? size * 0.225 : 0;
  const data = Buffer.alloc(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let background = 0;
      let glyph = 0;

      for (let sy = 0; sy < SS; sy += 1) {
        for (let sx = 0; sx < SS; sx += 1) {
          const px = x + (sx + 0.5) / SS;
          const py = y + (sy + 0.5) / SS;
          if (rounded && !insideRoundedRect(px, py, size, radius)) continue;
          background += 1;
          if (insideGlyph(px / size, py / size, glyphHalf)) glyph += 1;
        }
      }

      const samples = SS * SS;
      const alpha = background / samples;
      const glyphCoverage = background > 0 ? glyph / background : 0;
      const [r, g, b] = gradientAt(x + 0.5, y + 0.5, size);
      const index = (y * size + x) * 4;

      data[index] = Math.round(lerp(r, 255, glyphCoverage));
      data[index + 1] = Math.round(lerp(g, 255, glyphCoverage));
      data[index + 2] = Math.round(lerp(b, 255, glyphCoverage));
      data[index + 3] = Math.round(alpha * 255);
    }
  }

  return encodePng(size, data);
}

const targets = [
  // Standard "any" icons: rounded corners, transparent outside the mark.
  { file: "public/icons/icon-192.png", size: 192, rounded: true, glyphHalf: 0.245 },
  { file: "public/icons/icon-512.png", size: 512, rounded: true, glyphHalf: 0.245 },
  // Maskable: full bleed so a launcher's circular crop never clips the glyph.
  { file: "public/icons/icon-maskable-512.png", size: 512, rounded: false, glyphHalf: 0.17 },
  // iOS applies its own mask and dislikes transparency.
  { file: "public/icons/apple-touch-icon.png", size: 180, rounded: false, glyphHalf: 0.235 },
  // Favicon source consumed by the Next.js file convention.
  { file: "src/app/icon.png", size: 256, rounded: true, glyphHalf: 0.245 },
];

for (const target of targets) {
  const output = resolve(process.cwd(), target.file);
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, render(target));
  console.log(`wrote ${target.file} (${target.size}px)`);
}
