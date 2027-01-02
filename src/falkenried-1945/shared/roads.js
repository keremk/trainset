// The road's UVs measure four metres across and along the centre line.
// The courses and the wheel ruts follow a bend without adding any stones
// or extra strips of road to the geometry.
export function streets(kit, roads) {
  const common = 'varying vec2 road;',
    vertex = 'road=uv*4.;';
  const sets = kit.material({
    roughness: 0.9,
    dress: {
      common, vertex,
      color: `
        vec2 p=road+vec2(.036,.024)*(kNoise(road*1.6)-.5);
        vec2 q=p*vec2(3.9,5.9);
        q.x+=.48*mod(floor(q.y),2.);
        vec2 k=abs(fract(q)-.5);
        float edge=smoothstep(.35,.52,max(k.x,k.y)+.4*max(k.x+k.y-.8,0.));
        float grit=kNoise(p*16.)-.5, dust=kNoise(p*.36);
        float stone=(.78+.49*kHash(floor(q)))*(1.-.445*edge)+.24*grit;
        float rut=abs(mod(p.x+1.6,3.2)-1.6);
        float worn=1.-smoothstep(.15,.43,abs(rut-.83));
        float mud=smoothstep(.51,.89,dust-.13*worn+.06*grit);
        diffuseColor.rgb*=mix(.92,stone,kSeen(.22))*(.87+.28*dust+.09*worn);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.076,.044),.57*mud);`,
      normal: `
        vec2 q=(road+vec2(.036,.024)*(kNoise(road*1.6)-.5))*vec2(3.9,5.9);
        q.x+=.48*mod(floor(q.y),2.);
        vec2 k=abs(fract(q)-.5);
        float edge=smoothstep(.29,.52,max(k.x,k.y)+.4*max(k.x+k.y-.8,0.));
        normal=kBump(normal,(.004*kHash(floor(q))-.008*edge)*kSeen(.145),1.);`,
    },
  });
  const dirt = kit.material({
    roughness: 0.98,
    dress: {
      common, vertex,
      color: `
        float x=abs(road.x+.12*kNoise(road*.47));
        float rut=1.-smoothstep(.09,.37,min(abs(x-.61),abs(x-2.15)));
        float ridges=sin(road.y*31.+abs(x-.61)*19.);
        float mud=kNoise(road*vec2(2.,.65));
        diffuseColor.rgb*=(.74+.58*mud)*(1.-rut*(.25+.08*ridges*kSeen(.13)))
          +.37*(kNoise(road*12.)-.5)*kSeen(.1);`,
      normal: 'normal=kBump(normal,kNoise(road*vec2(9.,3.))*.014*kSeen(.1),1.);',
    },
  });
  for (const path of [roads.east, roads.west, roads.station, roads.north])
    kit.road(path, { color: 0x645f56, edge: 0x4c4338, skin: sets });
  for (const path of [roads.south, roads.southWest])
    kit.road(path, { color: 0x534636, edge: 0x3d3428, skin: dirt });
}
