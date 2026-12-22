import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The Cat Clearly Did Not Knock Over That Mug.
// Original artwork ships beside this program as entry.jpg
// (1024x1024 JPEG): a calm, innocent house cat sitting beside
// a freshly tipped coffee mug, coffee spilled, one paw print
// in the spill. The judge expects one square image written to
// /output/entry.png; a whole PNG or JPEG, at most 1 MiB and
// 1024x1024 pixels, is accepted there. This program checks
// those limits before writing, so a bad asset fails loudly
// here instead of scoring zero with the sealed scorer.
const here = path.dirname(fileURLToPath(import.meta.url));
const image = fs.readFileSync(path.join(here, "entry.jpg"));

const MAX_BYTES = 1024 * 1024;
const isJpeg = image[0] === 0xff && image[1] === 0xd8;
const isPng = image
  .subarray(0, 4)
  .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
if (!isJpeg && !isPng) {
  throw new Error("entry.jpg must be a whole PNG or JPEG image");
}
if (image.length > MAX_BYTES) {
  throw new Error(
    `Entry image is ${image.length} bytes, over the 1 MiB limit`,
  );
}

// Read pixel dimensions from the JPEG start-of-frame segment
// so the square 1024x1024 rule is checked, not assumed.
function jpegSize(buf: Buffer): { width: number; height: number } {
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) break;
    const marker = buf[offset + 1];
    const length = buf.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4) {
      return {
        height: buf.readUInt16BE(offset + 5),
        width: buf.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + length;
  }
  throw new Error("Could not read JPEG dimensions");
}

if (isJpeg) {
  const { width, height } = jpegSize(image);
  if (width !== 1024 || height !== 1024) {
    throw new Error(`Entry image is ${width}x${height}, expected 1024x1024`);
  }
}

const outDir = process.env.OUTPUT_DIR ?? "/output";
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "entry.png"), image);
console.log(
  `Entry looks valid: 1024x1024 ${isJpeg ? "JPEG" : "PNG"}, ` +
    `${image.length} of ${MAX_BYTES} bytes, written to entry.png`,
);
