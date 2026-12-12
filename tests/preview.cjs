const fs = require('node:fs/promises');
const path = require('node:path');
const { build } = require('../tools/build.cjs');
const { project } = require('../tools/files.cjs');
const { startServer } = require('../tools/serve.cjs');

// Each suite edits its own build. Keep reports, but release the audio copies
// and the listening socket even if browser startup or a check fails.
async function withTestSite(run) {
  const parent = path.join(await fs.realpath(project), 'test-results');
  await fs.mkdir(parent, { recursive: true });
  if (await fs.realpath(parent) !== parent) throw new Error('Expected a local test-results directory');
  const outDir = await fs.mkdtemp(path.join(parent, 'preview-'));
  let preview;
  try {
    const manifest = await build(outDir);
    preview = await startServer({ root: outDir, production: true });
    return await run({ outDir, manifest, origin: preview.origin });
  } finally {
    if (preview) {
      const { server } = preview;
      await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
    }
    if (path.dirname(outDir) === parent && await fs.realpath(outDir) === outDir) {
      await fs.rm(outDir, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}

module.exports = { withTestSite };
