import * as T from 'three';
import type { Frame } from '../railway/line.ts';
import type { Look } from '../project/format.ts';
import fragmentShader from '../shaders/lens.glsl?raw';
import contactShader from '../shaders/contact.glsl?raw';
import { roomRadius } from '../world/workshop.ts';

// A rotated subpixel pattern. Every sample has a partner across the pixel centre.
const jitter = [
  [1, -3],
  [-1, 3],
  [5, 1],
  [-5, -1],
  [7, -5],
  [-7, 5],
  [3, 7],
  [-3, -7],
];
export const stillSamples = jitter.length;

export interface Spots {
  places: T.Vector4[];
  colors: T.Vector3[];
}
// The table is drawn into a picture of this kind.
export function photograph(renderer: T.WebGLRenderer) {
  const hdr = !!renderer.extensions.get('EXT_color_buffer_float');
  return new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    samples: 4,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
}
export function lens(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  // A row of platform lamps, or lamps anywhere
  lamps: number[] | Spots,
  bounds: { x: number; z: number },
  look: Look,
) {
  const { far: usual } = camera,
    walls = roomRadius(bounds);
  const rt = photograph(renderer),
    hdr = rt.texture.type === T.HalfFloatType;
  const shade = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  let previousShadow = Number.NaN;
  const screen = new T.Scene(),
    eye = new T.Camera();
  const uniforms = {
    frameIndex: { value: 0 },
    worldFromCamera: { value: camera.matrixWorld },
    ...(Array.isArray(lamps)
      ? { lamps: { value: lamps }, lampHeight: { value: new T.Vector2(...look.lampHeight) } }
      : { spots: { value: lamps.places }, spotColors: { value: lamps.colors } }),
    beamHeight: { value: 2.6 },
    engine: { value: new T.Vector4() },
    headlight: { value: 4.42 },
    image: { value: rt.texture },
    depthMap: { value: rt.depthTexture },
    shadowing: { value: shade.texture },
    clipZ: { value: new T.Vector2(camera.near, camera.far) },
    pixel: { value: new T.Vector2(1, 1) },
    focus: { value: 23 },
    strength: { value: 1 },
    lightLevel: { value: 1 },
    exposure: { value: 1.04 },
    projection: { value: 1 },
  };
  const spots = Array.isArray(lamps) ? {} : { SPOTS: lamps.places.length };
  const filter = new T.ShaderMaterial({
    uniforms,
    defines: { ...spots },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  });
  const contact = new T.ShaderMaterial({
    uniforms: {
      depthMap: uniforms.depthMap,
      projection: uniforms.projection,
      clipZ: uniforms.clipZ,
    },
    vertexShader: filter.vertexShader,
    fragmentShader: contactShader,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), filter);
  quad.frustumCulled = false;
  screen.add(quad);
  // Grow on demand for stills and wide orbits. Blend in linear HDR so small
  // bright reflections survive until the final display tone mapping.
  const accumulation = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false });
  // During an orbit the still accumulator is idle. Alternate it with one
  // history texture. A normal cab, platform or tracking shot uses neither.
  const history = accumulation.clone();
  let front = history,
    back = accumulation;
  const lastView = new T.Matrix4(),
    lastProjection = new T.Matrix4();
  let lastScene: T.Scene | undefined;
  let lastDusk = false;
  const orbitUniforms = {
    ...uniforms,
    previousFrame: { value: null as T.Texture | null },
    lastClip: { value: new T.Matrix4() },
    blend: { value: 0 },
    orbitLod: { value: 0 },
    trainBounds: { value: new T.Vector4() },
  };
  const orbit = new T.ShaderMaterial({
    uniforms: orbitUniforms,
    vertexShader: filter.vertexShader,
    fragmentShader,
    defines: { ORBIT: 1, ...spots },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sample = new T.ShaderMaterial({
    uniforms,
    vertexShader: filter.vertexShader,
    fragmentShader,
    defines: { STILL_SAMPLE: 1, ...spots },
    depthTest: false,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
  });
  const display = new T.ShaderMaterial({
    uniforms: { photo: { value: accumulation.texture } },
    vertexShader: filter.vertexShader,
    fragmentShader: `varying vec2 vUv;
    uniform sampler2D photo;
    void main(){
      gl_FragColor=vec4(texture2D(photo,vUv).rgb,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    depthTest: false,
    depthWrite: false,
  });
  // The browser makes the finishes ready beside the page. Without this the first picture of a large
  // layout would hold everything up, also the picture that the page shows until then.
  async function ready(scene: T.Scene) {
    const passes: [T.WebGLRenderTarget | null, () => Promise<unknown>][] = [
      [rt, () => renderer.compileAsync(scene, camera)],
      [shade, () => ((quad.material = contact), renderer.compileAsync(screen, eye))],
      [null, () => ((quad.material = filter), renderer.compileAsync(screen, eye))],
    ];
    const made = passes.map(([target, compile]) => {
      renderer.setRenderTarget(target);
      return compile();
    });
    renderer.setRenderTarget(null);
    // A browser that lost its graphics never says that they are ready.
    await Promise.race([Promise.all(made), new Promise((done) => renderer.domElement.addEventListener('webglcontextlost', done, { once: true }))]);
  }
  const draw = (
    scene: T.Scene,
    focus: number,
    strength: number,
    dusk: boolean,
    distance: number,
    paused: boolean,
    index: number,
    cars: Frame[],
    lamp: { frame: Frame; headlight: number } | undefined,
    activeCamera = camera,
    invalidateHistory = false,
  ) => {
    // A train without an engine has no headlights. Their light falls far away from the table.
    const { frame: engine, headlight } = lamp ?? { frame: { x: 1e4, z: 1e4, dx: 1, dz: 0 } as Frame, headlight: 4.42 };
    // At table distance the cab's 9 cm near plane quantises many centimetres
    // into the same depth. Keep the whole railway in front of the clip plane.
    const eyePosition = activeCamera.position;
    const outside = Math.max(
      0,
      Math.abs(eyePosition.x) - (bounds.x + 3),
      Math.abs(eyePosition.z) - (bounds.z + 3),
      eyePosition.y - 42,
    );
    const near =
      activeCamera === camera
        ? Math.max(0.09, Math.min(outside * 0.23, (eyePosition.y + 10) * 0.54))
        : Math.max(0.02, Math.min(focus * 0.13, (eyePosition.y + 0.04) * 0.64));
    // A tall window needs a distant camera for a long table. Without this the
    // far clip plane cuts the table and the room, and the fog colour fills the gap.
    const far = activeCamera === camera ? Math.max(usual, eyePosition.length() + walls) : activeCamera.far;
    if (activeCamera.near !== near || activeCamera.far !== far) {
      Object.assign(activeCamera, { near, far });
      activeCamera.updateProjectionMatrix();
    }
    uniforms.worldFromCamera.value = activeCamera.matrixWorld;
    uniforms.clipZ.value.set(activeCamera.near, activeCamera.far);
    const w = renderer.domElement.width,
      h = renderer.domElement.height;
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    uniforms.pixel.value.set(1 / w, 1 / h);
    uniforms.focus.value = focus;
    uniforms.strength.value = strength;
    uniforms.lightLevel.value = dusk ? 0.39 : 1;
    uniforms.exposure.value = (dusk ? look.light.dusk : look.light.day).exposure;
    uniforms.engine.value.set(engine.x, engine.z, engine.dx, engine.dz);
    uniforms.headlight.value = headlight;
    uniforms.beamHeight.value = (engine.y ?? 0.6) + 2 + headlight * (engine.pitch ?? 0);
    uniforms.projection.value = h * activeCamera.projectionMatrix.elements[5] * 0.5;
    // The light direction, scenery and shadow frustum are fixed. Reuse the
    // shadow until movement is visible at this scale. Always catch up on pause.
    const pixelsPerMetre = uniforms.projection.value / Math.max(1, focus);
    const displacement = Math.abs(distance - previousShadow);
    if (
      !Number.isFinite(previousShadow) ||
      (paused && displacement !== 0) ||
      displacement * pixelsPerMetre >= 0.88 ||
      displacement > 0.366
    ) {
      renderer.shadowMap.needsUpdate = true;
      previousShadow = distance;
    }
    const refine = hdr && index >= 0;
    const proj = activeCamera.projectionMatrix.elements;
    const x = proj[8],
      y = proj[9];
    uniforms.frameIndex.value = refine ? index : 0;
    if (refine) {
      proj[8] += jitter[index][0] / (8 * w);
      proj[9] += jitter[index][1] / (8 * h);
    }
    renderer.setRenderTarget(rt);
    renderer.render(scene, activeCamera);
    proj[8] = x;
    proj[9] = y;
    const sw = Math.ceil(w / 2),
      sh = Math.ceil(h / 2);
    if (shade.width !== sw || shade.height !== sh) shade.setSize(sw, sh);
    renderer.setRenderTarget(shade);
    quad.material = contact;
    renderer.render(screen, eye);
    const moving = activeCamera.matrixWorldInverse.elements.some(
      (v, i) => Math.abs(v - lastView.elements[i]) > 1e-7,
    );
    const inspecting = activeCamera !== camera;
    const temporal = hdr && !refine && moving && (inspecting || focus > 64);
    if (temporal) {
      const current =
        !invalidateHistory &&
        lastScene === scene &&
        lastDusk === dusk &&
        front.width === w &&
        front.height === h;
      // Keep fine transfers and rivets readable in the inspector. At table
      // scale the repeating sleepers and roof courses need more filtering.
      orbitUniforms.blend.value = current ? (inspecting ? 0.61 : 0.68) : 0;
      orbitUniforms.orbitLod.value = inspecting ? 0.105 : 0.17;
      const bounds = orbitUniforms.trainBounds.value.set(1e4, 1e4, -1e4, -1e4);
      if (!paused)
        for (const car of cars) {
          bounds.x = Math.min(bounds.x, car.x - 8);
          bounds.y = Math.min(bounds.y, car.z - 8);
          bounds.z = Math.max(bounds.z, car.x + 8);
          bounds.w = Math.max(bounds.w, car.z + 8);
        }
      orbitUniforms.lastClip.value
        .multiplyMatrices(lastProjection, lastView)
        .multiply(activeCamera.matrixWorld);
      orbitUniforms.previousFrame.value = current ? front.texture : null;
      if (back.width !== w || back.height !== h) back.setSize(w, h);
      renderer.setRenderTarget(back);
      quad.material = orbit;
      renderer.render(screen, eye);
      display.uniforms.photo.value = back.texture;
      const previous = front;
      front = back;
      back = previous;
    }
    lastScene = temporal ? scene : undefined;
    lastDusk = dusk;
    lastView.copy(activeCamera.matrixWorldInverse);
    lastProjection.copy(activeCamera.projectionMatrix);
    if (refine) {
      if (accumulation.width !== w || accumulation.height !== h) accumulation.setSize(w, h);
      renderer.setRenderTarget(accumulation);
      renderer.autoClear = index === 0;
      quad.material = sample;
      renderer.render(screen, eye);
      renderer.autoClear = true;
      display.uniforms.photo.value = accumulation.texture;
    }
    renderer.setRenderTarget(null);
    quad.material = refine || temporal ? display : filter;
    renderer.render(screen, eye);
    return refine;
  };
  return Object.assign(draw, { ready });
}
