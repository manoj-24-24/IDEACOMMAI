/**
 * Builds the SignalFlow icon set from the square master art.
 *
 * The master (public/brand/source-icon.jpg) is a dark navy tile with the
 * neon "SF" monogram, so every output keeps the same background instead of
 * compositing onto white — a dark mark on a white tile would look detached.
 *
 * Run: node scripts/build-signalflow-icons.mjs
 */
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

import sharp from "sharp";

const SOURCE = resolve(process.cwd(), "public/brand/source-icon.jpg");
const NAVY = "#0a1020";

/** Full-bleed square icon at the given size. */
async function squareIcon({ file, size, coverage = 1 }) {
  const output = resolve(process.cwd(), file);
  mkdirSync(dirname(output), { recursive: true });

  if (coverage >= 1) {
    await sharp(SOURCE)
      .resize(size, size, { fit: "cover" })
      .png({ compressionLevel: 9 })
      .toFile(output);
  } else {
    const inner = Math.round(size * coverage);
    const scaled = await sharp(SOURCE)
      .resize(inner, inner, { fit: "cover" })
      .toBuffer();

    // Maskable icons are cropped to a circle by the launcher, so the art is
    // inset and the surrounding navy continues to the square edges.
    await sharp({ create: { width: size, height: size, channels: 4, background: NAVY } })
      .composite([{ input: scaled, gravity: "center" }])
      .png({ compressionLevel: 9 })
      .toFile(output);
  }

  console.log(`wrote ${file} (${size}px, ${Math.round(coverage * 100)}%)`);
}

await squareIcon({ file: "public/icons/icon-192.png", size: 192 });
await squareIcon({ file: "public/icons/icon-512.png", size: 512 });
await squareIcon({ file: "public/icons/icon-maskable-512.png", size: 512, coverage: 0.78 });
await squareIcon({ file: "public/icons/apple-touch-icon.png", size: 180 });

// Browser tab favicon.
await squareIcon({ file: "src/app/icon.png", size: 256 });

// Header mark: the same art, trimmed to the badge so it reads at 40px.
const markBuffer = await sharp(SOURCE)
  .resize(512, 512, { fit: "cover" })
  .trim({ background: NAVY, threshold: 12 })
  .resize({ width: 256, height: 256, fit: "inside" })
  .png({ compressionLevel: 9 })
  .toBuffer();

await sharp(markBuffer).toFile(resolve(process.cwd(), "public/brand/mark.png"));
console.log("wrote public/brand/mark.png (header mark)");

// Full-size lockup for marketing/preview use.
await sharp(SOURCE)
  .resize(1024, 1024, { fit: "cover" })
  .png({ compressionLevel: 9 })
  .toFile(resolve(process.cwd(), "public/brand/logo.png"));
console.log("wrote public/brand/logo.png (full art)");
