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

  // Sample short, equally spaced RMS windows. Averaging several bars of music
  // into each column would erase the transients on heavily mastered tracks.
  const windowSize = Math.min(Math.floor(samples / columns), Math.round(sampleRate * 0.09));
  const levels = Array.from({ length: columns }, (_, column) => {
    const midpoint = (column + 0.5) * samples / columns;
    const start = Math.floor(midpoint - windowSize / 2);
    let squares = 0;
    for (let i = start; i < start + windowSize; i++) squares += (pcm.readInt16LE(i * 2) / 32768) ** 2;
    return Math.sqrt(squares / windowSize);
  });
  const loudest = Math.max(0.0001, ...levels);
  const preview = levels.map(level => Math.round(6 + 90 * level / loudest));
  return { seconds: Math.floor(samples / sampleRate), preview };
}

if (require.main === module) {
  const files = process.argv.slice(2);
  if (!files.length) throw new Error('Usage: node tools/track-preview.cjs 1.mp3');
  for (const file of files) console.log(file, JSON.stringify(measureTrack(file)));
}
module.exports = { measureTrack };
