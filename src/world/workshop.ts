import * as T from 'three';
import { texture, random, TAU, PI } from '../render/kit.ts';
import type { Look } from '../project/format.ts';

const isRectangle = (shape: Look['shade']['shape']): shape is readonly [number, number, number, number] =>
  typeof shape[0] === 'number';

// The walls stay outside a table that is longer than the starters.
export const roomRadius = (half: { x: number; z: number }) => Math.max(171, Math.hypot(half.x, half.z) * 1.3);

// A distant, defocused workshop panorama painted locally. The actual model and tabletop are 3D.
export function workshop(scene: T.Scene, shade: Look['shade'], half = { x: 0, z: 0 }) {
  const w = 4096,
    h = 768,
    r = random(3546);
  const mural = texture(w, h, (c) => {
    const rect = (x: number, y: number, width: number, height: number, color: string) => {
      c.fillStyle = color;
      c.fillRect(x, y, width, height);
    };
    const light = (x: number, y: number, rad: number, col: string, blur = 0) => {
      c.shadowColor = col;
      c.shadowBlur = blur;
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, rad, 0, TAU);
      c.fill();
      c.shadowBlur = 0;
    };
    rect(0, 0, w, h, '#4e3727');
    const wood = ['#77503b', '#5b3824', '#714731', '#99633f', '#50311e', '#9e714f'];
    const pick = (a: string[]) => a[Math.floor(r() * a.length)];
    for (let i = 0; i < 82; i++) {
      rect(i * 50, 0, 49, h, pick(wood));
      rect(i * 50, 0, 7, h, '#56381f');
    }
    const shade = c.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, 'rgba(9,8,7,.98)');
    shade.addColorStop(0.31, 'rgba(43,27,13,.4)');
    shade.addColorStop(0.71, 'rgba(30,18,8,.28)');
    shade.addColorStop(1, '#362213');
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      const x = r() * w,
        y = r() * 200 + 195;
      light(x, y, 4 + 10 * r(), 'rgba(255,221,157,.77)', 22);
    }
    for (const x of [165, 1251, 2343, 3515]) {
      rect(x - 19, 137, 383, 396, '#392c20');
      rect(x - 9, 148, 363, 368, '#996944');
      const sky = c.createLinearGradient(0, 140, 0, 521);
      sky.addColorStop(0, '#deb778');
      sky.addColorStop(0.48, '#feebbc');
      sky.addColorStop(1, '#788867');
      c.fillStyle = sky;
      c.fillRect(x, 157, 345, 346);
      for (let j = 0; j < 142; j++)
        light(
          x + 12 + r() * 315,
          312 + 184 * r(),
          3 + 18 * r(),
          pick(['#b2a25f80', '#59674b80', '#fffbd0a0', '#fffde7a2', '#f1b85a9a']),
        );
      for (let j = 0; j < 3; j++) rect(x + 81 + j * 87, 148, 12, 363, '#715137');
      for (let j = 0; j < 2; j++) rect(x - 8, 238 + j * 143, 361, 12, '#63442c');
      rect(x - 37, 516, 424, 17, '#483225');
      rect(x - 37, 513, 425, 5, '#ffb666');
      light(x + 76, 252, 31, '#fff6d2', 103);
    }
    for (const x of [577, 1819, 2798, 3920]) {
      const shelfWidth = x === 3920 ? 172 : 389;
      rect(x, 180, shelfWidth, 392, '#36291f');
      rect(x + 15, 177, shelfWidth - 30, 389, '#201e1c');
      for (let j = 0; j < 4; j++) {
        const y = 275 + j * 83;
        for (let xx = x + 23; xx < x + shelfWidth - 42; ) {
          const width = 15 + r() * 19,
            height = 18 + r() * 49;
          rect(
            xx,
            y - height,
            width,
            height,
            pick([
              '#836a4d',
              '#40392f',
              '#604130',
              '#846448',
              '#404b48',
              '#41241c',
              '#887c67',
              '#742719',
              '#a28f62',
              '#4b5d58',
            ]),
          );
          rect(xx + 3, y - height + 6, 3, height - 11, 'rgba(247,223,174,.27)');
          rect(xx + 1, y - height + height * 0.56, width - 2, 8, 'rgba(232,222,193,.47)');
          rect(xx, y - height - 2, width, 6, pick(['#aa956d', '#3a2a19', '#635444']));
          xx += width + 3 + r() * 8;
        }
        rect(x + 3, y, shelfWidth - 6, 9, '#765035');
        rect(x + 16, y + 11, shelfWidth - 29, 9, '#110f0d');
      }
    }
    for (const x of [45, 1070, 1695, 2253, 3350]) {
      for (let j = 0; j < 16; j++) {
        const u = x + r() * 52,
          v = 428 + r() * 88;
        c.save();
        c.translate(u, 560);
        c.rotate(-0.43 + r() * 0.86);
        rect(0, v - 560, 4, 563 - v, pick(['#d0a062', '#a15f2d', '#d5a35b', '#502c1d']));
        rect(-1, v - 576, 7, 26, '#bab5a7');
        rect(-3, v - 599, 11, 26, '#463421');
        c.restore();
      }
      rect(x - 10, 515, 73, 71, '#645f56');
      rect(x - 13, 512, 78, 6, '#cfbda5');
      rect(x, 519, 14, 66, '#90877b');
    }
    rect(0, 581, 4096, 187, '#281a11');
    const copy = document.createElement('canvas');
    copy.width = w;
    copy.height = h;
    copy.getContext('2d')!.drawImage(c.canvas, 0, 0);
    c.filter = 'blur(8px)';
    c.drawImage(copy, 0, 0);
    c.filter = 'none';
  });
  const mat = new T.MeshBasicMaterial({ map: mural, side: T.BackSide, fog: false });
  const backdrop = new T.CylinderGeometry(171, 171, 811, 96, 1, true);
  // A portrait overview can look across the top of the original panorama.
  // Extend its top row above the shelves without stretching the room.
  const uv = backdrop.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * 811) / 211);
  mural.wrapT = T.ClampToEdgeWrapping;
  const room = new T.Mesh(backdrop, mat);
  room.position.y = 344;
  room.rotation.y = -0.09;
  room.renderOrder = 8;
  const wider = roomRadius(half) / 171;
  room.scale.set(wider, 1, wider);
  scene.add(room);
  const top = texture(1024, 512, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = 'hsl(' + (23 + r() * 4) + ' 45% ' + (28 + r() * 7) + '%)';
      c.fillRect(0, i * 64, 1024, 64);
      c.fillStyle = '#422310';
      c.fillRect(0, i * 64, 1024, 1.3);
      for (let j = 0; j < 160; j++) {
        c.fillStyle = r() > 0.5 ? 'rgba(26,13,9,.087)' : 'rgba(242,176,112,.086)';
        c.fillRect(r() * 1024, i * 64 + r() * 64, 20 + r() * 326, 0.36 + r());
      }
    }
  });
  top.repeat.set(10, 10);
  const floor = new T.Mesh(
    new T.PlaneGeometry(1440, 1440),
    new T.MeshStandardMaterial({ map: top, roughness: 0.65 }),
  );
  floor.rotation.x = -PI / 2;
  floor.position.y = -10.211;
  floor.receiveShadow = true;
  floor.renderOrder = 7;
  scene.add(floor);
  const occlusion = texture(512, 320, (c) => {
    c.shadowBlur = 24;
    c.shadowColor = 'black';
    c.fillStyle = 'black';
    const { shape } = shade;
    if (isRectangle(shape)) {
      c.fillRect(...shape);
      return;
    }
    c.beginPath();
    shape.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  });
  const contact = new T.Mesh(
    new T.PlaneGeometry(...shade.size),
    new T.MeshBasicMaterial({ map: occlusion, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  contact.position.y = -10.203;
  contact.rotation.x = -PI / 2;
  scene.add(contact);
  // Pictures of the table alone leave these out.
  room.name = floor.name = contact.name = 'Workshop';
  return (dusk: boolean) => {
    mat.color.setScalar(dusk ? 0.126 : 0.71);
    floor.material.color.setScalar(dusk ? 0.38 : 0.77);
  };
}
