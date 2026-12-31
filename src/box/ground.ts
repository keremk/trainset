// The land. The author gives its natural height; tracks, platforms, water and roads
// shape it, so that no hill ever stands in the way of a train.
import * as T from 'three';
import { Batch, Surface, matte, smooth, type V } from '../render/kit.ts';
import { masonry, timber } from '../world/materials.ts';
import { noise } from '../world/fields.ts';
import { groundTile } from '../world/soil.ts';
import type { Deck } from './wire.ts';
import type { TrackView, OnTrack } from './track.ts';
import { dress } from './dress.ts';

export type Rgb = [number, number, number];
export type Paint = T.ColorRepresentation | Rgb;
const ink = new T.Color();
// The same few colors come back for every corner of the land and every blade of grass.
const mixed = new Map<Exclude<Paint, Rgb>, Rgb>();
export function rgb(paint: Paint): Rgb {
  if (Array.isArray(paint)) return paint;
  let own = mixed.get(paint);
  if (!own) {
    ink.set(paint);
    if (mixed.size > 4000) mixed.clear();
    mixed.set(paint, (own = [ink.r, ink.g, ink.b]));
  }
  return [own[0], own[1], own[2]];
}
export function blend(a: Paint, b: Paint, share: number): Rgb {
  const p = rgb(a),
    q = rgb(b),
    t = Math.min(1, Math.max(0, share));
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
}

export interface Path {
  points: { x: number; z: number; y: number; dx: number; dz: number; s: number }[];
  width: number;
  length: number;
  closed?: boolean;
  // How far a point is from the middle of the path, where along it, and on which side
  near: (x: number, z: number) => { distance: number; s: number; side: number; x: number; z: number };
}
export interface Tunnel {
  // A point on the track near the middle of the tunnel, and how long it is
  near: [number, number];
  length: number;
  // Portal stone
  color?: Paint;
}
export interface Leveled {
  x: number;
  z: number;
  width: number;
  depth: number;
  turn?: number;
  // Height of the flat area. Without it the land's own height in the middle.
  y?: number;
  // Metres over which the land returns to its natural shape
  soft?: number;
}
export interface GroundWish {
  height?: (x: number, z: number) => number;
  // One color, or one for each point
  color?: Paint | ((x: number, z: number, land: { y: number; slope: number; rail: number }) => Paint);
  // Color of the stone on steep slopes, or false for none
  rock?: Paint | false;
  // Strength of the surface pattern and of its relief, 1 by default
  grain?: number;
  relief?: number;
  skin?: T.Material;
  cell?: number;
  // Up to this height above the land a track lies on an embankment. Higher up it stands on piers.
  fill?: number;
  level?: (Leveled | Path)[];
  tunnels?: Tunnel[];
  // How much of the land lies under snow, from 0 to 1. Steep rock stays free.
  snow?: number;
  edge?: Paint;
}
export function inside(outline: [number, number][], x: number, z: number) {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, az] = outline[i],
      [bx, bz] = outline[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}

const isPath = (o: Leveled | Path): o is Path => 'points' in o;

// Soil, turf, sand or snow in the author's color, with stone where the land is steep.
// It uses the same painted tile as the built-in valley, laid from three sides.
let tile: T.Texture | undefined;
export interface SoilWish {
  // How strongly the surface varies, and how rough it looks in low light
  grain?: number;
  relief?: number;
  rough?: number;
  // Color of the stone on steep slopes, or false for none
  rock?: Paint | false;
  snow?: number;
}
// The broad patterns, wider than about a metre. How far the tile is bent, two kinds of patches
// that show from afar, and how rich the earth is.
const broad = (at: string) => `
  vec2 bend=${at}.xz*.043+${at}.y*.03, patchy=${at}.xz+${at}.y*vec2(.7,-.6), rich=${at}.xz*.07+${at}.y*.09+3.;
  soilBend=1.7*vec3(kNoise(bend),kNoise(bend+17.)*.6,kNoise(bend+31.));
  soilWide=vec3(soilTwo(patchy*.27),soilTwo(mat2(.8,.6,-.6,.8)*patchy*.83+11.),soilTwo(rich));`;
// "fine" is for land whose corners stand closer together than these patterns are wide. It works
// them out at the corners, which saves half of the time that a pixel takes.
export function soil({ grain = 1, relief = 1, rough = 0.95, rock = 0x8f8474, snow = 0 }: SoilWish = {}, fine = false) {
  tile ??= groundTile();
  // Every pixel of the land runs this, so leave out what the wish does not need.
  const stones = rock !== false,
    snowy = snow > 0;
  return dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: rough }), {
    uniforms: {
      soilMap: tile,
      soilGrain: grain,
      soilRelief: relief,
      soilRock: new T.Color(...rgb(rock || 0)),
      soilSnow: snow,
    },
    ...(fine ? { vertex: broad('transformed') } : {}),
    common: `
      ${fine ? 'varying ' : ''}vec3 soilBend;
      ${fine ? 'varying ' : ''}vec3 soilWide;
      float soilTwo(vec2 p){ return .64*kNoise(p)+.36*kNoise(mat2(1.6,1.2,-1.2,1.6)*p); }
      // Height of the surface pattern and depth of the snow. The color finds them, the relief uses them.
      float soilHigh, soilDeep;
      vec3 soilSides(){
        vec3 n=kUp*kUp; n*=n; n/=n.x+n.y+n.z;
        n=max(n-.012,0.); return n/(n.x+n.y+n.z);
      }
      // The tile from up to three sides. Level ground needs one of them.
      vec3 soilTile(vec3 p, vec3 dx, vec3 dy, vec3 side){
        vec3 c=vec3(0.);
        if(side.y>0.) c+=textureGrad(soilMap,p.xz,dx.xz,dy.xz).rgb*side.y;
        if(side.x>0.){ vec2 s=vec2(.81,1.34); c+=textureGrad(soilMap,p.zy*s,dx.zy*s,dy.zy*s).rgb*side.x; }
        if(side.z>0.){ vec2 s=vec2(.89,1.34); c+=textureGrad(soilMap,p.xy*s,dx.xy*s,dy.xy*s).rgb*side.z; }
        return c;
      }
      // Snow lies where the ground is flat enough, and drifts into hollows of the rock.
      float snowTone(){
        vec2 q=kPos.xz+kPos.y*vec2(.34,-.79);
        return (kFbm(q*.14)-.5)*1.3+(kFbm(mat2(.76,.65,-.65,.76)*q*.49+7.)-.5)+.5*(kFbm(q*1.84)-.5)*kSeen(.5);
      }`,
    color: `
      ${fine ? '' : broad('kPos')}
      // Bend the tile over long distances, so that it never shows as a repeating pattern.
      vec3 side=soilSides(), p=kPos*.185+soilBend;
      p.y+=.109*p.x-.061*p.z;
      vec3 dx=dFdx(p), dy=dFdy(p);
      vec3 pattern=soilTile(p,dx,dy,side), chips=soilTile(p*3.31,dx*3.31,dy*3.31,side), wide=soilTile(p.zyx*.29+.37,dx.zyx*.29,dy.zyx*.29,side.zyx);
      soilHigh=pattern.r*.11+chips.r*.035; soilDeep=0.;
      // Seen from across the table, the tile shows its rhythm and not its detail. Patches that
      // never repeat take over there, with the same average.
      float afar=.92*(1.-kSeen(.3));
      if(afar>0.){
        // The average of the tile, which is always painted the same way
        vec3 mean=vec3(.509,.547,.512);
        pattern=mix(pattern,mean+vec3(.7,.55,.24)*(soilWide.x-.5),afar);
        chips=mix(chips,mean+vec3(.5,.42,.2)*(soilWide.y-.5),afar);
      }
      float broad=soilWide.z, field=pattern.r*.32+wide.r*.36+chips.r*.22+.1*broad;
      float earth=(.23+1.59*pattern.b)*(.74+.53*field)*(.55+.84*chips.g)*(.86+.28*broad);
      vec3 turf=diffuseColor.rgb*mix(1.,earth,soilGrain);
      diffuseColor.rgb=turf;
      ${
        stones
          ? `float steep=sqrt(max(0.,1.-kUp.y*kUp.y))/max(.05,kUp.y);
      float stony=smoothstep(.19,.83,smoothstep(.5,1.35,steep)+(field-.5)*1.4*smoothstep(.2,.6,steep)+.3*(chips.g-.5));
      if(stony>0.){
        // Beds of uneven thickness that fade in and out, and cracks across them
        float bed=kPos.y*.62+1.9*kNoise(kPos.xz*.061+kPos.y*.05)+.55*field+.21*chips.r;
        bed+=.42*sin(bed*1.7);
        float fracture=(1.-smoothstep(.02,.2,abs(fract(bed)-.5)))*(1.-smoothstep(.056,.41,fwidth(bed)))*smoothstep(.34,.7,wide.g+.5*kNoise(kPos.xz*.19+kPos.y*.23)-.12);
        float joint=(side.x>side.z?kPos.z:kPos.x)*.33+1.3*kNoise(kPos.zx*.13+kPos.y*.17)+.3*field+.37*floor(bed);
        fracture=max(fracture,.8*(1.-smoothstep(.015,.12,abs(fract(joint)-.5)))*(1.-smoothstep(.056,.41,fwidth(joint)))*smoothstep(.5,.72,chips.g+.3*wide.r));
        vec3 stone=soilRock*(.42+1.15*smoothstep(.17,.8,field))*(.5+.68*pattern.g+.55*wide.g)*(.52+1.08*chips.g)*(1.-.55*fracture);
        diffuseColor.rgb=mix(turf,mix(stone,mix(turf*1.2,stone,min(1.,soilSnow*1.5)),smoothstep(.55,.78,field+.38*(chips.g-.5)+.25*kUp.y-.1*stony)),stony);
      }`
          : ''
      }
      ${
        snowy
          ? `float lying=soilSnow;
      #ifdef SEASON
        // The turf below the snow of the author was never meant to be seen.
        lying*=1.-sea.w;
        vec3 meadow=mix(vec3(.115,.13,.036),vec3(.23,.205,.085),kFbm(kPos.xz*.085+5.))*(.45+.8*field+.35*(chips.g-.5));
        meadow=mix(meadow,vec3(.15,.098,.052)*(.5+field),smoothstep(.56,.72,kFbm(kPos.xz*.19+40.)));
        diffuseColor.rgb=mix(diffuseColor.rgb,meadow,sea.w*.86*smoothstep(.62,.86,kUp.y));
      #endif
      float tone=snowTone();
      vec3 white=mix(vec3(.525,.633,.788),vec3(.77,.862,.974),clamp(.52+tone*.64,0.,1.))*(1.+.12*(chips.r-.5));
      soilDeep=smoothstep(.537,.842,kUp.y+.369*tone+.048*sin(kPos.z*1.1)+(soilSnow-1.)*.62)*step(.01,lying)*smoothstep(0.,1.,lying/soilSnow);
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.34*lying),white,soilDeep);`
          : ''
      }`,
    normal: 'normal=kBump(normal,soilHigh*soilRelief*(.25+.75*kSeen(.3))*(1.-.88*soilDeep),1.);',
    // Snow is so bright that the light of the sky would flatten it. Leave its shade deep and blue.
    ...(snowy ? { light: `float cold=min(1.,soilSnow*1.3);
#ifdef SEASON
  cold*=1.-sea.w;
#endif
reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.39,.5,.624),cold);` } : {}),
  });
}

export class Land {
  readonly columns: number;
  readonly rows: number;
  readonly heights: Float32Array;
  readonly rail: Float32Array;
  readonly made: boolean;
  lowest = 0;
  private left: number;
  private back: number;
  readonly cell: number;
  readonly portals: { at: OnTrack; out: number; color: Paint }[] = [];

  constructor(track: TrackView, wish: GroundWish | undefined, decks: Deck[]) {
    this.made = !!wish;
    const { x: w, z: d } = track.half;
    this.left = -w;
    this.back = -d;
    // At most a quarter of a million corners, whatever the table's size
    const least = Math.sqrt((4 * w * d) / 250_000);
    const wanted = Math.max(least, Math.min(track.turntables.length ? 0.9 : 2, Math.max(0.3, wish?.cell ?? 0.45)));
    this.columns = Math.ceil((2 * w) / wanted);
    this.cell = (2 * w) / this.columns;
    this.rows = Math.max(1, Math.round((2 * d) / this.cell));
    const { columns, rows } = this,
      n = (columns + 1) * (rows + 1);
    this.heights = new Float32Array(n);
    this.rail = new Float32Array(n).fill(40);
    const ceiling = new Float32Array(n).fill(1e4),
      floor = new Float32Array(n).fill(-1e4),
      cover = new Float32Array(n).fill(-1e4);
    const natural = wish?.height ?? (() => 0);
    const fill = wish?.fill ?? 4.5;
    const h = this.heights;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= columns; i++) {
        const y = natural(this.x(i), this.z(j));
        if (!Number.isFinite(y))
          throw Error(
            'height(x, z) must return a number, but at x ' + Math.round(this.x(i)) + ', z ' + Math.round(this.z(j)) + ' it returned ' +
              (Array.isArray(y) ? 'a color. Use kit.mix for numbers and kit.blend for colors.' : String(y) + '.'),
          );
        h[j * (columns + 1) + i] = Math.min(60, Math.max(-3.4, y));
      }

    // Flat areas and roads, in the order given
    for (const area of wish?.level ?? []) {
      if (isPath(area)) {
        for (const p of area.points) p.y = this.at(p.x, p.z);
        // Even out the way along its length before the land follows it.
        for (let pass = 0; pass < 30; pass++)
          for (let i = 1; i < area.points.length - 1; i++)
            area.points[i].y =
              0.5 * area.points[i].y + 0.25 * (area.points[i - 1].y + area.points[i + 1].y);
        const reach = area.width / 2 + 3.5;
        const best = new Map<number, [number, number]>();
        for (const p of area.points)
          this.visit(p.x, p.z, reach, (k, distance) => {
            const old = best.get(k);
            if (!old || distance < old[0]) best.set(k, [distance, p.y]);
          });
        for (const [k, [distance, y]] of best)
          h[k] += (y - h[k]) * (1 - smooth(area.width / 2 + 0.4, reach, distance));
        continue;
      }
      const { x, z, width, depth, turn = 0, soft = 3 } = area;
      const y = area.y ?? this.at(x, z);
      const c = Math.cos(turn),
        s = Math.sin(turn);
      this.visit(x, z, Math.hypot(width, depth) / 2 + soft, (k, _, u, v) => {
        const out = Math.max(Math.abs(u * c - v * s) - width / 2, Math.abs(u * s + v * c) - depth / 2);
        h[k] += (y - h[k]) * (1 - smooth(0, Math.max(0.01, soft), out));
      });
    }

    // The yard around a turntable is level, also between its stalls.
    if (wish)
      for (const { x, y, z, tracks } of track.turntables) {
        const stalls = tracks.filter((t) => t.stall),
          reach = Math.max(17, ...stalls.map((t) => t.straight + 2));
        this.visit(x, z, reach + 5, (k, r, u, v) => {
          let out = r - 17;
          for (const t of stalls) {
            const a = Math.abs(Math.atan2(u * t.dz - v * t.dx, u * t.dx + v * t.dz));
            out = Math.min(out, Math.max(r - t.straight - 2, (a - Math.PI / 30) * r));
          }
          h[k] += (y - 0.62 - h[k]) * (1 - smooth(0, 5, out));
        });
      }

    // Tunnels: the stretches of track that the land may cover
    const covered: OnTrack[] = [];
    for (const { near: [x, z], length, color = 0xa39c90 } of wish?.tunnels ?? []) {
      // Follow the way of a train, so that a tunnel can pass a set of points.
      let way = track.routes[0],
        middle = 0,
        best = Infinity;
      for (const route of [...track.routes, ...track.lines])
        for (let s = 0; s <= route.length; s += 0.5) {
          const p = route.at(s),
            d = Math.hypot(p.x - x, p.z - z);
          if (d < best - 0.3) [way, middle, best] = [route, s, d];
        }
      if (best > 12) throw Error('A tunnel needs "near" to be a point on a track.');
      const limit = (s: number) => (way.closed ? s : Math.min(way.length, Math.max(0, s)));
      const from = limit(middle - length / 2),
        to = limit(middle + length / 2);
      for (let s = from; s <= to; s += 0.2) covered.push(way.at(s));
      this.portals.push({ at: way.at(from), out: -1, color }, { at: way.at(to), out: 1, color });
    }

    if (wish)
      for (const line of track.lines) {
        const steps = Math.max(1, Math.ceil(line.length / 0.4));
        for (let i = 0; i <= steps; i++) {
          const s = (line.length * i) / steps,
            p = line.at(s);
          const inside = covered.some((c) => Math.abs(c.x - p.x) < 0.2 && Math.abs(c.z - p.z) < 0.2 && Math.abs(c.y - p.y) < 1);
          const high = p.y - this.at(p.x, p.z) > fill || this.onBridge(track, line.id, s);
          const margin = track.edge(p.x, p.z);
          this.visit(p.x, p.z, margin < 15 ? 19 : 12.5, (k, distance, u, v) => {
            if (distance < this.rail[k]) this.rail[k] = distance;
            const beyond = Math.max(0, distance - 1.812);
            if (inside) {
              if (distance < 7) cover[k] = Math.max(cover[k], p.y + 7.6 - Math.max(0, distance - 4.5) * 1.2);
              return;
            }
            // A thin wall of land between the track and the edge of the table would hide the
            // train, so the land stays low there.
            const outward = margin < 15 && distance > 1 ? (margin - track.edge(p.x + u, p.z + v)) / distance : 0,
              low = smooth(0.35, 0.8, outward) * (1 - smooth(10, 15, margin)) * (1 - smooth(13, 19, distance));
            const rise = beyond * 0.52 + Math.max(0, beyond - 1.93) * 1.475;
            ceiling[k] = Math.min(ceiling[k], p.y - 0.523 + rise + (Math.min(rise, beyond * 0.14) - rise) * low);
            if (!high) floor[k] = Math.max(floor[k], p.y - 0.688 - Math.max(0, distance - 2.234) * 0.75);
          });
        }
      }
    if (wish)
      for (let k = 0; k < n; k++) h[k] = Math.min(ceiling[k], Math.max(floor[k], cover[k] > -1e3 ? Math.max(h[k], cover[k]) : h[k]));

    // Room for the pit of a turntable. Its paving covers the slope of the land.
    if (wish)
      for (const { x, y, z, pit, radius } of track.turntables)
        this.visit(x, z, radius, (k, distance) => {
          this.rail[k] = 0;
          // No slope may reach into the pit, however coarse the land is.
          h[k] = distance < pit + this.cell * 1.45 ? y - 2.3 : Math.min(h[k], y - 0.8);
        });

    // Land under a platform stays below its deck.
    for (const deck of decks) this.clear(deck);
    for (let k = 0; k < n; k++) this.lowest = Math.min(this.lowest, h[k]);
  }
  clear(deck: Deck) {
    const c = Math.cos(deck.turn),
      s = Math.sin(deck.turn);
    this.visit(deck.x, deck.z, Math.hypot(deck.width, deck.depth) / 2 + 1, (k, _, u, v) => {
      const out = Math.max(Math.abs(u * c - v * s) - deck.width / 2, Math.abs(u * s + v * c) - deck.depth / 2);
      if (out < 0.35) this.heights[k] = Math.min(this.heights[k], deck.y - 0.3);
    });
  }
  private onBridge(track: TrackView, id: string, s: number) {
    const mm = 1 / 0.087;
    return track.bridges.some((b) => b.run.id === id && s * mm > b.start - 20 && s * mm < b.end + 20);
  }
  x(i: number) {
    return this.left + i * this.cell;
  }
  z(j: number) {
    return j === this.rows ? -this.back : this.back + j * this.cell;
  }
  private visit(x: number, z: number, reach: number, use: (k: number, distance: number, u: number, v: number) => void) {
    const { cell, columns, rows } = this;
    const a = (x - this.left) / cell,
      b = (z - this.back) / cell,
      r = reach / cell;
    for (let j = Math.max(0, Math.ceil(b - r)); j <= Math.min(rows, b + r); j++)
      for (let i = Math.max(0, Math.ceil(a - r)); i <= Math.min(columns, a + r); i++) {
        const u = this.x(i) - x,
          v = this.z(j) - z,
          distance = Math.hypot(u, v);
        if (distance <= reach) use(j * (columns + 1) + i, distance, u, v);
      }
  }
  // Height of the finished land. This is the triangle that is drawn, not the wish.
  at = (x: number, z: number) => {
    const { columns, rows, cell, heights: h } = this;
    const a = Math.min(columns - 1e-6, Math.max(0, (x - this.left) / cell)),
      b = Math.min(rows - 1e-6, Math.max(0, (z - this.back) / cell));
    const i = Math.floor(a),
      j = Math.floor(b),
      u = a - i,
      v = b - j,
      k = j * (columns + 1) + i;
    const p = h[k],
      q = h[k + 1],
      r = h[k + columns + 1],
      s = h[k + columns + 2];
    return u + v < 1 ? p + (q - p) * u + (r - p) * v : s + (r - s) * (1 - u) + (q - s) * (1 - v);
  };
  slope = (x: number, z: number) =>
    Math.hypot(this.at(x + 0.6, z) - this.at(x - 0.6, z), this.at(x, z + 0.6) - this.at(x, z - 0.6)) / 1.2;

  draw(track: TrackView, wish: GroundWish) {
    const out = new T.Group();
    out.name = 'Ground';
    const { columns, rows, heights: h } = this,
      stride = columns + 1;
    const g = new Surface();
    const { color = 0x6f7d45 } = wish,
      paint = typeof color === 'function' ? color : () => color;
    // Where the land would cut through the space of a train there is a tunnel mouth.
    const open = (corners: number[]) => {
      if (!this.portals.length) return false;
      return this.portals.some(({ at }) => {
        let low = Infinity,
          high = -Infinity;
        for (const k of corners) {
          const u = this.x(k % stride) - at.x,
            v = this.z(Math.floor(k / stride)) - at.z;
          if (Math.abs(u * at.dx + v * at.dz) > 2.2 || Math.abs(v * at.dx - u * at.dz) > 2.9) return false;
          low = Math.min(low, h[k]);
          high = Math.max(high, h[k]);
        }
        return high > at.y + 0.2 && high - low > 1;
      });
    };
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= columns; i++) {
        const k = j * stride + i,
          x = this.x(i),
          z = this.z(j),
          y = h[k];
        g.points.push(x, y, z);
        const slope = Math.hypot(
          h[k + (i < columns ? 1 : 0)] - h[k - (i > 0 ? 1 : 0)],
          h[k + (j < rows ? stride : 0)] - h[k - (j > 0 ? stride : 0)],
        ) / (2 * this.cell);
        const [r, q, b] = rgb(paint(x, z, { y, slope, rail: this.rail[k] }));
        if (!(r >= 0 && q >= 0 && b >= 0)) throw Error('color(x, z) must return a color everywhere on the table.');
        // Less sky reaches the bottom of a cutting.
        let walls = 0;
        for (const step of [1, -1, stride, -stride]) {
          const near = h[k + step * 4] ?? y,
            far = h[k + step * 11] ?? y;
          walls += Math.min(1, 0.46 * Math.max(0, near - y, (far - y) * 0.464));
        }
        const shade = 1 - 0.12 * walls;
        g.tints.push(r * shade, q * shade, b * shade);
        if (i === columns || j === rows) continue;
        if (track.edge(this.x(i) + this.cell / 2, (z + this.z(j + 1)) / 2) < 0) continue;
        const corners = [k, k + 1, k + stride, k + stride + 1];
        if (open(corners)) continue;
        g.indexes.push(k, k + stride, k + 1, k + 1, k + stride, k + stride + 1);
      }
    const land = new T.Mesh(g.data(), wish.skin ?? soil(wish, true));
    land.name = 'Sculpted terrain';
    land.castShadow = land.receiveShadow = true;
    // Last of the solid things, so that nothing is spent on land that a house or a train hides.
    land.renderOrder = 1;
    out.add(land);

    // A wooden face hides the inside of the hills along the table's edge.
    const side = new Surface(),
      tint = rgb(wish.edge ?? 0x7a5a44),
      bottom = this.lowest - 0.12;
    let run = 0;
    track.outline.forEach(([ax, az], n) => {
      const [bx, bz] = track.outline[(n + 1) % track.outline.length];
      const length = Math.hypot(bx - ax, bz - az),
        steps = Math.max(1, Math.round(length / this.cell));
      for (let i = 0; i <= steps; i++) {
        const x = ax + ((bx - ax) * i) / steps,
          z = az + ((bz - az) * i) / steps,
          y = this.at(x, z);
        const k = side.points.length / 3,
          u = (run + (length * i) / steps) * 0.02;
        side.points.push(x, bottom, z, x, y, z);
        side.uv.push(u, 0, u, (y - bottom) * 0.116);
        side.tints.push(...tint.map((c) => c * 0.62), ...tint);
        if (i) side.indexes.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
      run += length;
    });
    const wood = timber();
    wood.side = T.DoubleSide;
    wood.vertexColors = true;
    const fascia = new T.Mesh(side.data(), wood);
    fascia.name = 'Table edge';
    fascia.receiveShadow = true;
    out.add(fascia);
    if (this.portals.length) out.add(this.mouths());
    return out;
  }

  // Tunnel mouths: a stone face with an arch, a coping, and the dark lining behind it
  private mouths() {
    const b = new Batch(),
      stone = masonry(15, 11, 611);
    const wide = 2.62,
      spring = 3.35;
    for (const { at, out, color } of this.portals) {
      const face = new T.Shape();
      face.moveTo(-4.4, -1.2);
      face.lineTo(4.4, -1.2);
      face.lineTo(4.4, 8.6);
      face.lineTo(-4.4, 8.6);
      face.closePath();
      const hole = new T.Path();
      hole.moveTo(-wide, -1.2);
      hole.lineTo(-wide, spring);
      hole.absarc(0, spring, wide, Math.PI, 0, true);
      hole.lineTo(wide, -1.2);
      hole.closePath();
      face.holes.push(hole);
      const wall = new T.ExtrudeGeometry(face, { depth: 0.9, bevelEnabled: false, curveSegments: 18 });
      const uv = wall.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.11, uv.getY(i) * 0.15);
      // Local +z points out of the hill.
      const turn = at.turn + (out > 0 ? Math.PI / 2 : -Math.PI / 2);
      b.stamp([at.x, at.y, at.z], turn, [1, 1, 1], () => {
        const tone = ink.setRGB(...rgb(color)).getHex();
        const dark = new T.Color(tone).multiplyScalar(0.72).getHex();
        b.add(wall, tone, [0, 0, -0.45], [1, 1, 1], stone);
        b.box(dark, [0, 8.75, 0.05], [9.3, 0.34, 1.35], matte);
        for (const s of [-1, 1]) b.box(tone, [s * 4.05, 3.7, 0.25], [0.95, 9.8, 1.25], stone);
        for (let i = 0; i < 17; i++) {
          const a = (Math.PI * (i + 0.5)) / 17;
          b.box(i % 2 ? dark : tone, [Math.cos(a) * 2.93, spring + Math.sin(a) * 2.93, 0.5], [0.62, 0.5, 0.22], matte, [0, 0, a]);
        }
      });
      const lining = new Surface(),
        rim: V[] = [];
      for (let i = 0; i <= 5; i++) rim.push([-wide, -1.2 + ((spring + 1.2) * i) / 5, 0]);
      for (let i = 1; i <= 14; i++) {
        const a = Math.PI * (1 - i / 14);
        rim.push([Math.cos(a) * wide, spring + Math.sin(a) * wide, 0]);
      }
      for (let i = 4; i >= 0; i--) rim.push([wide, -1.2 + ((spring + 1.2) * i) / 5, 0]);
      for (let j = 0; j <= 6; j++)
        rim.forEach(([x, y], i) => {
          lining.points.push(x, y, -0.4 - j * 3);
          const v = 0.1 * 0.5 ** j;
          lining.tints.push(v, v * 0.95, v * 0.9);
          const k = j * rim.length + i;
          if (i && j) lining.indexes.push(k - rim.length - 1, k - 1, k - rim.length, k - rim.length, k - 1, k);
        });
      const tube = new T.Mesh(lining.data(), this.dark);
      tube.name = 'Tunnel lining';
      tube.position.set(at.x, at.y, at.z);
      tube.rotation.y = turn;
      this.linings.push(tube);
    }
    const group = b.build(new T.Group(), 'Tunnel mouths');
    for (const tube of this.linings) group.add(tube);
    return group;
  }
  private linings: T.Mesh[] = [];
  private dark = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide, envMapIntensity: 0.1 });
}

// A smooth line through a few points, with a sample every 0.7 m
// How far the surface of a road lies above the land, from the middle to an edge at 1
export const crown = (across: number) => 0.045 + 0.05 * (1 - Math.min(1, across) ** 2);
export interface Way {
  width: number;
  points: [number, number][];
}
// What the roads add to the height of the land. Whoever stands on one stands on its surface.
export function paving(ways: readonly Way[]) {
  const cells = new Map<number, { x: number; z: number; half: number }[]>(),
    key = (i: number, j: number) => i * 4001 + j;
  for (const { width, points } of ways)
    for (const [x, z] of points) {
      const half = width / 2,
        r = Math.ceil(half);
      for (let i = -r; i <= r; i++)
        for (let j = -r; j <= r; j++) {
          const k = key(Math.round(x) + i, Math.round(z) + j);
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k)!.push({ x, z, half });
        }
    }
  return (x: number, z: number) => {
    let across = 1;
    for (const p of cells.get(key(Math.round(x), Math.round(z))) ?? []) across = Math.min(across, Math.hypot(p.x - x, p.z - z) / p.half);
    return across < 1 ? crown(across) : 0;
  };
}
export function pathOf(points: [number, number][], width: number, closed = false): Path {
  if (points.length < 2) throw Error('A path needs two points or more.');
  const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)), closed, 'centripetal');
  const length = curve.getLength(),
    n = Math.max(2, Math.ceil(length / 0.7));
  const line = curve.getSpacedPoints(n).map((p, i) => {
    const t = curve.getTangentAt(i / n);
    return { x: p.x, z: p.z, y: 0, dx: t.x, dz: t.z, s: (length * i) / n };
  });
  // Skip whole stretches that are farther away than the best point so far.
  const stretch = 12,
    span = (stretch * length) / n;
  const near = (x: number, z: number) => {
    let best = Infinity,
      reach = Infinity,
      at = line[0];
    for (let i = 0; i < line.length; i += stretch) {
      if ((line[i].x - x) ** 2 + (line[i].z - z) ** 2 > reach) continue;
      for (let j = i; j < Math.min(line.length, i + stretch); j++) {
        const d = (line[j].x - x) ** 2 + (line[j].z - z) ** 2;
        if (d < best) [best, at] = [d, line[j]];
      }
      reach = (Math.sqrt(best) + span) ** 2;
    }
    // Between two points, measure to the line that joins them.
    const u = x - at.x,
      v = z - at.z,
      along = Math.max(-0.4, Math.min(0.4, u * at.dx + v * at.dz)),
      across = u * at.dz - v * at.dx;
    const px = at.x + along * at.dx,
      pz = at.z + along * at.dz;
    return { distance: Math.sqrt((x - px) ** 2 + (z - pz) ** 2), s: at.s + along, side: across > 0 ? -1 : 1, x: px, z: pz };
  };
  return { width, length, closed, points: line, near };
}
export { noise };
