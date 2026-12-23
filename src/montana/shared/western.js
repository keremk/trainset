// Frontier carpentry: weathered finishes, false fronts, boardwalks, porches and the things that stand on them.
export const FLOOR = 0.42; // boardwalk above the street

export function wood(kit) {
  const side = 'float a = abs(kUp.x) > .5 ? kPos.z : kPos.x;';
  const worn = `float w = kFbm(vec2(a * .8, kPos.y * 1.7));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .165, .13), .5 * smoothstep(.46, .78, w));
    diffuseColor.rgb *= 1. - .35 * smoothstep(1.1, .2, kPos.y) * kNoise(vec2(a * 2., kPos.y * 3.));`;
  // Horizontal clapboard with peeling paint
  const siding = kit.material({
    roughness: 0.88,
    dress: {
      color: `${side} float r = kPos.y * 5.6, row = floor(r), f = fract(r);
        diffuseColor.rgb *= .9 + .16 * kHash(vec2(row, floor(a * .28 + kHash(vec2(row, 3.)) * 5.)));
        ${worn}
        if (kSeen(.05) > 0.) diffuseColor.rgb *= 1. - .16 * kNoise(vec2(a * 5., kPos.y * 60.)) * kSeen(.05);
        diffuseColor.rgb *= 1. - .42 * smoothstep(.8, .93, f) * smoothstep(1., .96, f) * kSeen(.1);`,
      normal: 'normal = kBump(normal, (1. - fract(kPos.y * 5.6)) * smoothstep(0., .14, fract(kPos.y * 5.6)) * .012 * kSeen(.2), 1.);',
    },
  });
  // Upright boards, bare and grey
  const planks = kit.material({
    roughness: 0.93,
    dress: {
      color: `${side} float r = a * 4.2, row = floor(r), f = fract(r);
        diffuseColor.rgb *= .72 + .46 * kHash(vec2(row, 7.));
        ${worn}
        if (kSeen(.05) > 0.) diffuseColor.rgb *= 1. - .22 * kNoise(vec2(a * 70., kPos.y * 4.)) * kSeen(.05);
        diffuseColor.rgb *= 1. - .6 * (smoothstep(.06, .0, f) + smoothstep(.95, 1., f)) * kSeen(.1);`,
      normal: 'normal = kBump(normal, smoothstep(0., .1, fract((abs(kUp.x) > .5 ? kPos.z : kPos.x) * 4.2)) * .02 * kSeen(.1), 1.);',
    },
  });
  // Split cedar shingles
  const shingle = kit.material({
    roughness: 0.94,
    dress: {
      color: `float a = abs(kUp.x) > abs(kUp.z) ? kPos.z : kPos.x; float r = kPos.y / max(.12, length(kUp.xz)) * 4.6, row = floor(r), one = kHash(vec2(floor(a * 5. + row * .47), row));
        diffuseColor.rgb *= .58 + .62 * one;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .15, .07), .4 * smoothstep(.55, .8, kFbm(kPos.xz * .7)));
        diffuseColor.rgb *= 1. - .45 * smoothstep(.2, .0, fract(r)) * kSeen(.1);`,
      normal: 'normal = kBump(normal, fract(kPos.y / max(.12, length(kUp.xz)) * 4.6) * .014 * kSeen(.2), 1.);',
    },
  });
  // Floor boards that run away from the street
  const deck = kit.material({
    roughness: 0.92,
    dress: {
      color: `float r = kPos.x * 4.6, row = floor(r), f = fract(r);
        diffuseColor.rgb *= .68 + .5 * kHash(vec2(row, 2.));
        diffuseColor.rgb *= 1. - .25 * kNoise(vec2(kPos.x * 30., kPos.z * 2.)) * kSeen(.05);
        diffuseColor.rgb *= 1. - .65 * smoothstep(.9, 1., f) * kSeen(.08);`,
      normal: 'normal = kBump(normal, smoothstep(1., .9, fract(kPos.x * 4.6)) * .02 * kSeen(.08), 1.);',
    },
  });
  const tin = kit.material({
    roughness: 0.62, metalness: 0.35,
    dress: {
      color: `float a = abs(kUp.x) > abs(kUp.z) ? kPos.z : kPos.x; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .09, .035), .75 * smoothstep(.45, .75, kFbm(vec2(a * .9, kPos.y * 1.3 + kPos.z * .3))));
        diffuseColor.rgb *= .82 + .3 * abs(sin(a * 20.)) * kSeen(.12);`,
      normal: 'normal = kBump(normal, sin((abs(kUp.x) > abs(kUp.z) ? kPos.z : kPos.x) * 40.) * .012 * kSeen(.12), 1.);',
    },
  });
  return { siding, planks, shingle, deck, tin };
}

export function railing(b, kit, from, to, y, { color = 0xe6dcc4, height = 0.95, gap = 0.2, fancy = false } = {}) {
  const f = kit.finish.satin, long = Math.hypot(to[0] - from[0], to[1] - from[1]), turn = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
  const at = (t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t], [mx, mz] = at(0.5);
  b.box(color, [mx, y + height, mz], [long, 0.07, 0.11], f, [0, turn, 0]);
  b.box(color, [mx, y + 0.14, mz], [long, 0.06, 0.07], f, [0, turn, 0]);
  const n = Math.max(1, Math.round(long / gap));
  for (let i = 0; i <= n; i++) {
    const [x, z] = at(i / n);
    b.box(color, [x, y + 0.14 + (height - 0.14) / 2, z], [0.045, height - 0.14, 0.045], f, [0, turn, 0]);
    if (fancy && i < n) {
      const [u, v] = at((i + 0.5) / n);
      b.box(color, [u, y + height * 0.55, v], [0.075, 0.075, 0.03], f, [0, turn, 0.785]);
    }
  }
}

export function porchPost(b, kit, x, z, low, high, color = 0xe6dcc4, brackets = true) {
  const f = kit.finish.satin, h = high - low;
  b.box(color, [x, low + h / 2, z], [0.13, h, 0.13], f);
  b.box(color, [x, low + 0.35, z], [0.19, 0.7, 0.19], f);
  b.box(color, [x, high - 0.09, z], [0.24, 0.14, 0.24], f);
  if (brackets)
    for (const s of [-1, 1]) {
      b.rod(color, [x + s * 0.06, high - 0.62, z], [x + s * 0.5, high - 0.12, z], 0.035, f, 5);
      b.box(color, [x + s * 0.2, high - 0.24, z], [0.16, 0.16, 0.045], f, [0, 0, 0.785]);
    }
}

export function boardwalk(b, kit, m, w, front, depth, { color = 0x86705a, steps = [0], y = FLOOR } = {}) {
  b.box(0x4a3b2d, [0, (y - 0.08) / 2, front + depth / 2 - 0.05], [w - 0.1, y - 0.08, depth - 0.16], kit.finish.matte);
  b.box(color, [0, y - 0.045, front + depth / 2], [w, 0.09, depth], m.deck);
  for (const x of steps) for (const k of [0, 1]) b.box(color, [x, (y - 0.12) * (1 - k * 0.5) * 0.5, front + depth + 0.16 + k * 0.3], [1.9, (y - 0.12) * (1 - k * 0.5), 0.32], m.deck);
}

// One lamp glass for each file, so that lanterns are drawn together
const glasses = new WeakMap();
const lampGlass = (kit) => {
  if (!glasses.has(kit)) glasses.set(kit, kit.glow(0xffb765, 3.2, 0.25));
  return glasses.get(kit);
};

// Barrels, crates, sacks, benches and lamps
export const thing = {
  barrel(b, kit, x, y, z, s = 1, color = 0x7a5835) {
    b.cyl(color, [x, y + 0.23 * s, z], 0.25 * s, 0.46 * s, 'y', kit.finish.boards, 14, 0.31 * s);
    b.cyl(color, [x, y + 0.69 * s, z], 0.31 * s, 0.46 * s, 'y', kit.finish.boards, 14, 0.25 * s);
    for (const h of [0.1, 0.36, 0.56, 0.82]) b.cyl(0x3a342e, [x, y + h * s, z], (h > 0.3 && h < 0.6 ? 0.313 : 0.279) * s, 0.045 * s, 'y', kit.finish.satin, 14);
  },
  crate(b, kit, x, y, z, w = 0.7, h = 0.5, d = 0.5, turn = 0, color = 0x9a7a4e) {
    b.box(color, [x, y + h / 2, z], [w, h, d], kit.finish.boards, [0, turn, 0]);
    b.box(0x7c5f3a, [x, y + h - 0.03, z], [w + 0.03, 0.05, d + 0.03], kit.finish.matte, [0, turn, 0]);
    b.box(0x7c5f3a, [x, y + 0.04, z], [w + 0.03, 0.05, d + 0.03], kit.finish.matte, [0, turn, 0]);
  },
  sack(b, kit, x, y, z, turn = 0, color = 0xb9a379) {
    b.ball(color, [x, y + 0.13, z], [0.34, 0.14, 0.21], kit.finish.matte, [0, turn, 0]);
  },
  bench(b, kit, x, y, z, w = 1.7, turn = 0, color = 0x6d5238) {
    b.stamp([x, y, z], [0, turn, 0], 1, () => {
      b.box(color, [0, 0.45, 0], [w, 0.06, 0.42], kit.finish.boards);
      b.box(color, [0, 0.78, -0.2], [w, 0.3, 0.05], kit.finish.boards, [-0.12, 0, 0]);
      for (const s of [-1, 1]) {
        b.box(color, [s * (w / 2 - 0.12), 0.22, 0], [0.07, 0.44, 0.38], kit.finish.matte);
        b.box(color, [s * (w / 2 - 0.12), 0.7, -0.19], [0.07, 0.5, 0.05], kit.finish.matte, [-0.12, 0, 0]);
      }
    });
  },
  rocker(b, kit, x, y, z, turn = 0, color = 0x5a3b24) {
    b.stamp([x, y, z], [0, turn, 0], 1, () => {
      const f = kit.finish.satin;
      b.box(color, [0, 0.42, 0], [0.5, 0.05, 0.46], f);
      for (const s of [-1, 1]) {
        b.pipe(color, [[s * 0.22, 0.1, -0.42], [s * 0.22, 0.02, 0], [s * 0.22, 0.08, 0.38]], 0.025, f);
        b.rod(color, [s * 0.22, 0.04, 0.2], [s * 0.22, 0.66, 0.2], 0.022, f, 5);
        b.rod(color, [s * 0.22, 0.04, -0.2], [s * 0.22, 1.12, -0.32], 0.022, f, 5);
        b.box(color, [s * 0.24, 0.66, 0], [0.07, 0.03, 0.5], f);
      }
      for (const h of [0.6, 0.78, 0.96, 1.08]) b.box(color, [0, h, -0.2 - (h - 0.4) * 0.16], [0.44, 0.08, 0.02], f);
    });
  },
  lantern(b, kit, x, y, z) {
    b.cyl(0x26221e, [x, y - 0.17, z], 0.075, 0.05, 'y', kit.finish.blackIron, 8);
    b.cyl(0xffffff, [x, y - 0.06, z], 0.06, 0.18, 'y', lampGlass(kit), 8, 0.05);
    b.cyl(0x26221e, [x, y + 0.06, z], 0.08, 0.06, 'y', kit.finish.blackIron, 8, 0.03);
    b.rod(0x26221e, [x, y + 0.08, z], [x, y + 0.26, z], 0.008, kit.finish.blackIron, 4);
  },
  trough(b, kit, x, z, long = 2.2, turn = 0) {
    b.stamp([x, 0, z], [0, turn, 0], 1, () => {
      const c = 0x6f5a42, f = kit.finish.boards;
      for (const s of [-1, 1]) {
        b.box(c, [0, 0.32, s * 0.3], [long, 0.44, 0.06], f, [s * 0.16, 0, 0]);
        b.box(c, [s * (long / 2 - 0.05), 0.32, 0], [0.07, 0.44, 0.56], f);
        b.box(c, [s * (long / 2 - 0.35), 0.06, 0], [0.1, 0.12, 0.7], f);
      }
      b.box(0x48646a, [0, 0.42, 0], [long - 0.14, 0.02, 0.52], kit.finish.enamel);
    });
  },
  hitch(b, kit, x, z, long = 3, turn = 0) {
    b.stamp([x, 0, z], [0, turn, 0], 1, () => {
      const c = 0x7b6347;
      b.rod(c, [-long / 2, 1.02, 0], [long / 2, 1.0, 0], 0.055, kit.finish.boards, 7);
      for (const s of [-1, 1]) b.rod(c, [s * (long / 2 - 0.2), -0.2, 0], [s * (long / 2 - 0.2), 1.08, 0], 0.07, kit.finish.boards, 7);
    });
  },
  wheel(b, kit, at, r, axis = 'x', color = 0x6d3b22, spokes = 12, rim = 0.05) {
    const [x, y, z] = at, f = kit.finish.matte;
    b.ring(color, at, r - rim / 2, rim, axis, f);
    b.ring(0x3a352f, at, r + 0.005, 0.028, axis, kit.finish.satin);
    b.cyl(color, at, r * 0.15, 0.2, axis, f, 10);
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2, u = Math.cos(a) * (r - rim), v = Math.sin(a) * (r - rim);
      b.rod(color, at, axis === 'x' ? [x, y + v, z + u] : [x + u, y + v, z], 0.022, f, 5);
    }
  },
  stovepipe(b, kit, x, y, z, h = 1.6) {
    b.cyl(0x39332e, [x, y + h / 2, z], 0.1, h, 'y', kit.finish.blackIron, 9);
    b.cyl(0x39332e, [x, y + h + 0.06, z], 0.2, 0.12, 'y', kit.finish.blackIron, 9, 0.04);
  },
};

// Red, white and blue bunting: half a rosette that hangs from a rail
export function bunting(b, kit, x, y, z, r) {
  const T = kit.T;
  for (const [k, c] of [[1, 0x9a3029], [0.7, 0xe6dfcc], [0.42, 0x2f4668]]) b.add(new T.CylinderGeometry(r * k, r * k, 0.02, 14, 1, false, Math.PI / 2, Math.PI), c, [x, y, z + (1 - k) * 0.03], [1, 1, 1], kit.finish.matte, [-Math.PI / 2, 0, 0]);
}

// A shop or hotel: plain shed body, proud false front, porch over the boardwalk.
export function falseFront(kit, b, o) {
  const m = o.wood || wood(kit), { matte, satin, stone } = kit.finish;
  const {
    w = 9, d = 11, h = 3.9, top = 6.2, color = 0x9b8a6c, sides = color, trim = 0xe6dcc4, crown = 'flat', sign = '', ink = '#2a1a10', back = '#d8c69c', roof = 0x6a5847,
    walk = 2.5, porch = 'shed', shop = true, storeys = 1, upper = 3, doorColor = 0x5b3420, glazed = true, blind = 0, side = true, signY, signW, seed = 1, tinRoof = false, chimney = true,
    curtains = false,
  } = o;
  const F = FLOOR, front = d / 2, r = kit.random(seed), fz = front + 0.22;
  b.box(0x776d60, [0, F / 2, 0], [w - 0.06, F, d - 0.06], stone);
  b.box(sides, [0, F + h / 2, 0], [w, h, d], m.siding);
  kit.gableRoof(b, { at: [0, F + h, -0.1], width: d - 0.3, depth: w, rise: Math.min(1.7, w * 0.17), over: 0.38, gableOver: 0.32, turn: Math.PI / 2, color: roof, skin: tinRoof ? m.tin : m.shingle, gable: sides, gableSkin: m.siding });
  for (const s of [-1, 1]) b.box(trim, [s * (w / 2), F + h / 2, -d / 2], [0.18, h, 0.18], satin);
  // The front stands higher than the roof behind it
  b.box(color, [0, F + top / 2, front + 0.1], [w + 0.3, top, 0.22], m.siding);
  for (const s of [-1, 1]) b.box(trim, [s * (w / 2 + 0.08), F + top / 2, front + 0.13], [0.24, top, 0.26], satin);
  const Y = F + top;
  const cornice = (y, wide, at = 0) => {
    b.box(trim, [at, y - 0.28, fz + 0.03], [wide, 0.1, 0.12], satin);
    b.box(trim, [at, y + 0.02, fz - 0.02], [wide + 0.3, 0.16, 0.42], satin);
    b.box(trim, [at, y - 0.09, fz], [wide + 0.12, 0.08, 0.3], satin);
    const n = Math.round(wide / 0.75);
    for (let i = 0; i <= n; i++) b.box(trim, [at + (i / n - 0.5) * (wide - 0.25), y - 0.18, fz + 0.04], [0.1, 0.2, 0.2], satin);
  };
  if (crown === 'step') {
    b.box(color, [0, Y + 0.55, front + 0.1], [w * 0.56, 1.1, 0.22], m.siding);
    for (const s of [-1, 1]) {
      const long = w * 0.22 + 0.15;
      b.box(trim, [s * (w / 2 + 0.15 - long / 2), Y + 0.03, fz - 0.06], [long + 0.14, 0.14, 0.38], satin);
      b.box(trim, [s * w * 0.28, Y + 0.55, front + 0.13], [0.16, 1.1, 0.26], satin);
    }
    cornice(Y + 1.1, w * 0.56);
  } else if (crown === 'arch') {
    const T = kit.T, R = w * 0.27;
    b.add(new T.CylinderGeometry(R, R, 0.22, 30, 1, false, Math.PI / 2, Math.PI), color, [0, Y, front + 0.1], [1, 1, 0.5], m.siding, [Math.PI / 2, 0, 0]);
    b.add(new T.TorusGeometry(R, 0.1, 8, 32, Math.PI), trim, [0, Y, front + 0.16], [1, 0.5, 1], satin);
    cornice(Y, w + 0.3);
    b.cyl(trim, [0, Y + R * 0.5 + 0.12, fz], 0.1, 0.5, 'y', satin, 8, 0.02);
  } else if (crown === 'peak') {
    const T = kit.T, shape = new T.Shape([new T.Vector2(-w * 0.36, 0), new T.Vector2(w * 0.36, 0), new T.Vector2(0, w * 0.17)]);
    b.add(new T.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false }), color, [0, Y + 0.05, front], [1, 1, 1], m.siding);
    for (const s of [-1, 1]) b.rod(trim, [s * w * 0.38, Y + 0.08, fz], [0, Y + 0.08 + w * 0.175, fz], 0.1, satin, 4);
    cornice(Y, w + 0.3);
    b.cyl(trim, [0, Y + w * 0.075, fz + 0.02], 0.26, 0.06, 'z', satin, 18);
  } else cornice(Y, w + 0.3);
  // Ground floor
  const shopH = 2.05, dz = fz;
  if (shop) {
    const ww = (w - 2.5) / 2 - 0.35;
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 0.3 - ww / 2);
      b.box(trim, [x, F + 0.32, dz + 0.03], [ww + 0.1, 0.62, 0.08], satin);
      b.box(color, [x, F + 0.32, dz + 0.075], [ww - 0.3, 0.38, 0.02], satin);
      kit.window(b, [x, F + 0.68 + shopH / 2, dz], [ww, shopH], { panes: [Math.max(2, Math.round(ww / 0.8)), 2], frame: trim, sill: true, curtains });
    }
  }
  if (o.door !== false) kit.door(b, [0, F, dz], [shop ? 1.5 : 1.25, 2.35], { double: shop, color: doorColor, glazed });
  b.box(trim, [0, F + 2.62, dz + 0.05], [1.9, 0.14, 0.18], satin);
  b.box(0x6d5638, [0, F + 0.02, dz + 0.55], [1.3, 0.025, 0.75], matte);
  if (storeys > 1)
    for (let i = 0; i < upper; i++) {
      const x = ((i + 0.5) / upper - 0.5) * (w - 0.6);
      kit.window(b, [x, F + 3.55 + 1.05, dz], [0.95, 1.65], { panes: [2, 2], frame: trim, sill: true, curtains: true, shutters: blind || undefined });
      b.box(trim, [x, F + 3.55 + 2.02, dz + 0.07], [1.3, 0.14, 0.2], satin);
    }
  if (side)
    for (const s of [-1, 1])
      for (let f = 0; f < storeys; f++)
        for (const z of [-d * 0.28, d * 0.12]) kit.window(b, [s * (w / 2 + 0.01), F + 1.75 + f * 3.2, z], [0.85, 1.4], { turn: (s * Math.PI) / 2, panes: [2, 2], frame: trim, sill: true, curtains: r() > 0.4 });
  if (o.rear !== false) {
    kit.door(b, [-w * 0.22, F * 0.5, -d / 2 - 0.02], [0.95, 2.05], { turn: Math.PI, color: 0x5a4a38 });
    kit.window(b, [w * 0.2, F + 1.8, -d / 2 - 0.02], [0.9, 1.2], { turn: Math.PI, panes: [2, 2], frame: trim });
  }
  if (chimney) {
    kit.wall(b, 0x8a4f38, [w * 0.24, F + h + 1.35, -d * 0.2], [0.62, 2.3, 0.62], kit.finish.brick);
    b.box(0x6b5b4d, [w * 0.24, F + h + 2.55, -d * 0.2], [0.76, 0.14, 0.76], stone);
  } else thing.stovepipe(b, kit, -w * 0.26, F + h + 0.4, -d * 0.12, 1.9);
  if (sign) {
    const sw = signW || Math.min(w - 0.7, sign.length * 0.62), sy = signY || F + top - 1.0;
    b.box(trim, [0, sy, fz + 0.02], [sw + 0.16, 1.0, 0.05], satin);
    kit.sign(b, sign, [0, sy, fz + 0.06], [sw, 0.86], { ink, back });
  }
  // Boardwalk and porch
  boardwalk(b, kit, m, w + 0.6, front + 0.2, walk);
  const pz = front + walk - 0.02, ph = 3.05;
  if (porch === 'shed') {
    const n = Math.max(2, Math.round(w / 3));
    for (let i = 0; i <= n; i++) porchPost(b, kit, (i / n - 0.5) * w, pz, F, F + ph - 0.42, trim);
    b.box(trim, [0, F + ph - 0.36, pz], [w + 0.3, 0.18, 0.14], satin);
    const run = walk + 0.35, drop = 0.55;
    b.box(roof, [0, F + ph + 0.03, front + 0.2 + run / 2], [w + 0.7, 0.07, Math.hypot(run, drop)], tinRoof ? m.tin : m.shingle, [Math.atan2(drop, run), 0, 0]);
    for (let i = 0; i <= Math.round(w / 0.8); i++) b.box(0x6a553d, [(i / Math.round(w / 0.8) - 0.5) * (w + 0.4), F + ph - 0.05, front + 0.2 + run / 2], [0.07, 0.11, run], matte, [Math.atan2(drop, run), 0, 0]);
  } else if (porch === 'awning') {
    const n = 13, aw = (w - 0.4) / n;
    for (let i = 0; i < n; i++) {
      const x = -(w - 0.4) / 2 + aw * (i + 0.5), c = i % 2 ? o.awning || 0x3f5d4c : 0xe4dac0;
      b.box(c, [x, F + 2.98, front + 1.18], [aw, 0.03, 2.1], matte, [0.36, 0, 0]);
      b.box(c, [x, F + 2.5, front + 2.16], [aw, 0.3, 0.025], matte);
    }
    for (const s of [-1, 1]) b.rod(0x3a342e, [s * (w / 2 - 0.25), F + 2.62, front + 2.14], [s * (w / 2 - 0.25), F, front + walk], 0.03, satin, 6);
  }
  for (const s of [-1, 1]) if (porch) thing.lantern(b, kit, s * 1.35, F + 2.32, front + 0.62);
  return { m, F, front, pz, fz, Y };
}
