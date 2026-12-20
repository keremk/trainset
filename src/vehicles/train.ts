import * as T from 'three';
import {consist, stock, railTop, type Frame} from '../railway/line.ts';
import {Batch, PI, shadow, texture, random} from '../render/kit.ts';
import {locomotive} from './locomotive.ts';
import {wagon} from './wagons.ts';

export class Train {
  cars:T.Group[]=[];
  spin:((s:number)=>void)[]=[];
  frames:Frame[]=[];
  steam:Exhaust;
  constructor(scene:T.Scene){
    stock.forEach((car,i)=>{
      const root=new T.Group();
      root.name=car.id;scene.add(root);this.cars.push(root);
      this.spin.push(i===0?locomotive(root):wagon(root,car,i));
      const b=new Batch();
      b.plane(0x000000,[0,-.045,0],car.length*1.35,4.7,shadow,[-PI/2,0,0]);
      b.build(root,'Contact',false,false);
    });
    this.steam=new Exhaust(scene);
  }
  update(s:number,time:number,dt:number){
    this.frames=consist(s);
    this.frames.forEach(({x,z,dx,dz},i)=>{
      const root=this.cars[i];
      root.position.set(x,railTop,z);
      root.rotation.y=-Math.atan2(dz,dx);
      this.spin[i](s);
    });
    this.steam.update(this.frames[0],time,dt);
  }
}

// A fixed-size ring of soft, irregular steam puffs. Positions are in world space so they linger.
class Exhaust {
  puffs:{sprite:T.Sprite;age:number;seed:number}[]=[];
  timer=0;
  next=0;
  constructor(scene:T.Scene){
    const rng=random(992);
    const alpha=texture(128,128,c=>{
      for(let j=0;j<90;j++){
        const a=rng()*2*PI, r=rng()*37,x=64+Math.sin(a)*r,y=64+Math.cos(a)*r;
        const g=c.createRadialGradient(x,y,0,x,y,8+rng()*18);
        g.addColorStop(0,'rgba(255,255,255,.23)');g.addColorStop(1,'rgba(255,255,255,0)');
        c.fillStyle=g;c.fillRect(0,0,128,128);
      }
    });
    for(let i=0;i<34;i++){
      const sprite=new T.Sprite(new T.SpriteMaterial({map:alpha,color:0xfff9f2,transparent:true,opacity:0,depthWrite:false,rotation:rng()*6.28}));
      sprite.visible=false;
      scene.add(sprite);this.puffs.push({sprite,age:10,seed:rng()});
    }
  }
  reset(){for(const p of this.puffs)p.sprite.visible=false;this.timer=0;}
  update(engine:Frame,time:number,dt:number){
    if(dt<=0)return;
    this.timer-=dt;
    if(this.timer<=0){
      const p=this.puffs[this.next++%this.puffs.length];
      this.timer=.068;
      p.age=0;p.sprite.visible=true;
      p.sprite.position.set(engine.x+3.18*engine.dx,railTop+4.46,engine.z+3.18*engine.dz);
    }
    for(const puff of this.puffs){
      const {sprite,seed}=puff;
      if(!sprite.visible)continue;
      puff.age+=dt;
      const t=puff.age/2.13;
      if(t>=1){sprite.visible=false;continue}
      const h=dt*(1.9+seed*1.34+2.6*(1-t)**5);
      sprite.position.y+=h;
      sprite.position.x+=dt*(.74+1.01*Math.sin(time*1.9+seed));
      sprite.position.z+=dt*(.82*Math.cos(4*time+seed*12)-.59);
      sprite.material.rotation+=dt*(seed-.5);
      sprite.material.opacity=(.54+seed*.42)*(1-t)**2;
      sprite.scale.setScalar(1.46+Math.sqrt(t)*(4+seed*3.1));
    }
  }
}
