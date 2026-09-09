import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import gifenc from 'gifenc';

const { GIFEncoder, quantize, applyPalette } = gifenc;

const input = process.argv[2];
const output = process.argv[3];
const preview = process.argv[4];

if (!input || !output) {
  throw new Error('Usage: node tools/prepare-loader-logo.mjs <input.gif> <output.gif> [preview.png]');
}

const sourceMeta = await sharp(input, { animated: true }).metadata();
const frameCount = sourceMeta.pages ?? 1;
const targetWidth = 420;
const delays = sourceMeta.delay ?? Array(frameCount).fill(60);
const gif = GIFEncoder();
let bestPreview = null;
let bestPreviewPixels = 0;

function isBackgroundPixel(data, pixelIndex) {
  const offset = pixelIndex * 4;
  const r = data[offset];
  const g = data[offset + 1];
  const b = data[offset + 2];
  const min = Math.min(r, g, b);
  const max = Math.max(r, g, b);
  return min >= 226 && max - min <= 24;
}

function removeConnectedWhite(data, width, height) {
  const visited = new Uint8Array(width * height);
  const queue = new Uint32Array(width * height);
  let head = 0;
  let tail = 0;

  const enqueue = (index) => {
    if (!visited[index] && isBackgroundPixel(data, index)) {
      visited[index] = 1;
      queue[tail++] = index;
    }
  };

  for (let x = 0; x < width; x += 1) {
    enqueue(x);
    enqueue((height - 1) * width + x);
  }
  for (let y = 0; y < height; y += 1) {
    enqueue(y * width);
    enqueue(y * width + width - 1);
  }

  while (head < tail) {
    const index = queue[head++];
    const x = index % width;
    const y = Math.floor(index / width);
    if (x > 0) enqueue(index - 1);
    if (x + 1 < width) enqueue(index + 1);
    if (y > 0) enqueue(index - width);
    if (y + 1 < height) enqueue(index + width);
  }

  for (let index = 0; index < visited.length; index += 1) {
    if (!visited[index]) continue;
    const offset = index * 4;
    const min = Math.min(data[offset], data[offset + 1], data[offset + 2]);
    const featheredAlpha = Math.max(0, Math.min(255, Math.round((244 - min) * 18)));
    data[offset] = 0;
    data[offset + 1] = 0;
    data[offset + 2] = 0;
    data[offset + 3] = featheredAlpha;
  }
}

await fs.mkdir(path.dirname(output), { recursive: true });

for (let frame = 0; frame < frameCount; frame += 1) {
  const { data, info } = await sharp(input, { page: frame })
    .resize({ width: targetWidth, fit: 'inside', kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  removeConnectedWhite(data, info.width, info.height);

  const palette = quantize(data, 256, {
    format: 'rgba4444',
    oneBitAlpha: 96,
    clearAlpha: true,
    clearAlphaThreshold: 96,
    clearAlphaColor: 0x00,
  });
  const transparentIndex = palette.findIndex((color) => color[3] === 0);
  const indexed = applyPalette(data, palette, 'rgba4444');

  gif.writeFrame(indexed, info.width, info.height, {
    palette,
    delay: delays[frame] ?? delays.at(-1) ?? 60,
    repeat: sourceMeta.loop ?? 0,
    transparent: transparentIndex >= 0,
    transparentIndex: Math.max(0, transparentIndex),
    dispose: 2,
  });

  const opaquePixels = data.reduce((count, value, offset) => (
    offset % 4 === 3 && value > 96 ? count + 1 : count
  ), 0);
  if (opaquePixels > bestPreviewPixels) {
    bestPreviewPixels = opaquePixels;
    bestPreview = { data: Buffer.from(data), info: { ...info } };
  }
}

gif.finish();
await fs.writeFile(output, gif.bytes());
if (preview && bestPreview) {
  await sharp(bestPreview.data, { raw: bestPreview.info }).png().toFile(preview);
}

console.log(JSON.stringify({
  input,
  output,
  preview: bestPreview ? preview : null,
  frames: frameCount,
  delays: delays.slice(0, 8),
  width: targetWidth,
  source: { width: sourceMeta.width, height: sourceMeta.height, loop: sourceMeta.loop },
}, null, 2));
