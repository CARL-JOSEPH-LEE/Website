const fs = require('node:fs/promises');
const { constants } = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { promisify } = require('node:util');
const { project, srcDir, distDir, trackFiles, imageFiles } = require('./files.cjs');
const { version } = require('../package.json');
const brotli = promisify(zlib.brotliCompress);
const gzip = promisify(zlib.gzip);
const fingerprint = (name, data) => {
  const ext = path.extname(name);
  const hash = crypto.createHash('sha256').update(data).digest('hex').slice(0, 12);
  return `${name.slice(0, -ext.length)}.${hash}${ext}`;
};

function securityPolicy(html) {
  return /<meta\b[^>]*http-equiv="Content-Security-Policy"[^>]*content="([^"]+)"[^>]*>/i.exec(html)?.[1];
}

function refreshInlineHashes(html) {
  const original = securityPolicy(html);
  if (!original) throw new Error('index.html must define a Content Security Policy.');
  let policy = original;
  for (const kind of ['script', 'style']) {
    const directive = new RegExp(`\\b${kind}-src\\s+([^;]*)`);
    if (!directive.test(policy)) throw new Error(`Missing ${kind}-src in index.html`);
    const tags = new RegExp(`<${kind}\\b([^>]*)>([\\s\\S]*?)</${kind}\\s*>`, 'gi');
    const hashes = [...html.matchAll(tags)]
      .filter(([, attrs, body]) => !/\bsrc\s*=/i.test(attrs) && body.trim())
      .map(([, , body]) => `'sha256-${crypto.createHash('sha256').update(body.replace(/\r\n?/g, '\n')).digest('base64')}'`);
    policy = policy.replace(directive, (_, sources) => {
      const allowed = sources.split(/\s+/).filter(source => source && !/^'sha(?:256|384|512)-/.test(source));
      return `${kind}-src ${[...allowed, ...new Set(hashes)].join(' ')}`;
    });
  }
  return html.replace(original, policy);
}

// The browser selects one of two lossless strips. Original files stay
// independently editable. A changed icon immediately falls back to its own URL
// until the author regenerates the strip, even if two icons swap positions.
const digest = data => crypto.createHash('sha256').update(data).digest('hex');
async function useIconSheet(html, styles, images, sheet) {
  const packed = [];
  const rules = [];
  const query = '(max-resolution:1dppx)';
  const data = await fs.readFile(path.join(srcDir, sheet.name));
  const small = await fs.readFile(path.join(srcDir, sheet.compact.name));
  if (digest(data) !== sheet.sha256 || digest(small) !== sheet.compact.sha256) {
    throw new Error('Invalid icon sheet. Run npm run prepare:media -- --icons-only.');
  }
  for (const [row, icon] of sheet.rows.entries()) {
    const source = images.get(icon.name);
    if (!source || digest(source) !== icon.sha256 || styles.includes(icon.name)) continue;
    const start = html.indexOf(`<img src="${icon.name}"`);
    if (start < 0 || html.indexOf(icon.name) !== html.lastIndexOf(icon.name)) continue;
    const tag = html.slice(start, html.indexOf('>', start) + 1);
    const wrapper = `<div class="ico">${tag}</div>`;
    if (!html.includes(wrapper)) continue;
    // Let CSS resolve both ratios without rounding repeating percentages.
    const size = `calc(${100 * sheet.tile}% / ${icon.size})`;
    const y = `calc(${100 * row}% / ${Math.max(sheet.rows.length - 1, 1)})`;
    // The packed icons share a single request. Keep per-icon hints on standalone files only.
    const img = tag.replace('<img ', `<img class="ch${row}" `).replace(icon.name, sheet.name)
      .replace(' decoding="async" loading="lazy"', '');
    html = html.replace(wrapper, `<picture class="ico"><source media="${query}" srcset="${sheet.compact.name}">${img}</picture>`);
    rules.push(`.ico .ch${row}{width:${size};height:${size};object-position:50% ${y}}`);
    images.delete(icon.name);
    packed.push(icon.name);
  }
  if (packed.length) {
    images.set(sheet.name, data);
    images.set(sheet.compact.name, small);
    rules.push(`@media ${query}{.ico img[class]{width:100%;height:100%}}`);
  }
  return { html, styles: styles + '\n' + rules.join('\n'), packed };
}

// Never show the previous song's time or waveform if an MP3 was replaced.
function attachWaves(html, sheet, images, audioHashes) {
  if (!images.has(sheet.name) || digest(images.get(sheet.name)) !== sheet.sha256) {
    throw new Error('Invalid waveform sheet. Run npm run prepare:media.');
  }
  for (const [row, song] of sheet.rows.entries()) {
    const ref = `href="${song.name}"`;
    if (audioHashes.get(song.name) === song.sha256) {
      html = html.replace(ref, `${ref} data-wave="${row}" data-seconds="${song.duration}"`);
    }
  }
  return html;
}

function validateReferences(html, css, files) {
  const published = new Set(files);
  const origin = 'https://8sora8.com';
  const check = (reference, context, dependency = true) => {
    if (!reference || reference.startsWith('#') || reference.startsWith('data:')) return;
    const url = new URL(reference.replace(/&amp;/g, '&'), `${origin}/`);
    if (url.origin !== origin) {
      if (dependency) throw new Error(`External runtime dependency in ${context}: ${reference}`);
      return;
    }
    const name = decodeURIComponent(url.pathname).replace(/^\//, '') || 'index.html';
    if (!published.has(name)) throw new Error(`Missing or wrong-case published reference in ${context}: ${reference}`);
  };
  // Navigation/social URLs may lead elsewhere. Scripts, styles and images must
  // remain first-party so mainland visitors do not wait for a foreign CDN.
  for (const [, tag, attributes] of html.matchAll(/<([a-z][\w-]*)\b([^>]*?)>/gi)) {
    const attrs = Object.fromEntries([...attributes.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
      .map(([, name, double, single]) => [name.toLowerCase(), double ?? single]));
    const kind = tag.toLowerCase();
    if (kind === 'script' && attrs['data-spectrum']) check(attrs['data-spectrum'], '<script data-spectrum>');
    if (attrs.href) check(attrs.href, `<${kind}>`, kind !== 'a' && attrs.rel !== 'canonical');
    for (const attribute of ['src', 'poster']) if (attrs[attribute]) check(attrs[attribute], `<${kind} ${attribute}>`);
    if (attrs.srcset) for (const candidate of attrs.srcset.split(',')) check(candidate.trim().split(/\s+/)[0], `<${kind} srcset>`);
    if (kind === 'meta' && /^(?:og:image|twitter:image)$/.test(attrs.property || attrs.name || '')) check(attrs.content, `<meta ${attrs.property || attrs.name}>`);
  }
  for (const [, reference] of css.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/gi)) check(reference, 'styles.css');
  for (const [, reference] of css.matchAll(/@import\s+["']([^"']+)["']/gi)) check(reference, 'styles.css @import');
}

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin'
};

function cacheControl(name) {
  if (/\.[a-f0-9]{12}\.(?:js|css|webp|png)$/.test(name) || /^assets\/share-card\.[a-f0-9]{12}\.jpg$/.test(name)) return 'public, max-age=31536000, immutable';
  // Track URLs stay readable and can be replaced in a future deploy. A bounded
  // browser cache saves repeat cross-border transfers without pinning old audio.
  if (/\.mp3$/.test(name)) return 'public, max-age=86400, must-revalidate';
  return 'no-cache';
}

function netlifyHeaders(html, resources) {
  const block = (route, headers) => `${route}\n${Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`).join('\n')}`;
  // Exact cache rules avoid overlapping Cache-Control fields: Netlify combines
  // repeated fields instead of giving the most specific route precedence.
  const pageHeaders = { 'Cache-Control': cacheControl('index.html'), 'Content-Security-Policy': securityPolicy(html) };
  return [
    block('/*', securityHeaders),
    ...['/', '/index.html'].map(route => block(route, pageHeaders)),
    ...resources.map(name => block(`/${name}`, { 'Cache-Control': cacheControl(name) }))
  ].join('\n\n') + '\n';
}

// Compare in bounded chunks before rewriting big MP3 files. A same-size edit
// or an altered timestamp must not trick an incremental build into serving
// different audio. Concurrent previews keep their open file handles.
async function sameAudio(source, target, hash) {
  const existing = await fs.lstat(target).catch(error => { if (error.code !== 'ENOENT') throw error; });
  if (!existing?.isFile() || existing.size !== (await fs.stat(source)).size) return false;
  const left = await fs.open(source);
  let right;
  try {
    right = await fs.open(target);
    const a = Buffer.allocUnsafe(512 * 1024), b = Buffer.allocUnsafe(a.length);
    for (let pos = 0; pos < existing.size; pos += a.length) {
      const size = Math.min(a.length, existing.size - pos);
      const [l, r] = await Promise.all([left.read(a, 0, size, pos), right.read(b, 0, size, pos)]);
      if (l.bytesRead !== size || r.bytesRead !== size || !a.subarray(0, size).equals(b.subarray(0, size))) return false;
      hash.update(a.subarray(0, size));
    }
    return true;
  } finally { await Promise.all([left.close(), right?.close()]); }
}

// Delete only obsolete fingerprinted products listed by our previous build.
// Never walk the output directory or trust paths from a manifest verbatim.
async function pruneOldAssets(outDir, previousFiles, current) {
  const generated = /^(?:(?:(?:app|spectrum)\.[a-f0-9]{12}\.js|styles\.[a-f0-9]{12}\.css)(?:\.(?:gz|br))?|assets\/[a-z0-9-]+\.[a-f0-9]{12}\.(?:webp|png|jpg))$/;
  for (const name of previousFiles) {
    if (typeof name === 'string' && generated.test(name) && !current.includes(name)) {
      await fs.rm(path.join(outDir, name), { force: true });
    }
  }
}

async function build(outDir = distDir) {
  // Build tooling stays out of the browser and the dependency-free dev server.
  const { transform } = require('esbuild');
  // Overwrite only generated files. Never recursively delete a caller's directory.
  await fs.mkdir(path.join(outDir, 'assets'), { recursive: true });
  let html = (await fs.readFile(path.join(srcDir, 'index.html'), 'utf8')).replace(/\r\n?/g, '\n');
  const tracks = trackFiles(html);
  const manifestPath = path.join(outDir, 'build-manifest.json');
  const oldManifest = await fs.readFile(manifestPath, 'utf8').then(JSON.parse).catch(error => {
    if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
  });
  const previous = await fs.stat(path.join(outDir, 'index.html')).catch(error => { if (error.code !== 'ENOENT') throw error; });
  // One version stamp binds each compressed representation to its original.
  const stamp = new Date(Math.max(Date.now(), Math.ceil(previous?.mtimeMs || 0) + 1));
  const media = JSON.parse(await fs.readFile(path.join(__dirname, 'media.json'), 'utf8'));
  let styles = await fs.readFile(path.join(srcDir, 'styles.css'), 'utf8');
  const assets = (await imageFiles(srcDir)).filter(name => html.includes(name) || styles.includes(name)).sort();
  const names = new Map();
  const textFiles = new Map();
  const files = [];
  // A preview request must never observe a partially written asset or audio file.
  const publish = async (name, prepare, modified) => {
    const target = path.join(outDir, name);
    const temporary = `${target}.${crypto.randomUUID()}.tmp`;
    try {
      await prepare(temporary);
      if (modified) await fs.utimes(temporary, modified, modified);
      await fs.rename(temporary, target);
      files.push(name);
    } finally { await fs.rm(temporary, { force: true }); }
  };
  const write = (name, data, modified) => publish(name, temporary => fs.writeFile(temporary, data, { flag: 'wx' }), modified);
  const images = new Map(await Promise.all(assets.map(async name =>
    [name, await fs.readFile(path.join(srcDir, name))])));
  // Browsers often fetch a favicon independently of the page image cache.
  const favicon = images.get('assets/favicon.webp');
  if (favicon && favicon.length <= 512) {
    html = html.replace('href="assets/favicon.webp"', `href="data:image/webp;base64,${favicon.toString('base64')}"`);
    images.delete('assets/favicon.webp');
  }
  const sheet = await useIconSheet(html, styles, images, media.icons);
  // Keep file:// source preview functional without a module loader. In a
  // deployment both classic scripts share a single parse and cache entry.
  const stationTag = '<script defer src="listening.js"></script>';
  if (!sheet.html.includes(stationTag)) throw new Error('Missing listening.js before app.js');
  html = sheet.html.replace(stationTag, '');
  styles = sheet.styles;
  for (const [name, data] of images) {
    const hashed = fingerprint(name.replace('assets/icons/', 'assets/'), data);
    names.set(name, hashed);
    await write(hashed, data);
  }
  const rewriteAssets = text => { for (const [name, hashed] of names) text = text.replaceAll(name, hashed); return text; };
  for (const name of ['app.js', 'spectrum.js', 'styles.css']) {
    const javascript = name.endsWith('.js');
    let source = javascript ? await fs.readFile(path.join(srcDir, name), 'utf8') : styles;
    if (name === 'app.js') {
      const listening = await fs.readFile(path.join(srcDir, 'listening.js'), 'utf8');
      source = `(() => {\n"use strict";\n${listening}\n${source}\n})();`;
    }
    source = source.replace(/\r\n?/g, '\n');
    const optimized = await transform(javascript ? source : rewriteAssets(source), {
      loader: javascript ? 'js' : 'css',
      charset: 'utf8',
      legalComments: 'none',
      minifyWhitespace: true,
      // Preserve CSS syntax, selector order and old-WebView fallbacks exactly.
      // JavaScript is parsed and safely lowered; no runtime library is added.
      ...(javascript ? {
        define: { module: 'undefined' },
        target: ['chrome80', 'edge80', 'firefox78', 'safari13.1'],
        minifyIdentifiers: true,
        minifySyntax: true,
      } : {}),
    });
    const data = Buffer.from(optimized.code);
    const hashed = fingerprint(name, data);
    names.set(name, hashed);
    await write(hashed, data, stamp);
    textFiles.set(hashed, data);
  }
  // Hash while comparing: there is no third pass over unchanged tracks.
  const audioHashes = new Map();
  const copy = (name, source) => publish(name, temporary => fs.copyFile(source, temporary, constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE));
  for (const track of tracks) {
    // Keep /1.mp3 ... /11.mp3 stable without redirects or duplicate copies.
    const name = path.posix.basename(track);
    names.set(track, name);
    const source = path.join(srcDir, track);
    const target = path.join(outDir, name);
    let hash = crypto.createHash('sha256');
    if (await sameAudio(source, target, hash)) files.push(name);
    else {
      await copy(name, source);
      hash = crypto.createHash('sha256');
      const file = await fs.open(target);
      try {
        for await (const chunk of file.createReadStream({ highWaterMark: 512 * 1024, autoClose: false })) hash.update(chunk);
      } finally { await file.close(); }
    }
    audioHashes.set(track, hash.digest('hex'));
  }
  await copy('LICENSE', path.join(project, 'LICENSE'));
  for (const name of ['robots.txt', 'sitemap.xml']) await copy(name, path.join(srcDir, name));
  html = attachWaves(html.replace(/ data-wave="\d+" data-seconds="\d+"/g, ''), media.waves, images, audioHashes);
  // Only plain inline tags contain the theme bootstrap and the no-script styles.
  // Leave external scripts and typed data such as JSON-LD alone.
  for (const [block, tag, body] of html.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)) {
    const { code } = await transform(body, {
      loader: tag === 'script' ? 'js' : 'css', charset: 'utf8', minify: true, target: 'es2020',
    });
    html = html.replace(block, () => `<${tag}>${code.trim()}</${tag}>`);
  }
  // Omit standalone comments and indentation around tags in the published page.
  html = refreshInlineHashes(rewriteAssets(html)
    .replace(/^[ \t]*<!--.*-->$/gm, '')
    .replace(/>\s*\n\s*/g, '>').replace(/\n[ \t]*(?=<\/)/g, ''));
  textFiles.set('index.html', Buffer.from(html));
  let rawBytes = 0, brotliBytes = 0, gzipBytes = 0;
  let pageRepresentations;
  const transfers = {};
  await Promise.all([...textFiles].map(async ([name, data]) => {
    const [br, gz] = await Promise.all([
      brotli(data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }),
      gzip(data, { level: 9 })
    ]);
    if (name === 'index.html') pageRepresentations = { br, gz };
    else {
      await write(`${name}.br`, br, stamp);
      await write(`${name}.gz`, gz, stamp);
    }
    transfers[name.split('.')[0]] = { rawBytes: data.length, brotliBytes: br.length, gzipBytes: gz.length };
    rawBytes += data.length; brotliBytes += br.length; gzipBytes += gz.length;
  }));
  const css = textFiles.get(names.get('styles.css')).toString('utf8');
  validateReferences(html, css, [...files, 'index.html']);
  // Netlify Drop reads this independently of netlify.toml: uploading dist/ is
  // sufficient for both the cache policy and lightweight security headers.
  // Range and encoding headers belong to Netlify's native static file server.
  const cacheable = files.filter(name => /\.(?:js|css|webp|png|mp3|txt|xml)$/.test(name) || /^assets\/share-card\.[a-f0-9]{12}\.jpg$/.test(name));
  await write('_headers', netlifyHeaders(html, cacheable));
  // Remove stale variants before replacing mutable HTML. Until new variants are
  // published, content negotiation safely falls back to the complete raw page.
  await Promise.all(['br', 'gz'].map(extension => fs.rm(path.join(outDir, `index.html.${extension}`), { force: true })));
  await write('index.html', html, stamp);
  await write('index.html.br', pageRepresentations.br, stamp);
  await write('index.html.gz', pageRepresentations.gz, stamp);
  // Comparable full-page cold transfer for a WebP-capable browser. The PNG
  // fallback, social card, on-demand waveform, spectrum and songs are separate paths.
  const pageImages = [...images].filter(([name]) => name.endsWith('.webp') && name !== media.waves.name && name !== media.icons.name);
  const pageText = ['index', 'styles', 'app'];
  const standard = pageText.reduce((sum, key) => sum + transfers[key].brotliBytes, 0) +
    pageImages.reduce((sum, [, data]) => sum + data.length, 0);
  const page = {
    requests: pageImages.length + pageText.length,
    brotliBytes: standard,
    highDpiBytes: standard + (images.get(media.icons.name)?.length || 0) - (images.get(media.icons.compact.name)?.length || 0),
    packedIcons: sheet.packed,
    waveformBytes: images.get(media.waves.name).length,
  };
  const result = { version, files: [...files].sort(), text: { rawBytes, brotliBytes, gzipBytes }, page,
    transfers: Object.fromEntries(Object.entries(transfers).sort(([a], [b]) => a.localeCompare(b))) };
  if (Array.isArray(oldManifest?.files)) await pruneOldAssets(outDir, oldManifest.files, result.files);
  await publish('build-manifest.json', temporary => fs.writeFile(temporary, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' }));
  return result;
}

module.exports = { build, securityPolicy, securityHeaders, refreshInlineHashes, validateReferences, cacheControl, netlifyHeaders };
if (require.main === module) {
  const source = path.join(srcDir, 'index.html');
  const task = process.argv.includes('--sync-csp')
    ? fs.readFile(source, 'utf8').then(html => fs.writeFile(source, refreshInlineHashes(html)))
    : build().then(({ text, page }) => console.log(JSON.stringify({ text, page })));
  task.catch(error => { console.error(error); process.exitCode = 1; });
}
