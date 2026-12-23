import { cableway } from './shared/lift.js';

// A snow-covered pass: crags behind and beside the line, a ski run on the left, an icy
// stream under the viaduct and a station in front of the mountain.
const piste = (z) => -52.2 + Math.sin(z * 0.115 + 0.84) * 5.418;
const stream = (z) => 35 + 3.46 * Math.sin(z * 0.39) + 1.082 * Math.cos(z * 0.816);
const chalets = [
  [-69.5, 23, 0.32, 15.85, 0xa36b3d], [-70.1, 39, 0.2, 11.72, 0x71412b], [-37.6, 20.75, -0.16, 14.74, 0x813926],
  [-38.8, 48, -0.28, 9.75, 0x914328], [-13, -58, 0.17, 11.63, 0x855634], [10.61, -60, -0.1, 9.95, 0xb47744], [60.91, -32.8, -0.25, 9.6, 0x682f27],
];
const crags = [
  [-62, -36, 37, 34, 32], [-72, -23, 18, 22, 22], [-46, -26, 24, 21, 26], [33, -24, 36, 23, 26], [47, -18, 19, 17, 19], [9, -61, 18, 14, 9],
  [-30, -66, 22, 35, 18], [-47, 16.75, 28, 21, 19], [-25, 17, 17, 16, 10], [71, 7, 18, 15, 12], [93, -49, 17, 27, 17],
];
const deck = { x: -12.25, z: 10.056, w: 36.4, d: 8.51, y: 11.694 };

export default function (kit) {
  const { smooth, noise, PI, TAU } = kit;
  const wave = (x, z) => noise(x, z) * 2 - 1;
  kit.winter = true;
  const run = (x, z) => Math.hypot(x - piste(z), Math.max(0, 15 - z, z - 53) * 1.8);
  const bank = (x, z) => Math.abs(x - stream(z)) - 3.244 - 0.41 * Math.sin(z * 1.78) + Math.max(0, 14.4 - z) * 2;
  function crag(x, z, [cx, cz, w, d, h]) {
    const a = x - cx, b = z - cz, far = Math.hypot(a / w, b / d);
    if (far >= 1.13) return 0;
    const r = Math.atan2(b, a), ledge = 0.081 * Math.sin(r * 5 + 0.68) + 0.072 * Math.cos(r * 9 - far * 4.3) + 0.033 * Math.sin(r * 15 + 1.9);
    return h * Math.max(0, 1 - far * (1 + ledge) + 0.129 * Math.min(0.6, far) * Math.cos(0.86 * a - 0.25 * b)) ** 1.12;
  }
  function height(x, z) {
    const u = x + 2.32 * wave(x * 0.093, z * 0.097), v = z + 2.13 * wave(z * 0.119, x * 0.087);
    const rock = Math.max(...crags.map((c) => crag(u, v, c)));
    const hills = 2.893 * wave(x * 0.054, z * 0.054) + 0.86 * wave(x * 0.207, z * 0.207);
    const grit = 0.45 * wave(x * 0.401, z * 0.417) + 0.223 * wave(x * 0.804, z * 0.804) + 0.169 * wave(x * 1.427, z * 1.427);
    let y = 7.24 + rock + (hills + grit * 0.84) * (0.667 + Math.min(1.058, rock * 0.099));
    if (z > 0 && x < -12) {
      y = Math.max(y, 8.95 + 1.66 * wave(x * 0.059, z * 0.059) + grit * 0.56);
      const slope = 9.636 + Math.max(0, 53 - z) * 0.317 + grit * 0.15;
      y = kit.mix(slope, y, smooth(5.3, 12.77, run(x, z)));
    }
    if (x > 4 && x < 65 && z > 8) {
      const valley = smooth(9, 17, z) * (1 - smooth(21.3, 29, Math.abs(x - 34)));
      const low = 0.385 + Math.min(1.158 + 0.427 * wave(0.254 * x, 0.29 * z), bank(x, z) * 0.394) + 0.173 * wave(0.51 * x, 0.46 * z) - 0.052 * Math.max(0, z - 19);
      y += (Math.min(y, low) - y) * valley;
    }
    return y;
  }
  const homes = chalets.map(([x, z, turn, y, color]) => kit.plot('chalet', x, z, turn, { y, margin: 1.2, color }));
  // Wind-packed snow over granite. The snow lies where the ground is flat enough, and the
  // run is marked by skis.
  const skin = kit.material({
    roughness: 0.88,
    vertexColors: true,
    dress: {
      common: `
        vec3 place(){ return kPos+vec3(0.,kPos.x*.16+kPos.z*.23,0.); }
        vec2 flat2(){ vec3 p=place(); return p.xz+p.y*vec2(.34,-.79); }
        float marble(){ return kFbm(flat2()*.14)-.5; }
        float strata(){ return kFbm(mat2(.76,.65,-.65,.76)*flat2()*.49+7.)-.5; }
        float fine(){ return kFbm(flat2()*1.84+marble()*3.)-.5; }
        float shadeOf(){ return marble()*1.5+.62*fine()*kSeen(.5)+1.16*strata(); }
        float capOf(){ return smoothstep(.537,.842,kUp.y+.369*shadeOf()+.048*sin(kPos.z*1.1)); }`,
      color: `
        float shade=shadeOf(), cap=capOf(), f=fine(), seen=kSeen(.5);
        float ridge=.5+.5*sin((place().y+kPos.z*.103)*12.+marble()*13.+f*2.7);
        vec3 granite=mix(vec3(.069,.071,.082),vec3(.374,.342,.276),clamp(.414+shade*1.1,0.,1.))*(.836+seen*.318*ridge);
        vec3 snow=mix(vec3(.525,.633,.788),vec3(.77,.862,.974),clamp(.52+shade*.64,0.,1.))*(1.+.138*f*seen);
        float z=kPos.z, across=kPos.x+52.2-sin(z*.115+.84)*5.418;
        if(abs(across)<5.4&&z>15.&&z<54.){
          float a=abs(abs(across-1.42*sin(.476*z))-.147), b=abs(abs(across+2.01*sin(.396*z+.18)-.724)-.155);
          snow*=1.-(1.-smoothstep(.018,.114,min(a,b)))*smoothstep(15.,18.,z)*(1.-smoothstep(50.,54.,z))*vec3(.22,.176,.111)*kSeen(.2);
        }
        diffuseColor.rgb*=mix(granite,snow,cap);`,
      normal: 'normal=kBump(normal,fine()*mix(.16,.02,capOf())*kSeen(.5),1.);',
      light: 'reflectedLight.indirectDiffuse*=vec3(.39,.5,.624);',
    },
  });
  kit.ground({
    height,
    color: (x, z, { rail }) => kit.blend(0xdcdce4, 0xfdfdff, rail / 4.24),

    level: [...homes, { x: deck.x, z: deck.z, width: deck.w, depth: deck.d, y: 11.07, soft: 4.6 }],
    edge: 0x75685f,
  });
  kit.rails({ piers: 'stone' });
  homes.forEach((p) => kit.put(p));

  // ---- The station
  kit.deck({ x: deck.x, z: deck.z, y: deck.y, width: deck.w, depth: deck.d });
  const station = kit.batch('Alp Grüm platform'), h = deck.y;
  const { metal, matte, satin, warm } = kit.finish;
  station.box(0x958176, [deck.x, h - 0.649, deck.z], [deck.w, 1.235, deck.d]);
  station.box(0xb8b4ac, [deck.x, h - 0.077, deck.z], [deck.w, 0.146, deck.d]);
  station.box(0xe4decb, [deck.x, h - 0.051, deck.z - deck.d / 2], [deck.w, 0.1, 0.572]);
  station.box(0xf6da96, [deck.x, h, deck.z - deck.d / 2 + 0.563], [deck.w, 0.012, 0.111]);
  station.box(0xe3e9ee, [deck.x, h, deck.z + deck.d / 2 - 0.155], [deck.w, 0.123, 0.458]);
  for (let j = 0; j < 36; j++) station.box(0x857a72, [deck.x - deck.w / 2 + 0.553 + j, h - 0.048, deck.z - deck.d / 2], [0.021, 0.105, 0.577]);
  for (const x of [-27.46, -18.98, -10.16, -2.16, 4.27]) {
    const z = 6.688;
    kit.block(x, z, 0.2);
    station.cyl(0x35414a, [x, h + 1.944, z], 0.056, 3.911, 'y', metal, 10, 0.041);
    station.cyl(0x424749, [x, h + 0.315, z], 0.096, 0.63, 'y', metal, 10);
    station.cyl(0x363840, [x, h + 3.717, z], 0.349, 0.227, 'y', metal, 16, 0.129);
    station.cyl(0xffedb5, [x, h + 3.588, z], 0.311, 0.092, 'y', warm);
    station.cyl(0xeaefff, [x, h + 3.817, z], 0.261, 0.116, 'y', matte, 16, 0.104);
    kit.lamp([x, h + 3.5, z], { color: 0xffc27a });
  }
  for (const x of [-24.61, -1.43]) {
    station.box(0x192f4e, [x, h + 2.35, 7.931], [3.337, 0.722, 0.092]);
    kit.sign(station, 'Alp Grüm', [x, h + 2.35, 7.931], [2.985, 0.577], { ink: '#f2f7ff', back: 'none', both: true });
    for (const s of [-1, 1]) {
      station.cyl(0x30363c, [x + s * 1.564, h + 1.26, 7.927], 0.043, 2.52, 'y', metal, 8);
      kit.block(x + s * 1.564, 7.927, 0.11);
    }
  }
  for (const x of [-27.565, -21.278, -5.124, 2.127]) {
    const z = 8.737;
    for (const s of [-1, 1]) {
      kit.block(x + s * 0.526, z, 0.534);
      station.box(0x293d41, [x + s * 0.764, h + 0.241, z], [0.071, 0.473, 0.431]);
      station.box(0x293d41, [x + s * 0.764, h + 0.62, z + 0.194], [0.064, 0.64, 0.082]);
    }
    for (let j = 0; j < 4; j++) station.box(0xab6438, [x, h + 0.471, z - 0.217 + 0.136 * j], [2.143, 0.058, 0.129]);
    for (let j = 0; j < 3; j++) station.box(0x995735, [x, h + 0.625 + j * 0.138, z + 0.124], [2.143, 0.128, 0.045]);
  }
  clock(-4.287, 10.88);
  function clock(x, z) {
    kit.block(x, z, 0.25);
    station.cyl(0x62707b, [x, h + 1.822, z], 0.061, 3.644, 'y', metal);
    station.cyl(0x222934, [x, h + 3.5, z], 0.518, 0.224, 'x', satin, 36);
    for (const d of [-1, 1])
      station.stamp([x + d * 0.119, h + 3.5, z], (PI * d) / 2, [1, 1, 1], () => {
        station.cyl(0xfaf8ef, [0, 0, 0], 0.47, 0.026, 'z', matte, 48);
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * TAU, big = i % 5 === 0, r = big ? 0.391 : 0.436;
          station.box(0x1a2328, [Math.cos(a) * r, Math.sin(a) * r, 0.016], [big ? 0.133 : 0.041, big ? 0.036 : 0.015, 0.008], matte, [0, 0, a]);
        }
        station.box(0x202431, [-0.121, 0.064, 0.027], [0.357, 0.042, 0.022], matte, [0, 0, -0.496]);
        station.box(0x202431, [0.157, 0.092, 0.032], [0.45, 0.033, 0.024], matte, [0, 0, 0.531]);
        station.rod(0xe22622, [0, 0, 0.052], [0.036, -0.372, 0.052], 0.011);
      });
  }
  kit.block(-6.061, 7.689, 0.159);
  station.cyl(0x353942, [-6.061, h + 1.732, 7.689], 0.063, 3.464, 'y', metal, 8);
  station.box(0x202c38, [-6.061, h + 3.136, 7.689], [0.172, 0.768, 2.254]);
  for (const d of [-1, 1]) {
    kit.sign(station, 'Bernina Express', [-6.061 + 0.09 * d, h + 3.305, 7.689], [1.979, 0.286], { ink: '#f1f1ea', back: 'none', turn: (PI * d) / 2 });
    kit.sign(station, '10:15    Tirano', [-6.061 + 0.09 * d, h + 3.005, 7.689], [1.979, 0.297], { ink: '#ffc159', back: 'none', turn: (PI * d) / 2 });
  }
  flag(4.867, 9.91);
  function flag(x, z) {
    const { T } = kit;
    kit.block(x, z, 0.208);
    station.cyl(0xa6a7a5, [x, h + 3.066, z], 0.05, 6.132, 'y', metal, 10, 0.033);
    station.ball(0xcfb168, [x, h + 6.151, z], [0.074, 0.074, 0.074], metal);
    const at = [], tint = [];
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 16; j++) {
        const u = i / 2, cross = (u >= 6.5 && u < 9.5 && j >= 3 && j < 13) || (u >= 3 && u < 13 && j >= 6 && j < 10);
        const color = new T.Color(cross ? 0xfaffff : 0xd41627);
        for (const [du, dj] of [[0, 0], [0, 1], [0.5, 1], [0, 0], [0.5, 1], [0.5, 0]]) {
          const f = (u + du) / 16, v = (j + dj) / 16;
          at.push(x + 0.025 + f * 1.516, h + 5.998 - v * 1.659 - 0.333 * f + 0.058 * f * Math.sin(10 * f + v), z + 0.147 * Math.sin(f * 9 + v) * f);
          tint.push(color.r, color.g, color.b);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(at, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
    g.computeVertexNormals();
    kit.mesh(g, kit.material({ vertexColors: true, side: T.DoubleSide, roughness: 1 }), 'Flag');
  }
  kit.put('alpineStation', { x: -13.28, z: 10.921, turn: PI });
  for (const [x, z, turn, color] of [[-0.967, 6.968, 2.275], [-3.824, 7.186, 2.69, 0xb53127], [-21.437, 6.958, 3.483, 0x366291], [-22.441, 7.303, 1.93, 0xe6a423]])
    kit.put('skiGuest', { x, z, turn, color });

  // ---- The ski run
  cableway(kit);
  const gates = kit.batch('Ski run');
  for (let i = 0; i < 8; i++) {
    const z = 18.896 + i * 4.417, right = i % 2 === 0, x = piste(z) + (right ? 3.645 : -2.762), y = kit.y(x, z), color = right ? 0xc41025 : 0x03569d;
    for (const s of [-1, 1]) {
      gates.cyl(color, [x + s * 0.585, y + 0.55, z], 0.022, 2.007, 'y', satin, 7);
      gates.box(0xe6edf3, [x, y + 1.091 + s * 0.239, z], [1.142, 0.022, 0.028]);
      kit.block(x + s * 0.585, z, 0.063);
    }
    gates.box(color, [x, y + 1.091, z], [1.157, 0.622, 0.024]);
    gates.box(0xe6edf3, [x, y + 1.091, z], [0.242, 0.081, 0.027]);
    gates.box(0xe6edf3, [x, y + 1.091, z], [0.081, 0.242, 0.029]);
  }
  const rail = [];
  for (let i = 0; i <= 18; i++) rail.push([piste(15 + i * 2.114) + 4.936, 15 + i * 2.114]);
  kit.fence(rail, { style: 'post', height: 0.95, color: 0x785034 });
  const jackets = [0xf1ae12, 0x286fb7, 0xf43e22, 0x42aeaa, 0xe34975, 0x2545a6, 0xb3db36, 0xee4d18];
  [17, 22.72, 24.49, 29.3, 34.4, 39.6, 42.22, 47.41].forEach((z, i) =>
    kit.put('skier', {
      x: piste(z) + [0.11, 1.8, -1.49, -1.2, 1.78, -1.39, 1.383, 0.24][i],
      z,
      turn: Math.cos(z * 0.115 + 0.84) * 0.456 + 0.229 * (i % 2 ? 1 : -1),
      color: jackets[i],
    }),
  );

  // ---- The stream
  const course = [];
  for (let z = 13; z <= 31; z += 1.5) course.push([stream(z), z]);
  kit.water(kit.path(course, 17), { y: 0.288, color: 0x2d6871, shallow: 0x4d8790, ripples: 0.5, flow: [0.05, 0.4] });
  const random = kit.random(448), stones = [], caps = [], floes = [];
  for (let i = 0; i < 570; i++) {
    const z = 13.27 + random() * 17.39, x = stream(z) + (2.39 + random() * 5.29) * (random() > 0.5 ? 1 : -1), y = kit.y(x, z), size = 0.15 + 0.75 * random() ** 2;
    if (y > 5.09) continue;
    stones.push({ x, z, y, size, turn: random() * TAU });
    if (y + 0.37 * size > 0.288 && bank(x, z) > 0.09) caps.push({ x, z, y: y + size * 0.42, size: size * 0.86, turn: random() * TAU });
  }
  for (let i = 0; i < 174; i++) {
    const z = 14.264 + random() * 16.09;
    floes.push({ x: stream(z) + (random() - 0.5) * 5.766, z, y: 0.33, size: 0.7 + random() * 1.4, turn: 0.36 * Math.sin(z * 0.39), color: i % 2 ? 0x6da4b1 : 0x9bc7ca });
  }
  kit.rocks(stones, 0x645d54);
  kit.repeat('Snow caps', caps, (b) => b.stone(0xe2ebf5, [0, 0, 0], [1, 0.45, 0.67]));
  kit.repeat('Ice', floes, (b) => b.stone(0xffffff, [0, 0, 0], [0.045, 0.009, 0.18]));

  // ---- The forest, open towards the station, the viaduct and the run
  const wood = kit.scatter(536, {
    seed: 2499,
    clear: 3.25,
    gap: 2.1,
    edge: 1.29,
    where(x, z, { y, slope }) {
      if (run(x, z) < 6.63 || y > 26.4 || slope > 1.246) return false;
      if ((x > 13 && x < 53 && z >= 16) || (z > 13 && z < 54 && Math.abs(x + 61.34) < 3.26)) return false;
      if (Math.abs(x) < 53 && Math.abs(z) < 5.74) return false;
      if (Math.abs(x - deck.x) < 20 && Math.abs(z - deck.z) < 6.5) return false;
      return (noise(x * 0.065, z * 0.065) - 0.38) / 0.175;
    },
  });
  const grow = kit.random(12);
  kit.trees(
    wood.map(({ x, z, slope }) => {
      let tall = (3.63 + 7.86 * grow()) * (0.282 + noise(x * 0.065, z * 0.065)) * (1 - 0.351 * slope);
      if (x > 3 && z > 5) tall *= 0.764;
      return { x, z, kind: 'spruce', h: tall, w: tall * (0.591 + grow() * 0.311), color: grow() < 0.41 ? 0xd4e3df : 0xf0f6ff, light: 0.624 + grow() * 0.443 };
    }),
  );
}
