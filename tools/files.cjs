const fs = require('node:fs/promises');
const path = require('node:path');

const project = path.resolve(__dirname, '..');
const srcDir = path.join(project, 'src');
const distDir = path.join(project, 'dist');

// Paths in HTML, CSS and the media catalogue use URL separators on every OS.
const imagePath = /^assets\/(?:(?:icons\/)?[a-z0-9-]+(?:\.[a-f0-9]{12})?\.(?:webp|png)|share-card(?:\.[a-f0-9]{12})?\.jpg)$/;
async function imageFiles(root) {
  const files = await fs.readdir(path.join(root, 'assets'), { recursive: true });
  return files.map(name => 'assets/' + name.replaceAll(path.sep, '/')).filter(name => imagePath.test(name));
}

// Source links work directly from src/index.html. The production build keeps
// the original public MP3 addresses and publishes only listed tracks.
function trackFiles(html, { production = false } = {}) {
  const catalog = html.match(/<details\b[^>]*\bid="musicLibrary"[^>]*>([\s\S]*?)<\/details>/i)?.[1];
  const pattern = production ? /^[1-9]\d*\.mp3$/ : /^assets\/audio\/[1-9]\d*\.mp3$/;
  const tracks = [...(catalog || '').matchAll(/<a\b([^>]*)>([^<]*)<\/a>/gi)].map(([, attrs, title]) => {
    const src = /(?:^|\s)href="([^"]+)"/.exec(attrs)?.[1];
    if (!src || !pattern.test(src) || !title.trim() || !/\bdata-artist="[^"]+"/.test(attrs)) {
      throw new Error('Invalid song in #musicLibrary: ' + title);
    }
    return src;
  });
  if (!tracks.length || new Set(tracks).size !== tracks.length) throw new Error('Empty or duplicate music catalogue');
  return tracks;
}

module.exports = { project, srcDir, distDir, imageFiles, imagePath, trackFiles };
