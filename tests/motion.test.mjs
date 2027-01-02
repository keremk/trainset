import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, along, body, motion, notices, poses, rows, stride, travel } from '../src/motion/motions.ts';
import { animation, share } from '../src/motion/level.ts';

const near = (a, b, by = 1e-6, text) => assert.ok(Math.abs(a - b) <= by, `${text ?? ''} ${a} is not ${b}`);
// Where a point of part i is now
const at = (b, i, [x, y, z]) => [0, 4, 8].map((r) => b.out[i * rows + r] * x + b.out[i * rows + r + 1] * y + b.out[i * rows + r + 2] * z + b.out[i * rows + r + 3]);
const step = (b, seconds, trains = [], dt = 1 / 60) => {
  for (let t = 0; t < seconds - 1e-9; t += dt) advance(b, { dt, trains });
};
const far = [{ x: 500, z: 0, speed: 10 }];

test('a part turns around its hinge in the time that was asked for, and rests as it was drawn', () => {
  const sails = body([motion({ does: 'turn', at: [0, 8, 0], axis: 'z', seconds: 12 })]);
  step(sails, 3);
  const tip = at(sails, 0, [0, 14, 0]);
  near(tip[0], -6, 0.02);
  near(tip[1], 8, 0.02);
  advance(sails, { dt: 0, rest: true, trains: [] });
  at(sails, 0, [1, 2, 3]).forEach((v, i) => near(v, i + 1));
});

test('mistakes in a motion are explained', () => {
  for (const [wish, text] of [
    [{ does: 'spin' }, /"does" is spin\. Use one of: turn, swing/],
    [{ does: 'pose', angle: 1 }, /needs when/],
    [{ does: 'pose', when: 'train' }, /needs an angle/],
    [{ does: 'turn', at: [0, 1] }, /at is \[0, 1\]\. It needs three numbers/],
    [{ does: 'turn', seconds: NaN }, /seconds is NaN/],
    [{ does: 'swing', when: 'always' }, /Use one of: train, no train/],
    [{ does: 'step' }, /needs a joint: hip, knee, arm, body, wheel/],
    [{ does: 'travel' }, /needs a path/],
    [{ does: 'travel', tag: 'Bad tag', path: [[0, 0], [1, 0]] }, /travel tag/],
    [{ does: 'step', joint: 'cycle', keys: [1, 0, -1], angle: 1 }, /keys/],
    [{ does: 'step', joint: 'cycle', keys: [1, 0, -1, NaN], angle: 1 }, /keys/],
    [{ does: 'step', joint: 'cycle', keys: [1, 0, -1, 1.5], angle: 1 }, /keys/],
    [{ does: 'step', joint: 'cycle', keys: [1, 0, -1, 0] }, /angle/],
    [{ does: 'step', joint: 'wheel', stride: 0 }, /stride/],
    [{ does: 'step', joint: 'belt', stride: -2 }, /stride/],
    [{ does: 'pulse' }, /needs an angle/],
    [{ does: 'pulse', duration: 0, angle: -0.5 }, /duration/],
    [{ does: 'blink', seconds: 1, duration: 1.1 }, /duration/],
    [{ does: 'blink', duration: NaN }, /duration/],
    [{ does: 'travel', path: [[0, 0]] }, /two points or more/],
    [{ does: 'travel', path: [[0, 0], [1, undefined]] }, /point that is not a number/],
    [{ does: 'travel', path: [[0, 0], [4, 0]], speed: 0 }, /speed is 0/],
  ]) assert.throws(() => motion(wish), text);
});

test('a barrier closes before the train comes and opens once its last car has passed', () => {
  const b = body([motion({ does: 'pose', when: 'train', angle: -1.5, axis: 'z', seconds: 3, reach: 60 })]);
  const shut = () => b.strength[0];
  let closed, open;
  // Four cars at 20 m/s along x
  for (let t = 0; t < 14; t += 1 / 30) {
    const x = -120 + 20 * t,
      trains = [0, 15, 30, 45].map((back) => ({ x: x - back, z: 0, speed: 20 }));
    advance(b, { dt: 1 / 30, trains });
    if (closed === undefined && shut() === 1) closed = x;
    if (closed !== undefined && x < 45) assert.equal(shut(), 1, 'It stays closed under the train');
    if (open === undefined && closed !== undefined && shut() === 0) open = x;
  }
  assert.ok(closed < 0, 'It is closed when the engine arrives');
  assert.ok(open > 45, 'It opens behind the last car');
  // A train that waits at the station further on doesn't matter.
  assert.equal(notices(false, 40, 40, 30), false);
  assert.equal(notices(false, 20, 20, 30, true), true);
});

test('feet stand still on the ground while the body walks over them', () => {
  const list = [
    motion({ does: 'travel', path: [[0, 0, 0], [0, 0, 60]], ends: 'again', speed: 1.3 }),
    motion({ does: 'step', joint: 'hip', side: 1, at: [0.1, 0.9, 0] }, 0),
    motion({ does: 'step', joint: 'hip', side: -1, at: [-0.1, 0.9, 0] }, 0),
  ];
  stride(list);
  const b = body(list),
    dt = 1 / 120;
  step(b, 4, [], dt);
  let slid = 0,
    walked = 0,
    before = [1, 2].map((i) => at(b, i, [0, 0, 0]));
  for (let t = 0; t < 4; t += dt) {
    advance(b, { dt, trains: [] });
    const now = [1, 2].map((i) => at(b, i, [0, 0, 0]));
    // One leg swings forward. The other one carries the weight.
    slid += Math.min(...now.map((p, i) => Math.abs(p[2] - before[i][2])));
    walked += 1.3 * dt;
    before = now;
  }
  assert.ok(slid < walked * 0.2, `Slid ${slid.toFixed(2)} m on ${walked.toFixed(2)} m`);
});

test('wheels turn with the distance, and rest at the ends of a way', () => {
  const list = [motion({ does: 'travel', path: [[0, 0, 0], [0, 0, 20]], speed: 4, wait: 2 }), motion({ does: 'step', joint: 'wheel', at: [0, 0.35, 0.5] }, 0)];
  stride(list);
  const b = body(list);
  // The angle of a spoke in the frame of what carries the wheel
  step(b, 1);
  const [, y, z] = at(b, 1, [0, 0.7, 0.5]),
    [, , ground] = at(b, 0, [0, 0, 0]);
  near(ground, 4, 0.05);
  const angle = 4 / 0.35;
  near(z - ground - 0.5, 0.35 * Math.sin(angle), 0.03);
  near(y - 0.35, 0.35 * Math.cos(angle), 0.03);
  step(b, 4.5);
  const spoke = at(b, 1, [0, 0.7, 0.5])[1];
  step(b, 0.5);
  near(at(b, 1, [0, 0.7, 0.5])[1], spoke, 1e-4, 'At rest');
});

test('a way there and back turns round at the ends and stays on its path', () => {
  const t = travel({ path: [[0, 0], [30, 0]], speed: 2, wait: 1 }, (x) => x / 10),
    out = {};
  near(along(t, 10, out).x, 10, 0.06);
  near(out.y, out.x / 10, 1e-3);
  near(out.yaw, Math.PI / 2, 1e-3);
  near(along(t, t.length + 2 + 10, out).x, 20, 0.06);
  near(Math.abs(Math.atan2(Math.sin(out.yaw + Math.PI / 2), Math.cos(out.yaw + Math.PI / 2))), 0, 1e-3);
  // Two directions on one path don't meet.
  near(travel({ path: [[0, 0], [30, 0]], right: 0.5 }).path[2], 0.5, 1e-6);
});

test('a rider keeps pace with a slower train, goes home, and sets out again for the next', () => {
  const b = body([motion({ does: 'travel', when: 'train', path: [[0, 0], [120, 0]], ends: 'back', speed: 14, pace: 'train', reach: 30 })]);
  step(b, 5, far);
  near(at(b, 0, [0, 0, 0])[0], 0, 1e-3, 'Waits');
  let most = 0;
  for (let t = 0; t < 7; t += 1 / 60) {
    const x = -20 + 10 * t,
      was = at(b, 0, [0, 0, 0])[0];
    advance(b, { dt: 1 / 60, trains: [{ x, z: 6, speed: 10 }] });
    most = Math.max(most, (at(b, 0, [0, 0, 0])[0] - was) * 60);
  }
  assert.ok(most > 9 && most < 10.6, 'Beside the train: ' + most);
  const out = at(b, 0, [0, 0, 0])[0];
  assert.ok(out > 25);
  step(b, 60, far);
  near(at(b, 0, [0, 0, 0])[0], 0, 3, 'Home');
});

test('the clearance check sees every pose and the whole way', () => {
  let lowest = 9,
    furthest = 0;
  poses([motion({ does: 'pose', when: 'train', angle: -Math.PI / 2, axis: 'z' })], (out) => (lowest = Math.min(lowest, out[4] * 0 + out[5] * 4 + out[7])));
  near(lowest, 0, 1e-3, 'A barrier that lies down');
  poses([motion({ does: 'travel', when: 'train', path: [[0, 0], [80, 0]] })], (out) => (furthest = Math.max(furthest, out[3])));
  near(furthest, 80, 2);
});

test('copies move out of step but the same on every visit', () => {
  const sway = [motion({ does: 'sway', angle: 0.4 })];
  const [a, b, again] = [0.2, 0.7, 0.2].map((luck) => body(sway, luck));
  for (const o of [a, b, again]) step(o, 1);
  assert.notDeepEqual([...a.out], [...b.out]);
  assert.deepEqual([...a.out], [...again.out]);
});

test('the Animation setting: Auto gives way to reduced motion and to a slow picture, a choice does not', () => {
  assert.equal(share('auto', false, 0), 1);
  assert.equal(share('auto', true, 0), 0);
  assert.ok(share('auto', false, 3) < share('auto', false, 2));
  assert.ok(share('auto', false, 3) > 0);
  assert.equal(share('full', true, 4), 1);
  assert.equal(share('off', false, 0), 0);
  assert.equal(animation(new URLSearchParams('motion=less')), 'less');
  assert.equal(animation(new URLSearchParams('motion=wild')), 'auto');
});

test('a vehicle backs down the same bend with the same attitude, wheel angle and tread position', () => {
  const way = motion({ does: 'travel', path: [[0, 0, 0], [1, 0.6, 6], [3, 1, 10]],
    tilt: true, speed: 2, ease: true, reverse: true, wait: 2, ends: 'back' });
  const wheel = motion({ does: 'step', joint: 'wheel', axis: 'x', at: [1, 0.4, 0] }, 0);
  const belt = motion({ does: 'step', joint: 'belt', stride: 0.27 }, 0);
  const b = body([way, wheel, belt, motion({ does: 'step', joint: 'belt', stride: 0.27, side: -1 }, 0)]);
  const { length, wait, speed } = way.travel;
  const snapshot = (metres) => {
    b.phase[0] = metres;
    advance(b, { dt: 0, trains: [] });
    return [...b.out];
  };
  const still = snapshot(length);
  assert.deepEqual(still, snapshot(length + wait * speed * 0.5));
  assert.deepEqual(still, snapshot(length + wait * speed));
  const out = snapshot(length * 0.45), back = snapshot(length * 1.55 + wait * speed);
  out.forEach((v, i) => near(v, back[i]));
  assert.ok(out[6] > 0, 'The nose stays uphill on the way back');
  near(out[2 * rows + 15], -1);
  near(out[2 * rows + 12] + out[3 * rows + 12], 1);
  const travel = b.rolled[0];
  const later = snapshot(length * 1.56 + wait * speed);
  assert.ok(b.rolled[0] < travel);
  near(later[2 * rows + 12], (b.rolled[0] / belt.stride) % 1);
  advance(b, { dt: 0, rest: true, trains: [] });
  near(b.out[2 * rows + 12], 0);
});

test('a timed blink and a pulse share an onset on every copy and settle between strokes', () => {
  const list = [
    motion({ does: 'pulse', seconds: 4, duration: 0.5, by: [0, 0, -0.3] }),
    motion({ does: 'blink', seconds: 4, duration: 0.1 }),
  ];
  const b = body(list, 0.75);
  const tick = (dt, rest = false) => advance(b, { dt, rest, trains: [] });
  tick(0.9);
  near(b.out[11], 0);
  near(b.out[rows], 0);
  tick(0.18);
  near(b.out[11], -0.3);
  near(b.out[rows], 1);
  tick(0, true);
  near(b.out[11], 0);
  near(b.out[rows], 0);
  tick(0.15);
  assert.ok(b.out[11] < 0 && b.out[11] > -0.3);
  near(b.out[rows], 0);
  tick(0.28);
  near(b.out[11], 0);
  near(b.out[rows], 0);
  const again = body(list, 0.75);
  step(again, 1.08, [], 0.01);
  near(again.out[11], -0.3);
  near(again.out[rows], 1);
});

test('the clearance check includes ancestors, short strokes, turns and the far endpoint', () => {
  const list = [
    motion({ does: 'turn' }),
    motion({ does: 'travel', path: [[0, 0], [0, 10.1]], wait: 80 }),
    motion({ does: 'pulse', seconds: 120, duration: 0.1, by: [0, 2, 0] }, 1),
    motion({ does: 'blink', seconds: 120, duration: 0.05 }, 2),
  ];
  let reach = 0, stroke = 0, across = 0;
  poses(list, (out) => {
    const k = 3 * rows;
    reach = Math.max(reach, out[k + 11]);
    stroke = Math.max(stroke, out[k + 7]);
    across = Math.max(across, Math.abs(out[k + 2]));
    assert.equal(out[0], 0, 'An unrelated motion was not sampled');
  }, [3]);
  near(reach, 10.1);
  near(stroke, 2);
  near(across, 1);
});

test('front wheels steer about their own hubs, roll and straighten as the road changes', () => {
  const wheelbase = 3.2, hub = [0.8, 0.4, 1.6];
  const make = (way, angle = 0.5) => {
    const parts = [
      motion({ does: 'travel', speed: 4, look: 1.8, ...way }),
      motion({ does: 'step', joint: 'steer', at: hub, wheelbase, angle }, 0),
      motion({ does: 'step', joint: 'wheel', at: hub, axis: 'x' }, 1),
    ];
    stride(parts);
    return body(parts);
  };
  const check = (b, expected, t, rest = false) => {
    advance(b, { dt: t, trains: [], rest });
    const yaw = (i) => Math.atan2(b.out[i * rows + 2], b.out[i * rows + 10]);
    near(Math.sin(yaw(1) - yaw(0)), Math.sin(expected), 0.004);
    for (const i of [1, 2]) at(b, i, hub).forEach((v, k) => near(v, at(b, 0, hub)[k], 0.00001));
    if (!rest) assert.notEqual(b.out[2 * rows + 6], 0, 'A steered tyre still rolls');
  };
  const path = Array.from({ length: 360 }, (_, i) => {
    const a = i * Math.PI / 180;
    return [12 * Math.cos(a), 12 * Math.sin(a)];
  });
  const turn = Math.atan(wheelbase / 12);
  const b = make({ path, closed: true });
  check(b, -turn, 0.12);
  check(b, -turn, 12);
  check(b, 0, 0, true);
  check(make({ path: path.reverse(), closed: true }), turn, 1.3);
  check(make({ path, closed: true }, 0.12), 0.12, 1.3);
  check(make({ path: [[0, 0], [0, 20]] }), 0, 2);
  const loose = { does: 'step', joint: 'steer' };
  assert.throws(() => motion(loose), /wheelbase/);
  assert.throws(() => motion({ ...loose, wheelbase: -2 }), /wheelbase/);
  assert.throws(() => stride([motion({ ...loose, wheelbase })]), /travel/);
});

test('a keyed step passes through the indicated poses, mirrors the other side and rests when stopped', () => {
  const part = { does: 'step', joint: 'cycle', keys: [0, 1, 0, -1], stride: 2, by: [0, 0.1, 0] };
  const b = body([motion(part), motion({ ...part, side: -1 })]);
  const height = (walked, pace = 1, i = 0) => {
    advance(b, { dt: 0, walked, pace, trains: [] });
    return at(b, i, [0, 0, 0])[1];
  };
  near(height(0.5), 0.1);
  near(height(0.5, 1, 1), -0.1);
  near(height(2.5), 0.1);
  near(height(0.5, 0), 0);
  near(height(0.5, 0.5), 0.05);
  near(height(0.001), -height(1.999));
  assert.ok(height(0.01) > 0, 'Moving through the loop join');
  let peak = -Infinity;
  poses(b.motions, (out) => { peak = Math.max(peak, out[7]); });
  near(peak, 0.1);
});
