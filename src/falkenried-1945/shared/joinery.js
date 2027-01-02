import { PI, ONE, O } from './shapes.js';

const iron = 0x343032, brass = 0xb49253, stone = 0xa89b80;
const finishes = new WeakMap();

// A relief map for the louvres and hinge straps. One small panel instead
// of fourteen individual slats for every shutter in the town.
function louvres(kit) {
  if (finishes.has(kit)) return finishes.get(kit);
  const map = kit.texture(96, 256, (c) => {
    const rect = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    rect('#bcb7aa', 0, 0, 96, 256);
    rect('#524e47', 9, 9, 78, 238);
    rect('#eee8dd', 3, 0, 3, 256);
    rect('#635e50', 90, 0, 4, 256);
    for (let j = 0; j < 14; j++) {
      const y = j*16 + 12 + (j > 6 ? 8 : 0);
      const g = c.createLinearGradient(0, y, 0, y+15);
      g.addColorStop(0, '#696457'); g.addColorStop(0.61, '#d6d0bc'); g.addColorStop(0.95, '#fffae2');
      rect(g, 11, y, 74, 14);
    }
    rect('#ccc5b4', 7, 122, 82, 11);
    for (const y of [26, 219]) {
      rect('#4c4741', 0, y, 52, 8);
      rect('#887e70', 0, y+7, 47, 2);
      for (const x of [6, 39]) rect('#dbccb6', x, y+2, 4, 4);
    }
    const r = kit.random(377);
    for (let i = 0; i < 250; i++) rect('#412e1e32', r()*96, r()*256, 2, r()*7);
  });
  const mat = kit.material({ map, bumpMap: map, bumpScale: 0.024, roughness: 0.91 });
  finishes.set(kit, mat);
  return mat;
}

export function sash(kit, b, q, trim, color, out, r, charred) {
  const { x, y, w, h } = q, m = y+h/2, f = kit.finish;
  if (q.whole) {
    kit.window(b, [x, m, out+0.006], [w, h], { panes: [2, 3], frame: trim, sill: false, curtains: r() < 0.48 });
    // The top moulding stands proud of the two rails.
    b.box(stone, [x, y+h+0.13, out+0.076], [w+0.354, 0.062, 0.204], f.stone);
  } else {
    // The light coming through a broken window should not erase the
    // opening. Keep the dark recess and the surviving upper sash.
    const oak = charred ? 0x473e35 : 0x78604a;
    const broken = charred ? 0x73624e : 0xb19c79;
    for (const s of [-1, 1]) b.box(oak, [x+s*(w/2-0.017), m, out-0.094], [0.09, h, 0.217], f.boards);
    b.box(oak, [x, y+h, out-0.097], [w, 0.103, 0.219], f.boards);
    b.box(broken, [x, y+h+0.052, out+0.051], [w+0.192, 0.083, 0.111], f.matte);
    if (r() < (charred ? 0.45 : 0.87)) {
      const lean = r()-0.5;
      b.box(broken, [x+lean*0.095, y+h-0.374, out-0.059], [0.044, 0.792+lean*0.38, 0.074], f.matte, [0, 0, -lean*0.63]);
      b.box(broken, [x, y+h-0.486, out-0.045], [w-0.04, 0.053, 0.064], f.matte, [0, 0, lean*0.176]);
      if (!charred) {
        const s = lean > 0 ? 1 : -1;
        b.plane(0xd7e3ed, [x+s*w*0.242, y+h-0.251, out-0.081], w*0.463, 0.442, f.glass);
      }
    }
  }
  b.box(stone, [x, y-0.089, out+0.073], [w+0.338, 0.117, 0.287], f.stone);
  b.box(0x706554, [x, y-0.175, out+0.043], [w+0.159, 0.064, 0.147], f.matte);
  if (!color) return;
  for (const s of [-1, 1]) {
    const lost = r();
    if (lost < (charred ? 0.72 : q.whole ? 0.08 : 0.29)) continue;
    const hanging = lost < 0.458 && !q.whole;
    const hang = hanging ? s*(0.223 + r()*0.265) : 0;
    const yaw = s < 0 ? PI : 0;
    // Keep the hinge at the edge of the opening even if one has torn away.
    b.stamp([x + s*(w/2+0.106), y+h-0.127, out+0.079], [0, -s*0.043, hang], () => {
      b.box(color, [s*w*0.231, -h/2+0.125, 0], [w*0.454, h+0.052, 0.074], louvres(kit), [0, yaw, 0]);
      b.box(iron, [0, 0, 0.002], [0.041, 0.157, 0.084], f.satin);
    });
  }
}

export function doorway(kit, b, q, trim, out, dark) {
  const { x, y, w, h } = q, f = kit.finish;
  const edge = dark ? 0x5c4a39 : trim;
  b.stamp([x, y, out], 0, () => {
    b.box(stone, [0, -0.084, 0.089], [w+0.31, 0.169, 0.473], f.stone);
    b.box(stone, [0, -0.264, 0.262], [w+0.491, 0.213, 0.726], f.stone);
    for (const s of [-1, 1]) {
      b.box(edge, [s*(w/2+0.077), h/2, 0.016], [0.148, h+0.038, 0.171], f.stone);
      b.box(0x392920, [s*(w/2-0.035), h/2, -0.058], [0.083, h, 0.19], f.boards);
    }
    b.box(edge, [0, h+0.089, 0.056], [w+0.409, 0.175, 0.245], f.stone);
    b.box(0x473124, [0, h-0.38, 0], [w, 0.09, 0.117], f.boards);
    if (!dark) {
      b.plane(0xffffff, [0, h-0.181, -0.071], w-0.074, 0.379, f.glass);
      for (const s of [-1, 1]) b.box(0x523b2b, [s*w*0.155, h-0.187, -0.025], [0.047, 0.397, 0.081], f.boards);
    }
    b.stamp([-w/2+0.061, 0, -0.079], dark ? 1.091 : 0.157, () => {
      const width = w-0.12, m = width/2, H = h-0.42;
      const wood = dark ? 0x423930 : 0x63442c;
      b.box(wood, [m, H/2, 0], [width, H, 0.07], f.boards);
      for (const s of [-1, 1]) for (const j of [0, 1]) {
        const at = [m + s*0.213*width, H*(j ? 0.72 : 0.25), 0.041];
        b.box(0x34251c, at, [width*0.356, H*0.364, 0.025], f.boards);
        b.box(wood, [at[0], at[1], 0.062], [width*0.302, H*0.329, 0.034], f.boards);
      }
      b.box(iron, [width-0.079, 0.921, 0.058], [0.079, 0.232, 0.037], f.satin);
      b.box(brass, [width-0.124, 0.969, 0.116], [0.164, 0.036, 0.061], f.satin);
    });
  });
}

// The eight fascias use one texture. Pick a stable panel from the shop's
// place on the table, independent of how many copies are on screen.
function paintedNames(kit) {
  const names = ['BÄCKEREI', 'SCHNEIDEREI', 'KAFFEE', 'APOTHEKE', 'KOLONIALWAREN', 'BUCHHANDLUNG', 'METZGEREI', 'GASTHAUS'];
  const map = kit.texture(384, 384, (c) => {
    const r = kit.random(3047);
    names.forEach((name, i) => {
      const y = i*48;
      c.fillStyle = ['#483c2d', '#2c3b39', '#5a3125', '#304535', '#343932', '#36404d', '#4b2b21', '#463623'][i];
      c.fillRect(0, y, 384, 48);
      c.strokeStyle = '#b2a072'; c.lineWidth = 1.5;
      c.strokeRect(4, y+5, 376, 38);
      c.fillStyle = '#f2dfaf'; c.font = 'bold 31px Georgia, serif';
      c.textBaseline = 'middle'; c.textAlign = 'center';
      c.fillText(name.split('').join(' '), 192, y+26, 340);
      c.fillStyle = '#1916144f';
      for (let j = 0; j < 56; j++) c.fillRect(r()*378, y+r()*46, 1+r()*6, 1+r());
    });
  });
  return kit.material({ map, roughness: 0.716, dress: {
    vertex: `#ifdef USE_MAP
      vec4 shop = vec4(0.,0.,0.,1.);
      #ifdef USE_INSTANCING
        shop = instanceMatrix * shop;
      #endif
      float panel = floor(dot((modelMatrix * shop).xz, vec2(.03,.29))+.52);
      vMapUv.y = 1.-(mod(panel,8.)+.96-.92*vMapUv.y)*.125;
    #endif`,
  } });
}

export function storefront(kit, b, windows, out, r) {
  const { boards, matte, satin, glass } = kit.finish;
  const wood = 0x55402d, dark = 0x332c26, green = 0x38503f;
  for (const [i, q] of windows.entries()) {
    const { x, y, w, h } = q;
    b.stamp([x, y, out], 0, () => {
      b.box(green, [0, 0.306, 0.021], [w+0.211, 0.653, 0.149], boards);
      b.box(dark, [0, 0.603, 0.089], [w+0.32, 0.086, 0.213], boards);
      for (const s of [-1, 1]) {
        b.box(green, [s*(w/2+0.05), h/2, 0.067], [0.181, h, 0.192], boards);
        b.box(wood, [s*(w/2+0.05), h-0.1, 0.085], [0.257, 0.203, 0.228], boards);
        b.box(dark, [s*0.422, 0.282, 0.091], [0.759, 0.418, 0.066], boards);
        b.box(green, [s*0.422, 0.282, 0.127], [0.689, 0.358, 0.039], boards);
      }
      b.plane(0xe4ddc6, [0, h-0.236, -0.103], w, 0.474, glass);
      for (const u of [-0.454, 0, 0.454]) b.box(wood, [u, h-0.236, 0], [0.044, 0.48, 0.141], boards);
      b.box(dark, [0, h-0.473, 0], [w, 0.097, 0.18], boards);
      if (i !== 1) b.plane(0x9ca99e, [0, 1.22, -0.147], w, 1.286, glass);
      for (let j = 0; j < 4; j++) {
        const a = (r()-0.5)*0.154 + (i===1 && j===1 ? 0.35 : 0);
        const h0 = 0.782+j*0.284;
        b.box([0x795b3f, 0x877051, 0x6a533b, 0x786146][j], [0, h0, 0.179+j*0.008], [w+0.269, 0.192, 0.078], boards, [0, 0, a]);
        for (const s of [-1, 1]) b.box(iron, [s*0.917, h0+Math.sin(a)*s*0.917, 0.225+j*0.008], [0.033, 0.031, 0.013], satin);
      }
    });
  }
  if (!windows.length) return;
  const a = windows[0], z = windows[windows.length-1];
  const x = (a.x+z.x)/2, y = a.y+a.h+0.303, w = z.x-a.x+a.w+0.461;
  b.stamp([x, y, out+0.091], 0, () => {
    b.box(dark, O, [w, 0.531, 0.214], boards);
    for (const s of [-1, 1]) {
      b.box(wood, [0, 0.257*s, 0.083], [w+0.174, 0.092, 0.25], boards);
      b.box(brass, [0, 0.222*s, 0.181], [w-0.053, 0.032, 0.042], satin);
    }
    const span = Math.min(4.932, w-0.13);
    b.plane(0xffffff, [0, 0, 0.115], span, 0.477, paintedNames(kit));
    // A surviving strip of rolled-up, striped awning and its two arms.
    for (let i = 0; i < 13; i++) {
      const u = -w/2+(i+0.5)*0.382;
      const col = i%2 ? 0x965038 : 0xcbb695;
      if (u > w/2 || i === 9) break;
      b.box(col, [u, -0.423, 0.455], [0.382, 0.054, 0.829], matte, [0.309, 0, 0]);
      b.box(col, [u, -0.625, 0.841], [0.382, 0.176, 0.043], matte, [-0.076, 0, 0]);
    }
    for (const u of [-w/2+0.095, -w/2+3.311]) {
      b.rod(iron, [u, -0.884, 0.067], [u, -0.561, 0.813], 0.029, satin, 5);
    }
    b.rod(iron, [-w/2-0.058, -0.564, 0.806], [-w/2+3.474, -0.564, 0.806], 0.029, satin, 5);
  });
}

// The cloth's top edge follows the pole. Shape the folds before the
// wind animation so a still picture has a loose, uneven lower edge too.
export function sheet(kit, b, x, y, out, fabric, start) {
  const g = new kit.T.PlaneGeometry(1, 1, 6, 9);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i)+0.5, v = 0.5-p.getY(i);
    const fold = Math.sin(14.9*u+v*1.6)*0.073 + 0.129*Math.sin(5.1*u+0.9);
    p.setXYZ(i, v*fold, 0.35*u-v*(1.402+0.079*Math.sin(u*11)), 0.212+u*0.893+0.093*v*v);
  }
  g.computeVertexNormals();
  b.rod(0x8a7350, [x, y, out], [x, y+0.455, out+1.238], 0.032, kit.finish.matte, 6);
  b.move({ does: 'wave', at: [x, y+0.263, out+0.714], along: [0,-1,0], axis: 'x', seconds: 3.8, angle: 0.155, start },
    () => b.add(g, 0xdbd6c6, [x, y+0.079, out], ONE, fabric));
}
