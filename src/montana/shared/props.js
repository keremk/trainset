// Small things that people left around town and out on the range. All stand at 0, 0, 0 and face +z.
import { wood, thing } from './western.js';

export function outhouse(kit, b, { color = 0x7d6c55 } = {}) {
  const m = wood(kit);
  b.box(color, [0, 1.05, 0], [1.25, 2.1, 1.25], m.planks);
  b.box(0x5f5143, [0, 2.24, 0], [1.6, 0.08, 1.7], m.tin, [0.2, 0, 0]);
  b.box(0x6a573f, [0, 1.0, 0.65], [0.75, 1.8, 0.05], m.planks);
  b.add(new kit.T.CylinderGeometry(0.11, 0.11, 0.03, 12, 1, false, 0, Math.PI), 0x15100c, [0, 1.6, 0.69], [1, 1, 1], kit.finish.matte, [Math.PI / 2, 0, 0.6]);
}

export function laundry(kit, b, long = 6, seed = 1) {
  const { matte } = kit.finish, r = kit.random(seed);
  for (const s of [-1, 1]) {
    b.rod(0x7a6347, [(s * long) / 2, -0.1, 0], [(s * long) / 2, 2.15, 0], 0.06, matte, 6);
    b.rod(0x7a6347, [(s * long) / 2, 2.05, -0.45], [(s * long) / 2, 2.05, 0.45], 0.04, matte, 5);
  }
  for (const z of [-0.4, 0.4]) {
    b.pipe(0xc9bfa6, [[-long / 2, 2.05, z], [0, 1.92, z], [long / 2, 2.05, z]], 0.01, matte);
    let x = -long / 2 + 0.5;
    while (x < long / 2 - 0.7) {
      const w = 0.35 + r() * 0.75, h = 0.5 + r() * 0.75, c = [0xf0eadb, 0xe6dcc4, 0x8c9fb2, 0xa8483a, 0xf3efe4, 0xc7b38a][Math.floor(r() * 6)];
      b.box(c, [x + w / 2, 1.95 - h / 2, z], [w, h, 0.025], matte, [0.06 - r() * 0.12, 0, 0]);
      x += w + 0.12 + r() * 0.3;
    }
  }
}

export function woodpile(kit, b, long = 3, rows = 4) {
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < Math.floor(long / 0.24) - (r % 2); i++) b.cyl([0x9a7a50, 0x86663f, 0xa88a5c, 0x7a5a3a][(i * 3 + r) % 4], [-long / 2 + 0.12 + i * 0.24 + (r % 2) * 0.12, 0.12 + r * 0.21, 0], 0.115, 0.5, 'z', kit.finish.matte, 7);
}

export function campfire(kit, b) {
  const { matte, blackIron } = kit.finish;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * kit.TAU; b.stone(0x7f786c, [Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55], [0.17, 0.13, 0.15], kit.finish.stone); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26; b.rod(0x3a2a1f, [Math.cos(a) * 0.45, 0.06, Math.sin(a) * 0.45], [Math.cos(a) * -0.05, 0.3, Math.sin(a) * -0.05], 0.05, matte, 6); }
  const glow = kit.glow(0xff7a24, 5, 2);
  for (const [x, z, h] of [[0, 0, 0.6], [0.12, 0.08, 0.42], [-0.12, -0.03, 0.46], [0.02, -0.13, 0.36]]) b.cyl(0xffffff, [x, 0.12 + h / 2, z], 0.1, h, 'y', glow, 6, 0.005);
  for (const s of [-1, 1]) b.rod(0x2a2622, [s * 0.75, 0, 0], [s * 0.75, 1.05, 0], 0.02, blackIron, 5);
  b.rod(0x2a2622, [-0.85, 1.03, 0], [0.85, 1.03, 0], 0.018, blackIron, 5);
  b.rod(0x2a2622, [0.1, 1.03, 0], [0.1, 0.85, 0], 0.01, blackIron, 4);
  b.ball(0x26231f, [0.1, 0.74, 0], [0.16, 0.14, 0.16], blackIron);
  b.cyl(0x3f5a6a, [-0.35, 0.88, 0], 0.07, 0.16, 'y', kit.finish.satin, 9, 0.05);
}

export function bedroll(kit, b, color = 0x8a5a3c) {
  b.box(0x9c8a6a, [0, 0.05, 0], [0.75, 0.08, 1.8], kit.finish.matte);
  b.box(color, [0, 0.1, -0.2], [0.72, 0.07, 1.35], kit.finish.matte);
  b.box(0xe6dcc4, [0, 0.105, -0.75], [0.72, 0.08, 0.1], kit.finish.matte);
  b.ball(0x5b361d, [0, 0.2, 0.75], [0.27, 0.16, 0.24], kit.finish.satin);
}

export function tent(kit, b, { color = 0xb9ab8c } = {}) {
  const canvas = kit.material({ roughness: 1, dress: { color: 'diffuseColor.rgb *= .78 + .3 * kNoise(kPos.xy * vec2(1.3, .8) + kPos.z) + .12 * kNoise(vec2(kPos.z * 9., kPos.y * 2.)); diffuseColor.rgb *= 1. - .3 * smoothstep(.05, .0, abs(fract(kPos.z * .9) - .5));' } });
  const T = kit.T, shape = new T.Shape([new T.Vector2(-1.5, 0), new T.Vector2(1.5, 0), new T.Vector2(1.45, 0.5), new T.Vector2(0, 2.15), new T.Vector2(-1.45, 0.5)]);
  b.add(new T.ExtrudeGeometry(shape, { depth: 3.4, bevelEnabled: false }), color, [0, 0, -1.7], [1, 1, 1], canvas);
  b.add(new T.ShapeGeometry(new T.Shape([new T.Vector2(-0.45, 0), new T.Vector2(0.45, 0), new T.Vector2(0, 1.75)])), 0x2b241d, [0, 0, 1.71], [1, 1, 1], kit.finish.matte);
  for (const s of [-1, 1]) {
    b.rod(0x7a6347, [0, -0.1, s * 1.75], [0, 2.4, s * 1.75], 0.035, kit.finish.matte, 5);
    for (const z of [-1.5, 0, 1.5]) b.rod(0xb8a983, [s * 1.45, 0.52, z], [s * 2.3, 0, z], 0.01, kit.finish.matte, 3);
  }
}

// A town or company board on two posts
export function board(kit, b, lines, { w = 3.4, back = '#e6dcc0', ink = '#33241a', post = 0x6d5a43 } = {}) {
  const h = 0.28 + lines.length * 0.42;
  for (const s of [-1, 1]) b.box(post, [s * (w / 2 - 0.2), 0.95 + h / 2 - 0.2, -0.06], [0.14, 1.9 + h, 0.12], kit.finish.boards);
  b.box(post, [0, 1.5 + h / 2, 0], [w + 0.12, h + 0.12, 0.05], kit.finish.boards);
  b.box(back, [0, 1.5 + h / 2, 0.03], [w, h, 0.02], kit.finish.satin);
  lines.forEach((t, i) => kit.sign(b, t, [0, 1.5 + h - 0.34 - i * 0.42, 0.045], [Math.min(w - 0.3, t.length * 0.2), i ? 0.25 : 0.33], { ink, back: 'none' }));
}

export function crossing(kit, b) {
  const { satin } = kit.finish;
  b.box(0xe9e2cf, [0, 1.75, 0], [0.16, 3.7, 0.16], satin);
  b.box(0x2a2725, [0, 0.5, 0], [0.17, 0.9, 0.17], satin);
  for (const s of [-1, 1]) b.box(0xe9e2cf, [0, 3.2, 0.1 + s * 0.02], [2.5, 0.3, 0.04], satin, [0, 0, s * 0.55]);
  kit.sign(b, 'LOOK OUT FOR THE CARS', [0, 2.35, 0.1], [1.5, 0.26], { ink: '#1d1a18', back: '#e9e2cf' });
}

export function grave(kit, b, i = 0) {
  const c = [0x8a7d69, 0x9c9282, 0x766854][i % 3];
  if (i % 3 === 1) {
    b.box(c, [0, 0.5, 0], [0.5, 1.0, 0.09], kit.finish.stone);
    b.cyl(c, [0, 1.0, 0], 0.25, 0.09, 'z', kit.finish.stone, 14);
  } else {
    b.box(c, [0, 0.55, 0], [0.12, 1.2, 0.06], kit.finish.boards, [0, 0, 0.05 - (i % 4) * 0.04]);
    b.box(c, [0, 0.82, 0.02], [0.62, 0.12, 0.05], kit.finish.boards, [0, 0, 0.05 - (i % 4) * 0.04]);
  }
  b.ball(0x7d6b4e, [0, 0.02, 0.95], [0.38, 0.16, 0.95], kit.finish.matte);
}

export function flagpole(kit, b, h = 9) {
  b.cyl(0xe6e0d0, [0, h / 2, 0], 0.08, h, 'y', kit.finish.satin, 8, 0.045);
  b.ball(0xc9a24e, [0, h + 0.06, 0], [0.1, 0.1, 0.1], kit.finish.satin);
  for (let i = 0; i < 13; i++) b.box(i % 2 ? 0xece5d3 : 0x9a3029, [1.25, h - 1.55 + i * 0.105, Math.sin(i) * 0.015], [2.4, 0.106, 0.03], kit.finish.matte, [0, 0.14, 0]);
  b.box(0x2f4468, [0.52, h - 0.6, 0.12], [0.98, 0.74, 0.05], kit.finish.matte, [0, 0.14, 0]);
  for (let i = 0; i < 20; i++) b.box(0xf2ecdc, [0.16 + (i % 5) * 0.18, h - 0.88 + Math.floor(i / 5) * 0.18, 0.2 - (i % 5) * 0.026], [0.05, 0.05, 0.02], kit.finish.matte, [0, 0.14, 0.78]);
}

export function lampPost(kit, b, glass) {
  const { blackIron } = kit.finish;
  b.box(0x5b4838, [0, 1.6, 0], [0.13, 3.2, 0.13], kit.finish.boards);
  b.box(0x5b4838, [0.2, 3.1, 0], [0.55, 0.09, 0.09], kit.finish.boards);
  b.cyl(0xffffff, [0.4, 2.8, 0], 0.09, 0.26, 'y', glass, 8, 0.12);
  b.cyl(0x26221e, [0.4, 2.98, 0], 0.15, 0.12, 'y', blackIron, 8, 0.03);
  b.cyl(0x26221e, [0.4, 2.65, 0], 0.1, 0.05, 'y', blackIron, 8);
}

export function lumber(kit, b, { long = 4.2, rows = 6 } = {}) {
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < 7; i++) b.box([0xc09a62, 0xb08a54, 0xcaa872, 0xb99462][(i + r * 2) % 4], [0, 0.22 + r * 0.17, -0.75 + i * 0.25], [long + ((i * r) % 3) * 0.08, 0.09, 0.22], kit.finish.boards);
    for (const x of [-long * 0.36, long * 0.36]) b.box(0x7d6240, [x, 0.13 + r * 0.17, 0], [0.1, 0.08, 1.75], kit.finish.matte);
  }
}

export function well(kit, b) {
  const m = wood(kit), { stone, matte } = kit.finish;
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const a = ((i + r * 0.5) / 12) * kit.TAU; b.stone([0x8b8478, 0x7a7367, 0x958d7f][(i + r) % 3], [Math.cos(a) * 0.95, 0.12 + r * 0.22, Math.sin(a) * 0.95], [0.27, 0.14, 0.18], stone, [0, -a + 1.57, 0]); }
  b.cyl(0x17201f, [0, 0.55, 0], 0.82, 0.05, 'y', matte, 16);
  for (const s of [-1, 1]) b.box(0x6d5a43, [s * 1.05, 1.25, 0], [0.14, 2.5, 0.14], kit.finish.boards);
  kit.gableRoof(b, { at: [0, 2.5, 0], width: 2.3, depth: 1.5, rise: 0.75, over: 0.3, gableOver: 0.25, color: 0x5f5143, skin: m.shingle });
  b.cyl(0x7a6347, [0, 1.75, 0], 0.1, 2.0, 'x', matte, 8);
  b.rod(0xb79f70, [0, 1.7, 0.1], [0, 0.95, 0.1], 0.02, matte, 4);
  b.cyl(0x7a5835, [0, 0.98, 0.1], 0.14, 0.26, 'y', kit.finish.boards, 10, 0.17);
}
