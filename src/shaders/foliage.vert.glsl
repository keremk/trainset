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

uniform float kTime;
uniform float kWind;
#ifdef SEASON
  uniform vec4 sea;
  uniform float leafKind;
  // The light on a spray, how much snow lies on it, and a number of its own
  varying vec3 vSpray;
  varying vec2 vSeason;
#endif
varying vec3 vLeaf;
varying vec2 vMask;

void main() {
  vec3 spot = position;
  #ifdef SEASON
    // Snow presses the grass down.
    if (leafKind>4.5) spot.y *= 1.-.5*sea.y;
  #endif
  vec4 world = instanceMatrix*vec4(spot,1.);
  // Gusts run over the land. Grass bends from its foot, and a crown stirs more at the top.
  vec3 foot = instanceMatrix[3].xyz;
  float up = max(0.,world.y-foot.y);
  float gust = .5+.5*sin(kTime*.62-dot(world.xz,vec2(.062,.038)));
  float bend = (.2*(1.-exp(-up*2.2))+.014*up)*(.35+.65*gust);
  vec3 blown = vec3(0.);
  blown.xz = bend*vec2(.86,.4)*(.45+.55*sin(kTime*1.9-dot(world.xz,vec2(.24,.15))+foot.x*.4));
  blown += .022*min(up,1.)*(.3+.7*gust)*sin(kTime*vec3(5.3,6.1,4.6)+position*31.+foot.zxy);
  #ifdef ON_LAND
    // Plants of a made layout are placed from the top of its table.
    world = modelMatrix*world;
  #endif
  vec4 mvPosition = viewMatrix*(world+vec4(blown*kWind,0.));
  vec3 n = normalize(mat3(viewMatrix)*mat3(instanceMatrix)*normal);
  float shade = 1.;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    // Sunlight is spatially coherent across a spray. Sample it at the
    // corners, letting intervening needles transmit a little light. The depths
    // are those of a calm day, so look them up where the leaf hangs then.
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
  vec3 ink = instanceColor*color;
  #ifdef SEASON
    float own = fract(sin(dot(foot.xz,vec2(12.99,78.23)))*43758.5453);
    float bright = dot(instanceColor,vec3(.33))*color.g;
    if (sea.x>0.) {
      // Every tree turns in its own color, and a few are late.
      vec3 gold=vec3(.86,.50,.055), amber=vec3(.80,.27,.030), red=vec3(.52,.085,.035), hue;
      hue = own<.42 ? mix(gold,amber,own*2.2) : own<.80 ? mix(amber,red,(own-.42)*2.4) : mix(vec3(.42,.42,.07),gold,(own-.8)*3.);
      if (leafKind>1.5&&leafKind<2.5) ink = mix(ink,hue*(.25+3.4*bright),sea.x*.92);
      else if (leafKind>2.5&&leafKind<3.5) ink = mix(ink,mix(hue,vec3(.36,.24,.07),.45)*(.25+3.1*bright),sea.x*.8);
      // What bloomed in spring is a maple or a cherry now.
      else if (leafKind>3.5&&leafKind<4.5) ink = mix(ink,mix(vec3(.62,.055,.022),vec3(.88,.26,.030),own)*(.35+.85*bright),sea.x);
      else if (leafKind>4.5) ink = mix(ink,vec3(.52,.355,.13)*(.2+3.*bright),sea.x*(.42+.4*own));
    }
    if (leafKind>2.5&&leafKind<3.5) ink = mix(ink,vec3(.17,.115,.075)*(.4+2.4*bright),sea.y*.85);
    else if (leafKind>4.5) ink = mix(ink,vec3(.50,.40,.25)*(.25+2.4*bright),sea.y*.8);
    // Needles that were painted for the snow. In autumn some of the mountain trees prove to be larches.
    if (leafKind>.5&&leafKind<1.5) {
      ink *= mix(vec3(1.),vec3(1.,1.02,.62),sea.w);
      ink *= mix(vec3(1.),vec3(5.4,2.25,.42),sea.x*step(.66,own));
    }
    if (leafKind<.5) ink *= mix(vec3(1.),vec3(2.9,1.32,.30),sea.x*step(.88,own));
    ink *= 1.-.26*sea.z;
    vSpray = mix(vec3(dot(light,vec3(.3,.5,.2))),light,.6)*RECIPROCAL_PI*vec3(.70,.78,.92);
    vSeason = vec2(smoothstep(.1,.95,normalize(mat3(instanceMatrix)*normal).y),fract(own*57.+float(gl_VertexID/4)*.618));
  #endif
  vLeaf = ink*light*RECIPROCAL_PI;
  vMask = uv;
  #include <fog_vertex>
  gl_Position = projectionMatrix*mvPosition;
}
