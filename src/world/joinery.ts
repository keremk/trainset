import * as T from 'three';
import { texture, random, TAU } from '../render/kit.ts';

// Bake small-scale age and gloss into shared, filterable maps. No separate
// meshes for individual tile chips, wood grain or the folds of a curtain.
function boards(vertical: boolean) {
  const n = 512,
    r = random(528);
  const map = texture(n, n, (c) => {
    if (vertical) {
      c.translate(n, 0);
      c.rotate(Math.PI * 0.5);
    }
    c.fillStyle = '#efece6';
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 1480; i++) {
      const y = r() * n,
        x = r() * n;
      c.strokeStyle = r() < 0.74 ? 'rgba(42,25,18,' + (0.03 + 0.22 * r()) + ')' : '#ffffffae';
      c.lineWidth = 0.25 + r() * 2.9;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x - 71, y - 4 + r() * 8, x - 22 - r() * 167, y + 3 * r());
      c.stroke();
    }
  });
  return new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.72 });
}
export const sillWood = boards(false),
  upright = boards(true);

// A painted curtain is visible behind the reflections. Its own light map
// can be dimmed for daytime without losing the interior at dusk.
function glazing(drapes: boolean) {
  const map = texture(192, 256, (c) => {
    const tone = c.createLinearGradient(0, 0, 0, 256);
    tone.addColorStop(0, '#677679');
    tone.addColorStop(0.4, '#514c40');
    tone.addColorStop(0.72, '#30281d');
    tone.addColorStop(1, '#655749');
    c.fillStyle = tone;
    c.fillRect(0, 0, 192, 256);
    c.fillStyle = '#c59955ad';
    c.fillRect(37, 34, 54, 132);
    c.fillStyle = '#482d1f';
    c.fillRect(61, 33, 5, 138);
    c.fillRect(37, 93, 55, 6);
    c.fillStyle = '#3d291b';
    c.fillRect(116, 57, 58, 150);
    c.fillRect(65, 186, 98, 17);
    if (drapes) {
      for (const s of [-1, 1]) {
        c.save();
        c.translate(s < 0 ? 192 : 0, 0);
        c.scale(s, 1);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(72, 0);
        c.bezierCurveTo(58, 65, 41, 95, 34, 151);
        c.lineTo(48, 256);
        c.lineTo(0, 256);
        c.closePath();
        c.clip();
        c.fillStyle = '#c7b895';
        c.fillRect(0, 0, 80, 256);
        for (let i = 0; i < 7; i++) {
          for (let j = 0; j < 3; j++) {
            c.strokeStyle = ['#5038294f', '#50382960', '#fff4dc67'][j];
            c.lineWidth = [7, 3, 3][j];
            c.beginPath();
            c.moveTo(i * 12 + j * 2, 0);
            c.quadraticCurveTo(i * 10 + j * 3, 87, i * 6 + j * 2, 151);
            c.lineTo(i * 9 + j * 2, 256);
            c.stroke();
          }
        }
        c.fillStyle = '#654127';
        c.fillRect(0, 147, 44, 6);
        c.restore();
      }
    }
    const sky = c.createLinearGradient(0, 40, 120, 168);
    sky.addColorStop(0, '#b4d4e061');
    sky.addColorStop(0.47, '#d7efff38');
    sky.addColorStop(0.48, '#d7efff06');
    sky.addColorStop(1, '#37555923');
    c.fillStyle = sky;
    c.fillRect(0, 0, 192, 256);
    c.strokeStyle = '#1f181377';
    c.lineWidth = 19;
    c.strokeRect(0, 0, 192, 256);
  });
  return new T.MeshStandardMaterial({
    map,
    color: 0xbbc5c6,
    roughness: 0.219,
    metalness: 0.18,
    emissive: 0xffad59,
    emissiveIntensity: 0.07,
    emissiveMap: map,
  });
}
export const pane = glazing(false),
  curtains = glazing(true);
export function interior(dusk: boolean) {
  pane.emissiveIntensity = dusk ? 2.45 : 0.067;
  curtains.emissiveIntensity = dusk ? 1.83 : 0.054;
}

export function limewash(grain: T.Texture) {
  const r = random(90771);
  const map = texture(768, 512, (c) => {
    c.fillStyle = '#f9f6f1';
    c.fillRect(0, 0, 768, 512);
    c.globalAlpha = 0.52;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 3; i++)
        c.drawImage(grain.image as HTMLCanvasElement, i * 256, j * 256, 256, 256);
    c.globalAlpha = 1;
    const edge = c.createLinearGradient(0, 0, 0, 512);
    edge.addColorStop(0, '#382812aa');
    edge.addColorStop(0.19, '#5436210a');
    edge.addColorStop(0.71, '#a2643004');
    edge.addColorStop(0.97, '#5637164d');
    c.fillStyle = edge;
    c.fillRect(0, 0, 768, 512);
    for (let i = 0; i < 180; i++) {
      const x = r() * 768,
        y = r() * 512,
        w = 8 + r() * 82;
      const tint = c.createRadialGradient(x, y, 0, x, y, w);
      tint.addColorStop(0, r() > 0.46 ? '#5c3a2513' : '#fffdf537');
      tint.addColorStop(1, '#76493000');
      c.fillStyle = tint;
      c.fillRect(x - w, y - w, 2 * w, 2 * w);
    }
    for (let i = 0; i < 1300; i++) {
      const x = r() * 768,
        edge = r() > 0.64;
      c.fillStyle = 'rgba(78,57,36,' + (0.017 + r() * 0.053) + ')';
      c.fillRect(x, edge ? 0 : 512, 1 + r() * 6, (edge ? 1 : -1) * r() * 104);
    }
  });
  return new T.MeshStandardMaterial({
    map,
    bumpMap: grain,
    bumpScale: 0.013,
    vertexColors: true,
    roughness: 0.93,
  });
}

const wide = 24,
  deep = 16;
function pantiles() {
  const rn = random(900),
    w = wide * 32,
    h = deep * 40;
  const map = texture(w, h, (c) => {
    const image = c.createImageData(w, h);
    // Every tile has the same rolled profile. Calculate the shadows once
    // and vary only the clay colour, chips and deposits across the roof.
    const shade = new Float64Array(32 * 40);
    for (let v = 0; v < 40; v++)
      for (let u = 0; u < 32; u++)
        shade[v * 32 + u] =
          26 * Math.cos(TAU * (u / 32 - 0.19)) +
          6 * Math.cos(u * 0.42) -
          36 * Math.exp(-v * 0.152) -
          49 * Math.exp(-((u - 27) ** 2) * 0.34);
    for (let j = 0; j < deep; j++)
      for (let i = 0; i < wide; i++) {
        const hue = rn() - 0.5,
          tone = rn() * 31 - 15,
          chip = rn() * 30,
          shift = rn() * TAU;
        for (let v = 0; v < 40; v++)
          for (let u = 0; u < 32; u++) {
            const mineral = (rn() - 0.5) * 34 + Math.sin(shift + u * 0.36 + v * 0.056) * 9;
            let light = 190 + tone + shade[v * 32 + u] + mineral;
            if (v >= 34) {
              const edge = v + 0.64 * Math.cos(u * 0.19 + shift);
              if (edge > 35.9) light *= edge > 37.64 ? 0.39 : 1.28;
              if (edge > 34 && Math.abs(u - chip) < rn() * 2) light *= 0.63;
            }
            const k = 4 * ((j * 40 + v) * w + i * 32 + u);
            image.data[k] = light + 9 + hue * 19;
            image.data[k + 1] = light + 3;
            image.data[k + 2] = light - 7 - hue * 17;
            image.data[k + 3] = 255;
          }
      }
    c.putImageData(image, 0, 0);
  });
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.048,
    roughness: 0.77,
    vertexColors: true,
  });
}
export const roofTiles = pantiles();

// One indexed surface per slope. Give the visible eaves a scalloped edge,
// and model the overlapping courses so each sheds a narrow shadow.
export function courses(width: number, span: number, side: number) {
  const cols = Math.round(width / 0.266),
    rows = Math.round(span / 0.34);
  const g = new T.PlaneGeometry(width, span, cols * 3, rows * 2);
  const { position, uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i) * cols;
    const row = Math.round((side > 0 ? 1 - uv.getY(i) : uv.getY(i)) * 2 * rows);
    const lip = row % 2;
    const v = (row + lip * 0.87) / 2;
    const roll = 0.012 * Math.cos(TAU * (u - 0.19));
    position.setY(i, side * span * (0.5 - v / rows));
    position.setZ(i, 0.039 * lip + roll + 0.014);
    uv.setXY(i, u / wide, 1 - v / deep);
  }
  g.computeVertexNormals();
  return g;
}
