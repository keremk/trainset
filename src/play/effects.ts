// Sparks, smoke and everything that flies about when trains collide. Bursts are written down with
// their time, so that a replay looks the same from another side.
import * as T from 'three';
import { TAU, clamp, random, texture } from '../render/kit.ts';

export type Litter = 'presents' | 'snow' | 'petals' | 'planks' | 'coal';
interface Style {
  // Dust or snow that flies up from the ground
  dust: number;
  colors: readonly number[];
  // Width, height and length of one piece in metres
  size: readonly [number, number, number];
  pieces: number;
  // How long a piece floats. Petals sail, coal drops.
  float: number;
}
const styles: Record<Litter, Style> = {
  presents: {
    dust: 0xf4f8ff,
    colors: [0xd3202b, 0x1f8a4c, 0xf2b632, 0xf6f1e6, 0x2b6fd0, 0xe0559a],
    size: [0.95, 0.75, 0.95],
    pieces: 40,
    float: 0,
  },
  snow: { dust: 0xf4f8ff, colors: [0xffffff, 0xeef4fb, 0xdfeaf6, 0x9a4f2a, 0x34506e], size: [0.6, 0.45, 0.6], pieces: 34, float: 0 },
  petals: { dust: 0xcfc4b4, colors: [0xffc6d9, 0xff9fc0, 0xffe3ec, 0xf57ba6], size: [0.42, 0.03, 0.34], pieces: 90, float: 0.86 },
  planks: { dust: 0xc9a273, colors: [0x9a6a3c, 0xb78550, 0x77502c, 0xcfa470], size: [0.28, 0.14, 2.3], pieces: 36, float: 0 },
  coal: { dust: 0xb9ad98, colors: [0x141414, 0x232120, 0x0c0c0d, 0x8a5a32, 0xa9743f], size: [0.5, 0.42, 0.55], pieces: 46, float: 0 },
};
export interface Burst {
  at: number;
  kind: 'crash' | 'knock' | 'smoke' | 'plop' | 'portal';
  x: number;
  y: number;
  z: number;
  strength: number;
}

const cloud = () => {
  const rng = random(431);
  return texture(128, 128, (c) => {
    for (let i = 0; i < 150; i++) {
      const a = rng() * TAU,
        r = rng() ** 0.7 * 40,
        x = 64 + Math.cos(a) * r,
        y = 64 + Math.sin(a) * r,
        size = Math.min(62 - r, 8 + rng() * 20);
      const g = c.createRadialGradient(x, y, 0, x, y, size);
      g.addColorStop(0, 'rgba(255,255,255,.2)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(x - size, y - size, 2 * size, 2 * size);
    }
  });
};
// The lens reads steam from the alpha channel. Nothing here may touch it.
const keepAlpha = { blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const;

interface Puff {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
  grow: number;
  turn: number;
  color: T.Color;
  alpha: number;
}
interface Spark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
}
interface Piece extends Spark {
  turn: T.Quaternion;
  axis: T.Vector3;
  spin: number;
  lies: boolean;
}
const most = { puffs: 240, sparks: 260, pieces: 180 };

export class Effects {
  log: Burst[] = [];
  private style: Style;
  private rng = random(77);
  private puffs: Puff[] = [];
  private sparks: Spark[] = [];
  private pieces: Piece[] = [];
  private cloudGeometry = new T.InstancedBufferGeometry();
  private sparkGeometry = new T.InstancedBufferGeometry();
  private centre = new T.InstancedBufferAttribute(new Float32Array(most.puffs * 4), 4);
  private look = new T.InstancedBufferAttribute(new Float32Array(most.puffs * 4), 4);
  private angle = new T.InstancedBufferAttribute(new Float32Array(most.puffs), 1);
  private from = new T.InstancedBufferAttribute(new Float32Array(most.sparks * 4), 4);
  private speed = new T.InstancedBufferAttribute(new Float32Array(most.sparks * 3), 3);
  private litter: T.InstancedMesh;
  private flash: T.Sprite;
  private flashing = 0;
  private light = { value: 1 };
  private ground: (x: number, z: number, y: number) => number;

  constructor(scene: T.Scene, litter: Litter, ground: (x: number, z: number, y: number) => number) {
    this.style = styles[litter];
    this.ground = ground;
    const quad = new T.PlaneGeometry();
    for (const g of [this.cloudGeometry, this.sparkGeometry]) {
      g.setAttribute('position', quad.attributes.position);
      g.setAttribute('uv', quad.attributes.uv);
      g.setIndex(quad.index);
      g.instanceCount = 0;
    }
    this.cloudGeometry.setAttribute('centre', this.centre);
    this.cloudGeometry.setAttribute('look', this.look);
    this.cloudGeometry.setAttribute('angle', this.angle);
    this.sparkGeometry.setAttribute('origin', this.from);
    this.sparkGeometry.setAttribute('speed', this.speed);
    const map = cloud();
    const clouds = new T.Mesh(
      this.cloudGeometry,
      new T.ShaderMaterial({
        uniforms: { map: { value: map }, light: this.light },
        vertexShader: `
          attribute vec4 centre, look; attribute float angle;
          varying vec2 at; varying vec4 tint;
          void main(){
            vec4 eye=modelViewMatrix*vec4(centre.xyz,1.);
            float c=cos(angle), s=sin(angle);
            eye.xy+=mat2(c,s,-s,c)*position.xy*centre.w;
            at=uv; tint=look; tint.a*=smoothstep(1.,6.,-eye.z);
            gl_Position=projectionMatrix*eye;
          }`,
        fragmentShader: `
          uniform sampler2D map; uniform float light; varying vec2 at; varying vec4 tint;
          void main(){ gl_FragColor=vec4(tint.rgb*light,tint.a*texture2D(map,at).a); }`,
        transparent: true,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.SrcAlphaFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        ...keepAlpha,
      }),
    );
    const streaks = new T.Mesh(
      this.sparkGeometry,
      new T.ShaderMaterial({
        vertexShader: `
          attribute vec4 origin; attribute vec3 speed;
          varying vec2 at; varying float heat;
          void main(){
            vec4 head=modelViewMatrix*vec4(origin.xyz,1.), tail=modelViewMatrix*vec4(origin.xyz-speed*.045,1.);
            vec2 way=head.xy-tail.xy; float l=length(way);
            vec2 dir=l>1e-4?way/l:vec2(0.,1.);
            vec4 eye=mix(tail,head,position.y+.5);
            // Never thinner than a pixel or two, however far away
            float w=max(.075,-eye.z*.0016);
            eye.xy+=vec2(-dir.y,dir.x)*position.x*w+dir*position.y*w;
            at=uv; heat=origin.w;
            gl_Position=projectionMatrix*eye;
          }`,
        fragmentShader: `
          varying vec2 at; varying float heat;
          void main(){
            float across=1.-abs(at.x-.5)*2., along=smoothstep(0.,.7,at.y);
            vec3 c=mix(vec3(1.,.22,.03),vec3(1.,.86,.52),heat);
            gl_FragColor=vec4(c*(1.5+5.*heat),across*along*smoothstep(0.,.25,heat));
          }`,
        transparent: true,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.SrcAlphaFactor,
        blendDst: T.OneFactor,
        ...keepAlpha,
      }),
    );
    clouds.renderOrder = 11;
    streaks.renderOrder = 12;
    this.litter = new T.InstancedMesh(
      new T.BoxGeometry(...this.style.size),
      new T.MeshStandardMaterial({ roughness: 0.7 }),
      most.pieces,
    );
    this.litter.count = 0;
    this.litter.castShadow = true;
    this.litter.receiveShadow = true;
    this.flash = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color: new T.Color(0xffd9a0).multiplyScalar(3),
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: T.CustomBlending,
        blendSrc: T.SrcAlphaFactor,
        blendDst: T.OneFactor,
        ...keepAlpha,
      }),
    );
    this.flash.visible = false;
    this.flash.renderOrder = 13;
    for (const o of [clouds, streaks, this.litter, this.flash]) {
      o.frustumCulled = false;
      o.raycast = () => {};
      o.name = 'Crash effects';
      scene.add(o);
    }
  }
  get busy() {
    return this.puffs.length > 0 || this.sparks.length > 0 || this.flashing > 0 || this.pieces.some((p) => !p.lies);
  }
  dusk(on: boolean) {
    this.light.value = on ? 0.3 : 1;
  }
  clear() {
    this.puffs = [];
    this.sparks = [];
    this.pieces = [];
    this.flashing = 0;
    this.rng = random(77);
    this.draw();
  }

  burst(b: Burst) {
    const { rng } = this,
      { x, y, z, strength } = b,
      dust = new T.Color(this.style.dust);
    const around = (speed: number) => {
      const a = rng() * TAU,
        r = speed * (0.35 + 0.65 * rng());
      return [Math.cos(a) * r, Math.sin(a) * r] as const;
    };
    const puff = (size: number, life: number, rise: number, spread: number, color: T.Color, alpha: number, shade = 0) => {
      const [vx, vz] = around(spread);
      if (this.puffs.length >= most.puffs) this.puffs.shift();
      this.puffs.push({
        x: x + vx * 0.12,
        y: y + rng() * 1.2,
        z: z + vz * 0.12,
        vx,
        vy: rise * (0.4 + rng()),
        vz,
        age: 0,
        life: life * (0.65 + 0.7 * rng()),
        size: size * (0.7 + 0.6 * rng()),
        grow: size * (1 + rng()),
        turn: rng() * TAU,
        color: color.clone().multiplyScalar(1 - shade * rng()),
        alpha,
      });
    };
    const sparks = (n: number, speed: number) => {
      for (let i = 0; i < n; i++) {
        if (this.sparks.length >= most.sparks) this.sparks.shift();
        const [vx, vz] = around(speed);
        this.sparks.push({ x, y: y + rng(), z, vx, vy: speed * (0.15 + 0.75 * rng()), vz, age: 0, life: 0.35 + 0.75 * rng() });
      }
    };
    const smoke = new T.Color(0x3b3835);
    if (b.kind === 'crash') {
      this.flashing = 0.16;
      this.flash.position.set(x, y + 1.6, z);
      this.flash.scale.setScalar(10 + 9 * strength);
      sparks(Math.round(50 + 110 * strength), 11 + 13 * strength);
      for (let i = 0; i < 16 + 14 * strength; i++) puff(2.6, 2.4, 2.2, 6 + 7 * strength, dust, 0.75, 0.16);
      for (let i = 0; i < 6 + 8 * strength; i++) puff(3, 3.6, 5, 3, smoke, 0.5, 0.4);
      for (let i = 0; i < Math.round(this.style.pieces * clamp(0.35 + strength * 0.65)); i++) {
        if (this.pieces.length >= most.pieces) break;
        const [vx, vz] = around(5 + 8 * strength);
        this.pieces.push({
          x: x + vx * 0.06,
          y: y + 1 + rng() * 1.5,
          z: z + vz * 0.06,
          vx,
          vy: 4 + (6 + 7 * strength) * rng(),
          vz,
          age: 0,
          life: 1e9,
          turn: new T.Quaternion().setFromEuler(new T.Euler(rng() * 6, rng() * 6, rng() * 6)),
          axis: new T.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize(),
          spin: 3 + rng() * 9,
          lies: false,
        });
        this.litter.setColorAt(this.pieces.length - 1, new T.Color(this.style.colors[Math.floor(rng() * this.style.colors.length)]));
      }
      if (this.litter.instanceColor) this.litter.instanceColor.needsUpdate = true;
    } else if (b.kind === 'knock') {
      sparks(Math.round(6 + 16 * strength), 5 + 6 * strength);
      for (let i = 0; i < 2 + 5 * strength; i++) puff(1.7, 1.3, 1.2, 3.4, dust, 0.6, 0.15);
    } else if (b.kind === 'plop') {
      for (let i = 0; i < 5; i++) puff(1, 0.7, 0.5, 2.4, dust, 0.5);
    } else if (b.kind === 'portal') {
      for (let i = 0; i < 26; i++) puff(3.2, 3.4, 2.6, 6, i % 3 ? smoke : dust, 0.6, 0.3);
      sparks(30, 9);
    } else for (let i = 0; i < 2; i++) puff(1.5, 3.4, 3.6, 0.7, smoke, 0.34, 0.45);
  }

  update(dt: number) {
    if (dt <= 0) return;
    this.flashing = Math.max(0, this.flashing - dt);
    for (const p of this.puffs) {
      p.age += dt;
      const slow = Math.exp(-2.4 * dt);
      p.vx = p.vx * slow + 0.35 * dt;
      p.vz *= slow;
      p.vy = p.vy * Math.exp(-0.9 * dt) + 0.25 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.turn += dt * 0.35;
    }
    this.puffs = this.puffs.filter((p) => p.age < p.life);
    for (const s of this.sparks) {
      s.age += dt;
      s.vy -= 17 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.vy < 0 && s.y < this.ground(s.x, s.z, s.y) + 0.05) {
        s.vy *= -0.4;
        s.vx *= 0.6;
        s.vz *= 0.6;
      }
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life);
    const { float, size } = this.style,
      flat = Math.min(...size) / 2;
    for (const p of this.pieces) {
      if (p.lies) continue;
      p.age += dt;
      p.vy -= 16 * (1 - float) * dt;
      if (float) {
        const drag = Math.exp(-1.7 * dt);
        p.vx = p.vx * drag + Math.sin(p.age * 3 + p.spin * 9) * 2.4 * dt;
        p.vz = p.vz * drag + Math.cos(p.age * 2.3 + p.spin * 7) * 2.4 * dt;
        p.vy = Math.max(p.vy * drag, -1.7);
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.turn.premultiply(turn.setFromAxisAngle(p.axis, p.spin * dt));
      const low = this.ground(p.x, p.z, p.y) + flat;
      if (p.y > low || p.vy > 0) continue;
      p.y = low;
      if (p.vy < -2.4 && !float) {
        p.vy *= -0.32;
        p.vx *= 0.55;
        p.vz *= 0.55;
        p.spin *= 0.5;
        continue;
      }
      // Lie flat on the shortest side.
      p.lies = true;
      euler.setFromQuaternion(p.turn, 'YXZ');
      p.turn.setFromEuler(euler.set(0, euler.y, 0));
    }
    this.draw();
  }
  private draw() {
    this.puffs.forEach((p, i) => {
      const t = p.age / p.life;
      this.centre.setXYZW(i, p.x, p.y, p.z, p.size + p.grow * Math.sqrt(t) * 1.6);
      this.look.setXYZW(i, p.color.r, p.color.g, p.color.b, p.alpha * Math.min(1, t * 14) * (1 - t) ** 1.4);
      this.angle.setX(i, p.turn);
    });
    this.cloudGeometry.instanceCount = this.puffs.length;
    this.centre.needsUpdate = this.look.needsUpdate = this.angle.needsUpdate = true;
    this.sparks.forEach((s, i) => {
      this.from.setXYZW(i, s.x, s.y, s.z, 1 - s.age / s.life);
      this.speed.setXYZ(i, s.vx, s.vy, s.vz);
    });
    this.sparkGeometry.instanceCount = this.sparks.length;
    this.from.needsUpdate = this.speed.needsUpdate = true;
    this.pieces.forEach((p, i) => this.litter.setMatrixAt(i, matrix.compose(point.set(p.x, p.y, p.z), p.turn, one)));
    this.litter.count = this.pieces.length;
    this.litter.instanceMatrix.needsUpdate = true;
    this.flash.visible = this.flashing > 0;
    this.flash.material.opacity = clamp(this.flashing / 0.16) ** 1.5;
  }
}
const turn = new T.Quaternion(),
  euler = new T.Euler(),
  matrix = new T.Matrix4(),
  point = new T.Vector3(),
  one = new T.Vector3(1, 1, 1);
