// Run from the repository root with pnpm deploy:production or pnpm deploy:www.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parseArgs, parseEnv } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { 'dry-run': { type: 'boolean' } },
});
const dryRun = values['dry-run'];
const [task, version] = positionals;
const domain = 'layoutyard.com';
const www = task === 'www';
const host = www ? 'www.' + domain : domain;
const worker = www ? 'layoutyard-www' : 'layoutyard';
const read = (file) => readFileSync(file, 'utf8');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { stdio: 'inherit', env });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// Load deploy credentials only after building. Never pass a token as a CLI
// argument or upload it as a Worker secret. cf's own login works by default.
function credentials() {
  const local = existsSync('.deploy.vars') ? parseEnv(read('.deploy.vars')) : {};
  const env = { ...process.env };
  const wrangler = env.LAYOUTYARD_WRANGLER || local.LAYOUTYARD_WRANGLER;
  if (!env.CLOUDFLARE_API_TOKEN && wrangler) {
    // An existing Wrangler session can supply a short-lived access token.
    const auth = spawnSync(wrangler, ['auth', 'token', '--json'], { encoding: 'utf8', env });
    let token;
    try {
      if (auth.status === 0) token = JSON.parse(auth.stdout).token;
    } catch {
      // The response contains credentials and must never appear in errors.
    }
    if (!token) throw Error('Check LAYOUTYARD_WRANGLER and its Cloudflare login.');
    env.CLOUDFLARE_API_TOKEN = token;
  }
  const zones = JSON.parse(
    execFileSync('cf', ['zones', 'list', '--name', domain], {
      encoding: 'utf8',
      env,
    }),
  );
  const zone = zones.find((z) => z.name === domain && z.status === 'active');
  if (!zone?.account?.id) throw Error('The active layoutyard.com zone is unavailable to this login.');
  if (env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_ACCOUNT_ID !== zone.account.id)
    throw Error('The selected Cloudflare account does not own layoutyard.com.');
  env.CLOUDFLARE_ACCOUNT_ID = zone.account.id;
  return env;
}

function checkPackage() {
  const root = '.cloudflare/output/v1/workers/default';
  const config = JSON.parse(read(root + '/worker.config.json'));
  assert.equal(config.name, worker);
  assert.deepEqual(config.domains, [host]);
  assert.deepEqual(
    config.triggers ?? [],
    www ? [{ type: 'fetch', pattern: 'http://' + domain + '/*', zone: domain }] : [],
  );
  assert.equal(config.workersDev, false);
  assert.equal(config.previewUrls, false);
  const assets = root + '/assets/';
  const files = readdirSync(assets, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => relative(assets, join(entry.parentPath, entry.name)).split(sep).join('/'));
  if (www) {
    assert.deepEqual(files, ['_redirects']);
    assert.equal(read(assets + '_redirects').trim(), '/* https://' + domain + '/:splat 301');
  } else {
    const html = read(assets + 'index.html');
    assert.ok(html.includes('rel="canonical" href="https://' + domain + '/"'));
    // The start page, railway scenes and track preview load on demand.
    // Follow the build graph from the page, including its dynamic imports.
    const manifest = JSON.parse(read('dist/.vite/manifest.json'));
    const chunks = new Set(['index.html']);
    const bundles = new Set();
    for (const id of chunks) {
      const chunk = manifest[id];
      assert.ok(chunk, 'Missing build manifest entry for ' + id);
      bundles.add(chunk.file);
      for (const file of [...(chunk.css ?? []), ...(chunk.assets ?? [])]) bundles.add(file);
      for (const dep of [...(chunk.imports ?? []), ...(chunk.dynamicImports ?? [])]) chunks.add(dep);
    }
    const linked = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(linked.includes(manifest['index.html'].file) && linked.every((path) => bundles.has(path)));
    for (const name of bundles)
      assert.match(name, /^assets\/[\w-]+-[\w-]+\.(js|css|woff2|webp|jpg|mp4)$/);
    // No local saves, source maps, standalone build or unrelated public files.
    assert.deepEqual(
      files.sort(),
      [
        'index.html',
        '_headers',
        '.assetsignore',
        'third-party.txt',
        'falkenried.jpg',
        ...bundles,
      ].sort(),
    );
  }
  console.log('Verified package for https://' + host);
}

if (task === 'rollback') {
  if (positionals.length !== 2 || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(version))
    throw Error('Use pnpm rollback:production <previous-version-uuid> [--dry-run]');
  run(
    'cf',
    [
      'workers',
      'deployments',
      'create',
      '--worker',
      worker,
      '--strategy',
      'percentage',
      '--versions',
      JSON.stringify([{ version_id: version, percentage: 100 }]),
      ...(dryRun ? ['--dry-run'] : []),
    ],
    dryRun ? process.env : credentials(),
  );
} else {
  if (positionals.length !== 1 || !['production', 'www'].includes(task))
    throw Error('Choose production or www, optionally followed by --dry-run.');
  const revision = git('rev-parse', '--short=12', 'HEAD');
  const clean = () =>
    !git('status', '--porcelain') && revision === git('rev-parse', '--short=12', 'HEAD');
  if (!dryRun && !clean()) throw Error('Commit changes first or use --dry-run to review the package.');
  if (!www) {
    run('pnpm', ['test']);
    run('pnpm', ['build']);
    copyFileSync('docs/images/falkenried.jpg', 'dist/falkenried.jpg');
  }
  run('cf', ['deploy', www ? './deploy/www' : './dist', '--mode', task, '--dry-run']);
  checkPackage();
  if (!dryRun) {
    if (!clean()) throw Error('The working tree changed during the build. Review before publishing.');
    const message = (revision + ' ' + git('log', '-1', '--format=%s')).slice(0, 100);
    run('cf', ['deploy', '--prebuilt', '--tag', revision, '--message', message], credentials());
  }
}
