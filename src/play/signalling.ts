// Signals and points in the landscape. Every layout gets them, whether a player works them or
// not. The posts are ordinary scenery. Only lamps, arms and lanterns move.
import * as T from 'three';
import type { OpenProject } from '../railway/projects.ts';
import { railTop } from '../railway/line.ts';
import { Batch, blackIron, clamp, enamel, matte, metal, satin, texture } from '../render/kit.ts';
import { placed } from '../track/running.ts';
import type { RailPoint, Run } from '../track/network.ts';
import type { Frame } from '../railway/line.ts';
import { meets } from '../render/pointer.ts';
import { Rails, postOffset, postRoom } from './rails.ts';
import { Yard, placeSignals, type Aspect, type Points, type Signal, type Way } from './yard.ts';

const colors: Record<Aspect, number> = { red: 0xff2a1c, yellow: 0xffb21a, green: 0x27ff7a };
const order: Aspect[] = ['green', 'yellow', 'red'];
// Height of the lamps above the rails, from top to bottom
const lampAt: Record<Aspect, number> = { green: 5.42, yellow: 4.72, red: 4.02 };
const armAt = 5.5;

const lens = (color: number, power: number) =>
  new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power, roughness: 0.3 });
const each = <V>(make: (aspect: Aspect) => V): Record<Aspect, V> => ({
  green: make('green'),
  yellow: make('yellow'),
  red: make('red'),
});
const lit = each((a) => lens(colors[a], 3.2)),
  unlit = each(
    (a) => new T.MeshStandardMaterial({ color: new T.Color(colors[a]).multiplyScalar(0.09), roughness: 0.2, metalness: 0.2 }),
  );
const spark = () =>
  texture(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [i, t] of [1, 0.5, 0.2, 0.08, 0.02, 0].entries()) g.addColorStop(i / 5, `rgba(255,255,255,${t})`);
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });

function lightPost(b: Batch, foot: number) {
  const white = 0xe8e4d8,
    grey = 0x8d9390,
    black = 0x15181a;
  b.box(0x9b978d, [0, foot + 0.2, 0], [0.95, 0.5, 0.95], matte);
  b.cyl(grey, [0, (foot + 5.8) / 2, 0], 0.105, 5.8 - foot, 'y', metal, 10);
  // The plate with its white border is the same from both sides.
  b.round(white, [0, 4.73, 0], [0.3, 2.62, 1.12], 0.14, enamel);
  b.round(black, [0, 4.73, 0], [0.4, 2.46, 0.96], 0.12, satin);
  for (const side of [-1, 1])
    for (const aspect of order) {
      const y = lampAt[aspect];
      b.ring(black, [side * 0.22, y, 0], 0.24, 0.035, 'x', satin, 18);
      b.box(black, [side * 0.4, y + 0.27, 0], [0.42, 0.045, 0.52], satin);
      for (const z of [-1, 1]) b.box(black, [side * 0.36, y + 0.13, z * 0.26], [0.32, 0.28, 0.04], satin);
    }
  // The red and white board below, and a ladder
  for (let i = 0; i < 5; i++) b.box(i % 2 ? white : 0xb3261c, [0, 1.35 + i * 0.34, 0], [0.26, 0.34, 0.3], enamel);
  for (const z of [-0.17, 0.17]) b.rod(grey, [0, foot + 0.4, 0.42 + z], [0, 3.5, 0.42 + z], 0.022, metal, 5);
  for (let y = foot + 0.7; y < 3.4; y += 0.34) b.rod(grey, [0, y, 0.25], [0, y, 0.59], 0.018, metal, 4);
}
function armPost(b: Batch, foot: number) {
  const white = 0xe6dfcd,
    iron = 0x34383a;
  b.box(0x8d8676, [0, foot + 0.2, 0], [1, 0.5, 1], matte);
  // A lattice mast, narrower towards the top
  const at = (y: number) => 0.3 - 0.15 * clamp((y - foot) / (6.3 - foot));
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  for (const [x, z] of corners)
    b.rod(white, [x * at(foot), foot + 0.3, z * at(foot)], [x * at(6.3), 6.3, z * at(6.3)], 0.035, enamel, 5);
  for (let y = foot + 0.5, i = 0; y < 5.9; y += 0.62, i++) {
    const r = at(y),
      t = at(y + 0.62);
    corners.forEach(([x, z], k) => {
      const [u, w] = corners[(k + 1) % 4];
      const flip = (i + k) % 2;
      b.rod(white, flip ? [x * r, y, z * r] : [u * r, y, w * r], flip ? [u * t, y + 0.62, w * t] : [x * t, y + 0.62, z * t], 0.02, enamel, 4);
    });
  }
  b.cyl(iron, [0, 6.45, 0], 0.13, 0.3, 'y', satin, 10, 0.03);
  b.cyl(iron, [0, armAt, 0], 0.08, 0.7, 'x', satin, 10);
  // The lamp behind the glasses
  b.box(iron, [0, 4.98, -0.42], [0.3, 0.42, 0.3], satin);
  b.box(iron, [0, 1.2, 0.36], [0.42, 0.55, 0.3], satin);
  b.rod(iron, [0.03, 1.4, 0.32], [0.03, armAt - 0.1, 0.24], 0.018, blackIron, 4);
}
function arm() {
  const b = new Batch();
  for (const side of [-1, 1]) {
    // Red with a white border towards the train, white with a black bar behind.
    b.box(0xf2ecdd, [side * 0.045, 0, 0.98], [0.03, 0.44, 1.94], enamel);
    b.box(0xc8200f, [side * 0.062, 0, 0.98], [0.02, 0.3, 1.8], enamel);
    b.cyl(0xf2ecdd, [side * 0.045, 0, 1.98], 0.34, 0.03, 'x', enamel, 22);
    b.cyl(0xc8200f, [side * 0.062, 0, 1.98], 0.26, 0.02, 'x', enamel, 22);
    b.cyl(0xf2ecdd, [side * 0.075, 0, 1.98], 0.12, 0.02, 'x', enamel, 18);
  }
  b.box(0x34383a, [0, -0.2, -0.24], [0.06, 0.62, 0.36], satin);
  return b;
}
function lantern() {
  const b = new Batch();
  b.box(0x1b1d1e, [0, 0, 0], [0.62, 0.62, 0.62], satin);
  b.cyl(0x1b1d1e, [0, 0.42, 0], 0.2, 0.24, 'y', satin, 10, 0.08);
  // An arrow on two sides for the branch and an upright bar on the others for straight on
  for (const side of [-1, 1]) {
    b.box(0xfff4cf, [side * 0.32, 0, 0], [0.02, 0.5, 0.18], glowing);
    b.box(0xfff4cf, [-0.03, 0, side * 0.32], [0.36, 0.14, 0.02], glowing);
    for (const y of [-1, 1]) b.box(0xfff4cf, [0.1, y * 0.09, side * 0.32], [0.3, 0.11, 0.02], glowing, [0, 0, y * -0.7]);
  }
  return b;
}
const glowing = new T.MeshStandardMaterial({ vertexColors: true, emissive: 0xffe7a6, emissiveIntensity: 0.5, roughness: 0.5 });

interface Post {
  signal: Signal;
  at: T.Vector3;
  lamps: { mesh: T.Mesh; aspect?: Aspect; side: 'along' | 'back'; glow: T.Sprite }[];
  arm?: T.Group;
  angle: number;
  shown: string;
}
interface Stand {
  points: Points;
  at: T.Vector3;
  lantern: T.Group;
  // Straight on (0) or to the branch (1), turning slowly
  turn: number;
  legs: { strip: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; level: number }[];
}

// Rails that glow to show the way. Arrows run along them, away from the blades.
const stripMaterial = () =>
  new T.ShaderMaterial({
    uniforms: { level: { value: 0 }, time: { value: 0 }, tint: { value: new T.Color(0xffd257) }, reach: { value: 20 } },
    vertexShader: `varying vec2 at; void main(){ at=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      varying vec2 at; uniform float level, time, reach; uniform vec3 tint;
      void main(){
        float s=at.y*reach, side=abs(at.x-.5)*2.;
        float ends=smoothstep(0.,2.5,s)*(1.-smoothstep(reach-5.,reach,s));
        float arrow=fract((s+side*1.5)/4.4-time*.55);
        float chevron=smoothstep(.0,.05,arrow)*(1.-smoothstep(.42,.47,arrow))*(1.-smoothstep(.76,.84,side));
        float rim=smoothstep(.84,.9,side)*(1.-smoothstep(.96,1.,side));
        float strong=level*(chevron*.95+rim*.9+.2)+(1.-level)*rim*.3;
        gl_FragColor=vec4(tint*(1.+.7*level),strong*ends);
      }`,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    // The lens reads steam from the alpha channel, so leave that alone.
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
  });

export type Signalling = ReturnType<typeof signalling>;
export function signalling(scene: T.Scene, project: OpenProject, height: (x: number, z: number) => number) {
  const { line } = project,
    yard = new Yard(line),
    toScene = placed(line);
  // The drawn oval lies flat at a height of its own.
  const frame = (p: RailPoint): Frame => {
    const f: Frame = toScene(p);
    if (line.single) {
      delete f.y;
      delete f.pitch;
    }
    return f;
  };
  const rails = new Rails(line, frame, railTop);
  const root = new T.Group();
  root.name = 'Signals';
  // Things that stand beside the track already: platforms, houses, trees and bridges
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0));
  const solid = scene.children.filter((o) => o.visible && o.name !== 'Workshop' && !(o instanceof T.Light) && !(o instanceof T.Sprite));
  scene.updateMatrixWorld();
  function clear(x: number, z: number, rail: number, top: number) {
    ray.ray.origin.set(x, rail + top, z);
    ray.far = top - 0.55;
    return !meets(ray, solid).length;
  }
  function room(run: Run, s: number, side: Way) {
    const f = frame(line.sample(run, s)),
      rail = f.y ?? railTop;
    // Not in a tunnel, nor on a bridge
    if (height(f.x, f.z) > rail + 1.5) return;
    if (line.bridges.some((b) => b.run === run && s > b.start - 60 && s < b.end + 60)) return;
    const free = postRoom(rails, f, side, { run, s });
    if (free === undefined) return;
    const { x, z } = rails.beside(f, side, postOffset),
      base = height(x, z) - rail;
    if (base > 1 || base < -3.2) return;
    return clear(x, z, rail, 8) ? free : undefined;
  }
  placeSignals(yard, room);

  const image = spark(),
    disc = new T.CircleGeometry(0.2, 20),
    arms = project.signals === 'arms',
    pattern = arms ? arm().build(new T.Group(), 'Arm', false) : undefined;
  const halo = (color: number) =>
    new T.SpriteMaterial({
      map: image,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.SrcAlphaFactor,
      blendDst: T.OneFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
    });
  const halos = each((a) => halo(colors[a]));
  const posts: Post[] = yard.signals.map((signal) => {
    const f = frame(line.sample(signal.run, signal.s)),
      rail = f.y ?? railTop,
      { x, z } = rails.beside(f, signal.side, postOffset);
    const group = new T.Group(),
      foot = Math.min(0, height(x, z) - rail);
    group.position.set(x, rail, z);
    // Local x runs along the track. The arm and the ladder point away from it.
    group.rotation.y = -Math.atan2(f.dz, f.dx);
    const b = new Batch();
    b.stamp([0, 0, 0], [0, signal.side > 0 ? 0 : Math.PI, 0], [1, 1, 1], () => (arms ? armPost : lightPost)(b, foot));
    b.build(group, 'Signal post');
    const lamps: Post['lamps'] = [];
    // A train that travels along the line sees the near face, which looks back at it.
    for (const [side, way] of [['along', -1], ['back', 1]] as const) {
      const glow = new T.Sprite(halos.green);
      group.add(glow);
      for (const aspect of arms ? [undefined] : order) {
        const mesh = new T.Mesh(disc, aspect ? unlit[aspect] : lit.green);
        mesh.position.set(way * (arms ? 0.17 : 0.215), aspect ? lampAt[aspect] : 4.98, arms ? -0.42 * signal.side : 0);
        mesh.rotation.y = (way * Math.PI) / 2;
        group.add(mesh);
        lamps.push({ mesh, aspect, side, glow });
      }
    }
    let moving: T.Group | undefined;
    if (pattern) {
      moving = pattern.clone();
      moving.position.set(0, armAt, 0);
      moving.rotation.order = 'YXZ';
      moving.rotation.y = signal.side > 0 ? 0 : Math.PI;
      group.add(moving);
    }
    root.add(group);
    return { signal, at: new T.Vector3(x, rail + 4.7, z), lamps, arm: moving, angle: 0, shown: '' };
  });

  function strip(points: Points, leg: number) {
    const long = 235,
      n = 26,
      at: number[] = [],
      uv: number[] = [],
      index: number[] = [];
    for (let i = 0; i <= n; i++) {
      const f = frame(yard.leg(points, leg, (long * i) / n));
      for (const side of [-1, 1]) {
        at.push(f.x - f.dz * side * 1.12, (f.y ?? railTop) + 0.07, f.z + f.dx * side * 1.12);
        uv.push(side / 2 + 0.5, i / n);
      }
      if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(at, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    const mesh = new T.Mesh(g, stripMaterial());
    mesh.renderOrder = 9;
    mesh.visible = false;
    mesh.raycast = () => {};
    root.add(mesh);
    return mesh;
  }
  const head = lantern().build(new T.Group(), 'Switch lantern', false);
  const stands: Stand[] = yard.points.map((points) => {
    const f = frame(yard.toe(points)),
      rail = f.y ?? railTop;
    const spots = ([1, -1] as const).map((side) => {
      const p = rails.beside(f, side, 2.2),
        near = rails.near(p.x, p.z, 9)!.distance;
      return { ...p, near, base: height(p.x, p.z) };
    });
    const spot = spots.reduce((a, b) => (b.near > a.near + 0.3 ? b : a));
    const group = new T.Group(),
      foot = clamp(spot.base - rail, -2, 0.4);
    group.position.set(spot.x, rail, spot.z);
    group.rotation.y = -Math.atan2(f.dz, f.dx);
    const b = new Batch();
    b.box(0x54524c, [0, foot + 0.12, 0], [0.9, 0.24, 0.6], satin);
    b.cyl(0x2c2f31, [0, (foot + 0.9) / 2, 0], 0.05, 0.9 - foot, 'y', metal, 8);
    b.box(0x54524c, [0.62, foot + 0.2, 0], [0.7, 0.32, 0.5], satin);
    b.build(group, 'Switch stand');
    const lantern = head.clone();
    lantern.position.y = 1.2;
    group.add(lantern);
    root.add(group);
    return {
      points,
      at: new T.Vector3(f.x, rail, f.z),
      lantern,
      turn: points.set,
      legs: points.legs.map((_, i) => ({ strip: strip(points, i), level: i === points.set ? 1 : 0 })),
    };
  });
  scene.add(root);

  let dark = false,
    clock = 0;
  const api = {
    yard,
    rails,
    frame,
    posts,
    stands,
    height,
    // Show the way that points are set. Only a player needs that.
    glowing: false,
    dusk(on: boolean) {
      dark = on;
      for (const a of order) halos[a].opacity = on ? 0.95 : 0.6;
      glowing.emissiveIntensity = on ? 1.6 : 0.5;
      for (const post of posts) post.shown = '';
    },
    // True while anything still moves
    update(dt: number) {
      let busy = false;
      clock += dt;
      for (const post of posts) {
        const { signal } = post,
          fresh = !post.shown,
          shown = signal.along + signal.back;
        if (post.shown !== shown) {
          post.shown = shown;
          busy = true;
          for (const { mesh, aspect, side, glow } of post.lamps) {
            const now = signal[side];
            if (aspect) mesh.material = (aspect === now ? lit : unlit)[aspect];
            else mesh.material = lit[now];
            if (aspect && aspect !== now) continue;
            glow.material = halos[now];
            glow.position.copy(mesh.position);
            glow.position.x *= 1.9;
            glow.scale.setScalar(dark ? 3.4 : 2.1);
          }
        }
        if (!post.arm) continue;
        const worst = order[Math.max(order.indexOf(signal.along), order.indexOf(signal.back))],
          goal = worst === 'red' ? 0 : worst === 'yellow' ? 0.4 : 0.79;
        const left = goal - post.angle;
        if (!left) continue;
        // On the first picture it is up already.
        post.angle = fresh || Math.abs(left) < 4e-3 ? goal : post.angle + left * Math.min(1, dt * 7);
        // The arm rises away from the track.
        post.arm.rotation.x = -post.angle;
        busy = true;
      }
      for (const stand of stands) {
        const { points, legs, lantern } = stand,
          goal = points.set ? 1 : 0,
          left = goal - stand.turn;
        if (left) {
          stand.turn = Math.abs(left) < 4e-3 ? goal : stand.turn + left * Math.min(1, dt * 11);
          busy = true;
        }
        lantern.rotation.y = (stand.turn * Math.PI) / 2;
        legs.forEach((leg, i) => {
          leg.strip.visible = api.glowing;
          if (!api.glowing) return;
          const off = (i === points.set ? 1 : 0) - leg.level;
          if (Math.abs(off) > 1e-3) leg.level += off * Math.min(1, dt * 9);
          const { level, time } = leg.strip.material.uniforms;
          level.value = leg.level;
          time.value = clock;
          leg.strip.renderOrder = 9 + leg.level;
        });
      }
      return busy;
    },
  };
  for (const stand of stands) for (const leg of stand.legs) leg.strip.material.uniforms.reach.value = 235 * 0.087;
  return api;
}
