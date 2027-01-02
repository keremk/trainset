import { PI, ONE, O, hexa, profile, camo } from './shapes.js';
import { cloth } from './ruin.js';
const g = (n) => Number(Number(n).toFixed(3));

// Earth or water that a shell throws up every few seconds. One clock for each burst
export function shellburst(kit, [x, y, z], { every = 12, start = 0, size = 1, water = false, seed = 1 } = {}) {
  const b = kit.batch('Shell burst'), r = kit.random(seed * 17 + 3), long = water ? 2.6 : 2.3, high = (water ? 13 : 10) * size, wide = (water ? 3.4 : 6) * size;
  // Its place, size and time are values, so that all bursts share the same three shaders.
  const uniforms = {
    burstAt: new kit.T.Vector3(g(x), g(y), g(z)), burstTime: new kit.T.Vector3(g(start), g(every), g(long)),
    burstWide: g(wide), burstHigh: g(high), burstRise: g(size * 2), burstSeed: g(seed),
  };
  const clock = 'float t=mod(kTime+burstTime.x,burstTime.y)/burstTime.z; float on=step(t,1.)*step(.5,kWind); vec3 c=burstAt; vec3 q=transformed-c;';
  const away = 'if(on<.5) transformed=c-vec3(0.,5.,0.);';
  const clods = kit.material({
    roughness: water ? 0.2 : 1,
    dress: { uniforms, vertex: `{ ${clock} float d=length(q.xz)/burstWide; float a=atan(q.z,q.x); float k=(1.25-d)*(.7+.3*sin(a*3.+burstSeed));
      transformed=c+vec3(q.x*t,q.y+burstHigh*k*3.6*t*(1.-t),q.z*t); ${away} }` },
  });
  const dust = kit.material({
    roughness: 1,
    dress: {
      uniforms,
      vertex: `{ ${clock} float s=smoothstep(0.,.3,t)*(1.-smoothstep(.55,1.,t)); transformed=c+vec3(q.x*s*(.8+.5*t),q.y*s*(1.+t)+burstRise*t,q.z*s*(.8+.5*t)); ${away} }`,
      color: 'float face=abs(dot(normalize(vNormal),normalize(vViewPosition))); if(face*face<.12+.8*kHash(floor(gl_FragCoord.xy)+floor(kTime*12.))) discard; diffuseColor.rgb*=.55+.7*kFbm(kPos.xy*1.4+kPos.z);',
    },
  });
  const flash = kit.material({
    roughness: 1,
    dress: { uniforms, vertex: `{ ${clock} float s=on*step(t,.1)*(1.-t*8.); transformed=c+q*max(s,0.); }`, glow: 'totalEmissiveRadiance+=vec3(1.5,.55,.1);' },
  });
  for (let i = 0; i < 170; i++) {
    const a = r() * 6.28, k = Math.sqrt(r()) * wide, s = (0.08 + r() * r() * r() * 0.5) * size;
    b.box(water ? [0xb9c4c2, 0x8fa09f, 0xd6dcd8][i % 3] : [0x3a2f24, 0x2b231b, 0x4d4031][i % 3], [x + Math.cos(a) * k, y + 0.1, z + Math.sin(a) * k], [s, s * 0.8, s], clods, [r() * 3, r() * 3, 0]);
  }
  const puff = new kit.T.SphereGeometry(1, 7, 4);
  for (let i = 0; i < 38; i++) {
    const h = r() * 6.5 * size, a = r() * 6.28, k = (0.3 + h * 0.28) * r() * 1.6;
    b.add(puff, water ? 0xb4bfbd : [0x5a4e40, 0x6d6254, 0x463c31][i % 3], [x + Math.cos(a) * k, y + h, z + Math.sin(a) * k], [(0.7 + r() * 0.9) * size, (0.8 + r() * 0.8) * size, (0.7 + r() * 0.9) * size], dust, [r() * 3, r() * 3, 0]);
  }
  if (!water)
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * 6.28 + r(), up = 0.25 + r() * 1.3, l = (0.9 + r() * 1.5) * size, n = Math.hypot(1, up);
      b.add(new kit.T.ConeGeometry(0.3 * size, l, 5), i % 3 ? 0xff8a2a : 0xffc860, [x + (Math.cos(a) * l * 0.5) / n, y + 0.3 + (up * l * 0.5) / n, z + (Math.sin(a) * l * 0.5) / n], ONE, flash, [Math.sin(a) * Math.atan(1 / up), 0, -Math.cos(a) * Math.atan(1 / up)]);
    }
}

// Bright dashes from a machine gun to its target, now and then
export function tracers(kit, b, list) {
  // One clock along the full length of a line, even when it runs diagonally
  // over several terrain cells. The head leads its fading tail.
  const skin = kit.material({ roughness: 1, transparent: true, depthWrite: false,
    dress: {
      common: 'varying vec2 tracer;',
      vertex: 'tracer=uv;',
      color: `float lane=floor(tracer.y+.5);
        float u=fract(kTime*1.63-tracer.x/32.+kHash(vec2(lane,2.)));
        if(u>.056||kWind<.5||kHash(vec2(floor(kTime*.65+lane*.37),lane))<.64) discard;
        diffuseColor.a*=.96*(1.-smoothstep(.004,.056,u));`,
      glow: 'totalEmissiveRadiance+=diffuseColor.rgb*1.45;',
    },
  });
  list.forEach(([from, to, color], lane) => {
    const [x, y, z] = to.map((v, i) => v - from[i]);
    const d = Math.hypot(x, y, z);
    const line = kit.loft([from, to].map(([a, h, c]) => [
      [a, h + 0.025, c], [a, h, c + 0.025], [a, h - 0.025, c], [a, h, c - 0.025],
    ]), 0xffffff);
    const uv = line.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * d, lane);
    b.add(line, color, O, ONE, skin);
  });
}

// All four tents share one fabric. The roof markings are part of the
// canvas itself, so they follow the folds and never hover above a slope.
const fabrics = new WeakMap();
function canvas(kit) {
  if (!fabrics.has(kit)) fabrics.set(kit, kit.material({
    roughness: 0.96, side: kit.T.DoubleSide,
    dress: {
      common: 'varying vec2 insigniaUV;',
      vertex: 'insigniaUV=uv;',
      color: `
        vec2 p=abs(insigniaUV);
        if(max(p.x,p.y)<1.07) {
          float ink=1.-smoothstep(.24,.27,min(p.x,p.y));
          ink*=1.-smoothstep(.8,.83,max(p.x,p.y));
          diffuseColor.rgb=mix(vec3(.64,.611,.49),vec3(.39,.027,.014),ink);
        }
        vec2 q=vec2(kPos.x+kPos.y*.3,kPos.z);
        float thread=.5+.5*sin(q.y*32.+7.*kNoise(q*.57));
        diffuseColor.rgb*=(.73+.36*kNoise(q*1.07))*(1.-.14*thread*kSeen(.21));`,
    },
  }));
  return fabrics.get(kit);
}

export function tent(kit, b, { w = 6, d = 9, h = 3.4, wall = 1.5, color = 0x5f5c40, cross = false } = {}) {
  const { matte, boards } = kit.finish, cloth = canvas(kit), half = w / 2, end = d / 2, rope = 0x938569;
  const eave = half - 0.12, rise = h - wall, wood = 0x5a422f;
  const width = (t) => t * eave;
  const height = (t) => h - t * rise - 0.149 * Math.sin(t * PI);
  const section = (z, sag) => [
    [half, -0.22, z], [eave - sag, 0.55 * wall, z], [eave, wall - sag, z],
    ...[0.97, 0.74, 0.5, 0.25, 0.028, 0, -0.028, -0.25, -0.5, -0.74, -0.97]
      .map((t) => [width(t), height(Math.abs(t)) - sag, z]),
    [-eave, wall - sag, z], [-eave + sag, 0.55 * wall, z], [-half, -0.22, z],
  ];
  const rings = Array.from({ length: 19 }, (_, j) => section((j / 18 - 0.5) * d, 0.09 * Math.abs(Math.sin(j * PI / 6))));
  const fly = kit.loft(rings, 0xffffff, false);
  const { position: p, uv } = fly.attributes;
  for (let i = 0; i < p.count; i++)
    uv.setXY(i, cross ? (Math.abs(p.getX(i)) - 1.46) * 1.19 : 10, p.getZ(i));
  b.add(fly, color, O, ONE, cloth);
  for (let i = 0; i <= 3; i++) {
    const z = (i / 3 - 0.5) * d;
    const seam = rings[i * 6];
    for (let j = 1; j < seam.length; j++)
      b.rod(0x484731, seam[j - 1], seam[j], 0.024, matte, 4);
    for (const s of [-1, 1]) {
      const pin = [s * (half + 1.28), 0.19, z], top = [s * eave, wall, z];
      b.rod(rope, top, pin, 0.016, matte, 4);
      b.rod(wood, [s * (half + 1.22), -0.19, z], [s * (half + 1.34), 0.32, z], 0.039, boards, 5);
      b.cyl(0x524732, [s * eave, wall, z], 0.055, 0.103, 'y', boards, 6);
    }
  }
  const doorway = h * 0.635;
  for (const s of [-1, 1]) b.stamp([0, 0, end * s], s === 1 ? 0 : PI, () => {
    const edge = rings[0].map(([x, y]) => [x, y]);
    b.add(profile(kit, [...edge, [-0.81, -0.22], [-0.68, doorway], [0.68, doorway], [0.81, -0.22]], 0.042), color, O, ONE, matte);
    b.cyl(wood, [0, h + 0.041, 0], 0.053, 0.28, 'y', boards, 8);
    b.rod(rope, [0, h + 0.012, 0.024], [0.48 * s, doorway + 0.04, 0.079], 0.023, matte, 4);
    for (const q of [-1, 1]) {
      b.cyl(wood, [0.79 * q, doorway / 2, -0.087], 0.055, doorway + 0.173, 'y', boards, 7);
      const flap = kit.loft([[0.89, 0.08, 0.166], [1.01, 0.89, 0.096], [0.96, 1, 0.096],
        [0.4, doorway * 0.94, 0.112], [0.39, doorway, 0.072]].map(([centre, y, z], j) => {
        const halfWidth = [0.45, 0.118, 0.118, 0.396, 0.396][j];
        return Array.from({ length: 7 }, (_, k) => [(centre + (k / 3 - 1) * halfWidth) * q, y, z + 0.049 * (k % 2)]);
      }), 0xffffff, false);
      for (let i = 0; i < flap.attributes.uv.count; i++) flap.attributes.uv.setX(i, 10);
      if (s > 0) b.move({ does: 'sway', angle: 0.043, at: [q, 1, 0], axis: 'x', seconds: 4.1, start: q * 0.25 },
        () => b.add(flap, 0x797555, O, ONE, cloth));
      else b.add(flap, 0x797555, O, ONE, cloth);
      b.box(rope, [q * 0.994, 0.941, 0.132], [0.315, 0.087, 0.132], matte);
      b.box(0x484433, [q * 1.06, 0.38, -1.35], [0.872, 0.124, 1.98], matte);
      b.box(0xc3b899, [q * 0.988, 0.481, -1.992], [0.695, 0.15, 0.439], matte);
      for (const dz of [-0.53, -2.17]) b.box(wood, [q * 0.71, 0.19, dz], [0.064, 0.35, 0.064], boards);
    }
    b.box(wood, [0, doorway + 0.019, 0.059], [1.79, 0.072, 0.086], boards);
    b.cyl(0x8c8863, [0, doorway + 0.083, 0.09], 0.099, 1.68, 'x', matte, 8);
    b.box(0x302d22, [0, 0.916, -2.42], [3.3, 2.45, 0.045], matte);
  });
  b.box(0x332e20, [0, 0.028, 0], [w - 0.4, 0.052, d], boards);
}

// Net on poles, with leaves and holes
const meshSkins = new WeakMap();
export function net(kit, b, w, d, h) {
  if (!meshSkins.has(kit)) meshSkins.set(kit, kit.material({ roughness: 1, side: kit.T.DoubleSide, dress: { color: 'float nn=kFbm(kPos.xz*2.1+kPos.y); if(nn<.44) discard; diffuseColor.rgb=mix(vec3(.09,.1,.045),vec3(.2,.17,.09),smoothstep(.5,.7,kFbm(kPos.xz*.9+4.)));' } }));
  const skin = meshSkins.get(kit);
  const geo = new kit.T.PlaneGeometry(w, d, 14, 14), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, h - 0.9 * ((2 * x) / w) ** 4 * 1.4 - 0.9 * ((2 * y) / d) ** 4 * 1.4 - 0.35 * Math.abs(Math.sin(x * 1.1) * Math.sin(y * 1.1))); }
  geo.computeVertexNormals();
  b.add(geo, 0x4a4e2c, O, ONE, skin, [-PI / 2, 0, 0]);
  for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) b.rod(0x5b4a35, [x * w, 0, z * d], [x * w * 0.95, h - 0.7, z * d * 0.95], 0.05, kit.finish.matte, 6);
}

export function bunker(kit, b) {
  const f = kit.finish, c = 0x67645a, skin = kit.material({
    roughness: 0.98,
    dress: { color: `vec2 w=vec2(kPos.x+kPos.z,kPos.y); diffuseColor.rgb*=(.6+.5*kFbm(w*.8))*(1.-.22*step(.9,fract(kPos.y*2.6))*kSeen(.1)); vec2 q=floor(w*1.7); diffuseColor.rgb*=1.-.6*step(.8,kHash(q))*smoothstep(.28,.12,length(fract(w*1.7)-.5));` },
  });
  const box = (x1, x2, z1, z2, y1, y2, k) => b.add(hexa(kit, [[x1 + k, y2, z2 - k], [x2 - k, y2, z2 - k], [x2 - k, y2, z1 + k], [x1 + k, y2, z1 + k]], [[x1, y1, z2], [x2, y1, z2], [x2, y1, z1], [x1, y1, z1]]), c, O, ONE, skin);
  box(-4, 4, -3.4, 3.4, -1.4, 1.1, 0.25);
  box(-4, -2.9, -3.4, 3.4, 1.0, 2.0, 0.12);
  for (const z of [-2.9, 0, 2.9]) box(2.6, 3.9, z - 0.5, z + 0.5, 1.0, 2.0, 0.06);
  b.box(0x0d0d0c, [2.4, 1.45, 0], [0.4, 0.8, 6], f.matte);
  box(-4.4, 4.7, -3.8, 3.8, 1.9, 2.9, 0.5);
  for (const z of [-1.4, 1.5]) b.rod(0x26262a, [2.4, 1.5, z], [4.9, 1.55, z], 0.045, f.blackIron, 7);
  b.box(0x0d0d0c, [-4.1, 0.4, 1.4], [0.3, 2, 1.1], f.matte);
  const r = kit.random(5);
  for (let i = 0; i < 40; i++) b.stone([0x4c4f2f, 0x5b5636][i % 2], [-3.8 + r() * 7.6, 2.95, -3.2 + r() * 6.4], [0.5, 0.1, 0.35], f.matte, [0, r() * 6, 0]);
}

export function hedgehog(kit, b) {
  const m = kit.finish.metal, c = 0x4b352a;
  for (const [x, y, z] of [[1, 1, 0.25], [-1, 1, 0.6], [0.1, 1, -1]]) {
    const l = 1.05 / Math.hypot(x, y, z);
    b.rod(c, [-x * l, 0.72 - y * l, -z * l], [x * l, 0.72 + y * l, z * l], 0.1, m, 4);
  }
}
export function wireFence(kit, b) {
  const f = kit.finish;
  b.rod(0x4e3b2a, [-1.5, -0.3, 0], [-1.45, 1.25, 0.05], 0.05, f.matte, 5);
  for (const [r, y] of [[0.42, 0.42], [0.3, 0.98]]) {
    const pts = Array.from({ length: 41 }, (_, i) => [-1.5 + (i / 40) * 3.05, y + Math.sin(i * 1.05) * r, Math.cos(i * 1.05) * r]);
    const curve = new kit.T.CatmullRomCurve3(pts.map((p) => new kit.T.Vector3(...p)));
    b.add(new kit.T.TubeGeometry(curve, 40, 0.017, 3, false), 0x5a4c42, O, ONE, f.blackIron);
    for (let i = 2; i < 40; i += 5) b.box(0x584437, pts[i], [0.026, 0.16, 0.026], f.blackIron, [0.46, 0, i]);
  }
}
export function burntTree(kit, b) {
  const m = kit.material({ roughness: 1, dress: { color: 'diffuseColor.rgb*=.5+.7*kFbm(kPos.xy*3.+kPos.z);' } }), c = 0x2a231d, r = kit.random(6);
  b.cyl(c, [0, 2.6, 0], 0.24, 5.4, 'y', m, 8, 0.12);
  b.cyl(c, [0.05, 5.6, 0], 0.12, 0.9, 'y', m, 5, 0.01);
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28, y = 2 + r() * 3.2, l = 0.7 + r() * 1.5, e = [Math.cos(a) * l, y + 0.4 + r() * 0.8, Math.sin(a) * l];
    b.rod(c, [0, y, 0], e, 0.06, m, 5);
    if (i % 2) b.rod(c, e, [e[0] * 1.35, e[1] + 0.5, e[2] * 1.2 + 0.2], 0.03, m, 4);
  }
}
// Stars and stripes. Held at the pole's top [x, y, z], blows towards +x
export function flag(kit, b, [x, y, z]) {
  const f = kit.finish, w = 3, h = 1.7, silk = cloth(kit);
  b.cyl(0x7d7461, [x, y - 4, z], 0.06, 8, 'y', f.matte, 8);
  b.move({ does: 'wave', at: [x, y - h / 2, z], along: [1, 0, 0], axis: 'z', seconds: 1.8, angle: 0.22 }, () => {
    for (let i = 0; i < 13; i++) {
      const from = i < 7 ? w * 0.4 : 0, len = w - from;
      b.add(new kit.T.PlaneGeometry(len, h / 13, 16, 1), i % 2 ? 0xd8d4c6 : 0x8e2a25, [x + 0.05 + from + len / 2, y - ((i + 0.5) * h) / 13, z], ONE, silk);
    }
    b.add(new kit.T.PlaneGeometry(w * 0.4, (h * 7) / 13, 8, 4), 0x2b3a5c, [x + 0.05 + w * 0.2, y - (h * 7) / 26, z + 0.004], ONE, silk);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) b.add(new kit.T.PlaneGeometry(0.07, 0.07), 0xe2dfd4, [x + 0.18 + i * 0.18, y - 0.13 - k * 0.21, z + s * 0.012], ONE, silk);
  });
}
export { camo };
