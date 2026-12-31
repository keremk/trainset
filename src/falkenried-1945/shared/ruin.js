// Damaged buildings: walls with shell holes, roofs with bare rafters, rubble, fire
import { PI, profile, ONE, O } from './shapes.js';

export function skins(kit, { soot = 0, seed = 0, bare = 0 } = {}) {
  // Every house has its own values, but they all share one shader. Written into the GLSL, each
  // house would make the graphics card prepare a shader of its own.
  const n = (v) => Number(Number(v).toFixed(2));
  const uniforms = { ruinSoot: n(soot), ruinSeed: n(seed), ruinShift: n(seed * 3.7), ruinBare: n(bare), ruinTiles: n(0.25 + soot * 0.5), ruinWood: n(Math.min(1, soot + 0.25)) };
  const bricks = `vec2 q=vec2(h*4.,kPos.y*12.); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q);
    float joint=smoothstep(0.,.12,min(f.x,1.-f.x))*smoothstep(0.,.2,min(f.y,1.-f.y));
    float tint=.6+.75*kHash(floor(q));`;
  const wear = `vec2 c=floor(w*2.3), g=fract(w*2.3)-.5-.4*(vec2(kHash(c),kHash(c+3.))-.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.1,.08),.75*step(.74,kHash(c+7.))*smoothstep(.15,.09,length(g))*kSeen(.09));
    diffuseColor.rgb*=mix(1.,.2,clamp(ruinSoot*smoothstep(.3,.62,kFbm(w*.27+21.)+.02*kPos.y),0.,1.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.125,.095),.55*smoothstep(1.5,.1,kPos.y+.8*(kNoise(w*1.3)-.5)));`;
  return {
    // Old plaster that has fallen off in patches, with brick below
    facade: kit.material({
      roughness: 0.94,
      dress: {
        uniforms,
        color: `float h=kPos.x+kPos.z; vec2 w=vec2(h,kPos.y);
          if(kUp.y>.6){ diffuseColor.rgb=vec3(.21,.115,.08)*(.55+.8*kHash(floor(kPos.xz*6.))); }
          else {
            float big=kFbm(w*.3+ruinShift)*.72+kFbm(w*1.8+9.)*.28+ruinBare;
            float off=smoothstep(.555,.575,big);
            ${bricks}
            vec3 br=mix(vec3(.24,.21,.18),vec3(.27,.095,.055)*tint,mix(.8,joint,kSeen(.09)));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.35)*(.42+.55*kFbm(w*.8+3.))*(1.-.3*smoothstep(.5,.555,big));
            diffuseColor.rgb=mix(diffuseColor.rgb,br,off);
            ${wear}
          }`,
        normal: `{ vec2 w=vec2(kPos.x+kPos.z,kPos.y); float big=kFbm(w*.3+ruinShift)*.72+kFbm(w*1.8+9.)*.28+ruinBare;
          normal=kBump(normal,-.05*smoothstep(.555,.575,big)*kSeen(.1),1.); }`,
      },
    }),
    brick: kit.material({
      roughness: 0.95,
      dress: {
        uniforms,
        color: `float h=kPos.x+kPos.z; vec2 w=vec2(h,kPos.y);
          if(kUp.y>.6){ diffuseColor.rgb*=.5+.6*kHash(floor(kPos.xz*6.)); }
          else { ${bricks}
            diffuseColor.rgb=mix(vec3(.2,.18,.16),diffuseColor.rgb*tint,mix(.85,joint,kSeen(.09)))*(.7+.5*kFbm(w*.5));
            ${wear} }`,
      },
    }),
    stone: kit.material({
      roughness: 0.95,
      dress: {
        uniforms,
        color: `float h=kPos.x+kPos.z; vec2 w=vec2(h,kPos.y); vec2 q=vec2(h*1.3,kPos.y*2.4); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q);
          float joint=smoothstep(0.,.05,min(f.x,1.-f.x))*smoothstep(0.,.09,min(f.y,1.-f.y));
          diffuseColor.rgb*=(.7+.4*kHash(floor(q)))*(.6+.4*mix(.9,joint,kSeen(.1)))*(.7+.5*kFbm(w*.6)); ${wear}`,
      },
    }),
    tiles: kit.material({
      roughness: 0.88,
      dress: {
        uniforms,
        color: `float row=floor(kPos.y*4.6); float t=kHash(vec2(floor((kPos.x+kPos.z)*3.6+.5*row),row));
          diffuseColor.rgb*=mix(1.,.58+.7*t,kSeen(.2))*mix(1.,.6+.4*smoothstep(0.,.3,fract(kPos.y*4.6)),kSeen(.15));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.34)*(.42+.6*kFbm(kPos.xz*.5+ruinSeed));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.045,.04),ruinTiles*smoothstep(.45,.7,kFbm(kPos.xz*.45+8.)));`,
        normal: 'normal=kBump(normal,fract(kPos.y*4.6)*.05*kSeen(.15),1.);',
      },
    }),
    // Broken bricks, mortar and dust
    heap: kit.material({
      roughness: 1,
      dress: {
        color: `vec2 q=vec2(kPos.x+.6*kPos.y,kPos.z-.7*kPos.y); vec2 e=q*9.+1.4*vec2(kNoise(q*7.),kNoise(q*7.+5.)); vec2 c=floor(e), g=fract(e)-.5; float k=kHash(c), k2=kHash(c+9.), in1=smoothstep(.5,.32,max(abs(g.x),abs(g.y)*1.3));
          vec3 dust=mix(vec3(.085,.072,.057),vec3(.15,.13,.105),kFbm(q*2.6));
          vec3 bit=mix(vec3(.13,.066,.046),vec3(.17,.155,.13),step(.8,k2))*(.7+.5*k2);
          diffuseColor.rgb=mix(dust,bit,.8*step(.64,k)*in1*kSeen(.08))*(.6+.6*kFbm(q*.9+3.));`,
        normal: 'normal=kBump(normal,kNoise(kPos.xz*6.+kPos.y*5.)*.12*kSeen(.1),1.);',
      },
    }),
    wood: kit.material({
      roughness: 0.95,
      dress: { uniforms, color: `diffuseColor.rgb*=.55+.7*kFbm(vec2(kPos.x+kPos.z,kPos.y)*vec2(2.5,2.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.016,.015),ruinWood*smoothstep(.35,.6,kFbm(kPos.xy*.7+kPos.z)));` },
    }),
  };
}

// One wall. x along it, y up, outside faces +z. full(x): height when it was whole. cut(x): what is left
export function wall(kit, b, o) {
  const { w, t = 0.42, full, cut = () => 1e3, holes = [], blasts = [], color, skin, seed = 1, step = 0.42 } = o;
  const r = kit.random(seed * 7 + 1), n = Math.max(2, Math.round(w / step / 2) * 2);
  const xs = Array.from({ length: n + 1 }, (_, i) => -w / 2 + (w * i) / n);
  const ys = xs.map((x) => { const a = full(x), c = cut(x); return c < a ? Math.max(0.45, Math.min(a, Math.round((c + r() * 0.7) * 6) / 6)) : a; });
  const top = (x1, x2) => { let m = 1e3; xs.forEach((x, i) => { if (x >= x1 - 0.4 && x <= x2 + 0.4) m = Math.min(m, ys[i]); }); return m; };
  const gone = blasts.filter((q) => top(q.x - q.r, q.x + q.r) > q.y + q.r * 1.25 && Math.abs(q.x) + q.r * 1.2 < w / 2 && q.y - q.r * 1.2 > 0.1);
  const open = [], left = [];
  for (const q of holes) {
    const dx = (g) => Math.max(0, Math.abs(g.x - q.x) - q.w / 2), dy = (g) => Math.max(0, Math.abs(g.y - q.y - q.h / 2) - q.h / 2);
    if (gone.some((g) => Math.hypot(dx(g), dy(g)) < g.r * 1.3)) continue;
    const m = top(q.x - q.w / 2, q.x + q.w / 2);
    if (q.y + q.h + 0.2 < m) { left.push(q); if (!q.whole) open.push(q); }
    else if (q.y < m) xs.forEach((x, i) => { if (Math.abs(x - q.x) < q.w / 2) ys[i] = Math.min(ys[i], q.y); });
  }
  const pts = [[-w / 2, 0], [w / 2, 0]];
  for (let i = n; i >= 0; i--) pts.push([xs[i], ys[i]]);
  const cuts = open.map((q) => {
    const x1 = q.x - q.w / 2, x2 = q.x + q.w / 2;
    if (!q.arch) return [[x1, q.y], [x1, q.y + q.h], [x2, q.y + q.h], [x2, q.y]];
    const s = q.h - q.w / 2, line = [[x1, q.y]];
    for (let i = 0; i <= 8; i++) { const a = PI - (i / 8) * PI; line.push([q.x + (Math.cos(a) * q.w) / 2, q.y + s + (Math.sin(a) * q.w) / 2]); }
    line.push([x2, q.y]);
    return line;
  });
  for (const g of gone) cuts.push(Array.from({ length: 13 }, (_, i) => { const a = (-i / 13) * PI * 2, k = g.r * (0.72 + r() * 0.42); return [g.x + Math.cos(a) * k, g.y + Math.sin(a) * k]; }));
  b.add(profile(kit, pts, t, cuts), color, O, ONE, skin);
  return { left, gone, top };
}

export function rubble(kit, b, S, x, z, rx, rz, h, seed = 1, y = 0, count = 60) {
  const r = kit.random(seed * 13 + 5);
  b.ball(0x6a5a4a, [x, y - h * 0.12, z], [rx * 0.86, h * 0.86, rz * 0.86], S.heap, [0, r() * 3, 0]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + r(), k = 0.45 + r() * 0.35, q = 0.3 + r() * 0.3;
    b.stone(0x6a5a4a, [x + Math.cos(a) * k * rx, y + h * 0.18, z + Math.sin(a) * k * rz], [rx * q, h * (0.35 + r() * 0.4), rz * q], S.heap, [r() * 0.5, r() * 6, r() * 0.5]);
  }
  for (let i = 0; i < count; i++) {
    const a = r() * PI * 2, k = Math.sqrt(r()) * 1.18, u = Math.cos(a) * k, v = Math.sin(a) * k, up = y + h * Math.sqrt(Math.max(0, 1 - k * k)) - h * 0.1, s = 0.14 + r() * r() * 0.6;
    b.box([0x5f3527, 0x6d4435, 0x857d70, 0x5c554c, 0x4b3d33][Math.floor(r() * 5)], [x + u * rx, Math.max(y + 0.05, up), z + v * rz], [s, s * 0.55, s * 0.75], kit.finish.stone, [r() * 1.2, r() * 6, r() * 1.2]);
  }
  for (let i = 0; i < count / 9; i++) {
    const a = r() * 6.28, k = r() * 0.8, len = 1.2 + r() * 2.4;
    b.box(0x4a3a2c, [x + Math.cos(a) * k * rx, y + h * 0.75 + r() * 0.4, z + Math.sin(a) * k * rz], [len, 0.13, 0.15], S.wood, [0, r() * 6, (r() - 0.5) * 1.1]);
  }
}

// Gable roof along x: tiles where they are left, rafters and battens where they are not
export function brokenRoof(kit, b, S, { w, d, y, rise, over = 0.5, side = 0.3, color, wood = 0x4d3d2e, cutAt, seed = 1, tiles = true, z0 = 0, x0 = 0, lost = 0 }) {
  const r = kit.random(seed * 5 + 2), ang = Math.atan2(rise, d / 2), L = (d / 2 + over) / Math.cos(ang);
  const cols = Math.round((w + 2 * side) / 0.85), rows = Math.round(L / 0.85), cw = (w + 2 * side) / cols, rh = L / rows;
  for (const s of [-1, 1]) {
    for (let i = 0; i < cols && tiles; i++)
      for (let j = 0; j < rows; j++) {
        const x = -w / 2 - side + (i + 0.5) * cw, v = (j + 0.5) * rh, z = s * v * Math.cos(ang), py = y + rise - v * Math.sin(ang);
        const c = cutAt(x, z);
        if (c < py + (r() - 0.5) * 1.6 || r() < lost) continue;
        const loose = c < py + 2.2 || r() < 0.03 ? (r() - 0.5) * 0.28 : 0;
        b.box(color, [x0 + x, py + 0.13 + Math.abs(loose) * 0.2, z0 + z], [cw * 1.02, 0.1, rh * 1.07], S.tiles, [s * ang + loose, loose * 0.6, 0]);
      }
    for (let x = -w / 2 + 0.1; x <= w / 2; x += (w - 0.2) / Math.round(w / 1.05)) {
      // A rafter is there as far down as something carries it
      let from = 0, to = L;
      for (let v = 0; v < L; v += 0.4) if (cutAt(x, s * v * Math.cos(ang)) < y + rise - v * Math.sin(ang) - 1.5 - r() * 1.6) { to = v; break; }
      if (to < 0.8) { from = L * 0.55; to = L; if (cutAt(x, (s * d) / 2) < y) continue; }
      const m = (from + to) / 2;
      b.box(wood, [x0 + x, y + rise - m * Math.sin(ang), z0 + s * m * Math.cos(ang)], [0.13, 0.17, to - from], S.wood, [s * ang, 0, 0]);
    }
    for (let v = 0.5; v < L; v += 0.75)
      for (let x = -w / 2; x < w / 2; x += 1.6) {
        const z = s * v * Math.cos(ang), py = y + rise - v * Math.sin(ang);
        if (cutAt(x + 0.8, z) < py - 1.2 || (!tiles && r() < 0.45)) continue;
        b.box(wood, [x0 + x + 0.8, py + 0.08, z0 + z], [1.62, 0.04, 0.07], S.wood, [s * ang, 0, 0]);
      }
  }
  for (let x = -w / 2; x < w / 2; x += 0.6) if (tiles && cutAt(x + 0.3, 0) > y + rise) b.cyl(color, [x0 + x + 0.3, y + rise + 0.16, z0], 0.15, 0.58, 'x', S.tiles, 8);
}

export function flames(kit, b, [x, y, z], size = 1, seed = 1, mat = fireSkin(kit)) {
  const r = kit.random(seed);
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28, k = r() * 0.6 * size, h = size * (0.7 + r() * 1.1) * (1 - k / size / 1.6);
    b.cyl([0xff7a18, 0xffa52e, 0xffd36a][i % 3], [x + Math.cos(a) * k, y + h / 2, z + Math.sin(a) * k], size * (0.24 - (i % 3) * 0.05), h, 'y', mat, 7, 0.01);
  }
}
export function fireSkin(kit) {
  return kit.material({
    roughness: 1,
    dress: {
      vertex: `{ float k=max(0.,position.y); float p=position.x*3.+position.z*2.; transformed.x+=kWind*.12*sin(kTime*7.+p+position.y*2.); transformed.z+=kWind*.1*sin(kTime*9.3+p*1.7+position.y*2.6); }`,
      color: 'vec3 hot=diffuseColor.rgb; diffuseColor.rgb*=.2;',
      glow: 'totalEmissiveRadiance+=diffuseColor.rgb*5.*(1.6+.9*kWind*sin(kTime*11.+kPos.x*5.+kPos.y*3.));',
    },
  });
}

// A house of the town. Front faces +z. bites: spheres that shells took out of it { x, y, z, r }
export function house(kit, b, o) {
  const {
    w = 10, d = 9, floors = 2, fh = 3, rise = 4.2, color = 0xcdb98e, roof = 0x7d3f2a, timber = false, seed = 1, glass = 0.5,
    bites = [], blasts = {}, gut = 0, soot = 0, shop = null, sheets = [], shutters = 0x4b5a48, trim = 0xcfc4ab, chimney = [w * 0.22, 0.8], plinth = 0x8b8376, bare = 0, lost = 0, heaps = [],
  } = o;
  const S = o.S || skins(kit, { soot, seed, bare }), f = kit.finish, r = kit.random(seed * 11 + 3);
  const Y = 0.45, H = Y + floors * fh, wood = 0x4a3828;
  const cutAt = (x, z) => {
    let m = 1e3;
    for (const q of bites) { const k = Math.hypot(x - q.x, z - q.z); if (k < q.r) m = Math.min(m, q.y - Math.sqrt(q.r * q.r - k * k)); }
    if (gut) m = Math.min(m, H * (gut + 0.75 * kit.noise(x * 0.32 + seed * 3.1, z * 0.32 + seed * 1.7)));
    return m;
  };
  const sill = 0xa79c86;
  kit.wall(b, plinth, [0, Y / 2, 0], [w + 0.16, Y, d + 0.16], S.stone);
  const face = (len, turn, at, full, cut, key, front) => {
    const cols = Math.max(2, Math.round(len / 2.5)), list = [];
    for (let l = 0; l < floors; l++)
      for (let c = 0; c < cols; c++) {
        const x = (c + 0.5 - cols / 2) * (len / cols);
        if (front && l === 0 && (shop || c === Math.floor(cols / 2))) continue;
        list.push({ x, y: Y + l * fh + 0.85, w: 1.0, h: 1.5, whole: r() < glass, l, c });
      }
    if (!front && key !== 'back' && rise > 3) list.push({ x: 0, y: H + 0.7, w: 0.85, h: 1.15, whole: r() < glass });
    if (front) {
      if (shop) for (let c = 0; c < cols; c++) { const x = (c + 0.5 - cols / 2) * (len / cols); list.push({ x, y: Y + 0.03, w: c === cols - 1 ? 1.15 : 1.8, h: 2.3, arch: false, shop: c !== cols - 1, door: c === cols - 1 }); }
      else list.push({ x: (Math.floor(cols / 2) + 0.5 - cols / 2) * (len / cols), y: Y + 0.03, w: 1.15, h: 2.2, whole: false, door: true });
    }
    b.stamp(at, turn, () => {
      const got = wall(kit, b, { w: len, t: 0.4, full, cut, holes: list, blasts: blasts[key] || [], color, skin: S.facade, seed: seed + key.length });
      const out = 0.2, there = (x, y) => got.top(x - 0.3, x + 0.3) > y + 0.1 && !got.gone.some((g) => Math.hypot(g.x - x, g.y - y) < g.r * 1.1);
      for (const q of got.left) {
        const m = q.y + q.h / 2;
        if (q.whole) kit.window(b, [q.x, m, out + 0.01], [q.w, q.h], { panes: [2, 3], frame: trim, sill: true, curtains: r() < 0.4 });
        else {
          // An empty frame
          for (const s of [-1, 1]) b.box(q.door || q.shop ? wood : trim, [q.x + (s * q.w) / 2, m, out - 0.08], [0.09, q.h, 0.16], f.matte);
          b.box(q.door || q.shop ? wood : trim, [q.x, q.y + q.h, out - 0.08], [q.w, 0.09, 0.16], f.matte);
          if (!q.door && r() < 0.6) b.box(trim, [q.x, m + 0.2, out - 0.1], [0.05, q.h * 0.6, 0.05], f.matte, [0, 0, (r() - 0.5) * 0.4]);
          if (q.shop && r() < 0.6) for (let k = 0; k < 3; k++) b.box(0x6d5a40, [q.x, q.y + 0.5 + k * 0.62, out + 0.02], [q.w * 1.05, 0.22, 0.04], f.boards, [0, 0, (r() - 0.5) * 0.24]);
          if (q.door && r() < 0.7) b.box(0x4c4030, [q.x - q.w * 0.42, m, out + 0.35], [0.06, q.h, q.w * 0.85], f.boards, [0, 0.35, 0]);
        }
        if (!q.door && !q.shop) {
          b.box(sill, [q.x, q.y - 0.07, out + 0.05], [q.w + 0.28, 0.1, 0.2], f.stone);
          if (shutters && !timber)
            for (const s of [-1, 1]) {
              const q2 = r();
              if (q2 < 0.24) continue;
              const hang = q2 < 0.42 ? s * (0.25 + r() * 0.3) : 0;
              b.box(shutters, [q.x + s * (q.w * 0.77 + 0.02), m - Math.abs(hang) * 0.5, out + 0.05], [q.w * 0.48, q.h + 0.06, 0.05], f.boards, [0, 0, hang]);
            }
        }
      }
      // Bands and cornice
      if (!timber) {
        for (let l = 1; l < floors; l++) for (let x = -len / 2 + 0.3; x < len / 2; x += 0.6) if (there(x, Y + l * fh)) b.box(trim, [x, Y + l * fh, out + 0.03], [0.61, 0.14, 0.08], f.matte);
        for (const s of [-1, 1]) for (let y = Y + 0.2; y < H; y += 0.6) if (there(s * (len / 2 - 0.2), y + 0.3)) b.box(trim, [s * (len / 2 - 0.14), y, out + 0.01], [0.32, 0.42, 0.06], f.matte);
      } else {
        // Timber frame: rails, posts and braces
        const beam = (x1, y1, x2, y2, k = 0.17) => {
          const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 0.8));
          for (let i = 0; i < n; i++) {
            const u = (i + 0.5) / n, x = x1 + (x2 - x1) * u, y = y1 + (y2 - y1) * u;
            if (!there(x, y) || y > full(x) - 0.05) continue;
            b.box(wood, [x, y, out + 0.015], [Math.hypot(x2 - x1, y2 - y1) / n + 0.01, k, 0.07], S.wood, [0, 0, Math.atan2(y2 - y1, x2 - x1)]);
          }
        };
        for (let l = 0; l <= floors; l++) beam(-len / 2, Y + l * fh, len / 2, Y + l * fh, 0.22);
        for (let l = 0; l < floors; l++) {
          const y = Y + l * fh;
          if (!(front && l === 0)) { beam(-len / 2, y + 0.75, len / 2, y + 0.75, 0.13); beam(-len / 2, y + 2.45, len / 2, y + 2.45, 0.13); }
          for (let c = 0; c <= cols; c++) {
            const x = Math.max(-len / 2 + 0.1, Math.min(len / 2 - 0.1, (c - cols / 2) * (len / cols)));
            beam(x, y, x, y + fh);
            if (c < cols && (c + l) % 2 === 0) { beam(x + 0.05, y + 0.05, x + 0.62, y + 0.75, 0.13); beam(x + 0.05, y + fh - 0.05, x + 0.6, y + 2.45, 0.13); }
          }
        }
        if (key === 'left' || key === 'right') { for (let k = -2; k <= 2; k++) beam((k * len) / 6, H, (k * len) / 6, full((k * len) / 6)); beam(-len / 3.4, H + rise * 0.4, len / 3.4, H + rise * 0.4); }
      }
      // White sheets: we give up
      for (const [side, c, l] of sheets)
        if (side === key) {
          const x = (c + 0.5 - cols / 2) * (len / cols), y = Y + l * fh + 0.85;
          b.rod(0x8a7350, [x, y, out], [x, y + 0.45, out + 1.1], 0.03, f.matte, 5);
          b.move({ does: 'wave', at: [x, y + 0.45, out + 0.7], along: [0, -1, 0], axis: 'x', seconds: 2.6, angle: 0.2, start: r() }, () =>
            b.add(new kit.T.PlaneGeometry(0.95, 1.7, 6, 10), 0xe9e6dc, [x, y - 0.45, out + 0.62], ONE, cloth(kit), [0, PI / 2, 0]));
        }
    });
  };
  const gable = (x) => H + rise * (1 - Math.abs(x) / (d / 2));
  face(w, 0, [0, 0, d / 2 - 0.2], () => H, (x) => cutAt(x, d / 2), 'front', true);
  face(w, PI, [0, 0, -d / 2 + 0.2], () => H, (x) => cutAt(-x, -d / 2), 'back');
  face(d, -PI / 2, [-w / 2 + 0.2, 0, 0], gable, (x) => cutAt(-w / 2, x), 'left');
  face(d, PI / 2, [w / 2 - 0.2, 0, 0], gable, (x) => cutAt(w / 2, -x), 'right');
  // What is left of the floors and of an inner wall
  for (let l = 1; l <= floors; l++)
    for (let x = -w / 2 + 0.9; x < w / 2 - 0.4; x += 1)
      for (let z = -d / 2 + 0.9; z < d / 2 - 0.4; z += 1.2) {
        const y = Y + l * fh;
        if (cutAt(x, z) < y + 0.3 + r() * 0.8 || (gut && r() < 0.75)) continue;
        b.box(0x5f4c38, [x, y - 0.05, z], [1.02, 0.16, 1.22], S.wood);
      }
  if (d > 7) {
    b.stamp([0, 0, 0], PI / 2, () => wall(kit, b, { w: d - 0.8, t: 0.2, full: () => H - 0.2, cut: (x) => cutAt(0, -x) - 0.6, holes: [{ x: 1.2, y: Y + 0.05, w: 1, h: 2.1 }, { x: 1.2, y: Y + fh + 0.05, w: 1, h: 2.1 }], color: 0xb9a37c, skin: S.facade, seed: seed + 40 }));
  }
  brokenRoof(kit, b, S, { w, d, y: H, rise, color: roof, cutAt, seed, tiles: gut < 0.01 || o.tiles === true, lost });
  if (chimney) {
    const [cx, cz] = chimney, whole = cutAt(cx, cz) > H + rise;
    const top = whole ? H + rise + 1 : Math.max(2, Math.min(H + rise * 0.8, cutAt(cx, cz) + 2.6));
    b.box(0x7a4a36, [cx, top / 2, cz], [0.75, top, 0.75], S.brick);
    if (whole) b.box(0x8f8676, [cx, top + 0.06, cz], [0.95, 0.13, 0.95], f.stone);
  }
  // Gutter where the eaves are whole
  for (const s of [-1, 1]) for (let x = -w / 2; x < w / 2; x += 1) if (!gut && cutAt(x + 0.5, (s * d) / 2) > H) b.cyl(0x55534e, [x + 0.5, H - 0.42, s * (d / 2 + 0.52)], 0.07, 1.02, 'x', f.satin, 7);
  bites.forEach((q, i) => {
    const out = 0.35, x = q.x * (1 + out * 0.3), z = q.z * (1 + out * 0.3), k = Math.min(q.r, 5);
    rubble(kit, b, S, Math.max(-w / 2 + 0.7, Math.min(w / 2 - 0.7, x)), Math.max(-d / 2 + 0.6, Math.min(d / 2 - 0.4, z)), k * 0.46, k * 0.42, 0.6 + k * 0.26, seed + i, 0, 70);
  });
  heaps.forEach(([x, z, rx, rz, h], i) => rubble(kit, b, S, x, z, rx, rz, h, seed + 20 + i, 0, 46));
  if (gut) rubble(kit, b, S, 0, 0, w * 0.42, d * 0.4, 1.5, seed + 9, Y * 0.6, 90);
  return { S, Y, H, cutAt };
}
const cloths = new WeakMap();
export function cloth(kit) {
  if (!cloths.has(kit)) cloths.set(kit, kit.material({ roughness: 0.95, side: kit.T.DoubleSide }));
  return cloths.get(kit);
}
