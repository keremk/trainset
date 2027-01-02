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

export function arcPts(cx, cy, r, a0, a1, n = 5) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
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
export const FIXED = { common: 'varying vec3 aPos;', vertex: 'aPos=position;', light: 'reflectedLight.indirectSpecular*=.52; reflectedLight.directSpecular*=.64;' };
const DUST = `vec2 grime=vec2(aPos.x+aPos.z,aPos.y*1.3-aPos.z);
  float dn=kFbm(grime*1.3);
  diffuseColor.rgb*=.58+.74*dn+.18*kSeen(.06)*(kNoise(grime*41.)-.5);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.214,.163,.095),.39*(1.-smoothstep(.15,1.35,aPos.y+.7*(dn-.5))));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.35,.27),.067*smoothstep(.4,1.,kUp.y));`;
const paints = new WeakMap();
const once = (kit, name, make) => {
  if (!paints.has(kit)) paints.set(kit, {});
  return (paints.get(kit)[name] ??= make());
};
export const olive = (kit) => once(kit, 'olive', () => newOlive(kit));
export const camo = (kit) => once(kit, 'camo', () => newCamo(kit));
export const burnt = (kit) => once(kit, 'burnt', () => newBurnt(kit));
function newOlive(kit) {
  return kit.material({ roughness: 0.62, metalness: 0.18, dress: { ...FIXED, color: DUST } });
}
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
    roughness: 0.62, metalness: 0.18,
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

// The flash and its recoil use the same local clock, even on a moving turret.
// In a still catalog view there is no animation rig.
export function flash(kit, b, from, to, size, timing) {
  const forward = new kit.T.Vector3(...to).sub(new kit.T.Vector3(...from)).normalize();
  const side = new kit.T.Vector3(-forward.z, 0, forward.x).normalize();
  const up = new kit.T.Vector3().crossVectors(side, forward);
  // A short, tapered jet. The brighter centre falls away to a ragged amber
  // edge. The colour and the falloff use the same material for all calibres.
  const rings = [[0, 0.044], [0.107, 0.084], [0.3, 0.161], [0.54, 0.21], [0.846, 0.124], [1.32, 0.006]];
  const jet = kit.loft(rings.map(([x, r], i) => Array.from({ length: 7 }, (_, j) => {
    const a = 2 * PI * j / 7, w = size * r * (0.826 + 0.236 * Math.cos(3 * a + i));
    return new kit.T.Vector3(...to).addScaledVector(forward, size * x)
      .addScaledVector(side, w * Math.cos(a)).addScaledVector(up, w * Math.sin(a)).toArray();
  })), 0xffffff);
  const mat = once(kit, 'flash', () => kit.material({ transparent: true, depthWrite: false, dress: {
    common: 'varying vec2 flame;',
    vertex: 'flame=uv;\n#ifndef K_MOVING\n transformed=vec3(0.);\n#endif',
    color: `float edge=abs(dot(normalize(vNormal),normalize(vViewPosition)));
      float v=flame.y+.16*kNoise(vec2(flame.x*7.,flame.y*5.-kTime*43.));
      diffuseColor.a*=smoothstep(.0,.68,edge)*(1.-smoothstep(.64,1.08,v));
      diffuseColor.rgb=mix(vec3(1.,.55,.104),vec3(1.,.162,.017),smoothstep(.28,.92,v));`,
    glow: 'totalEmissiveRadiance+=diffuseColor.rgb*2.7;',
  } }));
  b.move({ ...timing, does: 'blink', at: to, duration: size > 1 ? 0.104 : 0.068 }, () => {
    b.add(jet, 0xffffff, O, ONE, mat);
  });
}

// Pinched ends, long in X. Shared between emplacements, wagons and tanks.
export function sack(kit) {
  return once(kit, 'sack', () => kit.loft([[-1, 0.21, 0.68], [-0.86, 0.82, 0.89], [-0.4, 1, 1],
    [0.56, 1, 1], [0.9, 0.76, 0.92], [1, 0.17, 0.72]].map(([x, h, w]) =>
    Array.from({ length: 7 }, (_, j) => {
      const t = 2 * PI * j / 7;
      return [x, Math.sin(t) * h, Math.cos(t) * w];
    })), 0xffffff));
}

export function sandbags(kit, b, pts, rows = 3, seed = 1) {
  const r = kit.random(seed), m = kit.finish.matte, bag = sack(kit);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i], [x2, z2] = pts[i + 1], len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 0.62)), a = Math.atan2(-(z2 - z1), x2 - x1);
    for (let y = 0; y < rows; y++)
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5 + (y % 2) * 0.4) / n;
        if (t > 1) continue;
        b.add(bag, [0x8c7f5f, 0x978a68, 0x7e7355][Math.floor(r() * 3)], [x1 + (x2 - x1) * t, 0.14 + y * 0.22, z1 + (z2 - z1) * t], [0.316, 0.14, 0.185], m, [0, a + (r() - 0.5) * 0.25, (r() - 0.5) * 0.12]);
      }
  }
}
