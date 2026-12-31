import { PI, ONE, O, hexa, along, star, beamCross, camo } from './shapes.js';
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
  for (let i = 0; i < 38; i++) {
    const h = r() * 6.5 * size, a = r() * 6.28, k = (0.3 + h * 0.28) * r() * 1.6;
    b.ball(water ? 0xb4bfbd : [0x5a4e40, 0x6d6254, 0x463c31][i % 3], [x + Math.cos(a) * k, y + h, z + Math.sin(a) * k], [(0.7 + r() * 0.9) * size, (0.8 + r() * 0.8) * size, (0.7 + r() * 0.9) * size], dust, [r() * 3, r() * 3, 0]);
  }
  if (!water)
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * 6.28 + r(), up = 0.25 + r() * 1.3, l = (0.9 + r() * 1.5) * size, n = Math.hypot(1, up);
      b.add(new kit.T.ConeGeometry(0.3 * size, l, 5), i % 3 ? 0xff8a2a : 0xffc860, [x + (Math.cos(a) * l * 0.5) / n, y + 0.3 + (up * l * 0.5) / n, z + (Math.sin(a) * l * 0.5) / n], ONE, flash, [Math.sin(a) * Math.atan(1 / up), 0, -Math.cos(a) * Math.atan(1 / up)]);
    }
}

// Bright dashes from a machine gun to its target, now and then
export function tracers(kit, b, list) {
  const skin = (dir) => kit.material({
    roughness: 1,
    dress: {
      uniforms: { tracerWay: dir },
      color: `float lane=floor(kPos.z*.5); float u=fract(kPos.x*.035*tracerWay-kTime*1.5+kHash(vec2(lane,2.))); float go=step(.5,kHash(vec2(floor(kTime*.32+lane*.37),lane)));
        if(u>.07||go*kWind<.5) discard;`,
      glow: 'totalEmissiveRadiance+=diffuseColor.rgb*5.;',
    },
  });
  const right = skin(1), left = skin(-1);
  for (const [from, to, color] of list) b.rod(color, from, to, 0.05, to[0] > from[0] ? right : left, 4);
}

export function fighter(kit, b, { us = true, skin, wreck = false } = {}) {
  const f = kit.finish, m = skin || f.satin, c = us ? 0x8d908c : 0x6a705f;
  const ring = (z, w, h, y) => Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * PI; return [Math.cos(a) * w, y + Math.sin(a) * h, z]; });
  b.add(kit.loft([ring(-4.7, 0.08, 0.2, 0.3), ring(-3, 0.3, 0.42, 0.14), ring(-1, 0.48, 0.68, 0), ring(0.8, 0.52, 0.75, 0), ring(2.6, 0.46, 0.6, 0.02), ring(3.9, 0.33, 0.38, 0.03), ring(4.5, 0.06, 0.06, 0.03)], 0xffffff), c, O, ONE, m);
  b.ball(0xffffff, [0, 0.68, -0.2], [0.34, 0.38, 1.05], f.tinted);
  const plate = (x1, x2, z1, z2, z3, z4, y1, y2, h) => {
    const t = [[x1, y1 + h, z1], [x2, y2 + h, z2], [x2, y2 + h, z3], [x1, y1 + h, z4]];
    b.add(hexa(kit, t, t.map(([x, y, z]) => [x, y - 2 * h, z])), c, O, ONE, m);
  };
  plate(0.3, 5.6, 1.4, 0.55, -0.65, -1.1, -0.35, 0.05, 0.07);
  if (!wreck) plate(-5.6, -0.3, 0.55, 1.4, -1.1, -0.65, 0.05, -0.35, 0.07);
  else plate(-2.4, -0.3, 1.0, 1.4, -1.1, -0.9, -0.25, -0.35, 0.07);
  plate(0.05, 1.9, -3.4, -3.8, -4.5, -4.6, 0.35, 0.35, 0.05);
  plate(-1.9, -0.05, -3.8, -3.4, -4.6, -4.5, 0.35, 0.35, 0.05);
  b.add(along(kit, [[-0.06, 0], [0.06, 0], [0.04, 1.5], [-0.04, 1.5]].map(([a, h]) => [a, h]), 1.1), c, [0, 0.35, -4.2], ONE, m, [0, PI / 2, 0]);
  if (us) {
    star(kit, b, [-3.7, 0.02, 0.05], 0.62, [-PI / 2, 0, 0], f.matte);
    star(kit, b, [3.7, 0.02, 0.05], 0.62, [-PI / 2, 0, 0], f.matte);
    for (const s of [-1, 1]) {
      star(kit, b, [s * 0.44, 0.1, -2.1], 0.34, [0, (s * PI) / 2, 0], f.matte);
      star(kit, b, [s * 3.7, -0.24, 0.05], 0.62, [PI / 2, 0, 0], f.matte);
      for (let i = 0; i < 5; i++) b.box(i % 2 ? 0xdcdacf : 0x1c1c1c, [s * (1.5 + i * 0.27), -0.15 + i * 0.02, 0.15], [0.27, 0.19, 2.35 - i * 0.05], f.matte, [0, 0, s * 0.075]);
    }
    b.cyl(0x7b2a1c, [0, 0.03, 4.2], 0.3, 0.5, 'z', f.satin, 14, 0.12);
    b.cyl(0xffffff, [0, 0.03, 4.35], 1.6, 0.03, 'z', f.tinted, 24);
  } else {
    for (const x of wreck ? [3.6] : [-3.6, 3.6]) beamCross(b, [x, 0.02, 0], 0.95, [-PI / 2, 0, 0], f.matte);
    for (const s of [-1, 1]) beamCross(b, [s * 0.45, 0.1, -2], 0.5, [0, (s * PI) / 2, 0], f.matte);
    b.box(0x26262a, [0.3, 0.7, 4.3], [0.22, 1.5, 0.08], f.blackIron, [0.4, 0, -0.4]); b.box(0x26262a, [-0.9, -0.1, 4.2], [1.3, 0.22, 0.08], f.blackIron, [0, 0.5, 0.2]);
  }
}

export function tent(kit, b, { w = 6, d = 9, h = 3.4, wall = 1.5, color = 0x5f5c40, cross = false } = {}) {
  const f = kit.finish, skin = kit.material({ roughness: 0.95, dress: { color: 'diffuseColor.rgb*=.65+.5*kFbm(vec2(kPos.x+kPos.z,kPos.y)*1.1);' } });
  const pts = [[w / 2, 0], [w / 2 - 0.1, wall], [w * 0.22, h * 0.8], [0, h], [-w * 0.22, h * 0.8], [-w / 2 + 0.1, wall], [-w / 2, 0]];
  b.stamp(O, PI / 2, () => {
    b.add(along(kit, pts, d), color, O, ONE, skin);
    for (const s of [-1, 1]) b.add(along(kit, [[0.75, 0], [0.62, h * 0.62], [-0.62, h * 0.62], [-0.75, 0]], 0.04), 0x1a1a15, [(s * d) / 2 + s * 0.01, 0, 0], ONE, f.matte);
    if (cross)
      for (const s of [-1, 1])
        b.stamp([0, (h + wall) / 2 + 0.15, s * w * 0.3], [s * Math.atan2(h - wall, w / 2) * 0.93, 0, 0], () => {
          b.box(0xd9d5c8, [0, 0.12, 0], [2.4, 0.06, 2.2], f.matte); b.box(0x9b1f1a, [0, 0.16, 0], [1.7, 0.06, 0.5], f.matte); b.box(0x9b1f1a, [0, 0.16, 0], [0.5, 0.06, 1.7], f.matte);
        });
    for (const s of [-1, 1]) for (let i = 0; i <= 3; i++) { const x = (i / 3 - 0.5) * (d - 0.4); b.rod(0x8a7d5a, [x, wall, (s * w) / 2 - s * 0.1], [x, 0.05, s * (w / 2 + 1.3)], 0.015, f.matte, 4); b.rod(0x5b4330, [x, 0, s * (w / 2 + 1.25)], [x, 0.3, s * (w / 2 + 1.4)], 0.035, f.matte, 5); }
  });
}

// Net on poles, with leaves and holes
export function net(kit, b, w, d, h) {
  const skin = kit.material({ roughness: 1, side: kit.T.DoubleSide, dress: { color: 'float nn=kFbm(kPos.xz*2.1+kPos.y); if(nn<.44) discard; diffuseColor.rgb=mix(vec3(.09,.1,.045),vec3(.2,.17,.09),smoothstep(.5,.7,kFbm(kPos.xz*.9+4.)));' } });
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
  for (let i = 0; i < 40; i++) b.ball([0x4c4f2f, 0x5b5636][i % 2], [-3.8 + r() * 7.6, 2.95, -3.2 + r() * 6.4], [0.5, 0.1, 0.35], f.matte, [0, r() * 6, 0]);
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
    for (let i = 0; i < 40; i++) b.rod(0x5a4c42, pts[i], pts[i + 1], 0.017, f.blackIron, 3);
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
