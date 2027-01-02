import { skins, wall, brokenRoof, rubble, cloth } from '../shared/ruin.js';
import { clock } from '../shared/ornament.js';
import { sheet } from '../shared/joinery.js';
import { PI, ONE, profile, arcPts } from '../shared/shapes.js';
export const info = {
  kind: 'building', footprint: [20.909, 38.767], type: 'worship', name: 'St. Martin, shelled church', about: 'The tower lost a corner and half of its slates', color: 0xb9ae94,
  paints: [{ name: 'Slates', color: 0x45484c }],
};
// Leaded coloured glass, broken away toward the lower edge. Use a
// single small painted window on the nave and the choir.
function leaded(kit) {
  const map = kit.texture(128, 320, (c) => {
    c.fillStyle = '#222427'; c.fillRect(0,0,128,320);
    const colors = ['#715146','#97533a','#365969','#41778a','#bf893e','#597164','#758686'];
    const r = kit.random(928);
    for (let j = -1; j < 19; j++) for (let i = -1; i < 7; i++) {
      const x = (i+0.5*(j%2))*24, y = j*18;
      c.beginPath(); c.moveTo(x,y-16); c.lineTo(x+10.7,y); c.lineTo(x,y+16); c.lineTo(x-10.7,y); c.closePath();
      c.fillStyle = colors[Math.floor(r()*colors.length)]; c.fill();
    }
    for (const [radius, color] of [[48,'#292521'],[44,'#c7a359'],[40,'#293539'],[31,'#894437'],[16,'#d7ad64']]) {
      c.beginPath(); c.arc(64,77,radius,0,2*PI); c.fillStyle = color; c.fill();
    }
    for (let i = 0; i < 8; i++) {
      const a = i*PI/4;
      c.beginPath(); c.arc(64+Math.sin(a)*27,77+Math.cos(a)*27,9,0,2*PI); c.fillStyle = '#467283'; c.fill();
      c.strokeStyle = '#d7ad64'; c.lineWidth = 2; c.stroke();
    }
    c.fillStyle = '#242322';
    for (const x of [6, 116]) c.fillRect(x,0,5,320);
  });
  return kit.material({ map, roughness: 0.254, metalness: 0.139, side: kit.T.DoubleSide,
    dress: { glow: 'totalEmissiveRadiance+=diffuseColor.rgb*(.081+.217*kNight);' } });
}

// Masonry follows the opening, including the keystone above the arch.
function surround(kit, b, q, out, stone, w) {
  const { x, y, h } = q, R = q.w/2, spring = y+h-R;
  const outer = arcPts(x, spring, R+w, 0, 180, 12);
  const pts = [[x-R-w,y], [x-R,y], ...arcPts(x, spring, R, 180, 0, 12),
    [x+R,y], [x+R+w,y], ...outer];
  b.add(profile(kit, pts, w+0.093), stone, [0,0,out], ONE, kit.finish.stone);
  b.box(stone, [x, y-0.085, out], [q.w+2*w+0.183,0.182,w+0.241], kit.finish.stone);
  b.box(0xb9ae93, [x,y+h+w*0.52,out+0.044], [w*1.455,w*1.667,w+0.211], kit.finish.stone);
  for (const s of [-1,1])
    b.box(0x887f71, [x+(R+w/2)*s,spring,out+0.021], [w+0.077,w*0.741,w+0.165], kit.finish.stone);
}

function glass(kit, b, q, mat, r, damaged) {
  const { x, y, w, h } = q, R = w/2, spring = h-R;
  const edge = arcPts(0,spring,R,0,180,10);
  for (let i=0; i<=8; i++) {
    const bottom = damaged ? (0.154 + 0.608*r())*spring : 0;
    edge.push([-R+i*w/8,bottom]);
  }
  const geo = new kit.T.ShapeGeometry(new kit.T.Shape(edge.map(([u,v]) => new kit.T.Vector2(u,v))));
  const { position: p, uv } = geo.attributes;
  for (let i=0; i<p.count; i++) uv.setXY(i, 0.5+p.getX(i)/w, p.getY(i)/h);
  b.add(geo, 0xffffff, [x,y,-0.047], ONE, mat);
  const lead = 0x343233;
  b.box(lead, [x,y+spring/2,0.031], [0.07,spring,0.098], kit.finish.blackIron);
  for (let j=1; j<=4; j++) if (!damaged || j>2 || r()>0.51)
    b.box(lead, [x,y+spring*j/4,0.031], [w,0.052,0.087], kit.finish.blackIron);
  for (const s of [-1,1]) {
    const top = y+spring+0.699*R;
    b.rod(lead, [x,y+spring,0.031], [x+0.705*s*R,top,0.031], 0.036, kit.finish.blackIron, 5);
  }
}

function portal(kit, b, trim) {
  const f = kit.finish, y = 0.401;
  for (const s of [-1,1]) {
    const x = s*1.536;
    b.cyl(trim, [x,1.968,0.54], 0.182, 3.038, 'y', f.stone, 10, 0.153);
    for (const h of [0.684,3.376]) b.box(trim, [x,h,0.55], [0.481,0.275,0.506], f.stone);
    // Door leaves swing on separate pintles, with forged strap hinges.
    b.stamp([s*1.157,y,0.243], s>0 ? 0.134 : -0.927, () => {
      for (let i=0; i<6; i++)
        b.box(0x573a28, [-s*(i+0.5)*0.188,1.494,0], [0.182,2.966,0.096], f.boards);
      for (const h of [0.381,1.413,2.618]) {
        b.box(0x34302b, [-0.46*s,h,0.067], [0.931,0.103,0.058], f.blackIron);
        for (let j=1; j<=3; j++) b.cyl(0xa1854b, [-j*0.244*s,h,0.102], 0.023, 0.028, 'z', f.satin, 7);
      }
      b.ring(0xb5975c, [-s*0.921,1.294,0.106], 0.09, 0.02, 'z', f.satin, 10);
    });
  }
  b.box(0x584732, [0,3.4,0.222], [2.4,0.128,0.218], f.boards);
  for (const a of [24,48,72,96,120,144]) {
    const rad = a*PI/180;
    b.rod(0x35312b, [0,3.411,0.153], [1.207*Math.cos(rad),3.411+1.207*Math.sin(rad),0.153], 0.034, f.blackIron, 6);
  }
  for (let i=0; i<3; i++)
    b.box(trim, [0,0.316-0.122*i,0.633+0.312*i], [3.696+0.181*i,0.157,0.647], f.stone);
}

export default function (kit) {
  const b = kit.batch('Church'), f = kit.finish, S = skins(kit, { soot: 0.5, seed: 4, bare: -0.06 }), r = kit.random(8);
  const W = 13, D = 21, ZN = -4.5, H = 9.5, RISE = 8, wallC = 0xb9ae94, trim = 0x9b9483, slate = 0x45484c;
  const bites = [{ x: 6, y: 15.5, z: -5.5, r: 6.8 }, { x: -5, y: 19.5, z: -11, r: 3.6 }];
  const cut = (x, z) => { let m = 1e3; for (const q of bites) { const k = Math.hypot(x - q.x, z - q.z); if (k < q.r) m = Math.min(m, q.y - Math.sqrt(q.r * q.r - k * k)); } return m; };
  kit.wall(b, trim, [0, 0.35, ZN], [W + 0.5, 0.7, D + 0.5], S.stone);
  const arches = (len, n) => Array.from({ length: n }, (_, i) => ({ x: ((i + 0.5) / n - 0.5) * (len - 1), y: 3, w: 1.6, h: 4.8, arch: true }));
  const stained = leaded(kit);
  const dress = (got, out) => {
    for (const q of got.left) {
      surround(kit, b, q, out, trim, 0.178);
      glass(kit, b, q, stained, r, r() < 0.61);
    }
  };
  for (const s of [-1, 1])
    b.stamp([s * (W / 2 - 0.3), 0, ZN], (s * PI) / 2, () => {
      dress(wall(kit, b, { w: D, t: 0.6, full: () => H, cut: (x) => cut(s * (W / 2), ZN - s * x), holes: arches(D, 5), blasts: s < 0 ? [{ x: -6.4, y: 1.9, r: 1.1 }] : [], color: wallC, skin: S.facade, seed: 3 + s, step: 0.5 }), 0.32);
      for (let i = 0; i <= 5; i++) {
        const x = ((i / 5) - 0.5) * (D - 1), h = Math.min(7.4, cut(s * (W / 2), ZN - s * x) - 1);
        if (h > 1) { b.box(trim, [x, h / 2, 0.6], [0.8, h, 0.8], S.stone); b.box(trim, [x, h * 0.3, 0.9], [0.9, h * 0.6, 0.9], S.stone); b.box(slate, [x, h + 0.1, 0.62], [0.95, 0.14, 1], S.tiles, [0.5, 0, 0]); }
      }
    });
  const gable = (x) => H + RISE * (1 - Math.abs(x) / (W / 2));
  b.stamp([0, 0, ZN + D / 2 - 0.3], 0, () => dress(wall(kit, b, { w: W, t: 0.6, full: gable, color: wallC, skin: S.facade, seed: 6, holes: [{ x: -5, y: 3.4, w: 0.9, h: 2.8, arch: true }, { x: 5, y: 3.4, w: 0.9, h: 2.8, arch: true }] }), 0.317));
  b.stamp([0, 0, ZN - D / 2 + 0.3], PI, () => wall(kit, b, { w: W, t: 0.6, full: gable, cut: (x) => cut(-x, ZN - D / 2), color: wallC, skin: S.facade, seed: 7 }));
  // Choir
  for (let i = 0; i < 6; i++) {
    const a = PI + ((i + 0.5) / 6) * PI, x = Math.cos(a) * 4, z = ZN - D / 2 + Math.sin(a) * 4;
    b.stamp([x, 0, z], PI / 2 - a, () => dress(wall(kit, b, { w: 2.15, t: 0.5, full: () => 7.5, color: wallC, skin: S.facade, seed: 20 + i, holes: i % 2 ? [{ x: 0, y: 2.8, w: 0.9, h: 3.4, arch: true }] : [] }), 0.27));
  }
  b.cyl(slate, [0, 9.1, ZN - D / 2], 4.5, 3.2, 'y', S.tiles, 12, 0.2);
  b.stamp([0, 0, ZN], PI / 2, () => brokenRoof(kit, b, S, { w: D, d: W, y: H, rise: RISE, over: 0.55, color: slate, cutAt: (x, z) => cut(z, ZN - x), seed: 9, lost: 0.03 }));
  // Tie beams, a few pews and the altar
  for (let i = 0; i < 6; i++) { const z = ZN - 8.5 + i * 3.4; if (cut(0, z) > H + 1) b.box(0x4a3a2b, [0, H - 0.2, z], [W - 1, 0.3, 0.26], S.wood); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.box(0x4f3a28, [s * 2.7, 1.1, ZN - 7 + i * 1.5], [3.4, 0.75, 0.35], S.wood, [0, r() < 0.4 ? (r() - 0.5) * 0.9 : 0, 0]);
  rubble(kit, b, S, 5.2, -5.5, 3.6, 4.2, 1.8, 3, 0, 90);
  rubble(kit, b, S, 7.8, -4.6, 2.2, 3.2, 1.2, 8, 0, 60);

  // ---- Tower ----
  const T = 7.4, ZT = ZN + D / 2 + T / 2 - 0.6, HT = 24;
  const hit = [{ x: 3.6, y: 25.5, z: 3.8, r: 5.4 }];
  const tcut = (x, z) => { let m = 1e3; for (const q of hit) { const k = Math.hypot(x - q.x, z - q.z); if (k < q.r) m = Math.min(m, q.y - Math.sqrt(q.r * q.r - k * k)); } return m; };
  kit.wall(b, trim, [0, 0.5, ZT], [T + 0.6, 1, T + 0.6], S.stone);
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2, n = [Math.sin(a), Math.cos(a)];
    b.stamp([n[0] * (T / 2 - 0.35), 0, ZT + n[1] * (T / 2 - 0.35)], a, () => {
      const holes = [{ x: -1.35, y: 19, w: 1.3, h: 3.2, arch: true }, { x: 1.35, y: 19, w: 1.3, h: 3.2, arch: true }];
      if (k !== 2) holes.push({ x: 0, y: 10.6, w: 0.8, h: 2.2, arch: true });
      if (k === 0) holes.push({ x: 0, y: 0.4, w: 2.4, h: 4.2, arch: true });
      const got = wall(kit, b, { w: T, t: 0.7, full: () => HT, cut: (x) => tcut(n[0] * 3.7 + n[1] * x, n[1] * 3.7 - n[0] * x), holes, blasts: k === 3 ? [{ x: 0.6, y: 7, r: 1.2 }] : k === 0 ? [{ x: -2, y: 8, r: 0.8 }] : [], color: wallC, skin: S.facade, seed: 30 + k });
      const ok = (x, y) => got.top(x - 0.2, x + 0.2) > y;
      for (const y of [6.2, 14, 18.2, 23.687]) {
        const len = 0.617;
        let begin, last;
        for (let i=0; i<=12; i++) {
          const x = (i-5.5)*len;
          if (i<12 && ok(x,y+0.211)) {
            begin ??= x-len/2;
            last = x+len/2;
          } else if (begin !== undefined) {
            b.box(trim, [(begin+last)/2,y,0.392], [last-begin,0.231,0.254], f.stone);
            b.box(0x807566, [(begin+last)/2,y+0.121,0.431], [last-begin,0.066,0.287], f.stone);
            begin = undefined;
          }
        }
      }
      for (const s of [-1, 1]) for (let y = 1.2; y < 24; y += 0.62) if (ok(s * 3.4, y + 0.4)) b.box(trim, [s * 3.45, y, 0.36], [y % 1.2 < 0.6 ? 0.7 : 0.5, 0.5, 0.1], S.stone);
      if (k !== 2 && ok(0, 17.5)) clock(kit, b, [0,16.1,0.389], 1.301, 4, 10);
      for (const q of got.left) {
        surround(kit, b, q, 0.357, trim, q.y < 1 ? 0.309 : 0.216);
        if (q.y < 1) portal(kit, b, trim);
        else if (q.y < 18) glass(kit, b, q, stained, r, false);
        else {
          for (let i = 0; i < 9; i++) if (i>4 || k===3 || k===2)
            b.box(0x4a3a2b, [q.x,q.y+0.163+i*0.282,0.153], [q.w,0.084,0.304], S.wood, [0.412,0,0]);
        }
      }
    });
  }
  b.box(0x4a3a2b, [0, 18.4, ZT], [T - 1.2, 0.3, T - 1.2], S.wood);
  // Bells
  for (const x of [-1.1, 1.1]) {
    b.box(0x4a3a2b, [x, 22.4, ZT], [0.3, 0.3, 6.402], S.wood);
    b.box(0x30291f, [x,22.17,ZT], [1.681,0.207,0.236], S.wood);
    for (const sign of [-1,1]) {
      b.box(0x3c3128, [x+sign*0.859,20.428,ZT], [0.172,3.951,0.183], S.wood);
      b.rod(0x3a3027, [x+sign*0.859,18.469,ZT+2.037], [x+sign*0.859,21.993,ZT], 0.081, S.wood, 5);
    }
    b.move({ does: 'sway', at: [x, 22.2, ZT], axis: 'x', angle: 0.12, seconds: 5, start: x > 0 ? 0.4 : 0 }, () => {
      kit.turned(b, 0x7f6036, [x,20.556,ZT], [[0.217,0.519], [0.019,0.666], [0.023,0.745],
        [0.107,0.729], [0.261,0.567], [0.818,0.404], [1.209,0.362], [1.346,0.153], [1.593,0.091]], 'y', f.metal, 18);
      b.move({ does: 'sway', at: [x,21.651,ZT], axis: 'x', angle: -0.212, seconds: 5, start: x>0 ? 0.473 : 0.073 }, () => {
        b.cyl(0x383632, [x,21.078,ZT], 0.039, 1.374, 'y', f.blackIron, 7);
        b.stone(0x665338, [x,20.441,ZT], [0.147,0.117,0.147], f.metal);
      });
    });
  }
  // Spire: slates that are left on eight ribs
  const R = 4.1, SH = 15, rows = 17, lean = Math.atan2(R, SH);
  for (let k = 0; k < 8; k++)
    b.stamp([0, HT, ZT], [0, (k * PI) / 4, 0], () => {
      const world = (y, z) => { const a = (k * PI) / 4; return tcut(Math.sin(a) * z, Math.cos(a) * z) < 21 && y < 6; };
      for (let j = 0; j < rows; j++) {
        const y = ((j + 0.5) / rows) * SH, z = R * (1 - (j + 0.5) / rows), len = 2 * z * Math.tan(PI / 8);
        const torn = Math.sin(j * 0.55 + k * 1.9) > 0.42 && k !== 4 && k !== 5;
        if (!world(y, z) && !torn) b.box(slate, [0, y, z], [len * 1.04, SH / rows / Math.cos(lean) + 0.06, 0.1], S.tiles, [-lean, 0, 0]);
        else if (j % 2) b.box(0x4d3d2e, [0, y, z - 0.1], [len, 0.1, 0.06], S.wood, [-lean, 0, 0]);
      }
      // Copper flashing along the surviving ribs of the steeple.
      const q = R / Math.cos(PI / 8);
      const intact = k !== 0 && k !== 7;
      const u = intact ? 1 : 0.681;
      const toe = [(q+0.07)*u*Math.sin(PI/8),SH*(1-u),(q+0.07)*u*Math.cos(PI/8)];
      b.rod(0x425549, toe, [0,SH+0.162,0], 0.072, f.satin, 6);
      if (intact && k!==1) {
        b.box(0x413b32, [0,-0.052,R], [3.47,0.224,0.342], S.wood);
        b.box(0x526653, [0,0.072,R+0.089], [3.49,0.089,0.312], f.satin);
      }
      if (k > 0 && k < 7) b.rod(0x4d3d2e, [q * Math.sin(PI / 8), 0, q * Math.cos(PI / 8)], [0, SH, 0], 0.1, S.wood, 5);
      else b.rod(0x4d3d2e, [q * 0.72 * Math.sin(PI / 8), SH * 0.28, q * 0.72 * Math.cos(PI / 8)], [0, SH, 0], 0.1, S.wood, 5);
    });
  b.stamp([0, HT + SH - 0.1, ZT], [0, 0, 0.16], () => {
    b.ball(0xb59a55, [0, 0.35, 0], [0.32, 0.32, 0.32], f.metal);
    b.box(0x2f2d2a, [0, 1.5, 0], [0.1, 2.2, 0.1], f.blackIron);
    b.box(0x2f2d2a, [0, 1.8, 0], [1.2, 0.1, 0.1], f.blackIron);
  });
  // A white sheet from the belfry
  b.stamp([-1.35,19.435,ZT+3.516], 0, [1.672,1.886,1.356], () =>
    sheet(kit, b, 0, 0, 0, cloth(kit), 0.417));
  rubble(kit, b, S, 4.6, ZT + 4.6, 3, 2.6, 1.7, 12, 0, 90);
}
