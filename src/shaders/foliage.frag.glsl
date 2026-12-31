#include <common>
#include <fog_pars_fragment>

uniform sampler2D map;
#ifdef SEASON
  uniform vec4 sea;
  uniform float leafKind;
  varying vec3 vSpray;
  varying vec2 vSeason;
#endif
varying vec3 vLeaf;
varying vec2 vMask;

void main() {
  // Undo the mask's premultiplication after filtering. Empty texels
  // should affect coverage without making a dark outline at a distance.
  vec4 sprig = texture2D(map,vMask,-.46);
  // A nearly edge-on spray can otherwise show its entire rectangle as
  // a solid stripe. Fade it as one projected axis collapses.
  vec2 dx=dFdx(vMask),dy=dFdy(vMask);
  float span=abs(dx.x*dy.y-dx.y*dy.x)/max(.0000001,dot(dx,dx)+dot(dy,dy));
  float coverage = smoothstep(.113,.65,sprig.a)*smoothstep(.007,.094,span);
  #ifdef SEASON
    // Broad leaves are gone in winter, and some have fallen in autumn.
    if (leafKind>1.5&&leafKind<4.5) {
      float gone = leafKind>2.5&&leafKind<3.5 ? .30*sea.y : sea.y;
      gone = max(gone,(leafKind<2.5 ? .16 : .08)*sea.x);
      if (vSeason.y<gone) discard;
    }
  #endif
  if (coverage<.07) discard;
  vec3 pigment = sprig.rgb / max(sprig.a,.04);
  #ifdef SEASON
    if (sea.w>0.&&leafKind>.5&&leafKind<1.5) {
      float frost = smoothstep(.62,.84,pigment.r/max(pigment.g,.01));
      pigment = mix(pigment,vec3(.30,.47,.36)*pigment.g,frost*sea.w);
    }
  #endif
  float tip = smoothstep(.65,.94,pigment.r) * smoothstep(.39,.98,vMask.y);
  gl_FragColor = vec4(vLeaf*pigment*pigment*(1.79+tip*vec3(1.71,1.52,1.25)),coverage);
  #ifdef SEASON
    if (sea.y>0.) {
      float lie = vSeason.x*smoothstep(.2,.85,pigment.g+vMask.y*.3)*.92*sea.y;
      gl_FragColor.rgb = mix(gl_FragColor.rgb,vSpray*(.62+.5*pigment.g),lie);
    }
  #endif
  #include <fog_fragment>
}
