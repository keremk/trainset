import { PI, ONE, O, profile, beamCross } from './shapes.js';

// Each wingman flies a slightly longer circuit, a little higher and astern.
// Give the pair the same lap time so the separation holds indefinitely.
export function flights() {
  const flights = [];
  for (const [cx, cz, rx, rz, h, start, stripe] of [
    [62, 2, 88, 55, 53, 0, 0xad3025],
    [20, 4, 125, 64, 72, 0.5, 0xdda12b],
  ]) {
    let period;
    for (const wing of [0, 1]) {
      const path = Array.from({ length: 360 }, (_, i) => {
        const a = i * PI / 180;
        return [cx + (rx + 11 * wing) * Math.cos(a), h + 6 * Math.sin(2 * a + 1) + 2.8 * wing, cz + (rz + 11 * wing) * Math.sin(a)];
      });
      const length = path.reduce((sum, p, i) => {
        const [x, y, z] = path[(i + 1) % path.length];
        return sum + Math.hypot(p[0] - x, p[1] - y, p[2] - z);
      }, 0);
      period ??= length / 26;
      flights.push({
        motion: { does: 'travel', tag: (start ? 'gold-' : 'red-') + (wing ? 'wing' : 'leader'), path, closed: true, speed: length / period, tilt: true, lean: 0.69, start: start - wing * 0.027, shadow: false },
        stripe, wing,
      });
    }
  }
  return flights;
}

function insignia(c) {
  for (const [color, r] of [['#192f4b', 0.56], ['#faf6e9', 0.49]]) {
    c.fillStyle = color;
    c.fillRect(-r * 1.72, -r * 0.35, r * 3.44, 0.68 * r);
  }
  c.fillStyle = '#192f4b';
  c.beginPath(); c.arc(0, 0, 0.56, 0, PI * 2); c.fill();
  c.fillStyle = '#faf6e9';
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.193 : 0.5;
    c.lineTo(Math.sin(i * PI / 5) * r, -Math.cos(i * PI / 5) * r);
  }
  c.closePath(); c.fill();
}

// Unroll the fuselage in metres along z and angle around it, so even the
// markings on the taper of the tail sit flush with the aluminium.
const hulls = new WeakMap();
function aluminium(kit) {
  if (hulls.has(kit)) return hulls.get(kit);
  const map = kit.texture(768, 320, (c) => {
    c.scale(768 / 9, 80);
    c.fillStyle = '#a4adb1'; c.fillRect(0, 0, 9, 4);
    c.fillStyle = '#9aa5a9'; c.fillRect(0, 1.28, 9, 1.44);
    for (const x of [0.8, 1.5, 2.26, 3.89, 4.65, 5.57, 6.46, 7.82, 8.44]) {
      c.fillStyle = '#525d61'; c.fillRect(x, 0, 0.012, 4);
      for (let i = 0; i < 80; i++) c.fillRect(x + 0.028, i / 20, 0.017, 0.017);
    }
    for (const y of [0.67, 1.28, 2.72, 3.33]) c.fillRect(0, y, 9, 0.012);
    c.fillStyle = '#424b35';
    for (const y of [0, 3.58]) c.fillRect(5.4, y, 3.38, 0.42);
    for (const s of [-1, 1]) {
      c.save();
      c.translate(3.08, 2 + s); c.scale(s * 0.7, -s * 0.84); insignia(c);
      c.fillStyle = '#303d49';
      c.font = 'bold .78px sans-serif'; c.fillText('K', s > 0 ? 1.33 : -1.93, 0.23);
      c.restore();
    }
  });
  const mat = kit.material({ map, roughness: 0.385, metalness: 0.415 });
  hulls.set(kit, mat);
  return mat;
}

// Paint the markings directly on the curved wing skin. One skin for both
// faces of all eight wings, with panel joints, service hatches and rivets.
const skins = new WeakMap();
function wingSkin(kit) {
  if (skins.has(kit)) return skins.get(kit);
  const map = kit.texture(768, 384, (c) => {
    c.scale(128, 128);
    c.fillStyle = '#b2b9bc';
    c.fillRect(0, 0, 6, 3);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? '#f5f2e5' : '#262934';
      c.fillRect(1.16 + i * 0.29, 0, 0.294, 3);
    }
    const line = (x, y, u, v, w = 0.01) => {
      c.strokeStyle = '#29333b99';
      c.lineWidth = w;
      c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke();
    };
    for (let i = 0; i < 9; i++) {
      const x = 0.63 + i * 0.59;
      line(x, 0, x, 3);
      c.fillStyle = '#18212788';
      for (let y = 0; y < 3; y += 0.065) c.fillRect(x + 0.033, y, 0.016, 0.016);
    }
    line(0, 0.55, 5.65, 1.18);
    line(0, 2.29, 5.4, 2.13, 0.026);
    line(2.99, 2.2, 2.99, 3, 0.024);
    c.fillStyle = '#303d52';
    c.fillRect(0.65, 0, 0.29, 3);
    for (const x of [2.67, 2.81, 2.95]) {
      c.fillStyle = '#59636a'; c.fillRect(x, 0.64, 0.08, 0.38);
    }
    c.translate(4.05, 1.57);
    insignia(c);
  });
  const mat = kit.material({ map, roughness: 0.36, metalness: 0.37 });
  skins.set(kit, mat);
  return mat;
}

// Sections run across the span. A rounded nose and a sharp trailing edge
// give the wing its changing thickness, even seen from below the table.
function foil(kit, b, side, sections, color, mat) {
  const curve = [[0, 0], [0.03, 0.55], [0.12, 0.88], [0.33, 1], [0.74, 0.5], [1, 0], [0.33, -0.65], [0.08, -0.55]];
  const g = kit.loft(sections.map(([x, y, front, back, d]) => curve.map(([u, v]) => [x * side, y + v * d, front + (back - front) * u])), 0xffffff);
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) uv.setXY(i, Math.abs(p.getX(i)) / 6, 0.5 + p.getZ(i) / 3);
  b.add(g, color, O, ONE, mat);
}

// Four blades repeat every quarter-turn. At low frame rates an opaque
// propeller can appear to stall or turn backwards. Fade the moving blades
// into their swept arcs, leaving crisp, solid blades when motion is off.
const props = new WeakMap();
function propeller(kit) {
  if (props.has(kit)) return props.get(kit);
  const blade = kit.material({ transparent: true, depthWrite: false, metalness: 0.21, roughness: 0.39,
    dress: { color: 'diffuseColor.a*=1.-.7*kWind;' } });
  const disc = kit.material({ transparent: true, depthWrite: false, side: kit.T.DoubleSide,
    dress: {
      common: 'varying vec2 sweep;',
      vertex: 'sweep=uv*2.-1.;',
      color: `
        float r=length(sweep);
        float angle=atan(sweep.y,sweep.x)-.27;
        float blade=.5+.5*cos(angle*4.);
        float coverage=smoothstep(.15,.23,r)*(1.-smoothstep(.97,1.,r));
        diffuseColor.rgb=mix(vec3(.016,.017,.024),vec3(.85,.51,.06),smoothstep(.91,.935,r));
        diffuseColor.a=kWind*coverage*(.058+.144*blade*blade+.092*(1.-r));`,
    },
  });
  const parts = { blade, disc };
  props.set(kit, parts);
  return parts;
}

export function fighter(kit, b, { stripe = 0x853428, wing = 0, wreck = false } = {}) {
  const f = kit.finish, metal = f.satin, steel = f.blackIron, dark = 0x243139, skin = wreck ? 0x66694d : 0xb9c0c2;
  const ring = ([z, w, h, y]) => Array.from({ length: 20 }, (_, i) => {
    const a = i * PI / 10;
    return [Math.sin(a) * w, y + Math.cos(a) * h, z];
  });
  const body = (profile, color, m = metal) => b.add(kit.loft(profile.map(ring), 0xffffff), color, O, ONE, m);
  const fuselage = kit.loft([[-4.86, 0.01, 0.02, 0.23], [-4.47, 0.125, 0.25, 0.22], [-3.65, 0.2, 0.34, 0.17],
    [-2.4, 0.33, 0.45, 0.09], [-1.25, 0.45, 0.6, 0], [-0.4, 0.5, 0.66, -0.025],
    [1, 0.5, 0.69, -0.055], [2.6, 0.46, 0.605, -0.01], [3.65, 0.38, 0.44, 0.01]].map(ring), 0xffffff);
  const { position, uv } = fuselage.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, (position.getZ(i) + 5) / 9, 1 - uv.getX(i));
  b.add(fuselage, wreck ? skin : 0xffffff, O, ONE, wreck ? metal : aluminium(kit));
  body([[3.62, 0.386, 0.448, 0.01], [3.86, 0.357, 0.36, 0.03], [3.88, 0.02, 0.03, 0.03]], stripe);
  // Underbelly cooler, chin intake and anti-glare panel on the cowling.
  body([[-2.15, 0.12, 0.14, -0.28], [-1.55, 0.31, 0.22, -0.55], [-0.55, 0.42, 0.27, -0.7], [0.13, 0.365, 0.2, -0.73]], skin);
  b.ball(0x17191a, [0, -0.73, 0.13], [0.32, 0.16, 0.045], steel);
  b.ball(0x181a1b, [0, -0.44, 3.575], [0.245, 0.106, 0.1], steel);
  // Canopy, headrest, hoops, windscreen and radio aerial.
  b.box(dark, [0, 0.66, -0.84], [0.45, 0.43, 0.2], steel, [-0.24, 0, 0]);
  b.ball(0x232e2e, [0, 0.543, -0.27], [0.39, 0.144, 0.936], f.matte);
  if (!wreck) {
    b.ball(0x55482b, [0, 0.672, -0.54], [0.225, 0.12, 0.19], f.matte);
    for (const s of [-1, 1]) {
      b.rod(0xc9ae6b, [0.15 * s, 0.727, -0.6], [0.095 * s, 0.678, -0.35], 0.029, f.matte, 5);
      b.cyl(0x2d2725, [0.125 * s, 0.832, -0.51], 0.065, 0.038, 'x', steel, 8);
    }
    b.ball(0xcd9463, [0, 0.798, -0.47], [0.106, 0.134, 0.128], f.matte);
    b.ball(0x65462e, [0, 0.866, -0.51], [0.128, 0.118, 0.143], f.matte);
    b.box(dark, [0, 0.845, -0.361], [0.19, 0.055, 0.053], steel);
  }
  const canopy = [[-1.6, 0.05, 0.08, 0.5], [-1.12, 0.27, 0.325, 0.555], [-0.55, 0.35, 0.444, 0.59],
    [0.22, 0.355, 0.408, 0.582], [0.73, 0.245, 0.13, 0.55], [0.8, 0.12, 0.1, 0.55]];
  if (!wreck) body(canopy, 0xaeccdd, f.tinted);
  for (const i of [1, 3, 4]) {
    const loop = ring(canopy[i]);
    for (let j = -5; j < 5; j++) b.rod(0x5c6664, loop[(20 + j) % 20], loop[(21 + j) % 20], 0.023, metal, 5);
  }
  b.rod(dark, [0, 0.51, -1.6], [0, 1.15, -1.74], 0.028, steel, 6);
  b.rod(dark, [0, 1.15, -1.74], [0, 1.74, -4.43], 0.009, steel, 4);
  // Fin and rudder in the plane of the fuselage.
  const fin = (pts, w, c) => b.add(profile(kit, pts, w), c, O, ONE, metal, [0, -PI / 2, 0]);
  fin([[-4.87, 0.18], [-4.81, 1.55], [-4.7, 1.79], [-4.32, 1.81], [-4.08, 1.63],
    [-3.67, 0.74], [-2.87, 0.44], [-3.08, 0.24]], 0.105, skin);
  fin([[-4.88, 0.33], [-4.815, 1.57], [-4.7, 1.79], [-4.43, 1.8], [-4.43, 0.32]], 0.115, stripe);
  for (const s of [-1, 1]) {
    const cut = wreck && s < 0;
    const sections = [[0.08, -0.364, 1.38, -1.21, 0.172], [0.76, -0.315, 1.32, -1.14, 0.155],
      [2.34, -0.18, 1.07, -0.973, 0.129], [4.94, 0.058, 0.662, -0.691, 0.091],
      [5.43, 0.103, 0.566, -0.636, 0.075], [5.56, 0.12, 0.4, -0.519, 0.05], [5.62, 0.133, 0.23, -0.26, 0.006]];
    foil(kit, b, s, cut ? sections.slice(0, 3) : sections, wreck ? skin : 0xffffff, wreck ? metal : wingSkin(kit));
    if (!cut) {
      b.stone(s > 0 ? 0xbd2021 : 0x2d814d, [5.56 * s, 0.123, 0.26], [0.095, 0.065, 0.152], metal);
      for (let i = 0; i < 3; i++) b.cyl(dark, [s * (2.71 + i * 0.14), -0.143 + i * 0.012, 0.985 - i * 0.02], 0.036, 0.233 - i * 0.025, 'z', steel, 7);
      if (wreck) beamCross(b, [s * 3.72, 0.058, 0], 0.98, [-PI / 2, -0.09 * s, 0], f.matte);
    }
    foil(kit, b, s, [[0.02, 0.29, -3.32, -4.65, 0.08], [1.73, 0.38, -3.69, -4.51, 0.048], [1.91, 0.395, -3.94, -4.394, 0.006]], skin, metal);
    b.rod(0x686f6f, [s * 0.22, 0.331, -4.32], [s * 1.79, 0.42, -4.32], 0.013, metal, 4);
    b.rod(skin, [s * 0.32, 0.494, -1.24], [s * 0.37, 0.489, 0.68], 0.037, metal, 6);
    for (let i = 0; i < 6; i++) b.rod(0x654942, [0.41 * s, 0.213, 1.98 + i * 0.202], [0.551 * s, 0.224, 1.8 + i * 0.202], 0.064, steel, 7);
    if (wreck) beamCross(b, [s * 0.399, 0.1, -1.95], 0.51, [0, s * PI / 2, 0], f.matte);
    else {
      for (let j = 0; j <= wing; j++) b.box(dark, [0.057 * s, 1.31 - j * 0.165, -4.171], [0.011, 0.098, 0.42], metal);
    }
  }
  b.cyl(0x24252a, [0, 0.03, 3.881], 0.33, 0.045, 'z', steel, 20);
  const hub = [0, 0.03, 3.97];
  kit.turned(b, stripe, hub, [[-0.085, 0.345], [0.1, 0.338], [0.33, 0.26], [0.515, 0.116], [0.55, 0]], 'z', metal, 20);
  const { blade, disc } = wreck ? { blade: metal } : propeller(kit);
  const blades = () => {
    if (disc) b.plane(0xffffff, hub, 3.32, 3.32, disc);
    for (let i = 0; i < 4; i++) b.stamp(hub, [0, 0, i * PI / 2 + 0.27], () => {
      const tip = wreck && i === 2 ? 0.85 : 1.59;
      b.rod(0x202126, [0, 0.24, 0], [0, 0.53, 0], 0.073, steel, 8);
      b.add(profile(kit, [[-0.059, 0.43], [0.069, 0.43], [0.12, 0.94], [0.087, tip], [-0.08, tip], [-0.143, 0.86]], 0.038), 0x23232a, O, ONE, blade, [0, 0.34, 0]);
      b.box(0xefbd3e, [0, tip, 0], [0.164, 0.123, 0.042], blade, [0, 0.34, 0]);
    });
  };
  if (wreck) blades();
  else b.move({ does: 'turn', axis: 'z', at: hub, seconds: 0.61 + wing * 0.024 }, blades);
}
