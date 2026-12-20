import * as T from 'three';
import type { Frame } from '../railway/line.ts';
import fragmentShader from '../shaders/lens.glsl?raw';
import contactShader from '../shaders/contact.glsl?raw';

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

export function lens(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, lamps: number[]) {
  const hdr = !!renderer.extensions.get('EXT_color_buffer_float');
  const rt = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    samples: 4,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const shade = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  let previousShadow = Number.NaN;
  const screen = new T.Scene(),
    eye = new T.Camera();
  const uniforms = {
    frameIndex: { value: 0 },
    worldFromCamera: { value: camera.matrixWorld },
    lamps: { value: lamps },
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
  const filter = new T.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  });
  const contact = new T.ShaderMaterial({
    uniforms: {
      depthMap: uniforms.depthMap,
      projection: uniforms.projection,
      pixel: uniforms.pixel,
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
  // Only allocate the full-size accumulation buffer after a pause. Linear HDR
  // blending preserves small bright reflections before display tone mapping.
  const accumulation = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false });
  const sample = new T.ShaderMaterial({
    uniforms,
    vertexShader: filter.vertexShader,
    fragmentShader,
    defines: { STILL_SAMPLE: 1 },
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
  return (
    scene: T.Scene,
    focus: number,
    strength: number,
    dusk: boolean,
    distance: number,
    paused: boolean,
    index: number,
    engine: Frame,
    headlight = 4.42,
    activeCamera = camera,
  ) => {
    uniforms.worldFromCamera.value = activeCamera.matrixWorld;
    uniforms.clipZ.value.set(activeCamera.near, activeCamera.far);
    const w = renderer.domElement.width,
      h = renderer.domElement.height;
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    uniforms.pixel.value.set(1 / w, 1 / h);
    uniforms.focus.value = focus;
    uniforms.strength.value = strength;
    uniforms.lightLevel.value = dusk ? 0.39 : 1;
    uniforms.exposure.value = dusk ? 1.79 : 1.069;
    uniforms.engine.value.set(engine.x, engine.z, engine.dx, engine.dz);
    uniforms.headlight.value = headlight;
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
    if (refine) {
      if (accumulation.width !== w || accumulation.height !== h) accumulation.setSize(w, h);
      renderer.setRenderTarget(accumulation);
      renderer.autoClear = index === 0;
      quad.material = sample;
      renderer.render(screen, eye);
      renderer.autoClear = true;
    }
    renderer.setRenderTarget(null);
    quad.material = refine ? display : filter;
    renderer.render(screen, eye);
    return refine;
  };
}
