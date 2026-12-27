// Architectural roof + official stamp motif for MY Stamp Duty & RPGT.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function isRoofOrHouse(nx, ny) {
  // Normalized coordinates [-1, 1]
  const ax = Math.abs(nx);
  // Roof gable triangle outline
  const roofY = -0.44 + ax * 0.68;
  if (ny >= roofY - 0.08 && ny <= roofY + 0.04 && ax <= 0.56) return true;
  // House walls (left and right pillars)
  if (ny >= -0.06 && ny <= 0.44 && ax >= 0.32 && ax <= 0.43) return true;
  // Base line
  if (ny >= 0.35 && ny <= 0.45 && ax <= 0.43) return true;
  // Inner stamp seal bar / percentage accent
  if (ny >= 0.04 && ny <= 0.14 && ax <= 0.18) return true;
  if (ny >= 0.19 && ny <= 0.27 && ax <= 0.12) return true;
  return false;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5 - n / 2) / (n / 2);
      const ny = (y + 0.5 - n / 2) / (n / 2);
      const ink = isRoofOrHouse(nx, ny);
      data.writeUIntBE(ink ? 0xf5f3ec : 0x1c5d4c, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
