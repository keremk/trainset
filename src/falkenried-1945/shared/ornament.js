import { PI, ONE, O } from './shapes.js';

const iron = 0x282e2d, gold = 0xb18a42;
const dials = new WeakMap();

// Fired enamel and a double chapter ring. The town clocks have stopped,
// but the second hand still goes round at the station.
function dial(kit, station) {
  const group = dials.get(kit) ?? {};
  dials.set(kit, group);
  if (group[+station]) return group[+station];
  const map = kit.texture(256, 256, (c) => {
    c.fillStyle = station ? '#e5dec9' : '#1f292d';
    c.fillRect(0, 0, 256, 256);
    c.translate(128, 128);
    c.fillStyle = c.strokeStyle = station ? '#21282a' : '#e8c473';
    for (const r of [71, 108, 121]) {
      c.lineWidth = r===71 ? 1 : 2;
      c.beginPath(); c.arc(0, 0, r, 0, PI*2); c.stroke();
    }
    const roman = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    c.font = station ? 'bold 27px Arial, sans-serif' : 'bold 23px Georgia, serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 60; i++) {
      const hour = !(i%5);
      c.fillRect(hour ? -2.7 : -1, -119, hour ? 5.4 : 2, hour ? 11 : 6);
      if (hour) {
        const a = i*PI/30;
        c.save(); c.translate(0,-89); c.rotate(-a);
        c.fillText(station ? String(i/5 || 12) : roman[i/5], 0, 1, 38);
        c.restore();
      }
      c.rotate(PI/30);
    }
  });
  return group[+station] = kit.material({ map, roughness: 0.422, metalness: 0.217 });
}

export function clock(kit, b, at, radius, hour, minute, station = false, turn = 0) {
  const f = kit.finish, color = station ? iron : gold, hands = station ? 0x171b1c : 0xf4d17c;
  b.stamp(at, turn, radius, () => {
    kit.turned(b, color, O, [[-0.123, 0], [-0.123, 0.973], [-0.083, 1.032], [0.053, 1.032],
      [0.117, 0.979], [0.119, 0.923], [0.056, 0.895]], 'z', f.satin, 32);
    b.add(new kit.T.CircleGeometry(0.935, 40), 0xffffff, [0,0,0.071], ONE, dial(kit, station));
    const hand = (a, l, w, z) => b.stamp([0,0,z], [0,0,-a], () => {
      b.box(hands, [0,l*0.376,0], [w,l*1.193,0.025], f.satin);
      if (!station) b.box(hands, [0,l*0.715,0], [w*1.948,w*1.948,0.024], f.satin, [0,0,PI/4]);
    });
    hand((hour+minute/60)*PI/6, 0.563, 0.066, 0.108);
    hand(minute*PI/30, 0.82, 0.044, 0.138);
    if (station) b.move({ does: 'turn', axis: 'z', seconds: -60 }, () => {
      b.box(0x9a3225, [0,0.303,0.167], [0.017,1.072,0.019], f.satin);
      b.cyl(0x9a3225, [0,-0.165,0.167], 0.055, 0.024, 'z', f.satin, 10);
    });
    b.cyl(gold, [0,0,0.15], 0.083, 0.127, 'z', f.satin, 14);
  });
}

export function pendant(kit, b, at, size = 1) {
  const f = kit.finish;
  b.stamp(at, 0, size, () => {
    b.cyl(iron, [0,-0.257,0], 0.023, 0.553, 'y', f.satin, 7);
    kit.turned(b, 0x3c5143, O, [[-0.596, 0.088], [-0.596, 0.274], [-0.573, 0.292],
      [-0.557, 0.277], [-0.474, 0.097], [-0.386, 0.069], [-0.38, 0.026]], 'y', f.satin, 14);
    kit.turned(b, 0xffd294, O, [[-0.748, 0], [-0.723, 0.069], [-0.664, 0.116],
      [-0.598, 0.143], [-0.57, 0.119]], 'y', f.warm, 12);
    b.cyl(gold, [0,-0.408,0], 0.084, 0.052, 'y', f.satin, 10);
  });
}
