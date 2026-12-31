// The season of the table, laid over every finish on it just before the light. "sea" says how far
// each has come: x autumn, y snow, z rain, w the thaw of a landscape that was built under snow.
float seaLie=0.;
#ifdef SEASON_WATER
  #define LEAFY 0.
#else
  #define LEAFY 1.
#endif
#ifdef SEASON_MELTS
  // Caps and heaps of snow, and what stands only with them
  if(seaNoise(vSea*9.)<sea.w) discard;
#endif
#ifdef SEASON_BLOSSOM
  if(seaNoise(vSea*23.)<sea.y) discard;
#endif
#ifdef SEASON_FLOWERS
  if(seaNoise(vSea*37.)<max(sea.x,sea.y)) discard;
#endif
if(sea.x+sea.y+sea.z>0.){
  mat3 seaTurn=transpose(mat3(viewMatrix));
  vec3 P=cameraPosition-seaTurn*vViewPosition, N=normalize(seaTurn*normal);
  if(abs(P.x)<seaTable.x-.97&&abs(P.z)<seaTable.y-.97){
    vec3 c=diffuseColor.rgb;
    float bare=1.;
    #ifdef STANDARD
      bare=1.-metalnessFactor;
    #endif
    // The pattern belongs to the model, so that it stays in place on a train that moves.
    #if defined(SEASON_LAND)||defined(SEASON_WATER)
      vec3 q=P;
    #else
      vec3 q=vSea;
    #endif
    float fine=seaNoise(q*3.1), wide=seaNoise(q*.43+7.), open=N.y>.05?seaOpen(P,N,fine):1.;
    vec3 above=mat3(viewMatrix)*vec3(0.,1.,0.);
    if(sea.x>0.){
      #ifdef SEASON_BLOSSOM
        c=mix(c,mix(vec3(.42,.035,.015),vec3(.66,.20,.025),wide*.6+fine*.4)*(.5+.7*dot(c,vec3(.33))),sea.x);
      #endif
      #if defined(SEASON_LAND)||defined(SEASON_PLANT)||defined(SEASON_WATER)
        // Turf and reeds turn to straw. Fallen petals turn into leaves.
        float lum=dot(c,vec3(.3,.6,.1)), green=clamp((c.g-max(c.r*.96,c.b))*11.,0.,1.);
        vec3 straw=mix(vec3(.30,.185,.05),vec3(.43,.31,.085),wide);
        straw=mix(straw,vec3(.27,.115,.035),.75*smoothstep(.56,.74,seaNoise(q*.9+21.)));
        c=mix(c,straw*(.35+lum*4.2),green*sea.x*(.38+.5*wide)*LEAFY);
        float petals=clamp((min(c.r,c.b*1.06)-c.g)*9.,0.,1.);
        c=mix(c,mix(vec3(.33,.05,.02),vec3(.50,.20,.03),fine)*(.45+lum),petals*sea.x);
      #endif
      #if defined(SEASON_LAND)
        float many=.46*smoothstep(.36,.72,wide);
      #elif defined(SEASON_TRACK)
        float many=.20*smoothstep(.3,.7,wide);
      #elif defined(SEASON_WATER)
        float many=.10*smoothstep(.45,.75,wide);
      #else
        float many=.05+.13*smoothstep(.35,.75,wide);
      #endif
      many*=sea.x*smoothstep(.5,.82,N.y)*open*smoothstep(.3,.6,bare);
      #if defined(STANDARD)&&!defined(SEASON_LAND)
        // Polished paint sheds them.
        many*=smoothstep(.2,.62,roughnessFactor);
      #endif
      if(many>0.){
        vec2 u=q.xz*4.6;
        float seen=1.-smoothstep(.22,.8,length(fwidth(u)));
        c=mix(c,vec3(.36,.155,.032),many*.34*(1.-seen));
        if(seen>0.) for(int i=0;i<2;i++){
          vec2 v=u+float(i)*vec2(.37,.71), cell=floor(v), s=fract(v)-.5;
          float r=seaHash(vec3(cell,float(i)*17.)), t=seaHash(vec3(cell,5.+float(i)))*6.283, k=seaHash(vec3(cell,9.+float(i)));
          if(r>many*1.5) continue;
          s-=.4*(vec2(k,fract(k*7.3))-.5); s=mat2(cos(t),-sin(t),sin(t),cos(t))*s;
          float leaf=(1.-smoothstep(.8,1.,length(s/vec2(.30,.15+.05*cos(s.x*15.)))))*seen;
          vec3 hue=mix(mix(vec3(.45,.12,.02),vec3(.58,.34,.05),k),vec3(.17,.06,.02),.7*fract(k*13.));
          c=mix(c,hue*(.8+.45*smoothstep(.03,0.,abs(s.y))),leaf);
          #ifdef STANDARD
            roughnessFactor=mix(roughnessFactor,.8,leaf);
          #endif
        }
      }
    }
    if(sea.z>0.){
      #ifndef SEASON_WATER
        float top=smoothstep(.2,.8,N.y), soak=sea.z*mix(.62,open,top), pool=0., porous=1.;
        #ifdef STANDARD
          porous=smoothstep(.2,.62,roughnessFactor)*bare;
        #endif
        #ifndef SEASON_TRACK
          // Water stands where the ground is level.
          #ifdef SEASON_LAND
            float deep=smoothstep(.70,.73,seaNoise(P*.24+3.)*.74+seaNoise(P*1.1)*.20+seaNoise(P*4.3)*.06);
          #else
            float deep=smoothstep(.52,.60,seaNoise(P*.55+3.)*.72+seaNoise(P*2.1)*.28);
          #endif
          pool=deep*smoothstep(.982,.996,N.y)*open*sea.z*porous;
          #ifdef SEASON_LAND
            // Turf drinks it.
            #ifdef USE_COLOR
              pool*=1.-clamp((vColor.g-max(vColor.r,vColor.b))*12.,0.,1.);
            #endif
          #endif
        #endif
        c*=mix(1.,mix(.56,.36,pool),soak*porous);
        normal=normalize(mix(normal,above,pool));
        #ifdef STANDARD
          roughnessFactor=mix(mix(roughnessFactor,max(.22,roughnessFactor*.5),soak*mix(1.,.6,1.-top)),.09,pool);
        #elif NUM_HEMI_LIGHTS>0
          float graze=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),5.);
          totalEmissiveRadiance+=mix(hemisphereLights[0].skyColor,vec3(dot(hemisphereLights[0].skyColor,vec3(.33))),.6)*(pool*(.02+.5*graze)+.08*soak*top*graze);
        #endif
      #endif
    }
    if(sea.y>0.){
      #ifdef SEASON_WATER
        // Floes with snow on them, and dark water between
        float floe=seaNoise(P*.24+4.)*.70+seaNoise(P*.9)*.21+seaNoise(P*3.7)*.09, th=mix(1.,.36,sea.y);
        float ice=smoothstep(th,th+.05,floe), cap=smoothstep(th+.05,th+.2,floe+.2*(fine-.5));
        c=mix(c*mix(1.,.55,sea.y),mix(vec3(.28,.40,.46),vec3(.70,.76,.84),cap),ice);
        normal=normalize(mix(normal,above,ice*.96)); seaLie=ice;
        #ifdef STANDARD
          roughnessFactor=mix(roughnessFactor,mix(.22,.9,cap),ice); metalnessFactor*=1.-ice;
        #endif
      #else
        float lie=smoothstep(.34,.72,N.y+(fine-.5)*.34+(wide-.5)*.12-.7*(1.-sea.y))*open;
        #if defined(SEASON_TRACK)
          // Trains keep the rails free and blow the rest off the sleepers.
          lie*=(.10+.42*smoothstep(.25,.85,fine*.45+wide*.55))*smoothstep(.3,.5,bare);
        #elif defined(SEASON_LAND)
          lie*=mix(.55,1.,smoothstep(.12,.42,wide*.6+fine*.4));
        #else
          lie*=mix(.72,1.,smoothstep(.1,.42,wide*.6+fine*.4));
        #endif
        #ifdef STANDARD
          lie*=smoothstep(.05,.14,roughnessFactor);
        #endif
        vec3 white=mix(vec3(.53,.61,.73),vec3(.78,.82,.88),.45+.55*fine)*(.88+.18*wide);
        #ifndef STANDARD
          // The sun of this table is warm.
          white*=vec3(.90,.97,1.11);
        #endif
        c=mix(c*mix(vec3(1.),vec3(.86,.90,.98),sea.y),white,lie*.94); seaLie=lie;
        normal=normalize(mix(normal,above,lie*.3));
        #ifdef STANDARD
          roughnessFactor=mix(roughnessFactor,.9,lie); metalnessFactor*=1.-lie;
        #endif
      #endif
      totalEmissiveRadiance*=1.-seaLie;
    }
    diffuseColor.rgb=c;
  }
}
