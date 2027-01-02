// Damaged buildings: walls with shell holes, roofs with bare rafters, rubble, fire
import { doorway, sash, storefront, sheet } from './joinery.js';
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
  const r = kit.random(seed*13+5);
  // A low, irregular mound with a flat base. Follow that profile with
  // shattered courses, whole bricks at the edges and projecting timbers.
  const shape = (a) => 0.948 + 0.038*Math.cos(5*a+seed) + 0.053*Math.sin(3*a);
  const height = (k) => h*Math.max(0, 0.84 - 0.22*k - 0.62*k*k);
  kit.sections(b, 0x6a5a4a, [1.01, 0.84, 0.55, 0.275, 0].map((k) =>
    [y + height(k) - 0.04, rx*k, rz*k, x, z]), 16, S.heap, (p, a) => {
    p.x = x + (p.x-x)*shape(a);
    p.z = z + (p.z-z)*shape(a);
  });
  const colors = [0x663223, 0x7d4834, 0x9c8066, 0x756858, 0x4b3b32, 0x8e5840];
  for (let i = 0; i < count; i++) {
    const a = r()*PI*2, k = Math.sqrt(r())*1.14, u = Math.sin(a)*k*shape(a), v = Math.cos(a)*k*shape(a);
    const s = 0.153 + 0.34*r()**2, turn = r()*PI;
    const at = [x+u*rx, y+height(k)+s*0.058, z+v*rz];
    const c = colors[Math.floor(r()*colors.length)];
    if (i%7 === 0) {
      b.box(c, at, [s*1.94, s*0.739, s], S.brick, [r()*0.726, turn, r()*0.809]);
    } else {
      b.box(c, at, [s, s*0.474, s*0.626], kit.finish.stone, [r()*1.103, turn, r()*0.814]);
    }
  }
  for (let i = 0; i < count/11; i++) {
    const a = r()*PI*2, k = r()*0.559, len = Math.min(1.307+r()*2.255, 0.969*Math.max(rx,rz));
    b.box(i%2 ? 0x463526 : 0x715137, [x+Math.sin(a)*k*rx, y+height(k)+0.01, z+Math.cos(a)*k*rz],
      [len, 0.117, 0.162], S.wood, [0, r()*6, (r()-0.5)*1.094]);
  }
}

// Emit each unbroken span only once. Keep the edges of shell holes
// independent, including isolated loose tiles and splintered battens.
function runs(n, kept, draw) {
  let first = -1;
  for (let i = 0; i <= n; i++) {
    if (i < n && kept(i)) {
      if (first < 0) first = i;
    } else if (first >= 0) {
      draw((first + i) / 2, i - first);
      first = -1;
    }
  }
}

// Map every surviving strip to the same courses of pantiles as the
// original Falkenried. The mortar lines meet across the broken strips.
function tiled(kit, b, color, at, w, depth, turn, u, v, s) {
  const g = new kit.T.BoxGeometry(w, 0.114, depth);
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, (u + p.getX(i)) / (24*0.266), 1 - (v + s*p.getZ(i) + p.getY(i)) / (16*0.34));
  }
  b.add(g, color, at, ONE, kit.finish.tiles, turn);
}

// Gable roof along x. Each slope can be intact, torn or burnt away.
export function brokenRoof(kit, b, S, { w, d, y, rise, over = 0.5, side = 0.3, color, wood = 0x4d3d2e, cutAt, seed = 1, tiles = true, z0 = 0, x0 = 0, lost = 0 }) {
  const r = kit.random(seed * 5 + 2), ang = Math.atan2(rise, d / 2), cs = Math.cos(ang), sn = Math.sin(ang);
  const L = (d / 2 + over) / cs, width = w + side*2, crest = y + rise;
  const cols = Math.round(width / 0.85), rows = Math.round(L / 0.85), cw = width / cols, rh = L / rows;
  for (const s of [-1, 1]) {
    const at = (x, v, lift = 0) => [x0 + x, crest - v*sn + lift, z0 + s*v*cs];
    const slope = [s*ang, 0, 0];
    const grid = Array.from({ length: rows }, () => []);
    if (tiles) {
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const x = (i+0.5)*cw - width/2, v = (j+0.5)*rh, h = crest - v*sn;
        const c = cutAt(x, s*v*cs);
        if (c < h + (r()-0.5)*1.6 || r() < lost) continue;
        const loose = c < h + 2.2 || r() < 0.03 ? (r()-0.5)*0.28 : 0;
        grid[j][i] = loose;
        if (loose) tiled(kit, b, color, at(x, v, 0.165 + Math.abs(loose)*0.2),
          cw, rh, [s*ang + loose, loose*0.6, 0], x, v, s);
      }
      for (let j = 0; j < rows; j++) {
        const v = (j+0.5)*rh;
        runs(cols, (i) => grid[j][i] === 0, (mid, n) => {
          const x = mid*cw - width/2;
          tiled(kit, b, color, at(x, v, 0.165), cw*n, rh, slope, x, v, s);
        });
      }
      for (const k of [-1, 1]) {
        const x = k*(width/2-0.041);
        runs(rows, (j) => grid[j][k < 0 ? 0 : cols-1] !== undefined, (mid, n) => {
          b.box(wood, at(x, mid*rh, 0.038), [0.127, 0.237, n*rh], S.wood, slope);
          b.box(0x966d49, at(x + 0.067*k, mid*rh, 0.105), [0.034, 0.064, n*rh], S.wood, slope);
        });
      }
      runs(cols, (i) => grid[rows-1][i] !== undefined, (mid, n) => {
        const x = mid*cw - width/2;
        b.box(wood, at(x, L-0.042, 0.012), [cw*n, 0.223, 0.129], S.wood);
        b.cyl(0x494941, at(x, L+0.094, -0.024), 0.087, cw*n, 'x', kit.finish.satin, 8);
      });
    }
    const rafters = Math.round(w / 1.05);
    for (let i = 0; i <= rafters; i++) {
      const x = -w/2 + 0.1 + (w-0.2)*i/rafters;
      let from = 0, to = L;
      for (let v = 0; v < L; v += 0.4) {
        if (cutAt(x, s*v*cs) < crest-v*sn-1.5-r()*1.6) { to = v; break; }
      }
      if (to < 0.8) {
        if (cutAt(x, s*d/2) < y) continue;
        from = L*0.55;
        to = L;
      }
      // A broken rafter needs a wall or surviving roof at one end.
      if (to < L-0.4 && cutAt(x, 0) < crest-0.4) continue;
      b.box(wood, at(x, (from+to)/2), [0.143, 0.183, to-from], S.wood, slope);
      if (tiles && to >= L) b.box(0x8e6949, at(x, L-0.319, -0.101), [0.164, 0.107, 0.466], S.wood, slope);
    }
    const count = Math.ceil(w/1.6), step = w/count;
    for (let v = 0.5; v < L; v += 0.75) {
      runs(count, (i) => {
        const x = (i+0.5)*step - w/2;
        return cutAt(x, s*v*cs) >= crest-v*sn-1.2 && (tiles || r() > 0.45);
      }, (mid, n) => {
        b.box(wood, at(mid*step-w/2, v, 0.091), [step*n, 0.041, 0.081], S.wood, slope);
      });
    }
  }
  const ridge = Math.ceil(width/0.55), step = width/ridge;
  if (tiles) for (let i = 0; i < ridge; i++) {
    const x = (i+0.5)*step - width/2;
    if (cutAt(x, 0) > crest) b.cyl(color, [x+x0, crest+0.214, z0], 0.156, step, 'x', S.tiles, 7, 0.127);
  }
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
    const cols = front && o.entrance ? o.entrance : Math.max(2, Math.round(len / 2.5)), list = [];
    for (let l = 0; l < floors; l++)
      for (let c = 0; c < cols; c++) {
        const x = (c + 0.5 - cols / 2) * (len / cols);
        if (front && l === 0 && (shop || c === Math.floor(cols / 2))) continue;
        list.push({ x, y: Y + l * fh + 0.85, w: 1.0, h: 1.5, whole: r() < glass, l, c });
      }
    if (!front && key !== 'back' && rise > 3) list.push({ x: 0, y: H + 0.7, w: 0.85, h: 1.15, whole: r() < glass });
    if (front) {
      if (shop) for (let c = 0; c < cols; c++) { const x = (c + 0.5 - cols / 2) * (len / cols); list.push({ x, y: Y + 0.03, w: c === cols - 1 ? 1.15 : 1.8, h: 2.3, arch: false, shop: c !== cols - 1, door: c === cols - 1 }); }
      else list.push({ x: (Math.floor(cols / 2) + 0.5 - cols / 2) * (len / cols), y: o.threshold ?? Y + 0.03, w: 1.15, h: 2.2, whole: false, door: true });
    }
    b.stamp(at, turn, () => {
      const got = wall(kit, b, { w: len, t: 0.4, full, cut, holes: list, blasts: blasts[key] || [], color, skin: S.facade, seed: seed + key.length });
      const out = 0.2, there = (x, y) => got.top(x - 0.3, x + 0.3) > y + 0.1 && !got.gone.some((g) => Math.hypot(g.x - x, g.y - y) < g.r * 1.1);
      const fittings = kit.random(seed*31 + key.length);
      for (const q of got.left) {
        if (q.door) doorway(kit, b, q, trim, out, !!gut);
        else if (!q.shop) sash(kit, b, q, trim, timber ? null : shutters, out, fittings, !!gut);
      }
      if (front && shop) storefront(kit, b, got.left.filter((q) => q.shop), out, fittings);
      // Bands and cornice
      if (!timber) {
        const count = Math.ceil(len / 0.6), spacing = len / count;
        for (let l = 1; l <= floors; l++) {
          const y = Y + l*fh - (l === floors ? 0.19 : 0);
          runs(count, (i) => there((i+0.5)*spacing-len/2, y), (mid, n) => {
            const x = mid*spacing-len/2;
            b.box(trim, [x, y, out+0.041], [n*spacing, 0.146, 0.096], f.matte);
            b.box(sill, [x, y+0.086, out+0.063], [n*spacing, 0.054, 0.146], f.stone);
          });
        }
        for (const s of [-1, 1]) for (let y = Y + 0.2; y < H; y += 0.6) if (there(s * (len / 2 - 0.2), y + 0.3)) b.box(trim, [s * (len / 2 - 0.14), y, out + 0.01], [0.32, 0.42, 0.06], f.matte);
      } else {
        // Timber frame: rails, posts and braces
        const beam = (x1, y1, x2, y2, k = 0.17) => {
          const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 0.8));
          const dx = x2-x1, dy = y2-y1;
          runs(n, (i) => {
            const u = (i+0.5)/n, x = x1 + u*dx, y = y1 + u*dy;
            return there(x, y) && y <= full(x)-0.05;
          }, (mid, span) => {
            const x = x1 + dx*mid/n, y = y1 + dy*mid/n;
            b.box(wood, [x, y, out+0.033], [Math.hypot(dx, dy)*span/n, k, 0.105], S.wood, [0, 0, Math.atan2(dy, dx)]);
          });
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
        if (key === 'left' || key === 'right') {
          for (let k = -2; k <= 2; k++) {
            const x = k*len/6;
            // Keep the frame clear of the attic window.
            beam(x, H + (k === 0 ? 2 : 0), x, full(x));
          }
          beam(-len/3.4, H+rise*0.4, len/3.4, H+rise*0.4);
          beam(-len/2, H, len/2, H, 0.256);
          for (const s of [-1, 1]) {
            beam(s*len*0.336, H, s*len/6, H+rise*0.365);
            beam(s*len/6, H+rise*0.4, 0, H+rise*0.759);
          }
        }
        // Exposed joist ends and carved corbels below the upper storey.
        for (let i = 0; i <= 2*cols; i++) {
          const x = (len-0.417)*(i/(2*cols)-0.5), y = Y+fh;
          if (!there(x, y)) continue;
          b.box(0x543b28, [x, y-0.09, out+0.114], [0.157, 0.164, 0.246], S.wood);
          b.box(0x896144, [x, y-0.11, out+0.239], [0.129, 0.104, 0.017], f.boards);
          if (!(i%2)) b.box(wood, [x, y-0.252, out+0.074], [0.119, 0.294, 0.117], S.wood, [0.57,0,0]);
        }
      }
      // White sheets: we give up
      for (const [side, c, l] of sheets)
        if (side === key) {
          const x = (c + 0.5 - cols / 2) * (len / cols), y = Y + l * fh + 0.85;
          if (got.left.some((q) => q.c === c && q.l === l)) sheet(kit, b, x, y, out, cloth(kit), r());
        }
    });
  };
  const gable = (x) => H + rise * (1 - Math.abs(x) / (d / 2));
  face(w, 0, [0, 0, d / 2 - 0.2], () => H, (x) => cutAt(x, d / 2), 'front', true);
  face(w, PI, [0, 0, -d / 2 + 0.2], () => H, (x) => cutAt(-x, -d / 2), 'back');
  face(d, -PI / 2, [-w / 2 + 0.2, 0, 0], gable, (x) => cutAt(-w / 2, x), 'left');
  face(d, PI / 2, [w / 2 - 0.2, 0, 0], gable, (x) => cutAt(w / 2, -x), 'right');
  // What is left of the floors and of an inner wall
  const boards = Math.ceil((d - 1.3) / 1.2);
  for (let l = 1; l <= floors; l++) {
    const y = Y+l*fh;
    for (let x = -w/2+0.9; x < w/2-0.4; x += 1) {
      runs(boards, (i) => {
        const z = -d/2 + 0.9 + i*1.2;
        return cutAt(x,z) >= y + 0.3 + r()*0.8 && (!gut || r() >= 0.75);
      }, (mid, n) => {
        const begin = -d/2 + 0.3 + (mid-n/2)*1.2;
        const end = begin + n*1.2;
        // A charred remnant needs a side wall or the centre partition.
        if (gut && Math.abs(x) > 0.62 && Math.abs(x) < w/2-1.11 && begin > 0.5-d/2 && end < d/2-0.5) return;
        const split = end < d/2-0.4;
        const length = n*1.2 - (split ? 0.036 + kit.noise(x, y)*0.314 : 0);
        const z = begin + length/2;
        b.box(0x644d38, [x, y-0.05, z], [1, 0.161, length], S.wood);
        if (split) {
          b.box(wood, [x+0.349, y-0.182, z+0.109], [0.147, 0.168, length+0.263], S.wood);
          b.box(0x957047, [x+0.349, y-0.179, begin+length+0.244], [0.135, 0.136, 0.022], f.boards);
          b.box(0x896843, [x-0.113, y-0.002, begin+length+0.053], [0.454, 0.076, 0.181], f.boards, [0.282,0.118,0]);
        }
      });
    }
  }
  if (d > 7) {
    b.stamp([0, 0, 0], PI / 2, () => wall(kit, b, { w: d - 0.8, t: 0.2, full: () => H - 0.2, cut: (x) => cutAt(0, -x) - 0.6, holes: [{ x: 1.2, y: Y + 0.05, w: 1, h: 2.1 }, { x: 1.2, y: Y + fh + 0.05, w: 1, h: 2.1 }], color: 0xb9a37c, skin: S.facade, seed: seed + 40 }));
  }
  brokenRoof(kit, b, S, { w, d, y: H, rise, color: roof, cutAt, seed, tiles: gut < 0.01 || o.tiles === true, lost });
  if (chimney) {
    const [cx, cz] = chimney, whole = cutAt(cx, cz) > H + rise;
    const top = whole ? H + rise + 1 : Math.max(2, Math.min(H + rise * 0.8, cutAt(cx, cz) + 2.6));
    b.box(0x7a4a36, [cx, top / 2, cz], [0.75, top, 0.75], S.brick);
    if (whole) {
      b.box(0x8f8676, [cx, top+0.06, cz], [0.979, 0.134, 0.979], f.stone);
      b.box(0x733829, [cx, top-0.114, cz], [0.868, 0.154, 0.868], S.brick);
      for (const z of [-0.189, 0.189]) {
        kit.turned(b, 0x7d4631, [cx, top, cz+z], [[0.106, 0.164], [0.448, 0.122], [0.461, 0.164],
          [0.537, 0.164], [0.539, 0.095], [0.306, 0.085]], 'y', f.matte, 9);
        b.cyl(0x24211f, [cx, top+0.331, cz+z], 0.091, 0.024, 'y', f.matte, 9);
      }
    } else {
      for (const [j, dx] of [-0.284, -0.077, 0.196].entries())
        b.box(0x693928, [cx+dx, top+0.058, cz+0.216], [0.193, 0.228, 0.312], S.brick, [0.062*j, 0, -0.21*j]);
    }
  }
  // The downpipes meet the gutters under the overhanging tiles.
  if (!gut) for (const s of [-1, 1]) {
    const x = -s*(w/2-0.509), z = s*(d/2+0.16), eave = H-rise/d;
    if (cutAt(x, z) < H+0.3) continue;
    const c = 0x47473e;
    b.rod(c, [x, 0.247, z], [x, eave-0.348, z], 0.066, f.satin, 7);
    b.rod(c, [x, eave-0.37, z], [x, eave-0.074, z+0.392*s], 0.073, f.satin, 7);
    b.cyl(c, [x, eave-0.123, z+0.392*s], 0.083, 0.27, 'y', f.satin, 7, 0.127);
    for (let l = 0; l < floors; l++) b.cyl(0x867859, [x, 0.857+l*fh, z], 0.081, 0.104, 'y', f.satin, 8);
    b.rod(c, [x, 0.271, z], [x, 0.143, z+0.162*s], 0.072, f.satin, 7);
  }
  bites.forEach((q, i) => {
    const out = 0.35, x = q.x * (1 + out * 0.3), z = q.z * (1 + out * 0.3), k = Math.min(q.r, 5);
    rubble(kit, b, S, Math.max(-w / 2 + 0.7, Math.min(w / 2 - 0.7, x)), Math.max(-d / 2 + 0.6, Math.min(d / 2 - 0.4, z)), k * 0.389, k * 0.42, 0.6 + k * 0.26, seed + i, 0, 70);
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
