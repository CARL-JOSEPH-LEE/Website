// Optional authoring tool. Production builds and the player use the stored
// measurements in app.js and never need FFmpeg.
const { execFileSync } = require('node:child_process');

function measureTrack(file) {
  const sampleRate = 8000;
  const columns = 28;
  const pcm = execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-i', file, '-vn', '-ac', '1',
    '-ar', String(sampleRate), '-f', 's16le', 'pipe:1',
  ], { maxBuffer: 64 * 1024 * 1024 });
  const samples = pcm.length / 2;
  if (samples < columns) throw new Error(`Audio is too short: ${file}`);

  // Relative RMS over equal portions of the entire track, in decibels.
  const decibels = Array.from({ length: columns }, (_, column) => {
    const start = Math.floor(column * samples / columns);
    const end = Math.floor((column + 1) * samples / columns);
    let squares = 0;
    for (let i = start; i < end; i++) squares += (pcm.readInt16LE(i * 2) / 32768) ** 2;
    return 10 * Math.log10(Math.max(1e-8, squares / (end - start)));
  });
  const quietest = Math.min(...decibels);
  const range = Math.max(1, Math.max(...decibels) - quietest);
  const preview = decibels.map(level => Math.round(8 + 88 * (level - quietest) / range));
  return { seconds: Math.floor(samples / sampleRate), preview };
}

if (require.main === module) {
  const files = process.argv.slice(2);
  if (!files.length) throw new Error('Usage: node tools/track-preview.cjs 1.mp3');
  for (const file of files) console.log(file, JSON.stringify(measureTrack(file)));
}
module.exports = { measureTrack };
