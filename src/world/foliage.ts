import * as T from 'three';
import {Batch,Surface,PI,TAU,clamp,random,shadow,texture,type V} from '../render/kit.ts';
import {bank,height,path,roomForTree,noise,flatSite,fertility} from './fields.ts';
import {distanceToTrack} from '../railway/line.ts';
import {cottages} from './buildings.ts';

type Rng=()=>number;
const choice=<T>(a:T[],r:Rng)=>a[Math.floor(r()*a.length)];

function needles(){
  return texture(384,384,c=>{
    const rn=random(659);
    const line=(x:number,y:number,u:number,v:number,t:number,w:number)=>{
      c.strokeStyle='rgb('+t+','+t+','+Math.floor(t*.89)+')';
      c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
    };
    c.lineCap='round';
    line(192,383,192,11,101,6);
    for(let i=0;i<50;i++){
      const sign=i%2===0?1:-1,y=369-i*6.92;
      const len=(77+rn()*108)*Math.pow(y/385,.55);
      const bend=(.21+rn()*.66)*len;
      line(192,y,192+sign*len,y-bend,119,4);
      for(let j=0;j<20;j++){
        const f=j/20,xx=192+sign*len*f,yy=y-f*bend;
        const w=Math.min(yy*.64,(7+rn()*52)*(1-f*.52));
        const dx=sign*w*(rn()-.21),dy=-w*(rn()*.65+.55);
        const t=Math.floor(143+rn()*65+f*35);
        line(xx,yy,xx+dx,yy+dy,t,3.8);
        for(let l=0;l<11;l++){
          const a=xx+dx*l/11,b=yy+dy*l/11;
          line(a,b,a+(rn()-.5)*24,b-4-rn()*10,t+Math.floor(rn()*57-25),1.6);
        }
      }
    }
  });
}

function leaves(){
  return texture(384,384,c=>{
    const rn=random(6742);
    for(let i=0;i<107;i++){
      const angle=TAU*rn(),r=149*Math.sqrt(rn());
      const x=192+Math.sin(angle)*r,y=191+Math.cos(angle)*r;
      const bright=179+rn()*67;
      for(let j=0;j<60;j++){
        const a=TAU*rn(),size=rn()*34;
        const t=bright+rn()*61-46;
        c.fillStyle='rgb('+t+','+t+','+(t*.93)+')';
        c.beginPath();c.ellipse(x+size*Math.cos(a),y+size*Math.sin(a),2.6+rn()*5,3+rn()*8,rn()*PI,0,TAU);
        c.fill();
      }
    }
  });
}

function grassTexture(flowers=false){
  return texture(256,128,c=>{
    const rn=random(843);
    for(let i=0;i<314;i++){
      const x=rn()*246+5,h=(.15+rn()*.77)*(1-Math.pow(Math.abs(x-128)/128,3)*.65)*122,y=130-h;
      const dx=(rn()-.5)*h*.86;
      const tone=125+rn()*123;
      c.beginPath();c.moveTo(x-1.6,129);
      c.quadraticCurveTo(x,y+h*.33,x+dx,y);
      c.quadraticCurveTo(x+2,y+h*.37,x+1.6,129);c.fillStyle='rgb('+tone+','+tone+','+tone*.85+')';c.fill();
      if(flowers&&i%7===0){
        c.fillStyle=rn()>.58?'#f8ab28':'#fff7da';
        c.beginPath();c.arc(x+dx,y,2+rn()*2,0,TAU);c.fill();
      }
    }
    const a=c.createLinearGradient(0,0,0,128);
    a.addColorStop(0,'rgba(39,44,12,0)');a.addColorStop(.64,'rgba(39,44,12,.14)');a.addColorStop(1,'rgba(29,35,11,.59)');
    c.globalCompositeOperation='source-atop';c.fillStyle=a;c.fillRect(0,0,256,128);
  });
}

function leafSurface(tex:T.Texture,test=.38){
  tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.anisotropy=2;
  const mat=new T.MeshLambertMaterial({map:tex,alphaTest:test,vertexColors:true,side:T.DoubleSide});
  // Both sides use the outward canopy normal, so reverse-facing leaves don't turn black.
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;');
  };
  return mat;
}

const v0=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3();
function card(b:Surface, center:V, right:V, up:V, normal:V, brightness:number, root:number){
  const k=b.points.length/3;
  v0.set(...center);v1.set(...right);v2.set(...up);
  for(let i=0;i<4;i++){
    const r=(i%2)-.5,u=Math.floor(i/2)-.5;
    b.points.push(v0.x+v1.x*r+v2.x*u,v0.y+v1.y*r+v2.y*u,v0.z+v1.z*r+v2.z*u);
    b.normals.push(...normal);
    b.uv.push(r+.5,u+.5);
    const g=i<2?brightness*root:brightness;
    b.tints.push(g,g,g);
  }
  b.indexes.push(k,k+1,k+3,k,k+3,k+2);
}

// Each tree mesh is expressed in multiples of its total height. Twigs are textured in 3D layers.
function conifer(seed:number){
  const b=new Surface(),rn=random(seed);
  const girth=.17+rn()*.058;
  for(let i=0;i<15;i++){
    const f=i/15, y=.183+.73*f;
    const count=Math.floor(10-4*f),off=rn()*TAU;
    for(let j=0;j<count;j++){
      const a=off+TAU*(j+rn()*.4)/count,dx=Math.sin(a),dz=Math.cos(a);
      const l=girth*(.786+rn()*.328)*(1.08-f)*(.91+.15*Math.sin(5*f));
      const fall=l*(.38+rn()*.59-f*.77);
      const w=l*(.74+rn()*.55);
      const center:V=[dx*l*.471,y+rn()*.052-fall*.44,dz*l*.471];
      const norm:V=[dx*.72,.68,dz*.72];
      const light=(.714+rn()*.59)*(.67+.56*f);
      card(b,center,[w*dz,.029*(rn()-.5),-w*dx],[l*dx,-fall,l*dz],norm,light,.34);
      card(b,center,[dz*w*.54,w*.55,-dx*w*.54],[l*dx,-fall,l*dz],norm,light*.82,.24);
    }
  }
  for(let i=0;i<6;i++)card(b,[0,.929,0],[.068*Math.cos(i),0,.068*Math.sin(i)],[0,.139,0],[0,1,0],1.19,.47);
  return b.data();
}

function broadleaf(seed:number){
  const b=new Surface(),rn=random(seed);
  for(let i=0;i<40;i++){
    const a=i*2.39996,u=i/40;
    const r=Math.sqrt(1-(2*u-1)**2)*(.204+.094*rn());
    for(let j=0;j<3;j++){
      const angle=a+j*PI/3,dx=Math.sin(angle),dz=Math.cos(angle);
      const w=.16+rn()*.193;
      const norm:V=[Math.sin(a),u+.2,Math.cos(a)];
      card(b,[r*Math.sin(a),.341+.552*u,r*Math.cos(a)],[w*dz,0,-w*dx],[w*.581*dx,w*(.74+rn()*.38),w*.581*dz],norm,(.68+rn()*.94)*(.47+u*.72),.412);
    }
  }
  return b.data();
}

type Instance=[number,number,number,number,number,number,number,T.Color];
function scatter(scene:T.Scene,g:T.BufferGeometry,mat:T.Material,items:Instance[],name:string,cast=false){
  if(!items.length)return;
  const o=new T.InstancedMesh(g,mat,items.length);
  o.name=name;
  const obj=new T.Object3D();
  items.forEach(([x,y,z,sx,sy,sz,a,c],i)=>{
    obj.position.set(x,y,z);obj.rotation.y=a;obj.scale.set(sx,sy,sz);
    obj.updateMatrix();o.setMatrixAt(i,obj.matrix);o.setColorAt(i,c);
  });
  o.castShadow=cast;o.receiveShadow=true;scene.add(o);
}

function woodland(scene:T.Scene){
  const fir=leafSurface(needles(),.34),oak=leafSurface(leaves(),.36);
  const rn=random(36979),b=new Batch();
  const buckets:Instance[][]=[[],[],[],[],[]];
  const positions:V[]=[];
  const place=(x:number,z:number,h:number,type:number)=>{
    const y=height(x,z);
    positions.push([x,h,z]);
    const con=type<3, width=h*(1.04+rn()*.343);
    const col=new T.Color(choice(con?[0x3c5a27,0x354b24,0x2d4d27,0x48642d,0x3c5930,0x334225]:
      [0xc47125,0xdb8b1d,0xba4b20,0xab641b,0x92932c,0x789037,0xdfa33c],rn)).multiplyScalar(.78+rn()*.54);
    buckets[type].push([x,y-.23,z,width,h,width,rn()*TAU,col]);
    b.cyl(0x513627,[x,y+h*.34-.32,z],h*.017,h*.89,'y',matteTrunk,7,h*.005);
    if(!con)for(let i=0;i<8;i++){
      const a=TAU*i/8;
      b.rod(0x573a21,[x,y+h*(.22+i*.035),z],[x+h*.24*Math.sin(a),y+h*(.46+i*.045),z+h*.24*Math.cos(a)],h*.007,matteTrunk,5);
    }
    b.plane(0x000000,[x,y+.065,z],width*.83,width*.83,shadow,[-PI/2,0,0]);
  };
  const matteTrunk=new T.MeshLambertMaterial({vertexColors:true});
  // Keep the outside of the front straight open for close tracking shots.
  for(const [x,z,h,t] of [[-4,17,11,1],[-8,21,9,2],[-12,19,10.7,3],[16.4,16,8.5,4],[22,13,9.3,1],[25,18,8.6,0],[-20,22,10,1],[-22,25,7.3,3],[-38,26,10,1],[-41,23,12,2],[34,23,9.1,3],[36,21,8.9,0]])place(x,z,h,t);
  for(let i=0;i<1800;i++){
    const x=(rn()-.5)*155,z=(rn()-.5)*86;
    if(Math.hypot(Math.max(0,Math.abs(x)-39),z)>33||!roomForTree(x,z)||z>28||distanceToTrack(x,z)<4.8||z<-34||Math.abs(x)>70) continue;
    if(cottages.some(c=>Math.hypot(x-c.x,z-c.z)<7.8))continue;
    const hill=height(x,z);
    if(hill<1.38&&noise(x*.12,z*.12)<.68)continue;
    if(hill<-.4 && bank(x,z)<1.9)continue;
    if(positions.some(([u,h,v])=>Math.hypot(x-u,z-v)<Math.min(4.05,h*.3+.763)))continue;
    const size=5.1+rn()**.88*8.4;
    place(x,z,size,rn()>.17+(hill<1?.29:0)?Math.floor(rn()*3):3+Math.floor(rn()*2));
  }
  buckets.forEach((list,k)=>scatter(scene,k<3?conifer(3587+k):broadleaf(648+k),k<3?fir:oak,list,'Groves',true));
  b.build(scene,'Tree trunks and contact');
  const shrubs:Instance[]=[];
  for(let i=0;i<890;i++){
    const x=rn()*156-78,z=rn()*89-44.5;
    if(!roomForTree(x,z)||distanceToTrack(x,z)<3.2||cottages.some(c=>Math.hypot(x-c.x,z-c.z)<5.4))continue;
    const s=rn()*1.62+.52;
    shrubs.push([x,height(x,z)-s*.35,z,s*1.35,s,s*1.35,rn()*TAU,new T.Color(choice([0x465c1f,0x6a6b27,0x697f2f,0x75771b],rn))]);
  }
  const shrub=new Surface();
  for(let i=0;i<9;i++){
    const a=i*2.4,x=Math.cos(a)*.223,z=Math.sin(a)*.223;
    card(shrub,[x,.42+i*.039,z],[z*2.59,0,-x*2.59],[x*.74,.43,z*.74],[x,.53,z],1.06,.22);
  }
  scatter(scene,shrub.data(),oak,shrubs,'Understory',true);
}

function meadow(scene:T.Scene){
  const blades=new Surface();
  for(let i=0;i<2;i++){
    const a=i*PI/2;
    card(blades,[0,.415,0],[Math.cos(a),0,Math.sin(a)],[.141,.963,.136],[0,1,0],1.22,.55);
  }
  const geom=blades.data(),rn=random(3921),grass:Instance[]=[],flowers:Instance[]=[];
  for(let i=0;i<45000;i++){
    const x=rn()*159-79.5,z=i<15500?33.2+rn()*12.5:rn()*91.4-45.7;
    const d=distanceToTrack(x,z);
    if(d<1.788||flatSite(x,z)||path(x,z)<1.3||bank(x,z)<-.4||z<-24&&z>-31&&x>-14&&x<33)continue;
    if(cottages.some(c=>Math.abs(x-c.x)<c.w*.52&&Math.abs(z-c.z)<c.d*.53))continue;
    const y=height(x,z),g=fertility(x,z);
    const flower=rn()<.146&&g>.46;
    const size=(.11+rn()**2*.57)*(d<2.35?.64:1)*(y>3?.8:1);
    const color=new T.Color(flower?0xd4ce72:0xd9bb55).lerp(new T.Color(flower?0x9cad4c:0x5e7720),clamp(g*1.45-.33));
    color.multiplyScalar(.94+rn()*.79);
    (flower?flowers:grass).push([x,y-.045,z,size*1.55,size,size*1.56,TAU*rn(),color]);
  }
  scatter(scene,geom,leafSurface(grassTexture(),.26),grass,'Tufts');
  scatter(scene,geom,leafSurface(grassTexture(true),.27),flowers,'Meadow flowers');
}

export function foliage(scene:T.Scene){
  woodland(scene);meadow(scene);
}
