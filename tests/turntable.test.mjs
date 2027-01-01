import assert from 'node:assert/strict';
import test from 'node:test';
import { railway } from './railway-table.mjs';
import { design } from '../src/track/design.ts';
import { compose, newDraft, readDraft, soundPlan } from '../src/project/draft.ts';
import { factsOf, turntablesOf } from '../src/project/facts.ts';
import { open, openingLayout, projects } from '../src/railway/projects.ts';
import { catalog } from '../src/railway/catalog.ts';
import { compile, everyRun, stallsOf } from '../src/track/network.ts';
import { placed, trackOf } from '../src/track/running.ts';
import { shopping } from '../src/track/shopping.ts';
import { opposite } from '../src/play/bridge.ts';
import { Dispatcher } from '../src/play/dispatcher.ts';
import { Yard } from '../src/play/yard.ts';

const main = { id: 'main', name: 'Main line', kind: 'loop', points: [[0, 0], [3200, 0], [3200, 1650], [0, 1650]] };
const spur = { id: 'depot', name: 'Shed track', kind: 'spur', from: 'main', near: [2500, 1650], points: [[1900, 1350], [1250, 1000]] };
const stalls = { id: 'stall', tracks: 5, towards: [700, 500] };
const outside = { id: 'open', name: 'Open track', tracks: 2, towards: [1300, 300], length: 440 };
const depot = (change = {}, table = {}) => ({
  title: 'Engine depot',
  tracks: [main, spur],
  turntables: [{ id: 'shed', name: 'Turntable', track: 'depot', fans: [stalls, outside], ...table }],
  ...change,
});
const texts = (result, level = 'error') => result.findings.filter((f) => f.level === level).map((f) => f.text);
const solved = design(depot());

test('a design puts a turntable at the end of its spur, with tracks that fan out from it', () => {
  assert.deepEqual(texts(solved), []);
  assert.deepEqual(texts(solved, 'warning'), []);
  const { network, plan } = solved,
    [table] = network.turntables;
  assert.ok(Math.hypot(table.x - 1250, table.z - 1000) < 100, 'It lies where it was drawn');
  // People count the tracks clockwise from the one that leads to it.
  assert.deepEqual(table.tracks.map((t) => t.run.id), ['depot', 'stall 2', 'stall 3', 'stall 4', 'stall 5', 'stall 6', 'open 7', 'open 8']);
  assert.deepEqual(table.tracks.map((t) => t.run.line.name).slice(1, 8), ['Stall 2', 'Stall 3', 'Stall 4', 'Stall 5', 'Stall 6', 'Open track 7', 'Open track 8']);
  assert.equal(table.tracks[0].position, 1);
  assert.deepEqual(stallsOf(network).map((s) => s.run.id).length, 7);
  // The middle stall points to where the group was aimed.
  const { at, tracks } = turntablesOf(network)[0],
    aim = (Math.atan2(500 - table.z, 700 - table.x) * 180) / Math.PI + 360;
  assert.ok(Math.abs(tracks.find((t) => t.line === 'stall 4').angle - aim) <= 7);
  assert.ok(at.every(Number.isFinite));
  // Nothing on the timetable leads over the bridge.
  assert.ok(plan.routes.every((r) => !r.over.some((id) => /depot|stall|open/.test(id))));
  assert.ok(solved.findings.every((f) => !/cannot reach/.test(f.text)));
});

test('a design that has no room for its turntable says why', () => {
  const say = (input, words, level) => {
    let found;
    try {
      found = texts(design(input), level).join(' ');
    } catch (error) {
      found = error.message;
    }
    assert.match(found, words);
  };
  say(depot({ tracks: [main, { id: 'depot', kind: 'spur', from: 'main', near: [2500, 1650] }] }), /spur of its own with points/);
  say(depot({}, { track: 'main' }), /spur of its own/);
  say(depot({}, { track: 'yard' }), /does not exist/);
  say(depot({}, { fans: [{ ...stalls, tracks: 30 }] }), /room for 29 tracks/);
  say(depot({}, { fans: [{ ...stalls, tracks: 25 }, { ...outside, towards: stalls.towards }] }), /in that direction/);
  say(depot({}, { fans: [{ ...stalls, tracks: 2 }, { ...stalls, tracks: 2, towards: outside.towards }] }), /twice|already|unique|own id/);
  say(depot({}, { id: 'main' }), /already/);
  // The stalls would run into the main line.
  say(depot({ tracks: [main, { ...spur, points: [[1900, 1400], [1250, 1300]] }] }, { fans: [{ ...stalls, towards: [1250, 1650] }] }), /run into each other/);
  // Another track through the pit
  say(depot({ tracks: [main, spur, { id: 'cut', kind: 'link', from: 'main', near: [600, 0], to: 'main', end: [2000, 1650], points: [[1250, 700], [1250, 1100]] }] }), /into each other|runs through|cannot reach|climb|run/);
  say(depot({ tracks: [main, { ...spur, near: [1900, 1650], points: [[1600, 1450], [1450, 1150]] }] }), /only \d+ mm long/, 'warning');
});

test('two turntables on one layout, one of them with every track taken', () => {
  const result = design({
    title: 'Two sheds',
    tracks: [
      { id: 'main', kind: 'line', points: [[0, 0], [5200, 0]] },
      { id: 'west', kind: 'spur', from: 'main', near: [500, 0], points: [[1000, 250], [1700, 800]] },
      { id: 'east', kind: 'spur', from: 'main', near: [2900, 0], points: [[3400, 250], [4100, 800]] },
    ],
    turntables: [
      { id: 'round', track: 'west', fans: [{ id: 'stall', tracks: 24, towards: [2700, 1500] }] },
      { id: 'small', track: 'east', fans: [{ id: 'bay', name: 'Bay', tracks: 2, towards: [5000, 1200], apart: 2 }] },
    ],
  });
  assert.deepEqual(texts(result), []);
  assert.deepEqual(result.network.turntables.map((t) => t.tracks.length), [25, 3]);
  const [a, b] = result.network.turntables[1].tracks.slice(1);
  assert.equal(b.position - a.position, 2);
});

test('the parts list counts a turntable with the tracks in its box', () => {
  const list = shopping(solved.network),
    item = (sku) => list.items.find((i) => i.sku === sku);
  assert.equal(item(74862).cost, 549);
  assert.deepEqual([item(74871).need, item(74871).included, item(74871).buy.map((o) => o.packs)], [8, 6, [1]]);
  assert.ok(item(74871).cost > 44 && item(74871).cost < 46);
  assert.ok(factsOf(solved.network).facts.some((f) => f.label === 'Turntable' && f.value === '8 tracks'));
  // Four stalls need nothing beyond the box.
  const few = shopping(design(depot({}, { fans: [{ ...stalls, tracks: 4 }] })).network).items.find((i) => i.sku === 74871);
  assert.deepEqual([few.need, few.included, few.buy, few.cost, few.spare], [5, 5, [], 0, 0]);
});

const draftOf = (setting = {}) => ({
  ...newDraft('depot-abcdefgh', 'Engine depot'),
  approved: 1,
  setting,
  track: { revision: 1, plan: solved.plan, design: depot(), places: solved.places, crossings: solved.crossings, findings: solved.findings },
});
test('a saved layout keeps its turntable, and a damaged one is refused', () => {
  const back = readDraft(JSON.parse(JSON.stringify(draftOf())));
  assert.deepEqual(trackOf(back.track.plan).turntables.map((t) => t.tracks.length), [8]);
  for (const id of Object.keys(projects)) if (projects[id].track.system !== 'drawn') assert.ok(soundPlan(JSON.parse(JSON.stringify(projects[id].track)), true), id);
  const spoil = (edit) => {
    const plan = JSON.parse(JSON.stringify(solved.plan));
    edit(plan);
    try {
      return soundPlan(plan);
    } catch {
      return false;
    }
  };
  assert.ok(spoil(() => {}));
  assert.ok(!spoil((p) => (p.turntables = 'shed')));
  assert.ok(!spoil((p) => (p.turntables[0].id = '"><img')));
  assert.ok(!spoil((p) => (p.turntables[0].home = 9)));
  assert.ok(!spoil((p) => p.turntables.push({ id: 'shed' })));
  assert.ok(!spoil((p) => p.turntables.push({ id: 'other' })));
  assert.ok(!spoil((p) => (p.lines.at(-1).from = 'shed:31')));
  assert.ok(!spoil((p) => (p.lines.at(-1).from = p.lines.at(-2).from)));
});

test('engines stand in the stalls that the AI app chose, and one without a wish', () => {
  const trains = (setting) => {
    const project = open(compose(draftOf(setting)));
    return openingLayout(project).trains.slice(1).map((t) => [t.stand.on, t.stand.facing, t.cars.map((c) => c.model).join('+')]);
  };
  assert.deepEqual(trains({}), [['line:stall 5', -1, 'branch']]);
  assert.deepEqual(trains({ others: [{ track: 'stall 3', train: ['shunter'], backwards: true }, { track: 'open 7', train: ['engine'] }, { track: 'nowhere', train: ['engine'] }] }), [
    ['line:stall 3', -1, 'shunter'],
    ['line:open 7', 1, 'engine'],
  ]);
  // It gets a view of its own, which looks into the stalls.
  const { shots } = compose(draftOf()).look.cameras;
  assert.equal(shots[0].id, 'shed');
});

// ---- The bridge
function yardOf(line = compile(solved.plan)) {
  const yard = new Yard(line);
  return { line, yard, box: new Dispatcher(yard, placed(line)), bridge: yard.bridges[0] };
}
const step = (box, seconds) => {
  for (let t = 0; t < seconds; t += 1 / 60) box.step(1 / 60);
};

test('the bridge goes to a track with its nearer end, one track on, or half round', () => {
  const { box, bridge } = yardOf(),
    { table } = bridge;
  assert.ok(bridge.faces(1));
  const far = table.tracks[3].position;
  box.wish(bridge, far);
  assert.ok(bridge.moving && !bridge.faces(far));
  step(box, 20);
  assert.ok(bridge.faces(far));
  const { end } = bridge;
  box.wish(bridge, 'half');
  step(box, 20);
  assert.equal(bridge.end, opposite(end));
  box.wish(bridge, 'next');
  step(box, 20);
  assert.ok(table.tracks.some((t) => bridge.faces(t.position)));
  assert.ok(!bridge.faces(far));
  box.wish(bridge, 'back');
  step(box, 20);
  assert.ok(bridge.faces(far));
});

test('a driver takes an engine over the bridge, and it comes back the other way round', () => {
  const { line, box, bridge } = yardOf(),
    { tracks } = bridge.table,
    stall = tracks.find((t) => t.run.id === 'stall 4'),
    engine = box.add([catalog.shunter]);
  engine.settle(line.route('line:stall 4'), stall.run.length - 60, 1);
  const where = () => engine.chain.map((part) => part.run.id);
  assert.deepEqual(where(), ['stall 4']);
  // The bridge looks elsewhere, so it waits at the pit.
  box.wish(bridge, tracks[1].position);
  step(box, 20);
  Object.assign(engine, { gear: -1, target: 20, running: true });
  step(box, 20);
  assert.deepEqual(where(), ['stall 4'], 'It never drives into the pit');
  // It goes on as soon as the bridge has come, and stops in the middle by itself.
  box.wish(bridge, stall.position);
  step(box, 20);
  assert.deepEqual(where(), ['shed']);
  assert.ok(box.aboard(engine, bridge) && !engine.running && !engine.speed);
  const pivot = placed(line)({ ...line.turntables[0], yaw: 0, grade: 0 }),
    middle = engine.frames[0];
  assert.ok(Math.hypot(middle.x - pivot.x, middle.z - pivot.z) < 1, 'It stands over the pivot');
  box.wish(bridge, 'half');
  step(box, 1);
  assert.ok(bridge.moving);
  step(box, 20);
  assert.deepEqual(where(), ['shed'], 'Whoever drives decides when it goes on');
  const after = engine.frames[0];
  assert.ok(middle.dx * after.dx + middle.dz * after.dz < -0.99, 'It looks the other way');
  // The same gear now takes it back to where it came from.
  engine.running = true;
  step(box, 20);
  assert.deepEqual(where(), ['stall 4']);
  assert.ok(middle.dx * engine.frames[0].dx + middle.dz * engine.frames[0].dz < -0.99);
});

test('the bridge doesn’t turn under a train that is only partly on it', () => {
  const { line, box, bridge } = yardOf(),
    stall = bridge.table.tracks[3];
  box.wish(bridge, stall.position);
  step(box, 20);
  const engine = box.add([catalog.shunter]);
  engine.settle(line.route('line:' + stall.run.id), engine.size + 50, 1);
  Object.assign(engine, { gear: -1, target: 12, running: true });
  for (let i = 0; i < 1500 && engine.chain.length < 2; i++) box.step(1 / 60);
  assert.equal(engine.chain.length, 2);
  engine.running = false;
  step(box, 2);
  assert.ok(!engine.speed && engine.chain.length === 2);
  assert.ok(!box.wish(bridge, 'half') && !bridge.moving);
  // Once it is on the bridge, both turn.
  engine.running = true;
  step(box, 20);
  assert.ok(box.wish(bridge, 'half') && bridge.moving);
});

test('on Automatic the engines of a roundhouse come out, wait and go home, and never touch another train', () => {
  projects['depot-test'] = open(compose(draftOf({ others: [{ track: 'stall 3', train: ['shunter'], backwards: true }, { track: 'stall 5', train: ['engine'] }] })));
  for (const id of ['depot-test', 'falkenried-1945']) {
    const table = railway(id),
      { traffic } = table,
      crew = traffic.drivers.filter((d) => d.home);
    assert.ok(crew.length >= 2, id);
    const homes = crew.map((d) => d.home.run.id),
      out = new Set(),
      back = new Set();
    for (const d of traffic.drivers) d.running = true;
    table.run(420, () => {
      assert.equal(table.contact(), undefined, id);
      crew.forEach((d, i) => {
        const on = d.runner.chain.map(({ run }) => run.id);
        if (on.includes('depot')) out.add(i);
        if (out.has(i) && on.length === 1 && on[0] === homes[i]) back.add(i);
      });
    });
    assert.equal(back.size, crew.length, `${id}: ${out.size} came out and ${back.size} went home`);
    assert.ok(everyRun(table.line).some((r) => r.table));
  }
});

// Numbers that look random and are the same in every run
const dice = (seed) => () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646;

test('whatever a player does in the yard, no engine drives into the pit, breaks off the bridge or stands in another one', () => {
  for (const [n, track] of [solved.network, projects['falkenried-1945'].line].entries()) {
    let turned = 0;
    for (const seed of [12, 345, 6789]) {
      const { line, yard, box, bridge } = yardOf(track),
        { deck, table } = bridge,
        roll = dice(seed + n),
        pick = (list) => list[Math.floor(roll() * list.length)],
        stalls = stallsOf(line).filter((s) => s.run.length > 330),
        where = (what) => `track ${n}, seed ${seed}, ${what}`;
      for (const [i, model] of ['shunter', 'engine', 'shunter'].entries()) {
        const runner = box.add([catalog[model]]),
          { run, way } = stalls[i * 2];
        runner.settle(line.route('line:' + run.id), way > 0 ? run.length - runner.size - 40 : 40, roll() < 0.5 ? 1 : -1);
        runner.look();
      }
      for (let round = 0; round < 150; round++) {
        const runner = pick(box.runners),
          what = Math.floor(roll() * 7);
        if (runner.state === 'wreck') box.goHome(runner);
        else if (what < 2) runner.running = !runner.running;
        else if (what === 2 && !runner.speed) runner.gear = -runner.gear;
        else if (what === 3) runner.target = 5 + roll() * 60;
        else if (what === 4) {
          const points = pick(yard.points);
          if (!box.busy(points)) yard.turn(points);
        }
        else box.wish(bridge, pick([...table.tracks.map((t) => t.position), 'half', 'next', 'back']));
        for (let t = 0; t < 4; t += 1 / 60) {
          box.step(1 / 60);
          for (const r of box.runners) {
            if (r.state === 'wreck') continue;
            if (bridge.moving && r.chain.some(({ run }) => run === deck)) {
              turned++;
              assert.ok(box.aboard(r, bridge), where(`round ${round}: the bridge turned under a train`));
            }
            // Its rails hang together, and it is on them.
            r.chain.forEach((part, i) => i && assert.ok(Math.abs(part.at - r.chain[i - 1].at - r.chain[i - 1].run.length) < 0.01, where(`round ${round}: a gap in the rails`)));
            assert.ok(r.low >= r.chain[0].at - 7 && r.high <= r.chain.at(-1).at + r.chain.at(-1).run.length + 7, where(`round ${round}: off the rails`));
          }
          const crashed = box.events.splice(0).length;
          if (!crashed) {
            const free = box.runners.filter((r) => r.state !== 'wreck');
            for (const [i, a] of free.entries())
              for (const b of free.slice(i + 1)) assert.ok(!box.contact(a, b), where(`round ${round}: two trains in one place`));
          }
        }
      }
    }
    assert.ok(turned, 'No engine turned on track ' + n);
  }
});
