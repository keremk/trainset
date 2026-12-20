// Use ground coordinates on the flats and side projections on steep cuts.
// The same material runs across the hillside and the protruding stone.
vec3 slopeN = abs( inverseTransformDirection(normalize(vNormal),viewMatrix) );
vec3 blend = slopeN*slopeN;
blend *= blend;
blend /= dot(blend,vec3(1.));
vec3 p = vGround*.185;
p.y += .109*p.x - .061*p.z;
vec3 fibre = texture2D(map,p.xz).rgb;
vec3 pattern = fibre * blend.y
  + texture2D(map,p.zy*vec2(.81,1.34)).rgb*blend.x
  + texture2D(map,p.xy*vec2(.89,1.34)).rgb*blend.z;
vec2 chips = texture2D(map,p.xz*3.47).rg*blend.y
  + texture2D(map,p.zy*3.16).rg*blend.x
  + texture2D(map,p.xy*3.16).rg*blend.z;
float field = pattern.r*.71+chips.r*.29;
float rock = smoothstep(.19,.83,vCover.x + (field-.5)*1.57 + .38*(chips.y-.5));
vec3 earth = vColor.rgb * (.23+1.59*pattern.b) * (.74+.53*field) * (.55+.84*chips.y);
vec3 stone = mix(vec3(.108,.083,.061),vec3(.368,.327,.294),smoothstep(.17,.8,field));
// Thin tilted bedding planes break up the larger faces. Fade seams
// before they would beat against the pixel grid in the overview.
float seam = (p.y*7.31 + .35*field + .19*chips.x);
float fracture = 1.-smoothstep(.025,.27,abs(fract(seam)-.5));
float small = 1.-smoothstep(.056,.41,fwidth(seam));
stone *= (.321+1.57*pattern.g)*(.52+1.08*chips.y)*(1.-.55*fracture*small);
float lichen = smoothstep(.55,.73,field+.38*(chips.y-.5)+.264*slopeN.y-.082*vCover.x);
stone = mix(stone,earth*1.29,lichen);
diffuseColor.rgb *= mix(earth,stone,rock)*vCover.y;
