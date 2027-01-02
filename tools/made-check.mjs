// Scenery code in its box: a complete landscape, mistakes that need a clear message, an
// endless loop, and data that doesn't come from the kit. Runs a private development server.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { design } from '../src/track/design.ts';
import { highCrossing } from '../src/track/high-crossing.ts';
import { starters } from '../src/railway/projects.ts';

const read = (dir) =>
  Object.fromEntries(
    readdirSync(dir, { recursive: true })
      .filter((name) => name.endsWith('.js'))
      .map((name) => [name.replaceAll('\\', '/'), readFileSync(dir + '/' + name, 'utf8')]),
  );
const loop = design({ title: 'Loop', tracks: [{ id: 'main', kind: 'loop', points: [[0, 0], [2000, 0], [2000, 1100], [0, 1100]] }] });
const crossing = { plan: highCrossing, places: [] },
  small = { plan: loop.plan, places: loop.places };
// The engine depot of the track guide, with the roundhouse of the kit guide in every shape
const depotDesign = JSON.parse(/An engine depot[^\n]*\n+```json\n([\s\S]*?)```/.exec(readFileSync('plugin/skills/layout-yard/references/track.md', 'utf8'))[1]);
const depotTrack = design(depotDesign);
assert.deepEqual(depotTrack.findings.filter((f) => f.level !== 'note'), []);
const yard = { plan: depotTrack.plan, places: depotTrack.places };
const [, shed] = /```js\n(const stalls = kit\.roundhouse[\s\S]*?)```/.exec(readFileSync('plugin/skills/layout-yard/references/kit.md', 'utf8'));
const depotOf = (code, height = '1.5') => ({ 'landscape.js': `export default function (kit) {
  kit.ground({ height: (x, z) => ${height} });
  kit.rails({ turntable: { lining: 'brick', gantry: true } });
  ${code}
}` });
const hut = {
  'models/hut.js': `import { posts } from '../shared/posts.js';
export const info = { kind: 'building', name: 'Hut', color: 0xe8dcc0 };
export default function (kit) {
  const b = kit.batch('Hut');
  kit.wall(b, 0xe8dcc0, [0, 1.5, 0], [5, 3, 4], kit.finish.plaster);
  posts(b);
}`,
  'shared/posts.js': 'export function posts(b) {\n  for (const x of [-2.6, 2.6]) b.box(0x4a3020, [x, 1.5, 2], [0.3, 3, 0.3]);\n}',
  'landscape.js': `export default function (kit) {
  const plot = kit.plot('hut', 0, 0, 0.4);
  kit.ground({ height: () => 1.5, level: [plot] });
  kit.put(plot);
  // A cone that is red below and blue on top
  const ring = (y, r) => Array.from({ length: 8 }, (_, i) => [r * Math.cos((i * kit.TAU) / 8), y, r * Math.sin((i * kit.TAU) / 8)]);
  const b = kit.batch('Cone');
  b.add(kit.loft([ring(1.5, 0.5), ring(3, 0.1)], (i) => (i ? 0x0000ff : 0xff0000)), 0xffffff, [9, 0, 0]);
}`,
};
const page = 'export default function (kit) {\n';
const examples = Object.fromEntries(
  [...readFileSync('plugin/skills/layout-yard/references/motion.md', 'utf8').matchAll(/```js\n\/\/ (\S+\.js)\n([\s\S]*?)```/g)].map(([, file, code]) => [file, code]),
);
const moving = (code) => ({ 'landscape.js': page + '  kit.ground({ height: () => 1 });\n  const b = kit.batch("Life");\n' + code + '\n}' });
// The order, and what comes back: a function for the finished landscape, or the expected message
const cases = {
  'a small landscape': [small, hut, ({ report, models, placed }) => {
    assert.deepEqual(report.problems, []);
    assert.deepEqual(models, ['hut']);
    assert.equal(placed, 1);
  }],
  'detail counts are advice, even over four million triangles': [small, {
    'landscape.js': page + `
      kit.ground({ height: () => 0 });
      const spots = Array.from({ length: 30000 }, (_, i) => ({ x: (i % 200) / 10, z: Math.floor(i / 200) / 10 }));
      kit.repeat('Pebbles', spots, (b) => b.ball(0x887766, [0, 0, 0], [0.05, 0.05, 0.05]));
    }`,
  }, ({ report }) => {
    assert.ok(report.drawn.triangles > 4_000_000, 'Triangles: ' + report.drawn.triangles);
    assert.deepEqual(report.problems, []);
  }],
  // The same railway and landscape as the built-in Bernina Pass, built with the kit alone
  'Bernina Pass from the kit': [crossing, read('tools/made/bernina'), ({ report, black }) => {
    assert.deepEqual(black, [], 'Triangles with a corner without a normal');
    // Three of its chalets stand on a slope, as they do in the original.
    assert.deepEqual(report.problems.filter((text) => !/^chalet .* slope/.test(text)), []);
    // About 570,000 without the chalets, people and train, which the app adds.
    assert.ok(report.drawn.triangles > 400_000 && report.drawn.triangles < 4_000_000, 'Triangles: ' + report.drawn.triangles);
    assert.ok(report.drawn.calls < 900, 'Draw calls: ' + report.drawn.calls);
  }],
  // The starters that were designed with the tools, with the search for faults that visitors skip
  ...Object.fromEntries(Object.values(starters).filter(({ scene }) => scene.kind === 'made').map((layout) => [layout.title, [{ plan: layout.track, places: layout.scene.places }, read('src/' + layout.id), ({ report, models, black, tags }) => {
    assert.deepEqual(report.problems, []);
    assert.deepEqual(black, [], 'Triangles with a corner without a normal');
    for (const id of [layout, ...(layout.others ?? [])].flatMap((train) => train.service ?? []))
      if (id.startsWith(layout.id + '/')) assert.ok(models.includes(id.slice(layout.id.length + 1)), id);
    for (const { id, follow } of layout.look.cameras.shots)
      if (follow) assert.ok(tags.includes(follow), `${layout.title} camera ${id} lost its subject ${follow}`);
    assert.ok(report.drawn.calls < 750, 'Draw calls: ' + report.drawn.calls);
  }]])),
  'the roundhouse of the kit guide': [yard, depotOf(shed), ({ report, black }) => {
    assert.deepEqual(report.problems, []);
    assert.deepEqual(black, []);
  }],
  // Hills around it, so the app has to level the yard
  ...Object.fromEntries(['ridge', 'lean', 'gables', 'monitor', 'barrel', 'flat'].map((roof) => ['a roundhouse with the roof ' + roof, [yard, depotOf(`
  const stalls = kit.roundhouse('shed', { tracks: 'stall', roof: '${roof}', arched: true, snow: 0.3, roofless: ['stall 4'] });
  if (stalls.map((s) => s.number).join() !== '2,3,4,5,6') throw Error('Stalls ' + stalls.map((s) => s.number));
  if (!stalls.every((s) => s.roof((s.front + s.back) / 2) > 5)) throw Error('A low roof');`, '3 + 2 * Math.sin(x * .05) * Math.cos(z * .06)'), ({ report, black }) => {
    assert.deepEqual(report.problems, []);
    assert.deepEqual(black, [], 'Triangles with a corner without a normal');
  }]])),
  'a shed of its own around the tracks': [yard, depotOf(`
  const b = kit.batch('Own shed'), table = kit.turntable();
  for (const t of table.tracks.filter((t) => t.stall && t.line.startsWith('stall')))
    b.stamp([table.x, table.y, table.z], t.turn, () => {
      for (const side of [-1, 1]) b.box(0x5b4632, [24, 2.6, side * 24 * Math.tan(Math.PI / 30)], [0.25, 5.2, 0.25]);
      b.box(0x3b3b3b, [32, 5.6, 0], [18, 0.2, 5]);
    });`), ({ report }) => assert.deepEqual(report.problems, [])],
  'something in the pit of a turntable': [yard, depotOf("const t = kit.turntable();\n  kit.batch('Barrel').box(0x884422, [t.x + 4, t.y + 1, t.z + 3], [1, 2, 1]);"), ({ report }) => {
    assert.match(report.problems.join(), /in the way of the bridge of turntable/);
  }],
  'a roundhouse at a track that is not there': [yard, depotOf("kit.roundhouse('shed', { tracks: ['stall 9'] });"), /has no track "stall 9".*stall 2.*landscape\.js \| 4/s],
  'a roundhouse over the way in': [yard, depotOf("kit.roundhouse('shed', { tracks: [1, 2] });"), /can't be a stall.*landscape\.js \| 4/s],
  'a roundhouse without a turntable': [small, depotOf('kit.roundhouse();'), /no turntable.*add it there first.*landscape\.js \| 4/s],
  'the example of the motion guide': [small, examples, ({ report, models, placed }) => {
    assert.deepEqual(report.problems, []);
    assert.deepEqual(models.sort(), ['mill', 'walker']);
    assert.match(report.notes.join(), /Camera subjects .*gull/);
    assert.match(report.notes.join(), /Camera subjects .*miller/);
    assert.doesNotMatch(report.notes.join(), /Sharp /);
    assert.equal(placed, 2);
  }],
  'a camera tag must be unique': [small, moving(`
    for (const h of [15, 20]) b.move({ does: 'travel', tag: 'bird', path: [[0, h, 0], [8, h, 9]] },
      () => b.box(0xdddddd, [0, 0, 0], [0.2, 0.1, 0.3]));`), ({ report }) => {
    assert.match(report.problems.join(), /More than one path has tag "bird"/);
  }],
  'a pulse that never rests': [small, moving("b.move({ does: 'pulse', angle: 0.3, duration: 2, seconds: 1 }, () => {});"), /duration must be positive.*landscape\.js \| 4/s],
  'a motion that is not known': [small, moving("b.move({ does: 'spin' }, () => {});"), /"does" is spin\. Use one of: turn.*landscape\.js \| 4/s],
  'a pose without a condition': [small, moving("b.move({ does: 'pose', angle: 1 }, () => {});"), /needs when: "train".*landscape\.js \| 4/s],
  'a walk across the track': [small, moving("const n = kit.track.near(0, kit.table.z);\nkit.put('passenger', { walk: kit.path([[n.x, n.z + 6], [n.x, n.z - 6]], 2) });"), ({ report }) => {
    assert.match(report.problems.join(), /walks into the way of trains/);
  }],
  'a gate that swings into the way of trains': [small, moving("const n = kit.track.near(0, kit.table.z), y = n.y + 1;\nb.move({ does: 'swing', at: [n.x, y, n.z + 4], axis: 'y', angle: 1.6 }, () => b.box(0x884422, [n.x + 1.9, y, n.z + 4], [3.8, 1, 0.1]));"), ({ report }) => {
    assert.match(report.problems.join(), /way of trains/);
  }],
  // The browser doesn't say where. The connector finds the line before a file gets this far.
  'a typing mistake': [small, { 'landscape.js': page + '  const a = ;\n}' }, /SyntaxError.*landscape\.js/],
  'a mistake while running': [small, { ...hut, 'landscape.js': page + '\n  kit.ground({ height: () => 1 });\n  kit.nothing.here();\n}' }, /landscape\.js \| 4/],
  'a mistake in a shared file': [small, { ...hut, 'shared/posts.js': 'export function posts() {\n  throw new Error("post trouble");\n}' }, /post trouble.*shared\/posts\.js \| 2/s],
  'a position that is no number': [small, { ...hut, 'shared/posts.js': 'export function posts(b) {\n  const at = {};\n  b.box(0x4a3020, [at.x, 1.5, 2], [0.3, 3, 0.3]);\n}' }, /position of this shape.*shared\/posts\.js \| 3/s],
  'a mesh with broken corners': [small, { ...hut, 'landscape.js': page + "  kit.ground({ height: () => 1.5 });\n  const g = new kit.T.BoxGeometry(1, 0 / 0, 1);\n  kit.mesh(g, kit.finish.plaster, 'Well');\n}" }, /"Well" has a position or size.*landscape\.js/s],
  'files that import each other': [small, { 'landscape.js': "import './shared/a.js';\nexport default () => {}", 'shared/a.js': "import './b.js';", 'shared/b.js': "import './a.js';" }, /a\.js/],
  'a library from outside': [small, { 'landscape.js': "import x from 'three';\nexport default () => {}" }, /three/],
  'a file without a function': [small, { 'landscape.js': 'export const x = 1' }, /default/],
  'a message that isn’t from the kit': [small, { 'landscape.js': 'export default () => { self.postMessage({ pack: {} }); throw Error("own words"); }' }, /own words|not/],
  'a stamp without a place': [small, { 'landscape.js': page + "  kit.ground({ height: () => 1 });\n  const b = kit.batch('X');\n  b.stamp(5, 0, 1, () => {});\n}" }, /position in b\.stamp is 5.*landscape\.js \| 4/s],
  'an endless loop': [small, { 'landscape.js': 'export default () => { for (;;); }' }, /seconds\. Look for an endless loop/],
};

const server = await createServer({ cacheDir: 'node_modules/.vite-check', server: { host: '127.0.0.1', port: 0, open: false, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
try {
  const context = await browser.newContext();
  const open = async () => {
    const p = await context.newPage();
    p.on('pageerror', (e) => assert.fail(e.stack));
    await p.goto(url + '?layouts');
    return p;
  };
  // Load the modules once before the cases run side by side.
  await (await open()).evaluate(() => import('/src/made/box.ts'));
  await Promise.all(
    Object.entries(cases).map(async ([name, [order, files, expected]]) => {
      const p = await open();
      const out = await p.evaluate(
        async ({ limit, ...order }) => {
          const { build } = await import('/src/made/box.ts');
          const r = await build(order, limit);
          if ('error' in r) return { error: [r.error, r.file, r.line].join(' | ') };
          const { report, models, placed, scene } = r.pack;
          // A corner without a normal makes a pixel that is no number, and the lens spreads it
          // into a black dot. Two corners in one place are harmless: nothing is drawn there.
          const black = [scene, ...Object.values(models).map(({ body }) => body)].flatMap(({ geometries, meshes }) =>
            meshes.flatMap(({ name, geometry }) => {
              const { attributes: { position, normal }, index } = geometries[geometry];
              if (!normal) return [];
              const at = (i) => position.array.subarray(i * 3, i * 3 + 3).join(),
                bare = (i) => !(Math.hypot(...normal.array.subarray(i * 3, i * 3 + 3)) > 1e-6);
              let found = 0;
              for (let i = 0; i < (index?.length ?? position.array.length / 3); i += 3) {
                const corners = [i, i + 1, i + 2].map((k) => (index ? index[k] : k));
                if (corners.some(bare) && new Set(corners.map(at)).size === 3) found++;
              }
              return found ? [name + ': ' + found] : [];
            }),
          );
          const tags = [...scene.rigs.flat().map((m) => m.travel?.tag), ...placed.map((o) => o.walk?.tag)].filter(Boolean);
          return { report, black, models: Object.keys(models), placed: placed.length, tags };
        },
        // Two minutes is long to wait for a loop that never ends.
        { ...order, files, limit: name === 'an endless loop' ? 10_000 : undefined },
      );
      if (typeof expected === 'function') {
        assert.ok(!out.error, name + ': ' + out.error);
        expected(out);
      } else assert.match(out.error ?? 'It was accepted.', expected, name);
      console.log('✓ ' + name + (out.report ? ` · ${out.report.drawn.calls} draw calls, ${(out.report.drawn.triangles / 1e6).toFixed(2)} M triangles` : ''));
      await p.close();
    }),
  );

  // Two trains with the same steam engine: each has a body of its own, and a change of train
  // uses it again.
  const engines = await (await open()).evaluate(async () => {
    const [{ ModelLibrary }, { Train }, { initialLayout }] = await Promise.all([
      import('/src/vehicles/library.ts'),
      import('/src/vehicles/train.ts'),
      import('/src/railway/layout.ts'),
    ]);
    const items = (...models) => initialLayout([], models).trains[0].cars;
    const library = new ModelLibrary([]),
      { root } = library.running(items('coach')[0]),
      scene = new root.constructor();
    const first = new Train(scene, library, items('branch', 'coach')),
      second = new Train(scene, library, items('branch', 'coach'));
    const bodies = [first.cars[0], second.cars[0]];
    first.configure(items('engine', 'coach'));
    first.configure(items('branch', 'coach'));
    const lost = [first, second].filter((t) => t.cars.some((c) => c.parent !== scene)).length;
    return { shared: bodies[0] === bodies[1], again: first.cars[0] === bodies[0], lost };
  });
  assert.deepEqual(engines, { shared: false, again: true, lost: 0 });
  console.log('✓ two trains with the same steam engine');

  // What a landscape's author may write in more than one way, and vehicle parts that move
  const ways = await (await open()).evaluate(async (order) => {
    const [{ build }, { unpack, Budget }, { driven }] = await Promise.all([
      import('/src/made/box.ts'),
      import('/src/made/unpack.ts'),
      import('/src/vehicles/library.ts'),
    ]);
    const result = await build(order);
    if ('error' in result) throw Error([result.error, result.file, result.line].join(' | '));
    const { pack } = result,
      live = { time: { value: 0 }, night: { value: 0 } },
      budget = new Budget();
    const find = (wired, name) => wired.meshes.filter((m) => m.name === name).map((m) => ({ ...m, shape: wired.geometries[m.geometry].attributes, index: wired.geometries[m.geometry].index }));
    const span = (m) => {
      const v = [...m.shape.position.array].filter((_, i) => i % 3 === 0);
      return Math.round((Math.max(...v) - Math.min(...v)) * 100) / 100;
    };
    // Space inside a skin: less than zero when it is inside out
    const volume = ({ shape, index }) => {
      const p = shape.position.array;
      let sum = 0;
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => p.subarray(index[i + k] * 3, index[i + k] * 3 + 3));
        sum += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
      }
      return sum;
    };
    const scene = unpack(pack.scene, live, budget).root,
      engine = unpack(pack.models.engine.body, live, budget).root,
      move = driven(engine),
      part = (does) => engine.children.find((o) => o.userData.moving?.does === does);
    const gaps = [];
    for (const s of [0, 0.7, 1.9, 3.3]) {
      move(s);
      engine.updateMatrixWorld(true);
      // The rod's far end stays on the piston, and its near end on the crank pin.
      const end = part('link').localToWorld(engine.position.clone().set(2, 0, 0)),
        piston = part('slide').localToWorld(engine.position.clone().set(2, 0.2, 0)),
        pin = part('turn').localToWorld(engine.position.clone().set(0.3, 0, 0)),
        near = part('link').localToWorld(engine.position.clone()),
        rod = part('circle').localToWorld(engine.position.clone());
      gaps.push(end.distanceTo(piston), pin.distanceTo(near), pin.distanceTo(rod));
    }
    move(0.1);
    return {
      // Read the same linear colors the shader sees, including normalized attributes.
      colors: ['One', 'Few'].map((name) => {
        const color = scene.getObjectByName(name).geometry.getAttribute('color');
        return [color.getX(0), color.getY(0), color.getZ(0)].map((v) => Math.round(v * 100) / 100);
      }),
      copies: find(pack.scene, 'Few').map((m) => m.copies?.count),
      stamps: ['Plain stamp', 'Large stamp'].map((name) => span(find(pack.scene, name)[0])),
      outside: ['Left loft', 'Right loft'].map((name) => volume(find(pack.scene, name)[0]) > 0),
      gap: Math.max(...gaps),
      forward: part('turn').rotation.z < 0,
    };
  }, {
    ...small,
    files: {
      'landscape.js': `export default function ({ batch, ground, repeat, loft, mesh, finish, TAU }) {
  ground({ height: () => 1.5 });
  batch('One').box([1, 0, 0.25], [0, 3, 0], [1, 1, 1]);
  repeat('Few', [{ x: -60, z: 0 }, { x: 60, z: 0 }, { x: 0, z: 30 }], (b) => b.box([1, 0, 0.25], [0, 1, 0], [1, 1, 1]));
  const a = batch('Plain stamp'), c = batch('Large stamp');
  // Each has a finish of its own, since shapes with the same one are joined.
  a.stamp([9, 0, 0], () => a.box(0xffffff, [0, 3, 0], [1, 1, 1], finish.satin));
  c.stamp([9, 0, 9], 0, 2, () => c.box(0xffffff, [0, 3, 0], [1, 1, 1], finish.enamel));
  for (const [name, way, skin] of [['Left loft', 1, 'metal'], ['Right loft', -1, 'steel']]) {
    const ring = (y) => Array.from({ length: 12 }, (_, i) => [Math.cos((i * TAU) / 12), y, way * Math.sin((i * TAU) / 12)]);
    mesh(loft([ring(3), ring(5)], 0xffffff), finish[skin], name);
  }
}`,
      'models/engine.js': `export const info = { kind: 'locomotive', name: 'Engine', color: 0x223344, length: 9, gear: false };
export default function (kit) {
  kit.batch('Body').box(0x223344, [0, 2, 0], [9, 2, 2]);
  const axle = { x: 1, y: 0.6, radius: 0.6 }, crank = 0.3;
  kit.moving(axle).cyl(0x992222, [0, 0, 0.8], 0.6, 0.1, 'z');
  kit.moving({ ...axle, does: 'circle', crank }).box(0xcccccc, [-1, 0, 1], [2, 0.1, 0.05]);
  kit.moving({ ...axle, does: 'link', crank, length: 2, rise: 0.2 }).box(0xcccccc, [1, 0, 1.1], [2, 0.1, 0.05]);
  kit.moving({ ...axle, does: 'slide', crank, length: 2, rise: 0.2 }).box(0xcccccc, [2.2, 0.2, 1.1], [0.6, 0.1, 0.05]);
}`,
    },
  });
  assert.deepEqual(ways.colors, [[1, 0, 0.25], [1, 0, 0.25]], 'Colors given as lists');
  assert.deepEqual(ways.copies, [3], 'A few copies in one go');
  assert.deepEqual(ways.stamps, [1, 2]);
  assert.deepEqual(ways.outside, [true, true], 'Lofts face outwards');
  assert.ok(ways.gap < 1e-5, 'Rods come apart: ' + ways.gap);
  assert.ok(ways.forward, 'Wheels turn backwards');
  console.log('✓ colors as lists, stamps, lofts, a few copies, wheels and rods');

  // The page trusts nothing in the data either.
  const p = await open();
  const refused = await p.evaluate(async (order) => {
    const { build } = await import('/src/made/box.ts'),
      { unpack, Budget } = await import('/src/made/unpack.ts');
    const { pack } = await build(order);
    const live = { time: { value: 0 }, night: { value: 0 } },
      plain = { type: 'MeshStandardMaterial', settings: {}, maps: {} };
    const attempt = (change) => {
      const wired = structuredClone(pack.scene);
      change?.(wired);
      try {
        unpack(wired, live, new Budget());
        return 'accepted';
      } catch {
        return 'refused';
      }
    };
    const cone = unpack(pack.scene, live, new Budget()).root.getObjectByName('Cone');
    const color = cone.geometry.getAttribute('color');
    const at = (channel) => {
      for (let i = 0; i < color.count; i++) if (color.getComponent(i, channel) === 1) return true;
      return false;
    };
    if (!at(0) || at(1) || !at(2)) throw Error('A loft lost the colors of its corners.');
    return {
      untouched: attempt(),
      'a position that is no number': attempt((w) => (w.geometries[0].attributes.position.array[1] = NaN)),
      'an index past the end': attempt((w) => (w.geometries.find((g) => g.index).index[0] = 4e9)),
      'an unknown material': attempt((w) => (w.materials[0] = { type: 'ShaderMaterial', settings: {}, maps: {} })),
      'a finish by another name': attempt((w) => (w.materials[0] = { shared: 'constructor' })),
      'a mesh without a shape': attempt((w) => (w.meshes[0].geometry = 99_999)),
      'lists within lists': attempt((w) => (w.materials[0] = { ...plain, shader: { vertex: 'v', fragment: 'f', uniforms: { x: { list: Array(200).fill({ list: Array(200).fill({ list: Array(200).fill({ number: 1 }) }) }) } } } })),
      'a list with too many values': attempt((w) => (w.materials[0] = { ...plain, shader: { vertex: 'v', fragment: 'f', uniforms: Object.fromEntries(Array.from({ length: 220 }, (_, i) => ['x' + i, { list: Array(256).fill({ number: 1 }) }])) } })),
      'an endless written-out loop': attempt((w) => (w.materials[0] = { ...plain, shader: { vertex: 'v', fragment: '#pragma unroll_loop_start\nfor (int i = 0; i < 5000000; i++) { a; }\n#pragma unroll_loop_end', uniforms: {} } })),
      'too many copies': attempt((w) => (w.meshes[0].copies = { count: 1e9, matrices: w.geometries[0].attributes.position })),
    };
  }, { ...small, files: hut });
  // The same for what moves
  const strange = await p.evaluate(async (order) => {
    const { build } = await import('/src/made/box.ts'),
      { unpack, Budget } = await import('/src/made/unpack.ts');
    const { pack } = await build(order);
    const attempt = (change) => {
      const wired = structuredClone(pack.scene);
      change?.(wired, wired.geometries.find((g) => g.motions)?.motions ?? wired.rigs?.[0]);
      try {
        unpack(wired, { time: { value: 0 }, night: { value: 0 } }, new Budget());
        return 'accepted';
      } catch {
        return 'refused';
      }
    };
    return {
      untouched: attempt(),
      'a motion by another name': attempt((_, m) => (m[0].does = 'constructor')),
      'a hinge that is no number': attempt((_, m) => (m[0].at = [0, NaN, 0])),
      'a part inside itself': attempt((_, m) => (m[0].inside = 0)),
      'a camera tag with spaces': attempt((_, m) => (m.find((o) => o.travel).travel.tag = 'not a tag')),
      'a heading without a distance': attempt((_, m) => (m.find((o) => o.travel).travel.look = NaN)),
      'an invalid pose in a step cycle': attempt((_, m) => Object.assign(m[0], { does: 'step', joint: 'cycle', keys: [0, 1, NaN, -1] })),
      'a steering joint outside a vehicle path': attempt((_, m) => Object.assign(m[0], { does: 'step', joint: 'steer', stride: 3 })),
      'a pulse longer than its period': attempt((_, m) => Object.assign(m[0], { does: 'pulse', duration: 2, seconds: 1 })),
      'a way without an end': attempt((_, m) => (m.find((o) => o.travel).travel.length = Infinity)),
      'smoke that is nowhere': attempt((w) => (w.drifts[0].points[1] = NaN)),
      'a part on a truck that is not there': attempt((w) => JSON.stringify(w, (k, v) => (v && typeof v === 'object' && 'geometry' in v ? ((v.truck = 2), v) : v))),
      'too much in the air': attempt((w) => (w.drifts[0].points = new Float32Array(4e6))),
    };
  }, { ...small, files: examples });
  assert.equal(strange.untouched, 'accepted');
  delete strange.untouched;
  Object.assign(refused, strange);
  const { untouched, ...forged } = refused;
  assert.equal(untouched, 'accepted');
  for (const [name, result] of Object.entries(forged)) assert.equal(result, 'refused', name);
  console.log('✓ forged data is refused: ' + Object.keys(forged).join(', '));
} finally {
  await browser.close();
  await server.close();
}
