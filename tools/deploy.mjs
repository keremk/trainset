// Run from the repository root with pnpm deploy:production, deploy:connector or deploy:www.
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
const www = task === 'www',
  connector = task === 'connector' || task === 'rollback-connector';
const host = www ? 'www.' + domain : domain;
const worker = www ? 'layoutyard-www' : connector ? 'layoutyard-connect' : 'layoutyard';
// The connector's config, build and package are in its own folder.
const cwd = connector ? 'connector' : '.';
const read = (file) => readFileSync(file, 'utf8');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function run(command, args, env = process.env, cwd = '.') {
  const result = spawnSync(command, args, { stdio: 'inherit', env, cwd });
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
  const root = join(cwd, '.cloudflare/output/v1/workers/default');
  const config = JSON.parse(read(root + '/worker.config.json'));
  const routes = www ? ['http://' + domain + '/*'] : connector ? [domain + '/mcp', domain + '/connect/*'] : [];
  assert.equal(config.name, worker);
  assert.deepEqual(config.domains ?? [], connector ? [] : [host]);
  assert.deepEqual(
    config.triggers ?? [],
    routes.map((pattern) => ({ type: 'fetch', pattern, zone: domain })),
  );
  assert.equal(config.workersDev, false);
  assert.equal(config.previewUrls, false);
  if (connector) {
    // It keeps drafts and counts in Durable Objects, and nothing else on the account.
    const kinds = Object.fromEntries(
      Object.entries({ ...config.env, ...config.exports }).map(([name, { type }]) => [name, type]),
    );
    assert.deepEqual(kinds, {
      CALLS: 'rate-limit',
      NEW: 'rate-limit',
      Room: 'durable-object',
      Meter: 'durable-object',
    });
    assert.ok(config.limits.cpuMs <= 15_000);
    assert.deepEqual(readdirSync(root).sort(), ['bundle', 'worker.config.json']);
    // Cloudflare keeps the source map to itself, for readable errors in the logs.
    assert.deepEqual(readdirSync(root + '/bundle').sort(), ['index.js', 'index.js.map']);
    console.log('Verified package for https://' + routes.join(' and https://'));
    return;
  }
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
      assert.match(name, /^assets\/[\w-]+-[\w-]+\.(js|css|woff2|webp|jpg|mp4|mp3)$/);
    // No local saves, source maps, standalone build or unrelated public files.
    assert.deepEqual(
      files.sort(),
      [
        'index.html',
        '_headers',
        '.assetsignore',
        // The closed room that scenery code runs in
        'box.html',
        'third-party.txt',
        'falkenried.jpg',
        ...bundles,
      ].sort(),
    );
  }
  console.log('Verified package for https://' + host);
}

if (task === 'rollback' || task === 'rollback-connector') {
  if (positionals.length !== 2 || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(version))
    throw Error('Use pnpm rollback:production or rollback:connector <previous-version-uuid> [--dry-run]');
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
  if (positionals.length !== 1 || !['production', 'connector', 'www'].includes(task))
    throw Error('Choose production, connector or www, optionally followed by --dry-run.');
  const revision = git('rev-parse', '--short=12', 'HEAD');
  const clean = () =>
    !git('status', '--porcelain') && revision === git('rev-parse', '--short=12', 'HEAD');
  if (!dryRun && !clean()) throw Error('Commit changes first or use --dry-run to review the package.');
  if (!www) {
    run('pnpm', ['test']);
    run('pnpm', ['build']);
    copyFileSync('docs/images/falkenried.jpg', 'dist/falkenried.jpg');
  }
  if (connector) {
    // The app and the connector solve tracks with the same code, so test them together.
    run('pnpm', ['check:connector']);
    run('pnpm', ['exec', 'vite', 'build', '--config', 'connector/vite.config.ts']);
  }
  run(
    'cf',
    connector
      ? ['deploy', '--prebuilt', '--dry-run']
      : ['deploy', www ? './deploy/www' : './dist', '--mode', task, '--dry-run'],
    process.env,
    cwd,
  );
  checkPackage();
  if (!dryRun) {
    if (!clean()) throw Error('The working tree changed during the build. Review before publishing.');
    const message = (revision + ' ' + git('log', '-1', '--format=%s')).slice(0, 100);
    run('cf', ['deploy', '--prebuilt', '--tag', revision, '--message', message], credentials(), cwd);
  }
}
