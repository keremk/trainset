// Shapes and finishes that the army and the ruins share
export const PI = Math.PI;

// A side view [[x, y], ...] pulled across z, centred
export function profile(kit, pts, width, holes = []) {
  const s = new kit.T.Shape(pts.map(([x, y]) => new kit.T.Vector2(x, y)));
  for (const h of holes) s.holes.push(new kit.T.Path(h.map(([x, y]) => new kit.T.Vector2(x, y))));
  const g = new kit.T.ExtrudeGeometry(s, { depth: width, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -width / 2);
  return solid(kit, g);
}
// Points in one line, such as a wall that is gone down to the ground, leave triangles without an area.
function solid(kit, g) {
  const n = g.attributes.normal, keep = [];
  for (let i = 0; i < n.count; i += 3) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.5) keep.push(i, i + 1, i + 2);
  if (keep.length === n.count) return g;
  const out = new kit.T.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes))
    out.setAttribute(name, new kit.T.Float32BufferAttribute(keep.flatMap((i) => Array.from(a.array.subarray(i * a.itemSize, (i + 1) * a.itemSize))), a.itemSize));
  return out;
}
// A front view [[z, y], ...] pulled along x, centred
export function along(kit, pts, length) {
  const g = profile(kit, pts, length);
  g.rotateY(Math.PI / 2);
  return g;
}
export function arch(half, rise, n = 10, base = 0) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI;
    return [Math.cos(a) * half, base + Math.sin(a) * rise];
  });
}
// Eight-cornered block: four corners on top (counterclockwise from above), four below
export function hexa(kit, t, u) {
  const p = [], uv = [];
  const face = (a, c, d, e) => {
    for (const v of [a, c, d, a, d, e]) { p.push(...v); uv.push((v[0] + v[2]) * 0.5, v[1] * 0.5); }
  };
  face(t[0], t[1], t[2], t[3]);
  face(u[3], u[2], u[1], u[0]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(u[i], u[j], t[j], t[i]); }
  const g = new kit.T.BufferGeometry();
  g.setAttribute('position', new kit.T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new kit.T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
export const ONE = [1, 1, 1], O = [0, 0, 0];

// Endless track: links along a closed line of [x, y]
export function trackRun(b, pts, z, width, m, color = 0x4d463d, step = 0.2) {
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), n = Math.max(1, Math.round(len / step)), a = Math.atan2(dy, dx);
    for (let k = 0; k < n; k++) {
      const s = (k + 0.5) / n;
      b.box(color, [x1 + dx * s, y1 + dy * s, z], [(len / n) * 0.84, 0.075, width], m, [0, 0, a]);
    }
  }
}
export function arcPts(cx, cy, r, a0, a1, n = 5) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}
export function roadWheel(b, x, y, z, r, w, color, m, rubber) {
  b.cyl(0x211f1d, [x, y, z], r, w * 0.86, 'z', rubber, 16);
  b.cyl(color, [x, y, z], r * 0.78, w, 'z', m, 14);
  b.cyl(color, [x, y, z], r * 0.24, w + 0.07, 'z', m, 8);
}
export function tyre(b, x, r, z, w, rim, m, rubber) {
  const o = Math.sign(z) || 1;
  b.cyl(0x24221f, [x, r, z], r, w, 'z', rubber, 18);
  b.cyl(rim, [x, r, z + o * 0.02], r * 0.56, w, 'z', m, 12);
  b.cyl(0x2c2a25, [x, r, z + o * 0.05], r * 0.2, w, 'z', m, 8);
}
export function star(kit, b, at, r, turn, m) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.4 : r;
    pts.push([Math.cos(a) * q, Math.sin(a) * q]);
  }
  b.add(profile(kit, pts, 0.012), 0xd9d6c6, at, ONE, m, turn);
}
export function beamCross(b, at, s, turn, m) {
  b.stamp(at, turn, () => {
    b.box(0xd5d2c4, [0, 0, 0], [s, s * 0.36, 0.012], m);
    b.box(0xd5d2c4, [0, 0, 0], [s * 0.36, s, 0.012], m);
    b.box(0x1c1c1c, [0, 0, 0.004], [s, s * 0.2, 0.014], m);
    b.box(0x1c1c1c, [0, 0, 0.004], [s * 0.2, s, 0.014], m);
  });
}

// ---- Finishes ----
// aPos is the place on the vehicle itself. kPos would stay with the table, and the pattern would slide over a moving vehicle
export const FIXED = { common: 'varying vec3 aPos;', vertex: 'aPos=position;', light: 'reflectedLight.indirectSpecular*=.25; reflectedLight.directSpecular*=.4;' };
const DUST = `float dn=kFbm(vec2(aPos.x+aPos.z,aPos.y*1.3-aPos.z)*1.3);
  diffuseColor.rgb*=.62+.42*dn;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.27,.19),.62*smoothstep(1.35,.15,aPos.y+.7*(dn-.5)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.35,.27),.22*smoothstep(.4,1.,kUp.y));`;
const paints = new WeakMap();
const once = (kit, name, make) => {
  if (!paints.has(kit)) paints.set(kit, {});
  return (paints.get(kit)[name] ??= make());
};
export const olive = (kit) => once(kit, 'olive', () => newOlive(kit));
export const camo = (kit) => once(kit, 'camo', () => newCamo(kit));
export const burnt = (kit) => once(kit, 'burnt', () => newBurnt(kit));
function newOlive(kit) {
  return kit.material({ roughness: 0.95, metalness: 0, dress: { ...FIXED, color: DUST } });
}
// Dull wartime paint of the train: solid color with some soot, no shine
export const dull = (kit) => once(kit, 'dull', () => kit.material({
  roughness: 0.96, metalness: 0,
  dress: { ...FIXED, color: `float dn=kFbm(vec2(aPos.x+aPos.z*.6,aPos.y*1.4+aPos.z*.5)*1.1); diffuseColor.rgb*=.74+.46*dn;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.14,.105),.2*smoothstep(1.6,.3,aPos.y+.8*(dn-.5)));` },
}));
// Weathered planks: grain along the wagon's sides, across its deck
export const planks = (kit) => once(kit, 'planks', () => kit.material({
  roughness: 1, metalness: 0,
  dress: { ...FIXED, color: `float deck=step(.6,kUp.y), row=floor(aPos.y*6.2); float al=aPos.x+aPos.z*.8;
    vec2 gq=mix(vec2(al*1.3+row*7.3,aPos.y*30.),vec2(aPos.z*1.3+floor(aPos.x*3.4)*5.1,aPos.x*30.),deck);
    diffuseColor.rgb*=(.66+.4*kNoise(gq))*(.72+.5*kFbm(vec2(al,aPos.y)*.9));
    diffuseColor.rgb*=mix(1.,mix(.5,1.,smoothstep(0.,.1,fract(aPos.y*6.2))),(1.-deck)*kSeen(.06));` },
}));
// Dark yellow with green and brown clouds, as German vehicles wore from 1943
function newCamo(kit) {
  return kit.material({
    roughness: 0.95, metalness: 0,
    dress: {
      ...FIXED,
      color: `diffuseColor.rgb*=vec3(.78,.77,.78); vec2 cq=vec2(aPos.x*.75+aPos.z*.55,aPos.y*1.1+aPos.z*.4);
        float c1=kFbm(cq*.9+3.7), c2=kFbm(cq*.95+11.3);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.135,.062),smoothstep(.54,.57,c1));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.07,.035),smoothstep(.57,.6,c2)*(1.-smoothstep(.5,.54,c1)));` + DUST,
    },
  });
}
function newBurnt(kit) {
  return kit.material({
    roughness: 0.95, metalness: 0.1,
    dress: {
      color: `float bn=kFbm(vec2(kPos.x+kPos.z,kPos.y+kPos.z*.7)*1.6), bf=kNoise(vec2(kPos.x-kPos.z,kPos.y)*7.);
        diffuseColor.rgb=mix(vec3(.028,.024,.022),vec3(.078,.045,.03),smoothstep(.46,.7,bn))*(.7+.5*bf);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.28,.26),.35*smoothstep(.62,.75,kFbm(kPos.xz*2.+5.)));`,
    },
  });
}

// Light at the muzzle. Each place on the table fires in its own time. kind: rifle, mg or gun
const flashes = new WeakMap();
export function flashSkin(kit, kind) {
  if (!flashes.has(kit)) flashes.set(kit, {});
  const all = flashes.get(kit);
  const when = {
    rifle: 'float u=fract(kTime*.21+ph); on=step(u,.018);',
    mg: 'float go=step(.55,kHash(vec2(floor(kTime*.4+ph*7.),ph*31.))); on=go*step(fract(kTime*4.+ph),.35);',
    gun: 'float u=fract(kTime*.075+ph); on=step(u,.012);',
  }[kind];
  return (all[kind] ??= kit.material({
    roughness: 1,
    dress: {
      color: `vec3 wp=(inverse(viewMatrix)*vec4(-vViewPosition,1.)).xyz; float ph=kHash(floor(wp.xz/7.)); float on=0.; ${when} if(on*kWind<.5) discard;`,
      glow: 'totalEmissiveRadiance+=vec3(4.5,2.6,.8);',
    },
  }));
}
export function flash(kit, b, from, to, size, kind) {
  const d = to.map((v, i) => v - from[i]), l = Math.hypot(...d), u = d.map((v) => v / l), m = flashSkin(kit, kind);
  const at = (k) => to.map((v, i) => v + u[i] * k * size);
  b.rod(0xffc060, at(0.1), at(1.5), 0.13 * size, m, 6);
  b.ball(0xffd890, at(0.55), [0.34 * size, 0.34 * size, 0.34 * size], m);
}

// ---- Soldiers. Facing +z ----
const POSES = {
  stand: { hip: [0, 0.92, 0], chest: [0, 1.34, 0.04], head: [0, 1.62, 0.1], lk: [0.11, 0.5, 0.14], lf: [0.13, 0.07, 0.2], rk: [-0.11, 0.48, -0.06], rf: [-0.15, 0.07, -0.2], re: [-0.34, 1.24, 0.1], rh: [-0.12, 1.4, 0.26], le: [0.18, 1.18, 0.34], lh: [-0.05, 1.41, 0.58], g0: [-0.13, 1.42, 0.04], g1: [-0.07, 1.48, 1.08] },
  kneel: { hip: [0, 0.5, -0.12], chest: [0, 0.93, 0.0], head: [0, 1.21, 0.08], lk: [0.13, 0.56, 0.34], lf: [0.13, 0.07, 0.36], rk: [-0.13, 0.09, 0.02], rf: [-0.15, 0.1, -0.42], re: [-0.32, 0.82, 0.08], rh: [-0.12, 0.99, 0.24], le: [0.15, 0.7, 0.36], lh: [-0.05, 1.0, 0.56], g0: [-0.13, 1.01, 0.02], g1: [-0.07, 1.07, 1.06] },
  prone: { hip: [0, 0.17, -0.55], chest: [0, 0.27, -0.05], head: [0, 0.45, 0.2], lk: [0.17, 0.1, -1.0], lf: [0.25, 0.09, -1.42], rk: [-0.18, 0.1, -1.0], rf: [-0.3, 0.09, -1.4], re: [-0.32, 0.08, 0.12], rh: [-0.1, 0.3, 0.3], le: [0.26, 0.08, 0.3], lh: [-0.02, 0.31, 0.56], g0: [-0.12, 0.33, 0.08], g1: [-0.05, 0.37, 1.14] },
  run: { hip: [0, 0.88, 0], chest: [0, 1.28, 0.16], head: [0, 1.54, 0.3], lk: [0.11, 0.62, 0.4], lf: [0.11, 0.2, 0.32], rk: [-0.11, 0.5, -0.16], rf: [-0.11, 0.3, -0.58], re: [-0.34, 1.02, 0.02], rh: [-0.2, 1.02, 0.34], le: [0.34, 1.0, 0.22], lh: [0.22, 1.16, 0.46], g0: [-0.42, 0.96, 0.28], g1: [0.5, 1.34, 0.5] },
  point: { hip: [0, 0.92, 0], chest: [0, 1.36, 0], head: [0, 1.65, 0.03], lk: [0.11, 0.49, 0.03], lf: [0.14, 0.07, 0.06], rk: [-0.11, 0.49, 0.03], rf: [-0.14, 0.07, 0.0], re: [-0.3, 1.13, 0.02], rh: [-0.2, 0.98, 0.18], le: [0.32, 1.42, 0.28], lh: [0.4, 1.52, 0.62], g0: null, g1: null },
  carry: { hip: [0, 0.92, 0], chest: [0, 1.36, 0], head: [0, 1.65, 0.03], lk: [0.11, 0.49, 0.03], lf: [0.14, 0.07, 0.08], rk: [-0.11, 0.49, 0.0], rf: [-0.14, 0.07, -0.04], re: [-0.31, 1.12, 0.04], rh: [-0.18, 1.0, 0.24], le: [0.31, 1.12, 0.06], lh: [0.16, 1.22, 0.26], g0: [-0.34, 0.92, 0.2], g1: [0.36, 1.46, 0.24] },
};
export function soldier(kit, b, o = {}) {
  const { side = 'us', pose = 'stand', weapon = 'rifle', legs = true, cap = false, fire = false } = o;
  const p = POSES[pose], f = kit.finish, us = side === 'us';
  const coat = o.coat ?? (us ? 0x6d6747 : 0x59614f), pants = us ? 0x62583c : 0x4c514b, boot = us ? 0x4b3625 : 0x1f1d1b;
  const helm = us ? 0x474c33 : 0x3f463e, skin = 0xc99a78, web = us ? 0x8b8259 : 0x2a231c;
  const up = (a, y) => [a[0], a[1] + y, a[2]];
  const mid = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t);
  if (legs)
    for (const s of ['l', 'r']) {
      const x = s === 'l' ? 0.09 : -0.09, hip = [p.hip[0] + x, p.hip[1], p.hip[2]], k = p[s + 'k'], foot = p[s + 'f'];
      b.rod(pants, hip, k, 0.088, f.matte, 7);
      b.rod(us ? 0x77704e : boot, k, foot, 0.066, f.matte, 7);
      b.box(boot, [foot[0], foot[1] - 0.01, foot[2] + 0.05], [0.1, 0.09, 0.27], f.matte);
    }
  // Body: two rounded halves, collar, belt, pack
  for (const x of [-0.075, 0.075]) b.rod(coat, [p.hip[0] + x, p.hip[1] - 0.08, p.hip[2]], [p.chest[0] + x, p.chest[1] + 0.06, p.chest[2]], 0.125, f.matte, 9);
  b.ball(coat, up(p.chest, 0.04), [0.21, 0.13, 0.13], f.matte);
  for (const x of [-0.07, 0.07]) b.rod(web, [p.hip[0] + x, p.hip[1] + 0.05, p.hip[2]], [p.hip[0] + x, p.hip[1] + 0.1, p.hip[2]], 0.133, f.matte, 9);
  const back = pose === 'prone' ? [0, 0.17, -0.06] : [0, 0, -0.17];
  if (us) b.box(0x7f7650, mid(p.chest, p.hip, 0.2).map((v, i) => v + back[i]), pose === 'prone' ? [0.26, 0.12, 0.3] : [0.26, 0.32, 0.13], f.matte);
  else {
    b.cyl(0x39403a, mid(p.chest, p.hip, 0.75).map((v, i) => v + back[i]), 0.055, 0.24, 'x', f.satin, 10);
    b.box(0x6a634a, mid(p.chest, p.hip, 0.85).map((v, i) => v + back[i] + (i === 0 ? -0.12 : 0)), [0.16, 0.16, 0.09], f.matte);
  }
  // Arms
  for (const s of ['l', 'r']) {
    const sh = [p.chest[0] + (s === 'l' ? 0.2 : -0.2), p.chest[1] + 0.05, p.chest[2]];
    b.rod(coat, sh, p[s + 'e'], 0.062, f.matte, 7);
    b.rod(coat, p[s + 'e'], p[s + 'h'], 0.052, f.matte, 7);
    b.ball(skin, p[s + 'h'], [0.05, 0.05, 0.055], f.matte);
  }
  // Head and helmet
  b.rod(skin, up(p.chest, 0.08), p.head, 0.055, f.matte, 7);
  b.ball(skin, p.head, [0.088, 0.115, 0.1], f.matte);
  if (cap) {
    b.cyl(0x4a5046, up(p.head, 0.1), 0.115, 0.08, 'y', f.matte, 12, 0.14);
    b.box(0x1c1b19, [p.head[0], p.head[1] + 0.065, p.head[2] + 0.12], [0.17, 0.02, 0.09], f.satin);
  } else {
    b.ball(helm, up(p.head, 0.06), us ? [0.135, 0.115, 0.15] : [0.13, 0.12, 0.145], f.matte);
    b.cyl(helm, [p.head[0], p.head[1] + (us ? 0.045 : 0.03), p.head[2] + (us ? 0.01 : -0.01)], us ? 0.148 : 0.158, us ? 0.025 : 0.05, 'y', f.matte, 14, us ? 0.14 : 0.135);
  }
  // Weapon
  const [a, c] = [p.g0, p.g1];
  if (!a) return;
  const wood = 0x6b4527, iron = 0x26262a;
  if (weapon === 'mg') {
    b.rod(iron, a, c, 0.034, f.blackIron, 7);
    b.rod(iron, c, mid(a, c, 1.25), 0.016, f.blackIron, 6);
    if (fire) flash(kit, b, a, mid(a, c, 1.25), 0.42, 'mg');
    b.box(iron, mid(a, c, 0.35), [0.07, 0.1, 0.3], f.blackIron);
    b.box(us ? 0x4c5136 : 0x57604c, [mid(a, c, 0.35)[0] + 0.14, a[1] - 0.06, mid(a, c, 0.35)[2]], [0.16, 0.12, 0.2], f.matte);
    const w = mid(a, c, 0.95);
    for (const x of [-0.15, 0.15]) b.rod(iron, w, [w[0] + x, Math.max(0.02, w[1] - 0.32), w[2] + 0.06], 0.012, f.blackIron, 5);
  } else if (weapon === 'tube') {
    const q = mid(a, c, -0.55), r = mid(a, c, 0.75);
    b.rod(us ? 0x4a4f35 : 0x7d724e, up(q, 0.06), up(r, 0.06), 0.045, f.matte, 9);
    if (!us) b.ball(0x7d724e, up(mid(a, c, 0.9), 0.06), [0.075, 0.075, 0.16], f.matte);
  } else if (weapon === 'smg') {
    b.rod(iron, a, mid(a, c, 0.65), 0.024, f.blackIron, 6);
    b.box(iron, up(mid(a, c, 0.38), -0.13), [0.035, 0.24, 0.05], f.blackIron);
    b.rod(us ? wood : iron, mid(a, c, -0.12), mid(a, c, 0.15), 0.028, f.matte, 6);
  } else {
    b.rod(wood, mid(a, c, -0.1), mid(a, c, 0.72), 0.03, f.matte, 6);
    b.rod(iron, mid(a, c, 0.3), c, 0.014, f.blackIron, 6);
    if (fire) flash(kit, b, a, c, 0.4, 'rifle');
  }
}

export function sandbags(kit, b, pts, rows = 3, seed = 1) {
  const r = kit.random(seed), m = kit.finish.matte;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i], [x2, z2] = pts[i + 1], len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 0.62)), a = Math.atan2(-(z2 - z1), x2 - x1);
    for (let y = 0; y < rows; y++)
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5 + (y % 2) * 0.4) / n;
        if (t > 1) continue;
        b.ball([0x8c7f5f, 0x978a68, 0x7e7355][Math.floor(r() * 3)], [x1 + (x2 - x1) * t, 0.14 + y * 0.22, z1 + (z2 - z1) * t], [0.34, 0.14, 0.2], m, [0, a + (r() - 0.5) * 0.25, (r() - 0.5) * 0.12]);
      }
  }
}
