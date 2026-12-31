// Slope masking and octave filtering adapted from shader-art-coding's
// alpine-valley and fbmLod. Object coordinates are full-size metres. A
// filtered RG noise texture keeps the fine crystals still on a moving camera.
vec3 stoneUV = alpinePoint + vec3(0.,alpinePoint.x*.16+alpinePoint.z*.23,0.);
vec2 st=stoneUV.xz+stoneUV.y*vec2(.34,-.79);
float strataV=stoneUV.y+stoneUV.z*.103;
float footprint=max(length(dFdx(st)),length(dFdy(st)));
vec2 marbling=texture(alpineNoise,st*.0022).rg-.5;
vec2 strata=texture(alpineNoise,mat2(.76,.65,-.65,.76)*st*.0076).rg-.5;
vec2 fine=texture(alpineNoise,(st+marbling*.43)*.0288).rg-.5;
float resolved=1.-smoothstep(.085,.29,footprint);
float ridge=.5+.5*sin(strataV*12.+marbling.r*6.5+fine.g*1.35);
float shade=dot(marbling,vec2(.754,.16))+.62*fine.g*resolved+.58*strata.r;
float slope=alpineUp + .369*shade;
float cap=smoothstep(.537,.842,slope+.048*sin(stoneUV.z*1.1));
vec3 granite=mix(vec3(.069,.071,.082),vec3(.374,.342,.276),clamp(.414+shade*1.1,0.,1.));
granite*=.836+resolved*.318*ridge;
vec3 snow=mix(vec3(.525,.633,.788),vec3(.77,.862,.974),clamp(.52+shade*.64,0.,1.));
snow*=1.+.069*fine.r*resolved;
float z=alpinePoint.z;
float centre=alpinePoint.x+52.2-sin(z*.115+.84)*5.418;
if(abs(centre)<5.4&&z>15.&&z<54.){
  // Two sets of narrow ski tracks, faded before the grooves become subpixel.
  float a=abs(abs(centre-1.42*sin(.476*z))-.147);
  float b=abs(abs(centre+2.01*sin(.396*z+.18)-.724)-.155);
  float d=min(a,b);
  float groove=(1.-smoothstep(.018,.114,d))*smoothstep(15.,18.,z)*(1.-smoothstep(50.,54.,z));
  snow*=1.-groove*vec3(.22,.176,.111)*resolved;
}
#ifdef SEASON
if(sea.w>0.){
  // Without the snow: meadows with patches of bilberry and bare soil, up to where only rock is left.
  // Below the lifts a strip of old snow stays for the skiers.
  float turf=smoothstep(.60,.80,slope+.05*fine.g)*(1.-.75*smoothstep(15.,31.,alpinePoint.y+9.*strata.r+6.*marbling.g));
  vec3 grass=mix(vec3(.105,.132,.032),vec3(.235,.225,.075),clamp(.5+1.5*marbling.r+1.1*strata.g,0.,1.));
  grass=mix(grass,vec3(.135,.085,.04),smoothstep(.12,.34,strata.r+.7*fine.r+.3*marbling.g));
  grass*=(.80+.75*(fine.r+.5)*mix(.75,1.,resolved))*(1.+.8*fine.g*resolved);
  float old=smoothstep(6.6,4.6,abs(centre)+5.*strata.g+2.*fine.r)*smoothstep(13.,17.,z)*(1.-smoothstep(53.,57.,z));
  float bare=sea.w*(1.-old);
  snow=mix(snow,mix(granite*1.15,grass,turf),bare);
}
#endif
diffuseColor.rgb*=mix(granite,snow,cap);
