// A PNG from raw pixels, in two halves around the slow part. nativeImage's
// toPNG compresses on the main thread: a pasted 3072x1676 screenshot held
// Frost up for 0.9 s (stalls.log, image:fromClipboard). Here the caller only
// lays out the rows (pngRows, tens of ms), compresses them wherever it likes
// (zlib's async deflate runs on a pool thread), and wraps the result
// (pngFile). Pure: deflate and crc32 are the caller's.

// Electron's toBitmap order: B, G, R, A, alpha premultiplied. Each PNG row is
// a filter byte, then R, G, B, A straight. Filter 2 (Up) stores each byte as
// its difference from the one above, which is what lets a screenshot's flat
// areas and repeated rows compress.
function pngRows(bgra, width, height) {
  const stride = width * 4;
  const out = Buffer.allocUnsafe((stride + 1) * height);
  const prev = Buffer.alloc(stride); // the row above, as RGBA; zeros above the first
  const cur = Buffer.allocUnsafe(stride);
  for (let y = 0; y < height; y++) {
    const src = y * stride;
    const dst = y * (stride + 1);
    out[dst] = 2;
    for (let x = 0; x < stride; x += 4) {
      const a = bgra[src + x + 3];
      let r = bgra[src + x + 2];
      let g = bgra[src + x + 1];
      let b = bgra[src + x];
      if (a !== 255 && a !== 0) {
        r = Math.min(255, Math.round((r * 255) / a));
        g = Math.min(255, Math.round((g * 255) / a));
        b = Math.min(255, Math.round((b * 255) / a));
      }
      cur[x] = r;
      cur[x + 1] = g;
      cur[x + 2] = b;
      cur[x + 3] = a;
      out[dst + 1 + x] = (r - prev[x]) & 255;
      out[dst + 2 + x] = (g - prev[x + 1]) & 255;
      out[dst + 3 + x] = (b - prev[x + 2]) & 255;
      out[dst + 4 + x] = (a - prev[x + 3]) & 255;
    }
    cur.copy(prev);
  }
  return out;
}

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function chunk(type, data, crc32) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])) >>> 0, 0);
  return Buffer.concat([head, data, crc]);
}

// width x height, 8-bit RGBA, `idat` the deflated pngRows
function pngFile(width, height, idat, crc32) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bits per channel
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', ihdr, crc32),
    chunk('IDAT', idat, crc32),
    chunk('IEND', Buffer.alloc(0), crc32)
  ]);
}

Object.assign(module.exports, { pngRows, pngFile });
