// Shade a whole spray at a time. The normals describe a crown or tuft,
// independent of which face of an individual leaf is visible.
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>

#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
#endif

varying vec3 vLeaf;
varying vec2 vMask;

void main() {
  vec4 world = instanceMatrix*vec4(position,1.);
  #ifdef ON_LAND
    // Plants of a made layout are placed from the top of its table.
    world = modelMatrix*world;
  #endif
  vec4 mvPosition = viewMatrix*world;
  vec3 n = normalize(mat3(viewMatrix)*mat3(instanceMatrix)*normal);
  float shade = 1.;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    // Sunlight is spatially coherent across a spray. Sample it at the
    // corners, letting intervening needles transmit a little light.
    vec3 uvz = (directionalShadowMatrix[0]*world).xyz;
    float blocker = unpackRGBAToDepth(texture2D(directionalShadowMap[0],uvz.xy));
    shade = mix(.13,1.,smoothstep(-.00057,-.00004,blocker-uvz.z));
  #endif
  vec3 sun = directionalLights[0].direction;
  float wrapped = clamp(.43+.61*dot(n,sun),.12,1.);
  float rim = pow(max(0.,dot(normalize(mvPosition.xyz),sun)),3.);
  vec3 sky = getHemisphereLightIrradiance(hemisphereLights[0],n);
  vec3 bounce = directionalLights[1].color*(.24+.56*max(0.,dot(n,directionalLights[1].direction)));
  vec3 light = sky*1.17+bounce+directionalLights[0].color*shade*(wrapped+rim*vec3(.52,.46,.21));
  vLeaf = instanceColor*color*light*RECIPROCAL_PI;
  vMask = uv;
  #include <fog_vertex>
  gl_Position = projectionMatrix*mvPosition;
}
