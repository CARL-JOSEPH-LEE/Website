// Optional authoring step. Normal builds only need Node and esbuild.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { srcDir, trackFiles } = require('./files.cjs');
const read = name => fs.readFileSync(path.join(srcDir, name));
const run = (file, args, input) => execFileSync(file, args, {
  cwd: srcDir, windowsHide: true, maxBuffer: 32 * 1024 * 1024, input,
});
const digest = data => crypto.createHash('sha256').update(data).digest('hex');
const source = read('index.html').toString('utf8');
const icons = [...new Set([...source.matchAll(/<img\b[^>]*\ssrc="(assets\/icons\/[a-z0-9-]+\.webp)"/g)].map(match => match[1]))];
const songs = trackFiles(source);
const tile = 64;
// The 28px icon has a one-pixel border. Rasterise its actual content box once
// for 1x displays. Higher densities still get every original source pixel.
const compactTile = 26;

function encode(name, width, height, pixels, rows) {
  const data = run('magick', ['-size', `${width}x${height}`, '-depth', '8', 'rgba:-', '-strip', '-quality', '100',
    '-define', 'webp:method=6', '-define', 'webp:lossless=true', 'webp:-'], pixels);
  // Compare every visible pixel, including partially transparent boundaries.
  const decoded = run('magick', ['webp:-', '-depth', '8', 'rgba:-'], data);
  if (decoded.length !== pixels.length) throw new Error(`Invalid dimensions in ${name}`);
  for (let i = 0; i < pixels.length; i += 4) {
    if (decoded[i + 3] !== pixels[i + 3] || (pixels[i + 3] && pixels.readUInt32LE(i) !== decoded.readUInt32LE(i))) {
      throw new Error(`Pixel mismatch in ${name} at ${i / 4}`);
    }
  }
  fs.writeFileSync(path.join(srcDir, name), data);
  console.log(`${name}: ${width} × ${height}, ${data.length} bytes`);
  return { name, sha256: digest(data), rows };
}

function packIcons() {
  const pixels = Buffer.alloc(tile * tile * icons.length * 4);
  const compact = [];
  const rows = icons.map((name, row) => {
    const [size, height] = run('magick', ['identify', '-format', '%w %h', name]).toString().split(' ').map(Number);
    const inset = (tile - size) / 2;
    if (size !== height || !Number.isInteger(inset) || inset < 0) throw new Error(`Expected an even square icon up to ${tile}px: ${name}`);
    const rgba = run('magick', [name, '-depth', '8', 'rgba:-']);
    compact.push(run('magick', [name, '-filter', 'Lanczos', '-resize', `${compactTile}x${compactTile}`, '-depth', '8', 'rgba:-']));
    for (let y = 0; y < size; y++) {
      const start = ((tile * row + y + inset) * tile + inset) * 4;
      rgba.copy(pixels, start, y * size * 4, (y + 1) * size * 4);
    }
    return { name, size, sha256: digest(read(name)) };
  });
  const full = encode('assets/channels.webp', tile, tile * icons.length, pixels, rows);
  const small = encode('assets/channels-1x.webp', compactTile, compactTile * icons.length, Buffer.concat(compact));
  return { tile, ...full, compact: { tile: compactTile, ...small } };
}

function packEnvelopes() {
  // A sliding 84px window centers the requested time, even at either end.
  // 320 three-pixel columns per track. The empty areas outside the track
  // are intentional so seeking never shows a wrap or the adjacent track.
  const rate = 8000, count = 320, width = 84 + count * 3, height = 22;
  const pixels = Buffer.alloc(width * height * songs.length * 4);
  const rows = songs.map((name, row) => {
    const pcm = run('ffmpeg', ['-v', 'error', '-nostdin', '-i', name, '-vn', '-ac', '1', '-ar', String(rate), '-f', 's16le', 'pipe:1']);
    const samples = pcm.length / 2;
    if (samples < count) throw new Error(`Missing samples for ${name}`);
    const energy = Array.from({ length: count }, (_, i) => {
      const start = Math.floor(i * samples / count), end = Math.floor((i + 1) * samples / count);
      let power = 0;
      for (let k = start; k < end; k++) power += pcm.readInt16LE(k * 2) ** 2;
      return Math.sqrt(power / (end - start));
    });
    // Normalize to each song's 98th percentile so the piano piece retains
    // its dynamics and a single loud transient cannot flatten a whole song.
    const reference = [...energy].sort((a, b) => a - b)[Math.floor(count * .98)] || 1;
    energy.forEach((value, i) => {
      const half = 1 + Math.round(9 * Math.min(1, value / reference) ** 1.5);
      const center = row * height + height / 2;
      for (let y = center - half; y < center + half; y++) {
        const at = (y * width + 42 + i * 3) * 4;
        pixels.fill(255, at, at + 8);
      }
    });
    // Decoder padding and MP3 seeking metadata can disagree. Display the
    // container duration until the native element supplies its own timeline.
    const duration = Math.floor(Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1', name]).toString()));
    if (!Number.isFinite(duration) || duration <= 0) throw new Error(`Missing duration for ${name}`);
    return { name, duration, sha256: digest(read(name)) };
  });
  return encode('assets/waves.webp', width, height * songs.length, pixels, rows);
}

const manifest = { icons: packIcons(), waves: process.argv.includes('--icons-only')
  ? JSON.parse(fs.readFileSync(path.join(__dirname, 'media.json'), 'utf8')).waves
  : packEnvelopes() };
fs.writeFileSync(path.join(__dirname, 'media.json'), JSON.stringify(manifest, null, 2) + '\n');
if (process.argv.includes('--icons-only')) return;
// Keep the source preview usable without a media service or a build step.
const catalogue = source.replace(/href="([^"]+\.mp3)"(?: data-wave="\d+" data-seconds="\d+")?/g, (_, name) => {
  const row = manifest.waves.rows.findIndex(song => song.name === name);
  return row < 0 ? _ : `href="${name}" data-wave="${row}" data-seconds="${manifest.waves.rows[row].duration}"`;
});
if (catalogue !== source) fs.writeFileSync(path.join(srcDir, 'index.html'), catalogue);
