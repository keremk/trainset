import * as T from 'three';
import { railTop, type Frame } from '../railway/line.ts';
import { random, TAU, texture } from '../render/kit.ts';

const count = 36;
const lifetime = 2.12;

// Irregular wisps rather than identical hard-edged clouds. The outer border
// stays transparent, even when individual puffs rotate through the frame.
function vapour() {
  const rng = random(992);
  return texture(128, 128, (c) => {
    for (let j = 0; j < 256; j++) {
      const a = rng() * TAU,
        r = Math.pow(rng(), 0.79) * 47,
        x = 64 + Math.sin(a) * r,
        y = 64 + Math.cos(a) * r;
      const radius = Math.min(62 - r, 4 + rng() ** 2 * 23);
      const g = c.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, 'rgba(255,255,255,.219)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    }
  });
}

// Keep steam in the scene's alpha channel so distant leaves never imprint
// their circles of confusion or contact shadows on the nearer translucent steam.
// The depth test still hides steam behind the cab and other solid objects.
let shared: T.ShaderMaterial | undefined;
function mistMaterial() {
  return (shared ??= new T.ShaderMaterial({
    uniforms: { mist: { value: vapour() } },
    vertexShader: `
      attribute vec4 centre;
      attribute vec2 basis;
      varying vec2 coord;
      varying float density;
      void main() {
        vec4 eye = modelViewMatrix * vec4(centre.xyz, 1.);
        eye.xy += mat2(basis.x, basis.y, -basis.y, basis.x) * position.xy;
        density = centre.w * smoothstep(.25, 1.42, -eye.z);
        coord = uv;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform sampler2D mist;
      varying vec2 coord;
      varying float density;
      void main() { gl_FragColor = vec4(0., 0., 0., density * texture2D(mist, coord).a); }`,
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.ZeroFactor,
    blendDst: T.OneFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneMinusSrcAlphaFactor,
  }));
}

export class Exhaust {
  private timer = 0;
  private next = 0;
  private centres = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  private bases = new T.InstancedBufferAttribute(new Float32Array(count * 2), 2);
  private geometry = new T.InstancedBufferGeometry();
  private plume: T.Mesh;
  private rng = random(711);
  private puffs = Array.from({ length: count }, () => ({
    x: 0,
    y: 0,
    z: 0,
    age: lifetime,
    seed: this.rng(),
    angle: TAU * this.rng(),
  }));

  constructor(scene: T.Scene) {
    const quad = new T.PlaneGeometry();
    this.geometry.setAttribute('position', quad.attributes.position);
    this.geometry.setAttribute('uv', quad.attributes.uv);
    this.geometry.setIndex(quad.index);
    this.geometry.setAttribute('centre', this.centres);
    this.geometry.setAttribute('basis', this.bases);
    this.geometry.instanceCount = 0;
    const plume = (this.plume = new T.Mesh(this.geometry, mistMaterial()));
    plume.name = 'Chimney exhaust';
    plume.frustumCulled = false;
    plume.renderOrder = 10;
    plume.raycast = () => {};
    scene.add(plume);
  }
  remove() {
    this.plume.removeFromParent();
    this.geometry.dispose();
  }

  reset() {
    this.geometry.instanceCount = 0;
    for (const p of this.puffs) p.age = lifetime;
    this.timer = 0;
  }

  update(engine: Frame, time: number, dt: number, chimney: readonly [number, number]) {
    if (dt <= 0) return;
    this.timer -= dt;
    if (this.timer <= 0) {
      const p = this.puffs[this.next++ % count];
      this.timer += 0.061 + 0.009 * Math.sin(time * 16);
      p.age = 0;
      p.x = engine.x + chimney[0] * engine.dx;
      p.y = (engine.y ?? railTop) + chimney[1];
      p.z = engine.z + chimney[0] * engine.dz;
    }
    let i = 0;
    for (const p of this.puffs) {
      if (p.age >= lifetime) continue;
      p.age += dt;
      const t = Math.min(1, p.age / lifetime);
      p.y += dt * (1.92 + p.seed * 1.24 + 2.8 * (1 - t) ** 5);
      p.x += dt * (0.74 + 1.01 * Math.sin(time * 1.9 + p.seed));
      p.z += dt * (0.82 * Math.cos(4 * time + p.seed * 12) - 0.59);
      p.angle += dt * (p.seed - 0.5);
      const opacity = (0.101 + p.seed * 0.119) * (1 - t) ** 2;
      const size = 0.795 + Math.sqrt(t) * (2.78 + p.seed * 2.54);
      this.centres.setXYZW(i, p.x, p.y, p.z, opacity);
      this.bases.setXY(i, size * Math.cos(p.angle), size * Math.sin(p.angle));
      i++;
    }
    this.geometry.instanceCount = i;
    this.centres.needsUpdate = this.bases.needsUpdate = true;
  }
}
