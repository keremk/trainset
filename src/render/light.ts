import * as T from 'three';
import { glow, warm, type V } from './kit.ts';

// Only the reflections see this set. The layout itself sits in the painted workshop.
// Bright, narrow windows leave long specular streaks on the boiler as it corners.
export function makeWorkshopReflections(renderer: T.WebGLRenderer) {
  const studio = new T.Scene();
  const panel = new T.PlaneGeometry();
  const surfaces: T.MeshBasicMaterial[] = [];
  function card(pos: V, w: number, h: number, tint: number, power: number, tilt = 0) {
    const paint = new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(power) });
    const plane = new T.Mesh(panel, paint);
    plane.position.set(...pos);
    plane.scale.set(w, h, 1);
    plane.lookAt(0, 0, 0);
    plane.rotateZ(tilt);
    studio.add(plane);
    surfaces.push(paint);
  }
  studio.background = new T.Color(0x30291e);
  card([0, -14, 0], 39, 39, 0x644833, 0.8);
  card([-7, 10, -10], 21, 8, 0xc3d7ff, 1.3);
  card([10, 8, 2], 14, 11, 0xffddb5, 1.25);
  card([-16, 3, 6], 12, 14, 0xecdac7, 0.52);
  // A skylight, a pair of incandescent tubes and windows with mullions.
  card([0, 9, 0.2], 11, 3.8, 0xffeed9, 3.7);
  card([6, 7, -4], 12, 0.48, 0xffd5a5, 26);
  card([-6, 6, -5], 8, 0.39, 0xffedd7, 23);
  card([0.5, 4, 8], 14, 0.37, 0xffedcd, 14);
  card([8, 3, 3], 0.48, 6.8, 0xffe6c6, 19);
  for (let i = 0; i < 4; i++) {
    card([6.7, 4.4, 6.1 - i * 1.41], 1.08, 4.7, 0xffe0b0, 8);
    card([-7, 2.4, 3.2 - i * 0.94], 0.67, 2.832, 0xfff8ec, 5);
    card([i * 1.8 - 3, 3, -7], 1.57, 3.9, 0xc5d6ff, 5.7);
  }
  card([-7.75, 1.82, -5.3], 4.6, 1.49, 0xffddbe, 14.4);
  card([5, 0.744, 7], 3.7, 1.156, 0xffd69f, 4.6);
  card([1, 0.4, 6], 8, 1, 0x72583b, 0.4);
  card([7.5, 1.92, -3.1], 6.9, 0.18, 0xffd1a2, 21);
  const pm = new T.PMREMGenerator(renderer);
  const map = pm.fromScene(studio, 0, 0.1, 80).texture;
  pm.dispose();
  panel.dispose();
  surfaces.forEach((m) => m.dispose());
  return map;
}

export function lighting(scene: T.Scene, renderer: T.WebGLRenderer, mountain = false) {
  const sun = new T.DirectionalLight();
  sun.position.set(103, 83, 45);
  if (mountain) sun.position.set(113, 108, 66);
  const fill = new T.HemisphereLight(0xfff6e1, 0xc3a080);
  const side = new T.DirectionalLight(0xffedda);
  side.position.set(-9, 3, 7);
  sun.castShadow = true;
  const n = Math.min(renderer.capabilities.maxTextureSize, 3072);
  sun.shadow.mapSize.set(n, n);
  Object.assign(sun.shadow.camera, { left: -80, right: 80, bottom: -70, top: 70, near: 1, far: 282 });
  if (mountain)
    Object.assign(sun.shadow.camera, { left: -124, right: 124, bottom: -109, top: 109, far: 360 });
  sun.shadow.bias = -0.000047;
  sun.shadow.normalBias = 0.021;
  sun.shadow.radius = 1.28;
  scene.add(sun, fill, side);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  scene.environment = makeWorkshopReflections(renderer);
  const fog = new T.FogExp2(0xe6bf91);
  scene.fog = fog;
  scene.background = fog.color;
  let density = 0;
  function set(dusk: boolean) {
    sun.color.set(dusk ? 0x9eaedf : 0xffdfaf);
    sun.intensity = dusk ? 0.872 : 4.42;
    fill.color.set(dusk ? 0x9cadfc : 0xd9e4ff);
    fill.intensity = dusk ? 0.683 : 0.715;
    fill.groundColor.set(dusk ? 0x776278 : 0xcf986c);
    side.color.set(dusk ? 0xffc88e : 0xffebd5);
    side.intensity = dusk ? 0.34 : 1.268;
    scene.environmentIntensity = dusk ? 0.167 : 0.561;
    warm.emissiveIntensity = dusk ? 6 : 1.75;
    glow.opacity = dusk ? 1 : 0.64;
    fog.color.set(dusk ? 0x364059 : 0xeac292);
    fog.density = density = dusk ? 0.0032 : 0.00157;
    if (mountain) {
      fog.color.set(dusk ? 0x536187 : 0xb5c9e0);
      sun.color.set(dusk ? 0x879bd3 : 0xffe6cd);
      sun.intensity = dusk ? 0.939 : 3.59;
      scene.environmentIntensity = dusk ? 0.142 : 0.369;
      fill.color.set(dusk ? 0xbdcefa : 0xafceff);
      fill.groundColor.set(dusk ? 0x766082 : 0xcdd1da);
      fill.intensity = dusk ? 0.732 : 0.969;
      side.color.set(dusk ? 0xffaf7b : 0xafceff);
      side.intensity = dusk ? 0.206 : 0.72;
    }
  }
  set(false);
  // Keep the entire work surface legible when backing out to arrange it.
  function workDistance(metres: number) {
    fog.density = (density * 90) / Math.max(90, metres);
  }
  return { set, sun, workDistance };
}
