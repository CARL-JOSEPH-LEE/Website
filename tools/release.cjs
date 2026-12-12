// Only pack entries from the new manifest. A local file left in dist/ must
// never appear in a public release.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pipeline } = require('node:stream/promises');
const { ZipFile } = require('yazl');
const { project, distDir } = require('./files.cjs');
const { build } = require('./build.cjs');

async function pack() {
  const { version, files, page } = await build();
  const dir = path.join(project, 'release');
  await fs.promises.mkdir(dir, { recursive: true });
  const name = `DJCARL-Website-v${version}-dist.zip`;
  const target = path.join(dir, name);
  const temporary = target + '.' + crypto.randomUUID() + '.tmp';
  const hash = crypto.createHash('sha256');
  const zip = new ZipFile();
  zip.on('error', error => zip.outputStream.destroy(error));
  // Stable order, timestamps and permissions across clean checkouts. Skip
  // recompressing media and stream each track without buffering the playlist.
  for (const file of [...files, 'build-manifest.json'].sort()) {
    zip.addFile(path.join(distDir, file), file, {
      mode: 0o100644, mtime: new Date(2000, 0, 1), forceDosTimestamp: true,
      compressionLevel: /\.(mp3|webp|jpg|png|gz|br)$/.test(file) ? 0 : 9,
    });
  }
  try {
    zip.outputStream.on('data', chunk => hash.update(chunk));
    zip.end();
    await pipeline(zip.outputStream, fs.createWriteStream(temporary, { flags: 'wx' }));
    await fs.promises.rename(temporary, target);
  } finally { await fs.promises.rm(temporary, { force: true }); }
  const line = `${hash.digest('hex')}  ${name}\n`;
  await fs.promises.writeFile(path.join(dir, 'SHA256SUMS.txt'), line);
  console.log(`release/ · ${page.requests} requests · ${page.brotliBytes} / ${page.highDpiBytes} bytes\n${line}`);
}

pack().catch(error => { console.error(error); process.exitCode = 1; });
