import * as T from 'three';
import {Batch,PI,Surface,blackIron,metal,random,matte} from '../render/kit.ts';
import {length,offset,track,railTop,gauge,siding,type Frame} from '../railway/line.ts';
import {pebbles} from './materials.ts';

export function rails(scene:T.Scene){
  const bed=pebbles();
  const metalTop=new T.MeshStandardMaterial({color:0xb8b9b1,roughness:.255,metalness:.78,vertexColors:true});
  const rust=new T.MeshStandardMaterial({color:0x805136,roughness:.68,metalness:.45,vertexColors:true});
  const b=new Batch();
  const rnd=random(941);
  function run(line:(s:number)=>Frame, len:number, branch=false){
    // Sweep each continuous rail section. Widths are transverse offsets from track center.
    function profile(strip:number[][],material:T.Material,start=0){
      const count=Math.ceil((len-start)/.64),n=strip.length;
      const g=new Surface();
      for(let i=0;i<=count;i++){
        const s=start+(len-start)*i/count,p=line(s);
        for(let j=0;j<n;j++){
          const [l,h,v=1]=strip[j],pt=offset(p,l);
          g.points.push(pt.x,h,pt.z);g.tints.push(v,v,v);g.uv.push(s/5,l/5);
          const k=i*n+j;
          if(i&&j)g.indexes.push(k-n-1,k-n,k,k-n-1,k,k-1);
        }
      }
      const mesh=new T.Mesh(g.data(),material);mesh.receiveShadow=true;scene.add(mesh);
    }
    profile([[-1.987,-.088,.68],[-1.398,.275],[-.944,.303,.85],[-.47,.294,.73],[.47,.294,.73],[.944,.303,.85],[1.398,.275],[1.987,-.088,.68]].map(p=>[p[0],p[1]+(branch?.009:0),p[2]]),bed,branch?3.32:0);
    for(const dir of [-1,1]){
      const z=dir*gauge/2, start=branch?(dir>0?1.5:2.6):0;
      const h=railTop+(branch?.003:0);
      profile([[-.097,.42],[-.097,.455],[-.023,.479],[-.023,.55],[-.056,.554],[-.056,h],[.056,h],[.056,.554],[.023,.55],[.023,.479],[.097,.455],[.097,.42]].map(([u,v])=>[z+u,v]),rust,start);
      profile([[-.054,h-.016],[-.04,h+.003],[.04,h+.003],[.054,h-.016]].map(([u,v])=>[z+u,v]),metalTop,start);
    }
    const count=Math.round(len/.654);
    for(let i=0;i<count;i++){
      const d=(i+.5)*len/count, p=line(d),rot:[number,number,number]=[0,-Math.atan2(p.dz,p.dx),0];
      if(branch&&d<6.2)continue;
      const tone=new T.Color(0x5b4533).multiplyScalar(.58+rnd()*.83);
      b.box(tone,[p.x,.337+(branch?.006:0),p.z],[.257,.174,2.618],matte,rot);
      for(const sign of [-1,1]){
        const a=offset(p,sign*gauge/2);
        b.box(0x4d3e31,[a.x,.424,a.z],[.21,.04,.388],blackIron,rot);
        const j=offset(p,sign*(gauge/2+.152));
        b.box(0x5b5147,[j.x,.468,j.z],[.066,.064,.071],metal,rot);
      }
    }
  }
  run(track,length);
  run(siding,46,true);
  for(const s of [-1,1]){
    b.rod(0x242622,[30.5,.57,-27.2+s*.73],[31.8,1.42,-27.2+s*.73],.103,blackIron);
    b.box(0x242622,[31.8,.93,-27.2+s*.73],[.17,1.12,.148]);
  }
  b.box(0xb22f1c,[31.67,1.361,-27.2],[.273,.391,2.814]);
  b.build(scene,'Sleepers and ironwork',false);
}

