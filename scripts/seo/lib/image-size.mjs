/**
 * Reads the pixel size of a PNG, JPEG, WebP or ICO file from its header, without
 * decoding it and without native dependencies, so the check also runs in the
 * Vercel build.
 */
import { readFile } from "node:fs/promises";

function png(buffer) {
  if (buffer.toString("ascii", 1, 4) !== "PNG") return null;
  return { format: "png", width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function jpeg(buffer) {
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) return null;
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    // Start-of-frame markers carry the size. C4, C8 and CC are other segments.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return {
        format: "jpeg",
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + length;
  }
  return null;
}

function webp(buffer) {
  if (buffer.toString("ascii", 0, 4) !== "RIFF" || buffer.toString("ascii", 8, 12) !== "WEBP") {
    return null;
  }
  const chunk = buffer.toString("ascii", 12, 16);
  if (chunk === "VP8 ") {
    return {
      format: "webp",
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff,
    };
  }
  if (chunk === "VP8L") {
    const [b0, b1, b2, b3] = buffer.subarray(21, 25);
    return {
      format: "webp",
      width: 1 + (((b1 & 0x3f) << 8) | b0),
      height: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)),
    };
  }
  if (chunk === "VP8X") {
    return {
      format: "webp",
      width: 1 + buffer.readUIntLE(24, 3),
      height: 1 + buffer.readUIntLE(27, 3),
    };
  }
  return null;
}

/** An .ico file: the size of its largest image (a width byte of 0 means 256). */
function ico(buffer) {
  if (buffer.length < 6 || buffer.readUInt16LE(0) !== 0 || buffer.readUInt16LE(2) !== 1)
    return null;
  const count = buffer.readUInt16LE(4);
  if (count === 0 || buffer.length < 6 + 16 * count) return null;
  let width = 0;
  let height = 0;
  for (let index = 0; index < count; index++) {
    const entry = 6 + 16 * index;
    width = Math.max(width, buffer[entry] || 256);
    height = Math.max(height, buffer[entry + 1] || 256);
  }
  return { format: "ico", width, height };
}

/** { format, width, height }, or null if the file is missing or not a PNG, JPEG, WebP or ICO. */
export async function imageSize(file) {
  let buffer;
  try {
    buffer = await readFile(file);
  } catch {
    return null;
  }
  return png(buffer) ?? jpeg(buffer) ?? webp(buffer) ?? ico(buffer);
}
