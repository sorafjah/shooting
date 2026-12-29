// 遊びの中身（動き・当たり・敵の出方・ボス）
import * as T from './three.js?v=2026-12-29a';
import {CFG} from './cfg.js?v=2026-12-29a';
import {TAU,clamp,lerp,ease,rng,glowMat,bend,TEX,BEND} from './kit.js?v=2026-12-29a';
import {makeShip,makeFoe,makeBoss,MAT,GEO} from './models.js?v=2026-12-29a';
import {audio} from './audio.js?v=2026-12-29a';
const PTS={rock:50,dart:100,eye:200,mine:150,tank:800,part:1500,boss:6000},RAD={rock:2.8,dart:2.8,eye:2.7,mine:2.2,tank:3.9},BS=1.85;
export class Game{
  constructor(scene,world,fx,beam,ui){Object.assign(this,{scene,world,fx,beam,ui});
    this.ship=makeShip();scene.add(this.ship);this.foes=[];this.shots=[];this.eb=[];this.gems=[];this.gates=[];this.lanes=[];this.q=[];this.pool={};
    const q=(map,c,o=1)=>{const m=new T.Mesh(GEO.quad,bend(new T.MeshBasicMaterial({map,color:c,transparent:true,opacity:o,depthTest:false,depthWrite:false,fog:false})));m.renderOrder=8;m.visible=false;scene.add(m);return m};
    this.lockM=q(TEX.lock,0x7dfff0);this.lockM2=q(TEX.lock,0x5fb8ff,.7);this.aimM=q(TEX.aim,0x8fe9ff,.75);
    this.laneM=[0,1,2].map(()=>{const g=new T.CylinderGeometry(1,1,1,20,1,true);g.rotateX(Math.PI/2);const G=new T.Group(),a=new T.Mesh(g,glowMat({color:0xff2f7a,side:T.DoubleSide,opacity:.3})),b=new T.Mesh(g,glowMat({color:0xffffff,opacity:.6})),r=new T.Mesh(GEO.quad,bend(new T.MeshBasicMaterial({map:TEX.ring,color:0xff4f9a,transparent:true,depthWrite:false,fog:false})));a.frustumCulled=b.frustumCulled=false;G.add(a,b,r);G.visible=false;scene.add(G);return{G,a,b,r}});
    this.reset(1);this.mode='title';this.world.set(0)}
  reset(level){this.clear();this.level=level;this.stage=0;this.score=0;this.combo=0;this.comboT=0;this.best=0;this.kills=0;this.shield=CFG.ship.shield;this.gauge=CFG.beam.start;this.beamT=0;this.power=1;this.inv=0;this.help=0;this.cont=0;this.lost=0;
    this.x=this.y=0;this.tx=this.ty=0;this.vx=this.vy=0;this.fire=0;this.roll=0;this.speed=CFG.world.cruise;this.t=0;this.gemN=0;this.lock=null;this.r=rng(level*97+5)}
  clear(){for(const f of this.foes)this.free(f);this.foes.length=0;if(this.boss)this.scene.remove(this.boss.mesh);this.boss=null;for(const g of this.gems)this.scene.remove(g.m);for(const g of this.gates)this.scene.remove(g.m);this.gems.length=this.gates.length=this.shots.length=this.eb.length=this.lanes.length=this.q.length=0;this.fx.clear();this.lock=null}
  begin(level=1,stage=0){this.reset(level);this.mode='play';this.startStage(stage)}
  startStage(i){this.stage=i;this.phase='intro';this.pt=0;this.lost0=this.lost;this.wave=0;this.wt=0;this.world.set(i);this.ui.stage(i,this.level);audio.music(i,false)}

  // ---- 敵を出す ----
  spawn(k,o){const p=this.pool[k]??=[];const v=k==='rock'?Math.random()*3|0:0;let m=k==='rock'?null:p.pop();if(!m){m=makeFoe(k,v)}this.scene.add(m);
    const f={k,x:0,y:0,z:-170,t:0,r:RAD[k],hp:CFG.hp[k]*(k==='tank'?1+.2*(this.level-1):1),m,fl:0,ft:1.2+this.r()*1.4,ph:this.r()*TAU,...o};f.max=f.hp;f.x0=f.x;f.y0=f.y;this.foes.push(f);this.place(f);return f}
  free(f){if(f.part)return;this.scene.remove(f.m);this.setHit(f,false);if(f.k!=='rock')(this.pool[f.k]??=[]).push(f.m)}
  setHit(f,h){for(const b of f.m.userData.body||[])b.material=h?MAT.hit:(b.userData.m||MAT.foe)}
  at(d,fn){this.q.push({t:d,fn})}
  waves(){const S=(...a)=>this.spawn(...a),R=()=>this.r()*2-1,at=(d,f)=>this.at(d,f),L=this.level;
    const rocks=(n,w=9)=>{for(let i=0;i<n;i++)at(i*.3,()=>S('rock',{x:R()*w,y:R()*4.6,vz:46+this.r()*14,z:-125}))};
    const vee=(n,cx,cy)=>{for(let i=0;i<n;i++){const k=i-(n-1)/2;at(Math.abs(k)*.18,()=>S('dart',{x:cx+k*2.7,y:cy+Math.abs(k)*.7,ax:2.5,w:1.5,ph:0,vz:46}))}};
    const snake=(n,s,y=0)=>{for(let i=0;i<n;i++)at(i*.26,()=>S('dart',{x:0,y,ax:7.5*s,ay:2.6,w:1.9,ph:0,vz:44}))};
    const eyes=(...p)=>p.forEach(([x,y],i)=>at(i*.25,()=>S('eye',{x,y,hz:-33-(i%2)*6})));
    const mines=(cx,cy,n)=>{for(let i=0;i<n;i++){const a=i/n*TAU,r=i?3.3:0;at(.04*i,()=>S('mine',{x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r*.8,vz:27,z:-150}))}};
    const tank=(x,y)=>S('tank',{x,y,hz:-36});
    const gate=(side,mv)=>this.gate(side,mv);
    const more=L>1;
    return[[
      [5,()=>rocks(5,6)],[6,()=>vee(5,0,1)],[7,()=>{rocks(4);at(.8,()=>eyes([-5,2],[5,2]))}],[6,()=>{mines(-4,0,5);at(1,()=>vee(3,-4,3.4))}],[6,()=>snake(8,1)],
      [8,()=>eyes([-7,1],[0,3.4],[7,1])],[10,()=>{tank(0,1.5);rocks(5)}],[7,()=>{mines(4,1,6);at(.8,()=>snake(6,-1))}],[7,()=>{rocks(12,10);if(more)eyes([0,3])}]],
    [ [5,()=>{vee(5,-3,1);at(1.3,()=>vee(5,3,1))}],[5,()=>gate('L')],[4,()=>gate('R')],[7,()=>{eyes([-6,-1],[6,-1],[0,3.6]);if(more)eyes([0,-2])}],[5,()=>{gate('U');at(1.7,()=>gate('D'))}],
      [6,()=>{snake(9,1,1)}],[7,()=>{mines(0,1,7);at(1.4,()=>eyes([-8,3],[8,3]))}],[10,()=>{tank(-5,1.5);at(.5,()=>tank(5,1.5))}],[7,()=>{gate('R');at(1.6,()=>gate('L'));at(3.2,()=>gate('R'))}]],
    [ [5,()=>{snake(7,1);at(.13,()=>snake(7,-1))}],[7,()=>{eyes([-7,2],[7,2],[-3.5,-2],[3.5,-2])}],[5,()=>{gate('L',1);at(2,()=>gate('R',1))}],[7,()=>{mines(-5,1,6);at(.7,()=>mines(5,1,6))}],
      [9,()=>{tank(0,2);at(.4,()=>eyes([-7,-1],[7,-1]))}],[6,()=>{vee(7,0,0);at(1.2,()=>vee(7,0,2.5))}],[6,()=>{gate('U');at(1.6,()=>gate('R'));at(3.2,()=>gate('D'))}],[10,()=>{tank(-5,0);tank(5,0);at(2,()=>snake(8,1))}]]][this.stage]}
  // しましまの かべ。あいている方へ よける
  gate(side,mv){const w=44,h=30,b={L:[-22,0,w,h],R:[22,0,w,h],U:[0,16,60,h],D:[0,-15.4,60,h]}[side],G=new T.Group();
    const g=new T.BoxGeometry(b[2],b[3],1.6);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*b[2]/7,uv.getY(i)*b[3]/7);
    this.gateM??=bend(new T.MeshLambertMaterial({map:TEX.stripe,emissive:0x5a4010,fog:false}));const m=new T.Mesh(g,this.gateM);m.position.set(b[0],b[1],0);G.add(m);
    const e=new T.Mesh(side==='L'||side==='R'?new T.BoxGeometry(.5,h,2):new T.BoxGeometry(60,.5,2),bend(new T.MeshBasicMaterial({color:0xffe9a0,fog:false})));e.position.set(side==='L'||side==='R'?0:0,side==='U'?1:side==='D'?-.4:0,0);G.add(e);
    const arr=[];for(let i=0;i<3;i++){const a=new T.Mesh(GEO.quad,glowMat({map:TEX.arrow,color:0x4dffb0,depthTest:false}));a.renderOrder=5;a.scale.setScalar(4.6);const d={L:[1,0],R:[-1,0],U:[0,-1],D:[0,1]}[side];a.position.set(d[0]*(3.2+i*2.7),d[1]*(1.6+i*1.5)+(d[1]?0:0),1);a.rotation.z=Math.atan2(d[1],d[0]);G.add(a);arr.push(a)}
    G.position.z=-250;this.scene.add(G);this.gates.push({side,m:G,z:-250,mv:mv||0,t:0,arr,dx:0});audio.play('warn')}

  // ---- 敵の弾 ----
  shootAt(x,y,z,ox=0,oy=0,k=1){if(this.eb.length>80)return;const v=CFG.ebullet.speed*k*(1+.1*(this.level-1)+.05*this.stage)*(this.help?.85:1),t=(-z)/v,tx=clamp(this.x+ox,-14,14),ty=clamp(this.y+oy,-9,9);this.eb.push({x,y,z,vx:(tx-x)/t,vy:(ty-y)/t,vz:v,s:0});}
  lane(x,y,r=2,warn=1.25){if(this.lanes.length<3){this.lanes.push({x,y,r,t:0,warn,on:.65});audio.play('warn')}}
  hurt(){if(this.inv>0||this.beamT>0||this.phase==='bossdie'||this.phase==='warp'||this.mode!=='play'||this.demo)return;
    this.shield--;this.lost++;this.combo=0;this.inv=CFG.ship.inv;this.fx.ring(this.x,this.y,0,8,0x66d8ff,.4);this.fx.spark(this.x,this.y,-1,14,10,0x7fe0ff,.5,.4);audio.play('hurt');this.ui.hurt();
    if(this.shield<=0){this.mode='continue';this.fx.boom(this.x,this.y,0,1,[0xf2f6ff,0x2f6bff]);this.ui.askContinue()}}
  goOn(){this.shield=CFG.ship.shield;this.gauge=1;this.help++;this.cont++;this.inv=3;this.eb.length=this.lanes.length=0;this.mode='play'}
  fireBeam(){if(this.mode!=='play'||this.gauge<1||this.beamT>0||this.phase==='warp'||this.phase==='bossdie')return false;this.gauge=0;this.beamT=CFG.beam.time;this.bt=0;audio.play('beam');audio.duck(1);return true}

  damage(f,d,hx,hy,hz){if(f.dead)return;f.hp-=d;f.fl=.07;if(f.hp<=0)this.kill(f);else if(hx!==undefined){this.fx.spark(hx,hy,hz,2,7,0x9ff3ff,.55,.22,6);audio.play('hit')}}
  kill(f){f.dead=true;this.kills++;this.combo++;this.comboT=CFG.combo.keep;this.best=Math.max(this.best,this.combo);
    const p=Math.round(PTS[f.part?(f.core?'boss':'part'):f.k]*(1+Math.min(this.combo,50)*.04)/10)*10;this.score+=p;this.ui.points(f,p,this.combo);
    const k={rock:.85,dart:.8,eye:1.05,mine:1.5,tank:2}[f.k]||2;
    if(f.k==='rock')this.fx.boom(f.x,f.y,f.z,k,[0xb89ac0,0x8a7098,0xd0b07c]);else this.fx.boom(f.x,f.y,f.z,k);audio.play('boom',k);
    const n={rock:1,dart:1,eye:2,mine:1,tank:5}[f.k]||4;for(let i=0;i<n;i++)this.gem(f.x,f.y,f.z);
    if(f.k==='tank'&&this.power<4)this.cap(f.x,f.y,f.z);
    if(f.k==='mine')this.at(.12,()=>{for(const g of this.foes)if(!g.dead&&!g.part&&Math.hypot(g.x-f.x,g.y-f.y,(g.z-f.z)*.6)<7.5)this.damage(g,12)});
    if(f.part&&f.core){this.phase='bossdie';this.pt=0;this.eb.forEach(b=>this.fx.puff(b.x,b.y,b.z,2.5,0x9fffd0,.3));this.eb.length=this.lanes.length=0;for(const g of this.foes)if(!g.part&&!g.dead)this.kill(g)}
    else if(f.part){f.m.visible=false;f.p.gone=true}}
  gem(x,y,z){const m=this.gemPool?.pop()||(()=>{const G=new T.Group(),h=new T.Mesh(GEO.quad,MAT.haloGem);h.scale.setScalar(2.4);G.add(new T.Mesh(GEO.gem,MAT.lit),h);return G})();this.scene.add(m);const a=Math.random()*TAU,v=5+Math.random()*6;this.gems.push({x,y,z,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,m})}
  cap(x,y,z){const m=new T.Group(),h=new T.Mesh(GEO.quad,MAT.haloGem);h.scale.setScalar(6);m.add(new T.Mesh(GEO.cap,MAT.lit),new T.Mesh(GEO.capUp,MAT.lit),h);this.scene.add(m);this.gems.push({x,y,z,vx:0,vy:0,t:0,m,cap:1})}

  // ---- 1コマ進める ----
  step(dt){
    if(this.mode==='continue'||this.mode==='result'||this.mode==='pause'){this.fx.update(this.mode==='pause'?0:dt,this.h);return}
    this.t+=dt;const C=CFG;
    // 機体
    const lx=C.ship.limX,ly=C.ship.limY;this.tx=clamp(this.tx,-lx,lx);this.ty=clamp(this.ty,-ly,ly);
    const k=1-Math.exp(-C.ship.follow*dt),ox=this.x,oy=this.y;this.x=lerp(this.x,this.tx,k);this.y=lerp(this.y,this.ty,k);
    const s=1-Math.exp(-9*dt);this.vx=lerp(this.vx,(this.x-ox)/dt,s);this.vy=lerp(this.vy,(this.y-oy)/dt,s);this.inv=Math.max(0,this.inv-dt);
    if(this.roll>0)this.roll=Math.max(0,this.roll-dt*1.3);
    this.comboT-=dt;if(this.comboT<0)this.combo=0;
    for(let i=0;i<this.q.length;i++){const o=this.q[i];if((o.t-=dt)<=0){this.q.splice(i--,1);o.fn()}}
    if(this.mode==='play')this.flow(dt);
    const sp=this.phase==='warp'?C.world.warp:this.boss?C.world.boss:C.world.cruise;this.speed=lerp(this.speed,sp,1-Math.exp(-2.2*dt));
    this.moveFoes(dt);this.moveBoss(dt);this.aim();this.shooting(dt);this.bullets(dt);this.pick(dt);this.fx.update(dt,this.h);
    if(this.mode==='title'){this.tx=Math.sin(this.t*.7)*5;this.ty=Math.sin(this.t*1.1)*1.6+.6}
  }
  flow(dt){this.pt+=dt;const P=this.phase;
    if(P==='intro'){if(this.pt>.7){this.phase='waves';this.list=this.waves();this.wt=99}}
    else if(P==='waves'){this.wt+=dt;const busy=this.foes.length||this.q.length||this.gates.some(g=>g.z<-30);
      if(this.wt>=this.hold||this.wt>=99||(!busy&&this.wt>.7)){const w=this.list[this.wave++];if(w){this.wt=0;this.hold=w[0];w[1]()}else if(!busy){this.phase='boss';this.pt=0;this.enterBoss()}else this.wt=Math.min(this.wt,50)}}
    else if(P==='bossdie'){const b=this.boss;if(Math.floor(this.pt*7)!==Math.floor((this.pt-dt)*7)&&this.pt<1.9){this.fx.boom(b.x+(Math.random()-.5)*13,b.y+(Math.random()-.5)*8,b.z+5,1.1);audio.play('boom',1.2)}
      if(this.pt>1.9&&!b.gone){b.gone=true;for(let i=0;i<3;i++)this.fx.ring(b.x,b.y,b.z+3,34+i*18,[0xffffff,0xffb060,0xff5a3a][i],.7+i*.25);this.fx.boom(b.x,b.y,b.z,4.2);this.fx.debris(b.x,b.y,b.z,46,26,[0xff4326,0xffd23c,0x3b2140,0xfff0d8],1.7);audio.play('big');for(let i=0;i<16;i++)this.gem(b.x+(Math.random()-.5)*12,b.y+(Math.random()-.5)*8,b.z);this.scene.remove(b.mesh);this.foes=this.foes.filter(f=>!f.part)}
      if(this.pt>3.7){this.boss=null;this.phase='warp';this.pt=0;this.roll=1;this.shield=Math.min(C_SHIELD,this.shield+2);audio.play('warp');const nd=this.lost===this.lost0;if(nd)this.score+=4000;this.ui.cleared(this.stage,nd)}}
    else if(P==='warp'){if(this.pt>1.7&&!this.faded){this.faded=1;this.ui.fade(1)}
      if(this.pt>2.35){this.faded=0;this.ui.fade(0);this.speed=CFG.world.cruise*1.6;if(this.stage<2)this.startStage(this.stage+1);else{this.world.set(0);this.phase='end';this.pt=0;this.roll=1}}}
    else if(P==='end'){if(this.pt>2.4){this.mode='result';this.ui.result(true)}}}
  moveFoes(dt){
    for(const f of this.foes){if(f.dead)continue;f.t+=dt;f.fl-=dt;if(f.part)continue;const T1=1.5;
      if(f.k==='rock'){f.z+=f.vz*dt;f.m.userData.spin.rotation.set(f.t*1.1+f.ph,f.t*.8,f.ph)}
      else if(f.k==='dart'){f.z+=f.vz*dt;const a=f.t*f.w+f.ph;f.x=f.x0+(f.ax||0)*Math.sin(a);f.y=clamp(f.y0+(f.ay||0)*Math.sin(a*1.5),-5.5,6.5);f.m.userData.spin.rotation.z=-Math.cos(a)*(f.ax||0)*.09}
      else if(f.k==='mine'){f.z+=f.vz*dt;f.m.userData.spin.rotation.set(f.t*.7,f.t*1.2,0);f.m.userData.lit.visible=(f.t*4%1)<.72}
      else{const u=clamp(f.t/T1,0,1),out=Math.max(0,f.t-(f.k==='tank'?16:9.5));f.z=lerp(-190,f.hz,1-(1-u)**3)-out*out*8;f.x=f.x0+Math.sin(f.t*.9+f.ph)*(f.k==='tank'?2:1.4);f.y=f.y0+Math.sin(f.t*1.4+f.ph)*.8+out*out*14;
        const R=f.m.userData.spin.rotation;R.y=clamp((this.x-f.x)*.035,-.5,.5);R.x=clamp((f.y-this.y)*.03,-.3,.3);R.z=Math.sin(f.t*1.3+f.ph)*.12;
        f.ft-=dt*(this.shield<=2?.7:1)*(1+.15*(this.level-1));if(f.ft<.35&&!f.tele&&f.t>T1&&!out){f.tele=1;this.fx.puff(f.x,f.y,f.z+2,5,0xffc36a,.4)}
        if(f.ft<=0&&!out&&f.t>T1){f.tele=0;f.ft=f.k==='tank'?2.3:2.9;if(f.k==='tank')for(const o of[-5,0,5])this.shootAt(f.x,f.y,f.z,o,0);else this.shootAt(f.x,f.y,f.z);audio.play('eshot')}
        if(out>1.6)f.dead=f.left=true}
      if(!f.dead&&f.z>-1.6&&f.z<1.6&&Math.hypot(f.x-this.x,f.y-this.y)<f.r*.6+CFG.ship.radius*.6){this.hurt();this.fx.boom(f.x,f.y,f.z,.7);f.dead=f.left=true}
      if(f.z>9)f.dead=f.left=true}
    this.foes=this.foes.filter(f=>{if(f.dead){if(!f.part)this.free(f);return false}return true});
    for(const f of this.foes){this.place(f);const h=f.fl>0;if(h!==f.h){f.h=h;this.setHit(f,h)}}
    for(const g of this.gates){g.t+=dt;g.z+=62*dt;if(g.mv)g.dx=Math.sin(g.t*1.7)*3*g.mv;g.m.position.set(g.dx,0,g.z);g.arr.forEach((a,i)=>a.material.opacity=.35+.65*Math.max(0,Math.sin(g.t*9-i*.9)));
      if(!g.done&&g.z>-.8){g.done=1;const x=this.x-g.dx,m=.45;if(g.side==='L'?x<m-.0:g.side==='R'?x>-m:g.side==='U'?this.y>1-.3:this.y<-.4+.3)this.hurt();else{this.score+=300;audio.play('whoosh');this.ui.points({x:this.x,y:this.y+1.5,z:0},300,0)}}
      if(g.z>4){this.scene.remove(g.m);g.dead=1}}
    this.gates=this.gates.filter(g=>!g.dead)}
  place(f){f.m.position.set(f.x,f.y,f.z)}

  // ---- ボス ----
  enterBoss(){const mesh=makeBoss(this.stage),b=this.boss={mesh,x:0,y:1.5,z:-260,t:0,at:2.6,n:0,i:this.stage};mesh.scale.setScalar(BS);this.scene.add(mesh);const H=CFG.hp.boss[this.stage]*(1+.22*(this.level-1));b.max=H;
    for(const p of mesh.userData.parts){const f={part:true,p,core:p.core,k:'part',m:p.mesh,r:p.r*BS,hp:H*p.k,max:H*p.k,x:0,y:0,z:-260,t:0,fl:0};b[p.core?'core':'c']??=f;this.foes.push(f)}
    audio.play('boss');audio.music(this.stage,true);this.ui.boss(this.stage)}
  bossHp(){const b=this.boss;if(!b)return 0;let h=0;for(const f of this.foes)if(f.part&&!f.dead)h+=Math.max(0,f.hp);return h/b.max}
  moveBoss(dt){const b=this.boss;if(!b||b.gone)return;b.t+=dt;const die=this.phase==='bossdie',u=clamp(b.t/2.4,0,1),an=b.mesh.userData.an,t=b.t,hot=this.bossHp()<.4;
    if(!die){b.z=lerp(-260,-46,1-(1-u)**3);b.x=Math.sin(t*(hot?.85:.6))*[4,2,3][b.i];b.y=2+Math.sin(t*.95)*1.3}else{b.x+=(Math.random()-.5)*.25;b.y-=dt*.8}
    b.mesh.position.set(b.x,b.y,b.z);b.mesh.rotation.z=die?Math.sin(t*20)*.03:Math.sin(t*.8)*.06;b.mesh.rotation.y=clamp((this.x-b.x)*.02,-.25,.25);
    if(b.i===0)for(const l of an.legs)l.rotation.z=Math.sin(t*5+l.userData.k*1.3)*.22*l.scale.x;
    if(b.i===1)an.body.rotation.z=t*.25;if(b.i===2){an.body.rotation.set(t*.3,t*.4,0);an.rings.forEach((r,i)=>r.rotation.set(1.2-i*2.2,t*(.5+i*.2),t*.8))}
    for(const f of this.foes)if(f.part){const p=f.p,m=f.m;let x=p.x,y=p.y,z=p.z;
      if(p.claw){const s=Math.sin(t*1.6+p.claw);x+=p.claw*s*.8;y+=s*1.4;z+=Math.max(0,Math.sin(t*1.6+p.claw*1.6))*3;m.rotation.z=s*.25;m.scale.y=1}
      if(p.orb!==undefined){const a=p.orb+t*.55;x=Math.cos(a)*p.R;y=Math.sin(a)*p.R}
      if(p.arm!==undefined){const a=p.arm+t*.7;m.rotation.set(.12,0,-a);x=0;y=0;z=0;f.x=b.x-Math.cos(-a)*5.6*BS;f.y=b.y-Math.sin(-a)*5.6*BS;f.z=b.z+2;m.position.set(0,0,0);m.scale.setScalar(1+.05*Math.sin(t*3));continue}
      m.position.set(x,y,z);f.x=b.x+x*BS;f.y=b.y+y*BS;f.z=b.z+z*BS}
    if(die||t<2.6)return;
    b.at-=dt*(this.shield<=2?.75:1)*(1+.12*(this.level-1));
    if(b.at<.4&&!b.tele){b.tele=1;this.fx.puff(b.x,b.y,b.z+6,13,0xffc36a,.45)}
    if(b.at<=0){b.tele=0;const n=b.n++,z=b.z+9,A=(ox,oy,k)=>this.shootAt(b.x,b.y,z,ox,oy,k),ring=(c,r,k)=>{for(let i=0;i<c;i++){const a=i/c*TAU+n;A(Math.cos(a)*r,Math.sin(a)*r*.75,k)}};audio.play('eshot');
      if(b.i===0){if(n%3===2){b.at=2.5;ring(8,6);}else{b.at=hot?1.5:1.9;for(const f of this.foes)if(f.part&&f.p.claw)this.shootAt(f.x,f.y,f.z,0,0);A(0,0)}}
      if(b.i===1){if(n%3===1){b.at=2.7;this.lane(this.x,this.y,2.3)}else if(n%3===2){b.at=2.2;ring(9,6.5)}else{b.at=2;for(const o of[-5,0,5])A(o,0)}}
      if(b.i===2){const m=n%4;if(m===0){b.at=2.2;ring(8,5);A(0,0)}else if(m===1){b.at=2.8;this.lane(this.x,this.y,2.3);this.lane(this.x>0?this.x-7:this.x+7,this.y,2.3)}else if(m===2){b.at=2.4;for(let i=0;i<5;i++)this.at(i*.22,()=>this.boss&&this.phase==='boss'&&this.shootAt(this.boss.x,this.boss.y,this.boss.z+5,0,0))}
        else{b.at=3;for(let i=0;i<(hot?6:4);i++)this.at(i*.22,()=>this.phase==='boss'&&this.spawn('dart',{x:(i%2?1:-1)*7,y:0,ax:4,ay:2,w:2,ph:i,vz:36,z:-60}))}}}}

  // ---- ねらい・うつ ----
  aim(){let b=null,bs=1e9,c=null,cs=1e9;const ax=this.x*1.12,ay=this.y*1.08;
    for(const f of this.foes){if(f.dead||f.z>-7||f.z<(f.part?-175:-72))continue;const d=Math.max(0,Math.hypot(f.x-ax,f.y-ay)-f.r*.5);if(d>CFG.shot.assist)continue;const s=d+Math.abs(f.z)*.035-(f===this.lock?1.2:0)-(f.part?-1:0);if(s<bs){c=b;cs=bs;b=f;bs=s}else if(s<cs){c=f;cs=s}}
    if(b&&b!==this.lock)this.lockT=0;this.lock=b;this.lock2=this.power>=3?c:null;this.lockT=(this.lockT||0)+1/60;
    const m=this.lockM;m.visible=!!b&&this.mode==='play';if(b){const s=(b.r*2.3+Math.abs(b.z)*.018)*(1+Math.max(0,.22-this.lockT)*4);m.position.set(b.x,b.y,b.z+b.r);m.scale.setScalar(s)}
    const n=this.lockM2;n.visible=!!this.lock2&&this.mode==='play';if(n.visible){const f=this.lock2;n.position.set(f.x,f.y,f.z+f.r);n.scale.setScalar(f.r*2+Math.abs(f.z)*.016)}
    this.aimM.visible=!b&&this.mode==='play'&&this.beamT<=0;this.aimM.position.set(ax,ay,-42);this.aimM.scale.setScalar(2.6);
    const gx=b?b.x:ax,gy=b?b.y:ay,z=b?Math.min(-12,b.z):-45;const k=.13;this.bx=lerp(this.bx||0,this.x+(gx-this.x)*45/-z,k);this.by=lerp(this.by||0,this.y+(gy-this.y)*45/-z,k)}
  shooting(dt){
    if(this.beamT>0){this.beamT-=dt;this.bt+=dt;const k=ease(clamp(this.bt/.25,0,1))*ease(clamp(this.beamT/.3,0,1));this.beam.set(true,this.x,this.y,this.bx,this.by,k,this.t);
      const hit=(o,r)=>{const u=-o.z/45,x=this.x+(this.bx-this.x)*u,y=this.y+(this.by-this.y)*u;return Math.hypot(o.x-x,o.y-y)<CFG.beam.radius+r};
      if((this.bd=(this.bd||0)-dt)<=0){this.bd=.08;for(const f of this.foes)if(!f.dead&&f.z<0&&hit(f,f.r))this.damage(f,CFG.beam.dps*.08,f.x+(Math.random()-.5)*2,f.y+(Math.random()-.5)*2,f.z+f.r);this.eb=this.eb.filter(e=>{if(hit(e,1)){this.fx.puff(e.x,e.y,e.z,2.2,0x9fe8ff,.25);this.score+=10;return false}return true})}
      if(this.beamT<=0){this.beam.set(false);audio.duck(0)}}
    else{this.beam.set(false);this.fire-=dt;if((this.mode==='play'&&this.phase!=='warp'&&this.phase!=='end'&&this.phase!=='intro')&&this.fire<=0){this.fire=1/CFG.shot.rate;const L=this.lock,n=this.power+1;
      for(let i=0;i<n;i++){const o=(i-(n-1)/2)*(n>2?1.25:1.9);this.shots.push({x:this.x+o,y:this.y,z:-1.6,tg:(n>3&&(i===0||i===n-1)&&this.lock2)||L,ox:o*.35,ax:this.x*1.12,ay:this.y*1.08})}if(this.shots.length)audio.play('shot')}}
    const v=CFG.shot.speed,F=this.fx;F.shotA.begin();F.shotB.begin();
    this.shots=this.shots.filter(s=>{const g=s.tg&&!s.tg.dead?s.tg:null,gz=g?g.z:-90,gx=g?g.x+s.ox:s.ax+s.ox*2,gy=g?g.y:s.ay;const left=Math.max(.02,(s.z-gz)/(v+(g&&g.vz||0)));const c=Math.min(1,dt/left);if(s.z>gz){s.x+=(gx-s.x)*c;s.y+=(gy-s.y)*c}s.z-=v*dt;
      for(const f of this.foes)if(!f.dead&&s.z<f.z+f.r+.5&&s.z+v*dt>f.z-f.r-1.5&&Math.hypot(f.x-s.x,f.y-s.y)<f.r+.5){this.damage(f,1,s.x,s.y,f.z+f.r);return false}
      if(s.z<-80&&!s.tg?.part)return false;if(s.z<-185)return false;F.shotA.put(s.x,s.y,s.z,.26,.26,2.6);F.shotB.put(s.x,s.y,s.z,.12,.12,1.9);return true});F.shotA.end();F.shotB.end()}
  bullets(dt){const F=this.fx;F.eb.begin();F.mark.begin();
    this.eb=this.eb.filter(b=>{const z0=b.z;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.s=Math.min(1,b.s+dt*5);
      if(z0<.6&&b.z>-.6&&Math.hypot(b.x-this.x,b.y-this.y)<CFG.ebullet.hit+CFG.ship.radius*.55){this.hurt();return false}if(b.z>6)return false;
      const s=(1.75+clamp(-b.z*.018,0,.9))*b.s*(1+.08*Math.sin(this.t*18));F.eb.put(b.x,b.y,b.z,s,s,1);
      const t=-b.z/b.vz;if(t>0&&t<1){const x=b.x+b.vx*t,y=b.y+b.vy*t;if(Math.hypot(x-this.x,y-this.y)<2.6){const q=1.6+t*3.4;F.mark.put(x,y,0,q,q,1)}}return true});F.eb.end();F.mark.end();
    this.lanes=this.lanes.filter(l=>{const a=l.t>=l.warn;l.t+=dt;if(!a&&l.t>=l.warn)audio.play('laser');if(a&&Math.hypot(this.x-l.x,this.y-l.y)<l.r*.9)this.hurt();return l.t<l.warn+l.on});
    this.laneM.forEach((m,i)=>{const l=this.lanes[i];m.G.visible=!!l;if(!l)return;const on=l.t>=l.warn,u=l.t/l.warn;m.G.position.set(l.x,l.y,-28.5);const r=on?l.r:l.r*(.5+.5*Math.min(1,u*2));m.a.scale.set(r,r,56);m.a.material.opacity=on?.42:.13+.1*Math.sin(l.t*16);m.b.visible=on;m.b.scale.set(r*.55,r*.55,56);m.r.position.z=28.5;m.r.scale.setScalar(r*2.3);m.r.material.opacity=on?.2:1})}
  pick(dt){for(const g of this.gems){g.t+=dt;g.m.rotation.y=g.t*3.5;if(g.t<.35){g.x+=g.vx*dt;g.y+=g.vy*dt}else{const w=g.cap?.9:.75,u=clamp((g.t-.35)/w,0,1),k=1-Math.exp(-(3+u*22)*dt);g.x=lerp(g.x,this.x,k);g.y=lerp(g.y,this.y,k);g.z=lerp(g.z,-.4,k);
        if(u>=1||g.z>-2){g.dead=1;this.scene.remove(g.m);if(g.cap){this.power=Math.min(4,this.power+1);audio.play('power');this.ui.power(this.power);this.fx.ring(this.x,this.y,0,7,0x4dffa8,.45)}else{(this.gemPool??=[]).push(g.m);const o=this.gauge;this.gauge=Math.min(1,this.gauge+(this.beamT>0?0:CFG.beam.perGem));this.score+=20;if(g.t-0<9){this.gemN=(this.t-(this.gemT||0)<1.2)?this.gemN+1:0;this.gemT=this.t}audio.play('gem',this.gemN);if(o<1&&this.gauge>=1){audio.play('full');this.ui.full()}}}}
      if(!g.dead)g.m.position.set(g.x,g.y,g.z)}this.gems=this.gems.filter(g=>!g.dead)}

  // ---- 見た目の更新 ----
  pose(dt,cam){const s=this.ship,u=s.userData;s.visible=this.mode!=='continue'&&!(this.mode==='result'&&!this.won);s.scale.setScalar(.72);s.position.set(this.x,this.y+Math.sin(this.t*2.3)*.07,0);const r=this.roll>0?ease(1-this.roll)*TAU:0;s.rotation.set(clamp(this.vy*.022,-.35,.35),clamp(-this.vx*.012,-.3,.3),clamp(-this.vx*.042,-.85,.85)+r);
    const k=(this.phase==='warp'?2.6:1)*(1.5+Math.sin(this.t*47)*.16);u.flame.scale.z=k;u.flame2.scale.set(.5,.5,k*.6);u.flame2.position.y=.01;const b=u.bar;b.visible=this.inv>0;b.material.opacity=.1+.09*Math.sin(this.t*14);
    const cx=this.x*.7,cy=this.y*.6+3.3;cam.position.set(cx,cy,12.5);cam.rotation.set(-.05-this.y*.004,-this.x*.006,clamp(-this.vx*.0022,-.05,.05),'YXZ')}
}
const C_SHIELD=CFG.ship.shield;
