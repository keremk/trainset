import * as T from 'three';
import { catalog } from '../railway/catalog.ts';
import { paintColor, partsFor, patinas, treatments, type Part, type Sheen } from '../railway/finish.ts';
import type { Item } from '../railway/layout.ts';
import { lettering } from '../render/kit.ts';
import { patinaMap } from '../render/patina.ts';
import type { Piece } from '../render/copies.ts';
import weather from '../shaders/weather.glsl?raw';

const tint = new T.Color();
const roughness: Record<Sheen, number> = { Matte: 0.94, Satin: 0.365, Gloss: 0.142 };
function luminance(c: T.Color) {
  return c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
}

// Geometry is immutable and shared. Each vertex needs just two bytes, assigned
// lazily on the first edit. Zero denotes hardware outside the paint regions.
const masks = new WeakMap<T.BufferGeometry, number>();
export function mask(geometry: T.BufferGeometry, parts: Part[]) {
  const cached = masks.get(geometry);
  if (cached !== undefined) return cached;
  const colors = geometry.getAttribute('color');
  if (!colors) return 0;
  const source = new Map<number, [number, number]>();
  parts.forEach(({ sources }, i) => {
    const reference = Math.max(0.0001, luminance(tint.setHex(sources[0])));
    for (const c of sources) {
      const value = Math.min(1.7, (luminance(tint.setHex(c)) / reference) ** 0.73);
      source.set(c, [i + 1, Math.round(128 * value)]);
    }
  });
  const values = new Uint8Array(colors.count * 2);
  let flags = 0,
    slot: [number, number] | undefined;
  tint.setRGB(-1, -1, -1);
  for (let i = 0; i < colors.count; i++) {
    // Neighbours mostly have the same color.
    const [r, g, b] = [colors.getX(i), colors.getY(i), colors.getZ(i)];
    if (r !== tint.r || g !== tint.g || b !== tint.b) slot = source.get(Object.assign(tint, { r, g, b }).getHex());
    if (!slot) continue;
    values[i * 2] = slot[0];
    values[i * 2 + 1] = slot[1];
    flags |= 1 << (slot[0] - 1);
  }
  if (flags) geometry.setAttribute('paintSlot', new T.BufferAttribute(values, 2));
  masks.set(geometry, flags);
  return flags;
}

// How many values of four a row of paint has, where many copies share a picture: the four parts, and the wear
export const paintRow = 5;
// Adds paint and weather to a finish. One model has its paint in uniforms. Copies that are drawn
// together find theirs in a row of a picture (see render/copies.ts).
type Shader = Parameters<T.Material['onBeforeCompile']>[0];
export function weathering(
  shader: Shader,
  paintable: boolean,
  people: boolean,
  origin: T.IUniform<T.Vector3>,
  rows: T.IUniform<T.Texture | null> | undefined,
) {
  shader.uniforms.railGrain = { value: patinaMap() };
  shader.uniforms.partOrigin = origin;
  if (rows) shader.uniforms.copyPaint = rows;
  const varyings = 'varying vec4 wearPos; varying vec2 surfaceFinish;\n' + (rows ? 'varying vec3 railWear;\n' : ''),
    row = (i: string) => `texelFetch(copyPaint,ivec2(${i},int(copyAt.x+.5)),0)`;
  const paint = paintable
    ? `
      if(paintSlot.x>.5){
        vec4 chosen=${rows ? row('int(paintSlot.x)-1') : 'railPaint[int(paintSlot.x)-1]'};
        if(chosen.x>=0.) vColor.rgb=chosen.rgb*(paintSlot.y/128.);
        surfaceFinish.x=chosen.w;
        surfaceFinish.y=${people ? '0.82' : '1.'};
        ${people ? 'if(chosen.w < -1.5) surfaceFinish.y=0.;' : ''}
      }
    `
    : '';
  shader.vertexShader =
    varyings +
    (rows ? 'uniform highp sampler2D copyPaint;\n' : '') +
    (paintable ? 'attribute vec2 paintSlot;\n' + (rows ? '' : 'uniform vec4 railPaint[4];\n') : '') +
    'uniform vec3 partOrigin;\n' +
    shader.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
        wearPos=vec4(position+partOrigin,normal.y);
        surfaceFinish=vec2(-1.,${people ? '0.25' : '0.63'});
        ${rows ? `railWear=${row('4')}.xyz;` : ''}
        ${paint}`,
    );
  shader.fragmentShader =
    varyings +
    (rows ? '' : 'uniform vec3 railWear; ') +
    'uniform sampler2D railGrain;\n' +
    shader.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + weather);
}
function tinted(
  material: T.MeshStandardMaterial,
  paintable: boolean,
  palette: T.Vector4[],
  wear: T.Vector3,
  people: boolean,
  offset: T.Vector3,
) {
  const local = material.clone();
  local.customProgramCacheKey = () =>
    material.customProgramCacheKey() + '-workshop-' + paintable + '-' + people;
  local.onBeforeCompile = (shader, renderer) => {
    material.onBeforeCompile(shader, renderer);
    shader.uniforms.railPaint = { value: palette };
    shader.uniforms.railWear = { value: wear };
    weathering(shader, paintable, people, { value: offset }, undefined);
  };
  return local;
}

// No customized materials in the stock layout. In the editor only uniforms
// change when dragging a control, never the geometry or a different copy.
export class Appearance {
  private root: T.Group;
  readonly base: Item;
  readonly parts: Part[];
  private originals = new Map<T.Mesh, T.MeshStandardMaterial>();
  private edits = new Map<T.Mesh, T.MeshStandardMaterial>();
  private palette = Array.from({ length: 4 }, () => new T.Vector4(-1, -1, -1, -1));
  private wear = new T.Vector3();
  private lastNumber?: string;
  // On the table, copies of one model are drawn together.
  private piece?: Piece;
  private painted = false;
  constructor(root: T.Group, base: Item, piece?: Piece) {
    this.root = root;
    this.base = base;
    this.piece = piece;
    this.parts = partsFor(base);
  }
  private scan() {
    this.root.traverse((node) => {
      if (node instanceof T.Mesh && node.material instanceof T.MeshStandardMaterial)
        this.originals.set(node, node.material);
    });
  }
  partAt(mesh: T.Mesh, vertex: number) {
    if (
      !(mesh.material instanceof T.MeshStandardMaterial) ||
      !mesh.material.vertexColors ||
      mesh.material.transparent ||
      !mask(mesh.geometry, this.parts)
    )
      return;
    return this.parts[mesh.geometry.getAttribute('paintSlot').getX(vertex) - 1];
  }
  set(item: Item) {
    const numberChanged = this.lastNumber !== item.number;
    let active = 0;
    this.parts.forEach((part, i) => {
      const color = paintColor(item, part),
        gloss = item.paints?.[part.id]?.sheen;
      const paint = this.palette[i];
      if (color !== part.color || (i === 0 && item.model === 'branch')) {
        tint.setHex(color);
        paint.set(tint.r, tint.g, tint.b, -1);
        active |= 1 << i;
      } else paint.set(-1, -1, -1, -1);
      // Negative roughness keeps the source material. Reserve -2 for
      // exposed skin so a change in region order cannot weather a face.
      if (part.id === 'skin') paint.w = -2;
      else if (gloss) {
        paint.w = roughness[gloss];
        active |= 1 << i;
      }
    });
    const custom = active !== 0 || item.weather > 0;
    if (!custom && !this.painted && this.edits.size === 0 && item.number === this.base.number) return;
    this.painted = custom;
    if (!this.originals.size) this.scan();
    const kind = catalog[item.model].kind;
    this.wear.set(
      item.weather * 0.01,
      patinas.indexOf(item.patina ?? treatments(item.model)[0]),
      kind === 'People' ? 0.64 : kind === 'Buildings' ? 0.123 : 0.241,
    );
    this.piece?.paint(this.palette, this.wear, active, this.parts, kind === 'People');
    for (const [mesh, source] of this.originals) {
      const label = source.userData.numberPlate;
      if (label) {
        if (!numberChanged) continue;
        this.release(mesh);
        if (label.text !== item.number) {
          const decal = lettering(
            item.number,
            label.ink,
            label.bg,
            'bold',
            false,
            false,
          ) as T.MeshStandardMaterial;
          this.edits.set(mesh, decal);
          mesh.material = decal;
        }
      } else if (!custom) this.release(mesh);
      else if (source.vertexColors && !source.transparent) {
        const flags = mask(mesh.geometry, this.parts);
        if (!(flags & active) && !item.weather) {
          this.release(mesh);
          continue;
        }
        if (this.edits.has(mesh)) continue;
        const origin = new T.Vector3();
        for (let node: T.Object3D | null = mesh; node && node !== this.root; node = node.parent)
          origin.applyQuaternion(node.quaternion).add(node.position);
        const mat = tinted(source, !!flags, this.palette, this.wear, kind === 'People', origin);
        this.edits.set(mesh, mat);
        mesh.material = mat;
      }
    }
    this.lastNumber = item.number;
  }
  private release(mesh: T.Mesh) {
    const edit = this.edits.get(mesh);
    if (!edit) return;
    const source = this.originals.get(mesh)!;
    if (source.userData.numberPlate) edit.map?.dispose();
    edit.dispose();
    this.edits.delete(mesh);
    mesh.material = source;
  }
  dispose() {
    for (const mesh of this.edits.keys()) this.release(mesh);
    this.originals.clear();
    this.lastNumber = undefined;
  }
}
