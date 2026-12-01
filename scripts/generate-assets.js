const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const assetsDir = path.join(__dirname, '..', 'assets');
fs.mkdirSync(assetsDir, { recursive: true });

// CRC32 table for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0; // filter none
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function createIcoFromPng(pngBuf, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // ICO type
  header.writeUInt16LE(1, 4); // 1 image

  const entry = Buffer.alloc(16);
  entry[0] = size >= 256 ? 0 : size;
  entry[1] = size >= 256 ? 0 : size;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4); // planes
  entry.writeUInt16LE(32, 6); // bpp
  entry.writeUInt32LE(pngBuf.length, 8);
  entry.writeUInt32LE(22, 12); // offset

  return Buffer.concat([header, entry, pngBuf]);
}

function setPixel(buf, size, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const idx = (y * size + x) * 4;
  const alpha = a / 255;
  const inv = 1 - alpha;
  buf[idx] = Math.round(r * alpha + buf[idx] * inv);
  buf[idx + 1] = Math.round(g * alpha + buf[idx + 1] * inv);
  buf[idx + 2] = Math.round(b * alpha + buf[idx + 2] * inv);
  buf[idx + 3] = Math.min(255, Math.round(a + buf[idx + 3] * inv));
}

function pointInTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const v0x = cx - ax;
  const v0y = cy - ay;
  const v1x = bx - ax;
  const v1y = by - ay;
  const v2x = px - ax;
  const v2y = py - ay;

  const dot00 = v0x * v0x + v0y * v0y;
  const dot01 = v0x * v1x + v0y * v1y;
  const dot02 = v0x * v2x + v0y * v2y;
  const dot11 = v1x * v1x + v1y * v1y;
  const dot12 = v1x * v2x + v1y * v2y;

  const invDenom = 1 / (dot00 * dot11 - dot01 * dot01);
  const u = (dot11 * dot02 - dot01 * dot12) * invDenom;
  const v = (dot00 * dot12 - dot01 * dot02) * invDenom;
  return u >= 0 && v >= 0 && u + v <= 1;
}

function drawAppIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.46;
  const ringOuter = size * 0.31;
  const ringInner = size * 0.255;

  const ax = cx - size * 0.08;
  const ay = cy - size * 0.14;
  const bx = cx - size * 0.08;
  const by = cy + size * 0.14;
  const tx = cx + size * 0.16;
  const ty = cy;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist <= outerR) {
        const edge = Math.min(1, outerR - dist);
        setPixel(buf, size, x, y, 255, 0, 51, Math.round(edge * 255));
      }

      if (dist <= ringOuter && dist >= ringInner) {
        setPixel(buf, size, x, y, 255, 255, 255, 255);
      }

      if (pointInTriangle(x + 0.5, y + 0.5, ax, ay, bx, by, tx, ty)) {
        setPixel(buf, size, x, y, 255, 255, 255, 255);
      }
    }
  }
  return encodePng(size, size, buf);
}

function drawToolbarIcon(kind, size = 32) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let hit = false;

      if (kind === 'play') {
        hit = pointInTriangle(px, py, cx - 6, cy - 8, cx - 6, cy + 8, cx + 8, cy);
      } else if (kind === 'pause') {
        hit =
          (px >= cx - 7 && px <= cx - 2 && py >= cy - 8 && py <= cy + 8) ||
          (px >= cx + 2 && px <= cx + 7 && py >= cy - 8 && py <= cy + 8);
      } else if (kind === 'next') {
        hit =
          pointInTriangle(px, py, cx - 8, cy - 7, cx - 8, cy + 7, cx + 3, cy) ||
          (px >= cx + 4 && px <= cx + 8 && py >= cy - 7 && py <= cy + 7);
      } else if (kind === 'prev') {
        hit =
          pointInTriangle(px, py, cx + 8, cy - 7, cx + 8, cy + 7, cx - 3, cy) ||
          (px >= cx - 8 && px <= cx - 4 && py >= cy - 7 && py <= cy + 7);
      }

      if (hit) {
        setPixel(buf, size, x, y, 240, 240, 240, 255);
      }
    }
  }

  return encodePng(size, size, buf);
}

const icon256 = drawAppIcon(256);
const icon32 = drawAppIcon(32);

fs.writeFileSync(path.join(assetsDir, 'icon.png'), icon256);
fs.writeFileSync(path.join(assetsDir, 'tray-icon.png'), icon32);
fs.writeFileSync(path.join(assetsDir, 'icon.ico'), createIcoFromPng(icon256, 256));
fs.writeFileSync(path.join(assetsDir, 'play.png'), drawToolbarIcon('play'));
fs.writeFileSync(path.join(assetsDir, 'pause.png'), drawToolbarIcon('pause'));
fs.writeFileSync(path.join(assetsDir, 'next.png'), drawToolbarIcon('next'));
fs.writeFileSync(path.join(assetsDir, 'prev.png'), drawToolbarIcon('prev'));

console.log('Assets gerados com sucesso em', assetsDir);
