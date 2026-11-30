import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'assets', 'images');
mkdirSync(out, { recursive: true });

function crc32(buffer) {
  let crc = ~0;
  for (let index = 0; index < buffer.length; index += 1) {
    crc ^= buffer[index];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])), 0);
  return Buffer.concat([length, name, data, crc]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const start = y * (width * 4 + 1);
    raw[start] = 0;
    rgba.copy(raw, start + 1, y * width * 4, (y + 1) * width * 4);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function hex(value, alpha = 255) {
  return [
    Number.parseInt(value.slice(1, 3), 16),
    Number.parseInt(value.slice(3, 5), 16),
    Number.parseInt(value.slice(5, 7), 16),
    alpha,
  ];
}

function paint(size, background, { mono = false } = {}) {
  const pixels = Buffer.alloc(size * size * 4);
  const paper = background ? hex(background) : [0, 0, 0, 0];
  const wall = mono ? hex('#1C1915') : hex('#23483C');
  const fib = mono ? hex('#1C1915') : hex('#C4622D');
  const truth = mono ? hex('#1C1915') : hex('#1F6F62');
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = paper[0];
    pixels[i + 1] = paper[1];
    pixels[i + 2] = paper[2];
    pixels[i + 3] = paper[3];
  }
  const scale = size / 1024;
  function set(x, y, colour) {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const offset = (y * size + x) * 4;
    pixels[offset] = colour[0];
    pixels[offset + 1] = colour[1];
    pixels[offset + 2] = colour[2];
    pixels[offset + 3] = colour[3];
  }
  function circle(cx, cy, radius, colour) {
    const left = Math.floor(cx - radius);
    const right = Math.ceil(cx + radius);
    const top = Math.floor(cy - radius);
    const bottom = Math.ceil(cy + radius);
    for (let y = top; y <= bottom; y += 1) {
      for (let x = left; x <= right; x += 1) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= radius * radius) set(x, y, colour);
      }
    }
  }
  function roundRect(x, y, width, height, radius, colour) {
    for (let py = y; py < y + height; py += 1) {
      for (let px = x; px < x + width; px += 1) {
        const dx = px < x + radius ? x + radius - px : px > x + width - radius ? px - (x + width - radius) : 0;
        const dy = py < y + radius ? y + radius - py : py > y + height - radius ? py - (y + height - radius) : 0;
        if (dx * dx + dy * dy <= radius * radius) set(px, py, colour);
      }
    }
  }
  circle(390 * scale, 512 * scale, 118 * scale, fib);
  circle(634 * scale, 512 * scale, 118 * scale, truth);
  roundRect(456 * scale, 250 * scale, 26 * scale, 524 * scale, 13 * scale, wall);
  roundRect(499 * scale, 250 * scale, 26 * scale, 524 * scale, 13 * scale, wall);
  roundRect(542 * scale, 250 * scale, 26 * scale, 524 * scale, 13 * scale, wall);
  return pixels;
}

writeFileSync(join(out, 'icon.png'), encodePng(1024, 1024, paint(1024, '#F6F0E6')));
writeFileSync(join(out, 'splash-icon.png'), encodePng(1024, 1024, paint(1024, null)));
writeFileSync(join(out, 'android-icon-foreground.png'), encodePng(1024, 1024, paint(1024, null)));
writeFileSync(join(out, 'android-icon-monochrome.png'), encodePng(1024, 1024, paint(1024, null, { mono: true })));
console.log('Wrote icons');
