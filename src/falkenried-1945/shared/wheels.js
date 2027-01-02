import { PI, ONE, O } from './shapes.js';

// Shade between the axles, inside the wheelbase. Moving vehicles already
// get an automatic shadow with their path.
export function underbody(kit, b, length, width) {
  b.plane(0, [0, 0.036, 0], length, width, kit.finish.shadow, [-PI / 2, 0, 0]);
}

// Pressed centres, recesses and the ring of nuts on the wheel face.
// One small transfer per set of wheels, including the ones that turn.
const finishes = new WeakMap();
function transfer(kit, key, w, h, draw) {
  if (!finishes.has(kit)) finishes.set(kit, {});
  const set = finishes.get(kit);
  return set[key] ??= kit.material({ map: kit.texture(w, h, draw), roughness: 0.53, metalness: 0.24 });
}

function rim(kit) {
  return transfer(kit, 'rim', 128, 128, (c) => {
    c.translate(64, 64);
    const spot = (x, y, r, color) => {
      c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fillStyle = color; c.fill();
    };
    c.fillStyle = '#d4cbbf'; c.fillRect(-64, -64, 128, 128);
    spot(0, 0, 61, '#8b857e');
    spot(0, 0, 56, '#393635');
    spot(0, 0, 54, '#d4d0c8');
    for (let i = 0; i < 8; i++) {
      c.rotate(PI / 4);
      spot(0, 44, 9.5, '#fff5dd'); spot(0, 43, 9, '#191b19');
      spot(10, 26, 5, '#4e4b46'); spot(10, 25, 3.8, '#fff2d6');
    }
    spot(0, 0, 20, '#39332f');
  });
}

function plates(kit) {
  return transfer(kit, 'plates', 64, 192, (c) => {
    c.fillStyle = '#241f1d'; c.fillRect(0, 0, 64, 192);
    c.fillStyle = '#514b40'; c.fillRect(4, 0, 56, 192);
    c.fillStyle = '#70685a'; c.fillRect(10, 0, 42, 192);
    c.fillStyle = '#393631'; c.fillRect(7, 62, 50, 68);
    c.lineWidth = 6;
    for (const [col, x] of [['#252322', 28], ['#b2a791', 34]]) {
      c.strokeStyle = col; c.beginPath(); c.moveTo(x, 58); c.lineTo(x - 15, 96); c.lineTo(x, 134); c.stroke();
    }
    for (const y of [15, 44, 148, 177]) {
      c.fillStyle = '#2c2926'; c.fillRect(16, y - 10, 32, 20);
      c.fillStyle = '#ada391'; c.beginPath(); c.arc(32, y, 7, 0, PI * 2); c.fill();
    }
  });
}

export function runningGear(kit, b, color, m, moving, wreck = false) {
  const f = kit.finish, metal = f.satin;
  const roll = (x, y, r, draw) => moving ? b.move({
    does: 'step', joint: 'wheel', at: [x, y, 0], axis: [0, 0, -1], stride: 2 * PI * r,
  }, draw) : draw();

  function centre(r, face, hub, sides) {
    b.add(new kit.T.CircleGeometry(r, sides), wreck ? 0x453731 : color, [0, 0, face], ONE, rim(kit));
    kit.turned(b, wreck ? 0x302725 : color, [0, 0, face],
      [[-0.01, r * 0.34], [hub * 0.74, r * 0.31], [hub, r * 0.24], [hub, 0]], 'z', m, 8);
  }

  function tyre(x, r, z, w, wheelbase) {
    const half = w / 2;
    const spin = () => roll(x, r, r, () => b.stamp([x, r, z], z < 0 ? PI : 0, () => {
      kit.turned(b, 0x292827, O, [[-half, 0], [-half, r * 0.86], [-half * 0.77, r * 0.955],
        [half * 0.77, r * 0.955], [half, r * 0.862], [half, r * 0.65], [half * 0.88, r * 0.59]], 'z', f.matte, 20);
      for (let i = 0; i < 20; i++) {
        const a = i * PI / 10;
        b.box(0x302e2b, [Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, 0],
          [r * 0.096, r * 0.203, w * 0.89], f.matte, [0, 0, a]);
      }
      centre(r * 0.635, half * 0.944, 0.048, 20);
    }));
    if (moving && wheelbase)
      b.move({ does: 'step', joint: 'steer', at: [x, r, z], wheelbase, angle: 0.56 }, spin);
    else spin();
  }

  function wheel(x, y, z, r, width, drive = false) {
    roll(x, y, r, () => b.stamp([x, y, z], z < 0 ? PI : 0, () => {
      const w = width / 2;
      b.cyl(drive ? 0x65594a : 0x2a2926, O, r, width, 'z', f.matte, 14);
      centre(r * (drive ? 0.93 : 0.81), w + 0.004, 0.031, 14);
      if (drive) for (let i = 0; i < 12; i++) {
        const a = i * PI / 6;
        b.box(0x736658, [r * Math.cos(a), r * Math.sin(a), w * 0.67], [0.073, 0.066, 0.063], metal, [0, 0, a]);
      }
    }));
  }

  // A continuous bevelled belt. The bottom runs from the idler to the drive
  // wheel. Give it a whole number of pitches so the join is invisible.
  function track(pts, z, width, step = 0.2) {
    const n = pts.length, lengths = [0];
    const sections = [...pts, pts[0]].map(([x, y], i) => {
      const [x0, y0] = pts[(i + n - 1) % n], [x1, y1] = pts[(i + 1) % n];
      if (i) lengths.push(lengths[i - 1] + Math.hypot(x - x0, y - y0));
      const a = Math.atan2(y - y0, x - x0), q = Math.atan2(y1 - y, x1 - x);
      const dx = (Math.sin(a) + Math.sin(q)) / 2, dy = -(Math.cos(a) + Math.cos(q)) / 2;
      return [[-0.034, -0.5], [0.019, -0.5], [0.041, -0.436], [0.041, 0.436], [0.019, 0.5], [-0.034, 0.5]]
        .map(([h, s]) => [x + h * dx, y + h * dy, z + s * width]);
    });
    const length = lengths[n], pitch = length / Math.round(length / step);
    const belt = kit.loft(sections, 0xffffff), uv = belt.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, lengths[Math.floor(i / 7)] / pitch, (i % 7) / 6);
    const draw = () => b.add(belt, wreck ? 0x8e796c : 0xffffff, O, ONE, plates(kit));
    if (moving) b.move({ does: 'step', joint: 'belt', stride: pitch }, draw);
    else draw();
  }
  return { tyre, wheel, track };
}
