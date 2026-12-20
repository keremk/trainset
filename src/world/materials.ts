import * as T from 'three';
import { texture, random, TAU } from '../render/kit.ts';

export function pebbles() {
  const rnd = random(124);
  const tex = texture(512, 512, (c) => {
    c.fillStyle = '#504136';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 10600; i++) {
      const x = rnd() * 512,
        y = rnd() * 512,
        r = 1.6 + rnd() * 4.6,
        tone = 31 + rnd() * 41;
      const shape = new Path2D();
      for (let j = 0; j < 6; j++) {
        const a = (TAU * (j + 0.45 * rnd())) / 6;
        shape.lineTo(Math.cos(a) * r * (0.7 + rnd() * 0.48), Math.sin(a) * r);
      }
      shape.closePath();
      for (const dx of x < 8 ? [0, 512] : x > 504 ? [0, -512] : [0])
        for (const dy of y < 8 ? [0, 512] : y > 504 ? [0, -512] : [0]) {
          c.save();
          c.translate(x + dx, y + dy);
          c.fillStyle = 'rgba(25,18,12,.69)';
          c.translate(1, 1.9);
          c.fill(shape);
          c.translate(-1, -1.9);
          c.fillStyle = 'hsl(' + (19 + rnd() * 15) + ',11%,' + tone + '%)';
          c.fill(shape);
          c.strokeStyle = 'rgba(25,15,12,.34)';
          c.lineWidth = 0.9;
          c.stroke(shape);
          c.restore();
        }
    }
  });
  return new T.MeshStandardMaterial({
    map: tex,
    color: 0xc3bbaa,
    bumpMap: tex,
    bumpScale: 0.335,
    roughness: 0.96,
    vertexColors: true,
  });
}

export function granules(seed: number) {
  const rnd = random(seed);
  return texture(512, 512, (c) => {
    const d = c.createImageData(512, 512);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = 112 + rnd() * 103 + rnd() * 35;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    c.putImageData(d, 0, 0);
    for (let i = 0; i < 14500; i++) {
      const x = rnd() * 512,
        y = rnd() * 512;
      c.strokeStyle = rnd() > 0.4 ? 'rgba(75,54,23,.32)' : 'rgba(255,251,202,.49)';
      c.lineWidth = 0.4 + 2 * rnd();
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + rnd() * 5 - 2.5, y + rnd() * 4);
      c.stroke();
    }
  });
}

export function timber() {
  const rnd = random(2290);
  const t = texture(1024, 256, (c) => {
    c.fillStyle = '#be925c';
    c.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 3200; i++) {
      const y = rnd() * 256,
        x = rnd() * 1024;
      c.fillStyle = rnd() > 0.4 ? 'rgba(81,43,9,.087)' : 'rgba(255,232,174,.27)';
      c.fillRect(x, y, rnd() * 365, 0.2 + rnd() * 1.7);
    }
    for (let i = 0; i < 8; i++) {
      c.fillStyle = 'rgba(98,52,16,.47)';
      c.fillRect(0, i * 32, 1024, 3);
      c.fillStyle = 'rgba(240,198,154,.5)';
      c.fillRect(0, i * 32 + 4, 1024, 2);
    }
  });
  return new T.MeshStandardMaterial({ map: t, roughness: 0.61 });
}

export function masonry(width = 16, height = 12, seed = 423) {
  const rnd = random(seed);
  const tex = texture(1024, 512, (c) => {
    c.fillStyle = '#695953';
    c.fillRect(0, 0, 1024, 512);
    for (let j = 0; j < height; j++)
      for (let i = -1; i < width; i++) {
        const w = 1024 / width,
          h = 512 / height;
        const x = (i + 0.5 * (j % 2)) * w,
          y = j * h;
        c.fillStyle =
          'hsl(' + (23 + rnd() * 14) + ',' + (9 + 8 * rnd()) + '%,' + (42 + 24 * rnd()) + '%)';
        c.beginPath();
        c.roundRect(x + 1.6, y + 1.6, w - 3.2, h - 3.2, 3 + rnd() * 4);
        c.fill();
        c.fillStyle = 'rgba(255,244,197,.37)';
        c.fillRect(x + 5, y + 2, w - 10, 2.4);
        c.fillStyle = 'rgba(30,21,17,.4)';
        c.fillRect(x + 5, y + h - 5, w - 10, 3);
      }
    const data = c.getImageData(0, 0, 1024, 512);
    for (let i = 0; i < data.data.length; i += 4) {
      const n = (rnd() - 0.5) * 53;
      for (let j = 0; j < 3; j++) data.data[i + j] += n;
    }
    c.putImageData(data, 0, 0);
  });
  return new T.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 0.34,
    vertexColors: true,
    roughness: 0.9,
  });
}
