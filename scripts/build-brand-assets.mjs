/**
 * Builds the app's brand assets from the supplied logo lockup.
 *
 * Source: the full logo (mark + wordmark + tagline on white). App icons need
 * just the mark, so this extracts the top portion, trims the white margin and
 * centres it on square white canvases.
 *
 * Run: node scripts/build-brand-assets.mjs [path-to-source]
 */
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

import sharp from "sharp";

const SOURCE =
  process.argv[2] ??
  ".cloud-attachments/c10d0188a4caaf68a419051cebb0de0a4e8e0cce058286148c33abf61eb7b6e3.webp";

const WHITE = "#ffffff";

const source = resolve(process.cwd(), SOURCE);
const meta = await sharp(source).metadata();
if (!meta.width || !meta.height) throw new Error("Could not read the source image");

// The mark sits above the wordmark; the top 60% is safely mark-only.
const markRegion = {
  left: 0,
  top: 0,
  width: meta.width,
  height: Math.round(meta.height * 0.6),
};

// Two passes on purpose: trim() computes its area from the input metadata, so
// chaining it after extract() in one pipeline fails with a bad extract area.
const regionBuffer = await sharp(source).extract(markRegion).png().toBuffer();
const markBuffer = await sharp(regionBuffer)
  .trim({ background: WHITE, threshold: 16 })
  .png()
  .toBuffer();

const markMeta = await sharp(markBuffer).metadata();
console.log(`source ${meta.width}x${meta.height}, mark ${markMeta.width}x${markMeta.height}`);

/** Centres the mark on a square white canvas at the given coverage. */
async function squareIcon({ file, size, coverage }) {
  const target = Math.round(size * coverage);
  const scaled = await sharp(markBuffer)
    .resize({ width: target, height: target, fit: "inside", withoutEnlargement: false })
    .toBuffer();

  const output = resolve(process.cwd(), file);
  mkdirSync(dirname(output), { recursive: true });

  await sharp({ create: { width: size, height: size, channels: 4, background: WHITE } })
    .composite([{ input: scaled, gravity: "center" }])
    .png({ quality: 92, compressionLevel: 9 })
    .toFile(output);

  console.log(`wrote ${file} (${size}px, mark ${Math.round(coverage * 100)}%)`);
}

// Launcher icons: the mark fills most of the tile.
await squareIcon({ file: "public/icons/icon-192.png", size: 192, coverage: 0.9 });
await squareIcon({ file: "public/icons/icon-512.png", size: 512, coverage: 0.9 });

// Maskable: keep the mark inside the 80% safe circle.
await squareIcon({ file: "public/icons/icon-maskable-512.png", size: 512, coverage: 0.66 });

// iOS applies its own rounding and dislikes transparency.
await squareIcon({ file: "public/icons/apple-touch-icon.png", size: 180, coverage: 0.8 });



// Tight mark for the in-app header, where the tile is only 40px.
const headerMark = resolve(process.cwd(), "public/brand/mark.png");
mkdirSync(dirname(headerMark), { recursive: true });
await sharp(markBuffer)
  .resize({ width: 256, height: 256, fit: "inside" })
  .png({ compressionLevel: 9 })
  .toFile(headerMark);
console.log("wrote public/brand/mark.png (header mark)");

// Full lockup with the white margin trimmed, for future marketing use.
const fullLogo = resolve(process.cwd(), "public/brand/logo.png");
await sharp(source)
  .trim({ background: WHITE, threshold: 16 })
  .png({ compressionLevel: 9 })
  .toFile(fullLogo);
console.log("wrote public/brand/logo.png (full lockup)");
