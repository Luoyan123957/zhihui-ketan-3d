function multiply(a, b) {
  let product = 0;
  while (b) {
    if (b & 1) product ^= a;
    b >>>= 1;
    a = (a << 1) ^ ((a & 128) ? 0x11d : 0);
  }
  return product;
}

function parity(data, degree) {
  let polynomial = [1];
  let root = 1;
  for (let i = 0; i < degree; i++) {
    const next = [...polynomial, 0];
    polynomial.forEach((value, index) => { next[index + 1] ^= multiply(value, root); });
    polynomial = next;
    root = multiply(root, 2);
  }
  const remainder = new Uint8Array(data.length + degree);
  remainder.set(data);
  for (let i = 0; i < data.length; i++) {
    const factor = remainder[i];
    for (let j = 1; j <= degree; j++) remainder[i + j] ^= multiply(polynomial[j], factor);
  }
  return remainder.subarray(data.length);
}

export function encodeClassroomQr(value) {
  const payload = new TextEncoder().encode(value);
  // shortcut: versions 5-L and 10-L cover classroom URLs up to 271 bytes, add larger versions if hosting needs longer paths.
  if (payload.length > 271) throw new RangeError('白板链接过长，无法生成二维码。');
  const small = payload.length <= 106;
  const blockSizes = small ? [108] : [68, 68, 69, 69];
  const capacity = small ? 108 : 274;
  const bits = [];
  const append = (number, width) => {
    for (let i = width - 1; i >= 0; i--) bits.push((number >>> i) & 1);
  };
  append(4, 4); // Byte mode.
  append(payload.length, small ? 8 : 16);
  for (const byte of payload) append(byte, 8);
  append(0, Math.min(4, capacity * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  for (let i = 0; bits.length < capacity * 8; i++) append(i % 2 ? 0x11 : 0xec, 8);

  let cursor = 0;
  const blocks = blockSizes.map((length) => Uint8Array.from({ length }, () => {
    let word = 0;
    for (let i = 0; i < 8; i++) word = (word << 1) | bits[cursor++];
    return word;
  }));
  const interleave = (parts) => {
    const words = [];
    for (let i = 0; i < parts.at(-1).length; i++) {
      for (const part of parts) if (i < part.length) words.push(part[i]);
    }
    return words;
  };
  const words = [...interleave(blocks), ...interleave(blocks.map((block) => parity(block, small ? 26 : 18)))];
  const size = small ? 37 : 57;
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const set = (x, y, dark) => { grid[y][x] = Number(dark); };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const finder = (x, y) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      if (!grid[y + dy] || x + dx < 0 || x + dx >= size) continue;
      const ring = Math.max(Math.abs(dx), Math.abs(dy));
      set(x + dx, y + dy, ring !== 2 && ring !== 4);
    }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);
  const centers = small ? [6, 30] : [6, 28, 50];
  for (const y of centers) for (const x of centers) {
    if ((y === 6 && (x === 6 || x === size - 7)) || (y === size - 7 && x === 6)) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }
  const bit = (word, index) => (word >>> index) & 1;
  const format = 0x77c4; // Level L, mask 0.
  for (let i = 0; i <= 5; i++) set(8, i, bit(format, i));
  set(8, 7, bit(format, 6));
  set(8, 8, bit(format, 7));
  set(7, 8, bit(format, 8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(format, i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(format, i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(format, i));
  set(8, size - 8, 1);
  if (!small) {
    for (let i = 0; i < 18; i++) {
      const x = size - 11 + i % 3;
      const y = Math.floor(i / 3);
      set(x, y, bit(0xa4d3, i));
      set(y, x, bit(0xa4d3, i));
    }
  }
  let index = 0;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let row = 0; row < size; row++) {
      const y = ((right + 1) & 2) === 0 ? size - 1 - row : row;
      for (let x = right; x >= right - 1; x--) {
        if (grid[y][x] !== -1) continue;
        set(x, y, bit(words[index >>> 3] ?? 0, 7 - index % 8) ^ Number((x + y) % 2 === 0));
        index++;
      }
    }
  }
  return grid;
}

export function drawClassroomQr(canvas, url) {
  const grid = encodeClassroomQr(url);
  const moduleSize = 8;
  canvas.width = canvas.height = (grid.length + 8) * moduleSize;
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#111827';
  grid.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) context.fillRect((x + 4) * moduleSize, (y + 4) * moduleSize, moduleSize, moduleSize);
  }));
  return canvas.toDataURL('image/png');
}
