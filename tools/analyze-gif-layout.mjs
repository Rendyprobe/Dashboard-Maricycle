import sharp from 'sharp';

const [input, preview] = process.argv.slice(2);
if (!input || !preview) throw new Error('Usage: node tools/analyze-gif-layout.mjs <input.gif> <preview.png>');

const metadata = await sharp(input, { animated: true }).metadata();
const frames = metadata.pages ?? 1;
let best = null;

for (let frame = 0; frame < frames; frame += 1) {
  const { data, info } = await sharp(input, { page: frame })
    .resize({ width: 500, fit: 'inside' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let minX = info.width;
  let minY = info.height;
  let maxX = -1;
  let maxY = -1;
  let pixels = 0;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const offset = (y * info.width + x) * info.channels;
      const r = data[offset];
      const g = data[offset + 1];
      const b = data[offset + 2];
      if (Math.min(r, g, b) < 224 || Math.max(r, g, b) - Math.min(r, g, b) > 25) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        pixels += 1;
      }
    }
  }
  if (!best || pixels > best.pixels) best = { frame, pixels, minX, minY, maxX, maxY, width: info.width, height: info.height };
}

await sharp(input, { page: best.frame }).resize({ width: 500, fit: 'inside' }).png().toFile(preview);
const centerX = (best.minX + best.maxX) / 2;
const centerY = (best.minY + best.maxY) / 2;
console.log(JSON.stringify({
  ...best,
  visualCenter: { x: centerX, y: centerY },
  canvasCenter: { x: best.width / 2, y: best.height / 2 },
  correctionPercent: {
    x: Number(((best.width / 2 - centerX) / best.width * 100).toFixed(2)),
    y: Number(((best.height / 2 - centerY) / best.height * 100).toFixed(2)),
  },
}, null, 2));
