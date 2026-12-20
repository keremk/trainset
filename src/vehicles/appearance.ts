import * as T from 'three';
import { catalog, type ModelId } from '../railway/catalog.ts';
import type { Item } from '../railway/layout.ts';
import { lettering } from '../render/kit.ts';
import { grain } from './finishes.ts';
import weather from '../shaders/weather.glsl?raw';

// Only the original enamel shades belong to the body. Leave brass, running gear,
// load and lettering alone. Preserve the relative value of the secondary shades.
const green = [
  0x21432d, 0x16271c, 0x111914, 0x3e4c36, 0x3c4733, 0x414d39, 0x415340, 0x485240, 0x393e2a, 0x545e48,
];
const accents: Partial<Record<ModelId, number[]>> = {
  engine: green,
  branch: green,
  tank: [0x8c321f, 0xb5522d, 0x753120, 0x99381f, 0xa84626, 0x732f1e],
  van: [0x94492f, 0x964b31, 0x87432c, 0x82412c, 0x794832, 0x553a2a],
  coach: [0x192f21, 0x21432d],
  mill: [0x73432a, 0x5c3522],
  shed: [0x69402c, 0x956443, 0x71412d],
  tower: [0x78442c, 0x995835],
};
const tint = new T.Color();
function luminance(c: T.Color) {
  return c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
}
function mask(geometry: T.BufferGeometry, base: Item) {
  // A geometry is shared by all copies of this model. Compute this attribute once.
  if (geometry.userData.hasPaint !== undefined) return geometry.userData.hasPaint as boolean;
  const colors = geometry.getAttribute('color');
  if (!colors) return false;
  const enamel = base.model === 'branch' ? catalog.engine.color : base.color;
  const factor = new Map<number, number>();
  const reference = luminance(tint.setHex(enamel));
  for (const c of [enamel, ...(accents[base.model] ?? [])])
    factor.set(c, Math.min(1.38, (luminance(tint.setHex(c)) / reference) ** 0.73));
  const values = new Float32Array(colors.count);
  let found = false;
  for (let i = 0; i < colors.count; i++) {
    const value = factor.get(tint.fromBufferAttribute(colors, i).getHex());
    if (value) {
      values[i] = value;
      found = true;
    }
  }
  if (found) geometry.setAttribute('bodyShade', new T.BufferAttribute(values, 1));
  geometry.userData.hasPaint = found;
  return found;
}

function tinted(
  material: T.MeshStandardMaterial,
  paintable: boolean,
  color: T.Color,
  wear: { value: number },
) {
  const local = material.clone();
  local.customProgramCacheKey = () => material.customProgramCacheKey() + '-workshop-' + paintable;
  local.onBeforeCompile = (shader, renderer) => {
    material.onBeforeCompile(shader, renderer);
    shader.uniforms.railPaint = { value: color };
    shader.uniforms.railWear = wear;
    shader.uniforms.railGrain = { value: grain };
    shader.vertexShader =
      'varying vec3 agePoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nagePoint=position;',
      );
    if (paintable) {
      shader.vertexShader =
        'attribute float bodyShade;\nuniform vec3 railPaint;\n' +
        shader.vertexShader.replace(
          '#include <color_vertex>',
          '#include <color_vertex>\nif(bodyShade>0.) vColor.rgb=railPaint*bodyShade;',
        );
    }
    shader.fragmentShader =
      'varying vec3 agePoint;\nuniform float railWear;\nuniform sampler2D railGrain;\n' +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n' + weather,
      );
  };
  return local;
}

// Geometry and factory finishes are shared. Only a customized copy owns materials.
// An edit session updates the same uniforms while sliding the weathering control.
export class Appearance {
  private root: T.Group;
  private base: Item;
  private originals = new Map<T.Mesh, T.MeshStandardMaterial>();
  private edits = new Map<T.Mesh, T.MeshStandardMaterial>();
  private color = new T.Color();
  private wear = { value: 0 };
  private lastNumber?: string;
  constructor(root: T.Group, base: Item) {
    this.root = root;
    this.base = base;
  }
  private scan() {
    this.root.traverse((node) => {
      if (node instanceof T.Mesh && node.material instanceof T.MeshStandardMaterial)
        this.originals.set(node, node.material);
    });
  }
  set(item: Item) {
    const custom = item.color !== this.base.color || item.weather > 0 || item.model === 'branch';
    const numberChanged = this.lastNumber !== item.number;
    if (!custom && this.edits.size === 0 && item.number === this.base.number) return;
    if (!this.originals.size) this.scan();
    this.color.setHex(item.color);
    this.wear.value = item.weather * 0.01;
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
        const painted = mask(mesh.geometry, this.base);
        // A colored body may stay customized after weathering returns to zero.
        // Restore the exact factory materials on the bare metal and running gear.
        if (!painted && !item.weather) {
          this.release(mesh);
          continue;
        }
        if (this.edits.has(mesh)) continue;
        const mat = tinted(source, painted, this.color, this.wear);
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
