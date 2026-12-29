// 自分の機体・敵ロボット・ボスの形（生き物ではなく機械だけ）
import * as T from './three.js?v=2026-12-29a';
import {TAU,Geo,box,cyl,loft,plate,flat,bend,glowMat,TEX} from './kit.js?v=2026-12-29a';
import {rockGeo} from './world.js?v=2026-12-29a';
export const MAT={},GEO={};
const sph=(r,a=16,b=12)=>new T.SphereGeometry(r,a,b),tor=(R,r,a=8,b=28)=>new T.TorusGeometry(R,r,a,b),con=(r,h,n=10)=>new T.ConeGeometry(r,h,n);
const HP=Math.PI/2;
export function initModels(env){
  MAT.ship=bend(new T.MeshStandardMaterial({vertexColors:true,metalness:.35,roughness:.36,envMap:env,envMapIntensity:1.1,fog:false}));
  MAT.foe=bend(new T.MeshStandardMaterial({vertexColors:true,metalness:.3,roughness:.42,envMap:env,envMapIntensity:1.15,emissive:0x2a0a10,fog:false}));
  MAT.rock=bend(new T.MeshLambertMaterial({vertexColors:true,emissive:0x1c1026,fog:false}));
  MAT.lit=bend(new T.MeshBasicMaterial({vertexColors:true,fog:false}));
  MAT.hit=bend(new T.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.5,envMap:env,envMapIntensity:1.3,emissive:0x8a5a48,fog:false}));
  MAT.halo=glowMat({map:TEX.glow,color:0xff5a2a,opacity:.42});
  MAT.haloRock=glowMat({map:TEX.glow,color:0xffb070,opacity:.2});
  MAT.haloGem=glowMat({map:TEX.glow,color:0x3cff9a,opacity:.6});
  GEO.quad=new T.PlaneGeometry(1,1);
  ship();foes();bosses();
}
// ------- 自分の機体 -------
function ship(){
  const W=0xf2f6ff,B=0x2f6bff,D=0x26345e,R=0xff4a3d;
  const g=new Geo();
  g.add(loft([[-2.7,.05,.05,-.05],[-2.1,.2,.16,-.03],[-1.2,.38,.3,0],[-.2,.5,.42,.05],[.7,.52,.42,.06],[1.35,.36,.3,.05]],12),{color:W});
  g.add(loft([[-2.72,.055,.055,-.05],[-2.25,.17,.14,-.035]],12),{color:R});
  for(const s of[-1,1]){
    g.add(plate([[.3,-.75],[2.5,.75],[2.62,1.25],[1.5,1.2],[.3,1.25]],.13),{s:[s,1,1],color:W});
    g.add(plate([[1.35,.18],[2.5,.93],[2.6,1.2],[1.75,1.1]],.17),{s:[s,1,1],at:[0,.005,0],color:B});
    g.add(plate([[0,-.25],[.95,.55],[1,.95],[0,.8]],.09),{s:[s,1,1],rot:[0,0,s*1.12],at:[s*.62,.42,.45],color:W});
    g.add(plate([[.62,.28],[.95,.55],[1,.95],[.66,.9]],.13),{s:[s,1,1],rot:[0,0,s*1.12],at:[s*.62,.42,.45],color:R});
    g.add(cyl(.33,.4,1.7,14),{rot:[HP,0,0],at:[s*.72,.02,.65],color:D});g.add(cyl(.36,.25,.7,14),{rot:[HP,0,0],at:[s*.72,.02,-.45],color:W});
    g.add(tor(.36,.075,8,18),{at:[s*.72,.02,1.5],color:0x9fb2dd});
    g.add(cyl(.07,.09,1.5,8),{rot:[HP,0,0],at:[s*2.45,.02,.35],color:D});g.add(cyl(.05,.05,.7,8),{rot:[HP,0,0],at:[s*2.45,.02,-.65],color:0xc9d6f5});
    g.add(box(.05,.03,1.3),{at:[s*.36,.36,.3],rot:[0,0,0],color:B});
  }
  g.add(box(.5,.1,.9),{at:[0,.46,.75],color:D});
  GEO.ship=g.build();
  const c=new Geo();c.add(sph(1,18,12),{s:[.26,.24,.72],at:[0,.34,-.55],color:0x0d3a66});GEO.canopy=c.build();
  const l=new Geo();for(const s of[-1,1]){l.add(new T.CircleGeometry(.3,18),{at:[s*.72,.02,1.51],color:0x8fe6ff});l.add(box(.06,.05,.34),{at:[s*2.6,.02,1.02],color:s<0?0xff6a5a:0x6affb0})}
  GEO.shipLit=l.build();
  const f=new Geo();for(const s of[-1,1])f.add(con(.27,1,14),{rot:[HP,0,0],at:[s*.72,.02,.5],color:0xffffff});GEO.flame=f.build();
}
export function makeShip(){
  const G=new T.Group(),b=new T.Mesh(GEO.ship,MAT.ship),c=new T.Mesh(GEO.canopy,bend(new T.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.08,envMap:MAT.ship.envMap,envMapIntensity:2,fog:false})));
  const l=new T.Mesh(GEO.shipLit,MAT.lit),f=new T.Mesh(GEO.flame,glowMat({color:0x5fd0ff,opacity:.85})),f2=new T.Mesh(GEO.flame,glowMat({color:0xffffff,opacity:.5}));
  f.position.z=f2.position.z=1.5;const gl=[-1,1].map(s=>{const q=new T.Mesh(GEO.quad,glowMat({map:TEX.glow,color:0x3aa2ff,opacity:.42}));q.position.set(s*.72,.02,1.7);q.scale.setScalar(1.9);G.add(q);return q});
  G.add(b,c,l,f,f2);
  const bar=new T.Mesh(sph(2.6,24,16),glowMat({color:0x58d8ff,opacity:0}));bar.visible=false;G.add(bar);
  G.userData={flame:f,flame2:f2,glow:gl,bar,body:b};return G}

// ------- 敵 -------
const RED=0xff4326,ORG=0xff8a1e,YEL=0xffd23c,DK=0x3b2140,PUR=0x7a2f8f,CR=0xfff0d8;
function foes(){
  { // とびうお型（つっこんでくる）
    const g=new Geo(),l=new Geo();g.add(loft([[-1.1,.35,.2],[-.3,.62,.38],[.6,.5,.34],[1.25,.12,.1]],8),{color:RED});
    for(const s of[-1,1]){g.add(plate([[.3,-.5],[2,.9],[1.7,1.05],[.3,.55]],.16),{s:[s,1,1],rot:[0,0,s*.38],color:ORG});g.add(plate([[1.3,.35],[2,.9],[1.7,1.05]],.2),{s:[s,1,1],rot:[0,0,s*.38],color:YEL});g.add(plate([[.2,-.2],[1.1,.8],[.3,.6]],.12),{s:[s,1,1],rot:[0,0,-s*.7],color:DK})}
    l.add(box(.62,.13,.12),{at:[0,.1,1.02],color:0xfff3a0});l.add(sph(.17,8,6),{at:[0,0,1.22],color:0xffffff});GEO.dart=[g.build(),l.build()]}
  { // 目玉ロボ（とまって弾をうつ）
    const g=new Geo(),l=new Geo();g.add(sph(1.25,22,16),{color:RED});g.add(tor(1.32,.2,8,26),{rot:[HP,0,0],color:DK});g.add(cyl(.86,1.0,.4,22),{rot:[HP,0,0],at:[0,0,1.02],color:CR});g.add(cyl(.72,.72,.1,22),{rot:[HP,0,0],at:[0,0,1.21],color:0x1d1026});
    for(const s of[-1,1]){g.add(box(.7,.5,1),{at:[s*1.55,0,0],color:ORG});g.add(plate([[0,-.8],[1.3,-.2],[1.5,.5],[0,.7]],.2),{s:[s,1,1],at:[s*1.7,0,0],rot:[0,0,s*.5],color:YEL});g.add(cyl(.05,.05,.8,6),{at:[s*.5,1.45,0],rot:[0,0,-s*.35],color:DK});l.add(sph(.14,8,6),{at:[s*.64,1.85,0],color:0xffe86a})}
    l.add(new T.CircleGeometry(.48,20),{at:[0,0,1.27],color:0xffd84a});l.add(new T.CircleGeometry(.2,14),{at:[.14,.14,1.29],color:0xffffff});GEO.eye=[g.build(),l.build()]}
  { // ばくだん（うつと まわりも まきこむ）
    const g=new Geo(),l=new Geo();g.add(sph(.95,18,14),{color:0x34243f});for(const d of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.6,.6,.55],[-.6,.6,.55],[.6,-.6,.55],[-.6,-.6,.55]]){const v=new T.Vector3(...d).normalize(),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v));g.add(cyl(.12,.24,.5,8),{at:v.clone().multiplyScalar(1.1).toArray(),rot:[e.x,e.y,e.z],color:YEL});l.add(sph(.15,8,6),{at:v.clone().multiplyScalar(1.4).toArray(),color:0xffe14d})}
    l.add(tor(.97,.09,6,26),{color:0xffa51f});l.add(tor(.97,.09,6,26),{rot:[HP,0,0],color:0xffa51f});GEO.mine=[g.build(),l.build()]}
  { // 戦車ロボ（かたい・P をおとす）
    const g=new Geo(),l=new Geo();g.add(loft([[-2,1.1,.7,0,.6],[-1,2,1.2,0,.5],[1,2.1,1.3,0,.5],[1.9,1.5,.9,0,.6]],16),{color:0xe8362a});g.add(box(3.1,.35,2.6),{at:[0,1.25,0],color:DK});g.add(cyl(.8,1.05,.8,10),{at:[0,1.6,0],color:ORG});
    for(const s of[-1,1]){g.add(cyl(.6,.6,3.2,12),{rot:[HP,0,0],at:[s*2.5,-.3,.2],color:DK});g.add(cyl(.66,.66,.5,12),{rot:[HP,0,0],at:[s*2.5,-.3,1.4],color:YEL});l.add(new T.CircleGeometry(.4,16),{at:[s*2.5,-.3,1.82],color:0xffb23a});g.add(plate([[0,-1],[1.7,0],[1.9,1],[0,1]],.3),{s:[s,1,1],at:[s*2.9,.1,-.4],rot:[0,0,s*.4],color:ORG})}
    g.add(cyl(.95,1.05,.4,20),{rot:[HP,0,0],at:[0,0,1.95],color:CR});l.add(new T.CircleGeometry(.68,22),{at:[0,0,2.17],color:0xff6a3a});l.add(new T.CircleGeometry(.3,16),{at:[0,0,2.2],color:0xfff3b0});GEO.tank=[g.build(),l.build()]}
  GEO.rock=[0,1,2].map(k=>{const g=new Geo();g.add(rockGeo(k+20,2),{s:1.75,color:[0xc9a48c,0xb89ac0,0xd0b07c][k]});return[g.build(),null]});
  {const g=new Geo();g.add(flat(new T.OctahedronGeometry(.5,0)),{s:[.75,1.1,.75],color:0x3dff9e});g.add(flat(new T.OctahedronGeometry(.3,0)),{s:[.75,1.1,.75],color:0xe6fff2});GEO.gem=g.build()}
  {const g=new Geo();g.add(tor(1.05,.2,10,28),{color:0x27e08a});g.add(tor(1.05,.09,6,28),{rot:[0,HP,0],color:0xd8ffe9});GEO.cap=g.build();
    const l=new Geo();l.add(box(.26,.95,.16),{at:[0,-.12,0],color:0xffffff});for(const s of[-1,1])l.add(box(.26,.75,.16),{at:[s*.23,.3,0],rot:[0,0,s*.8],color:0xffffff});GEO.capUp=l.build()}
}
export function makeFoe(k,o){ // [本体, 光る所]
  const G=new T.Group(),g=k==='rock'?GEO.rock[o|0]:GEO[k],m=k==='rock'?MAT.rock:MAT.foe,b=new T.Mesh(g[0],m);G.add(b);b.userData.m=m;let l=null;if(g[1]){l=new T.Mesh(g[1],MAT.lit);G.add(l)}
  const h=new T.Mesh(GEO.quad,k==='rock'?MAT.haloRock:MAT.halo);h.scale.setScalar({rock:8,dart:12,eye:11,mine:9,tank:17}[k]||6);h.position.z=-1.5;h.renderOrder=-1;const R=new T.Group();R.add(h,G);G.scale.setScalar({rock:1.6,dart:1.95,mine:1.6,eye:1.6}[k]||1.4);R.userData={body:[b],spin:G,lit:l};return R}

// ------- ボス -------
const BG={};
function bosses(){
  { // 1 カニメカ
    const g=new Geo(),l=new Geo();g.add(sph(1,26,18),{s:[6.2,3.2,4],color:RED});g.add(sph(1,22,12),{s:[5.2,1.9,3.4],at:[0,-1.5,.6],color:CR});g.add(tor(1,.05,8,36),{s:[6.3,4.2,3],rot:[HP,0,0],at:[0,-.3,0],color:DK});
    for(let i=-2;i<=2;i++)g.add(con(.55,1.5,8),{at:[i*1.7,3-Math.abs(i)*.5,-.4],rot:[.2,0,-i*.28],color:YEL});
    for(const s of[-1,1]){g.add(cyl(.28,.36,2,10),{at:[s*1.7,3.1,2],rot:[.35,0,-s*.2],color:DK});g.add(sph(.85,16,12),{at:[s*1.95,4.1,2.4],color:CR});l.add(sph(.46,12,10),{at:[s*1.95,4.15,2.95],color:0xffd23c})}
    g.add(cyl(1.9,2.2,.7,24),{rot:[HP,0,0],at:[0,-.2,3.7],color:DK});BG.crab=[g.build(),l.build()];
    const c=new Geo(),cl=new Geo();c.add(sph(1.5,16,12),{color:ORG});c.add(loft([[-1,.9,.8],[.5,1.7,1.3],[2.4,1.4,1],[4.4,.25,.25]],10),{at:[-1.1,.5,.8],rot:[0,.35,0],color:RED});c.add(loft([[-1,.7,.6],[.5,1.1,.9],[2.2,.8,.7],[3.8,.15,.15]],10),{at:[1.3,-.4,.8],rot:[0,-.4,0],color:YEL});cl.add(sph(.6,12,10),{at:[0,.1,1.7],color:0xffb23a});BG.claw=[c.build(),cl.build()];
    const L=new Geo();L.add(cyl(.35,.42,3.4,8),{at:[1.4,.5,0],rot:[0,0,-1.1],color:DK});L.add(cyl(.12,.36,3.4,8),{at:[3.4,-.9,0],rot:[0,0,.45],color:ORG});BG.leg=L.build()}
  { // 2 門のロボ
    const g=new Geo(),l=new Geo();g.add(tor(6.2,1.1,10,40),{color:0xe5402c});g.add(tor(6.2,.45,8,40),{at:[0,0,1],color:YEL});for(let i=0;i<12;i++){const a=i/12*TAU;g.add(box(1.1,2,2.4),{at:[Math.cos(a)*7.1,Math.sin(a)*7.1,0],rot:[0,0,a-HP],color:i%3?DK:CR});l.add(box(.34,1,.12),{at:[Math.cos(a)*6.2,Math.sin(a)*6.2,1.5],rot:[0,0,a],color:0xffc23a})}
    for(let i=0;i<4;i++)g.add(box(1,5,1.1),{at:[Math.cos(i*HP+.785)*3.9,Math.sin(i*HP+.785)*3.9,-.3],rot:[0,0,i*HP+.785+HP],color:DK});BG.gate=[g.build(),l.build()];
    const t=new Geo(),tl=new Geo();t.add(sph(1.35,16,12),{color:ORG});t.add(cyl(.95,1.1,.9,16),{rot:[HP,0,0],at:[0,0,1.1],color:CR});tl.add(new T.CircleGeometry(.66,18),{at:[0,0,1.6],color:0xffb02e});for(const s of[-1,1])t.add(box(.6,1.6,1.4),{at:[s*1.4,0,0],color:RED});BG.turret=[t.build(),tl.build()]}
  { // 3 ギガコア
    const g=new Geo(),l=new Geo();g.add(flat(new T.IcosahedronGeometry(4.1,1)),{color:0x4a2352});for(let i=0;i<3;i++)l.add(tor(4.15,.1,6,48),{rot:[i*1.05,i*.8,0],color:0xff7a2e});BG.core=[g.build(),l.build()];
    const a=new Geo(),al=new Geo();const F={rot:[HP,0,0]};a.add(plate([[-3.9,-1.5],[-3.9,1.5],[-7.6,2.7],[-8.6,1.2],[-8.6,-1.2],[-7.6,-2.7]],1.5),{...F,color:RED});a.add(plate([[-4.6,-.9],[-4.6,.9],[-7,1.7],[-7,-1.7]],.8),{...F,at:[0,0,.75],color:ORG});a.add(con(.8,2.6,8),{rot:[0,0,HP],at:[-9.4,0,0],color:YEL});for(const s of[-1,1])a.add(con(.4,1.5,8),{rot:[0,0,HP-s*.5],at:[-8.6,s*2.2,0],color:CR});al.add(new T.CircleGeometry(.75,6),{at:[-5.9,0,1.3],color:0xffc93a});al.add(box(.2,3,.1),{at:[-7.35,0,1.22],color:0xffa02e});BG.armor=[a.build(),al.build()];
    const r=new Geo();r.add(tor(9.2,.38,8,60),{color:DK});for(let i=0;i<10;i++){const q=i/10*TAU;r.add(box(1,1.5,1),{at:[Math.cos(q)*9.2,Math.sin(q)*9.2,0],rot:[0,0,q],color:i%2?RED:YEL})}BG.ring=[r.build(),null]}
  { // 赤い目（弱点）
    const g=new Geo(),l=new Geo();g.add(tor(1.7,.3,10,32),{color:CR});g.add(tor(1.42,.16,8,32),{at:[0,0,.16],color:DK});g.add(cyl(1.5,1.5,.3,24),{rot:[HP,0,0],color:0x1d1026});for(let i=0;i<8;i++){const q=i/8*TAU;g.add(box(.5,.3,.5),{at:[Math.cos(q)*1.75,Math.sin(q)*1.75,.12],rot:[0,0,q],color:YEL})}g.add(sph(1.25,24,14),{s:[1,1,.5],at:[0,0,.1],color:0xb3122f});l.add(tor(.86,.1,8,30),{at:[0,0,.6],color:0xff5a4a});l.add(tor(.56,.05,6,26),{at:[0,0,.72],color:0xffb02e});l.add(sph(.36,14,10),{s:[1,1,.5],at:[0,0,.74],color:0xffef9e});l.add(sph(.13,8,6),{at:[.42,.5,.72],color:0xffffff});BG.eye=[g.build(),l.build()]}
}
function pair(g){const G=new T.Group(),b=new T.Mesh(g[0],MAT.foe);G.add(b);if(g[1])G.add(new T.Mesh(g[1],MAT.lit));G.userData.body=[b];return G}
// parts:[{key,mesh,r,hp(割合),off}]
export function makeBoss(i){
  const G=new T.Group(),parts=[],an={};const add=(m,r,k,o)=>{G.add(m);const p={mesh:m,r,k,...o};parts.push(p);return p};
  const halo=new T.Mesh(GEO.quad,glowMat({map:TEX.glow,color:0xff4a2a,opacity:.5}));halo.scale.setScalar(44);halo.position.z=-7;G.add(halo);
  if(i===0){const b=pair(BG.crab);G.add(b);an.body=b;an.legs=[];for(const s of[-1,1])for(let k=0;k<3;k++){const l=new T.Mesh(BG.leg,MAT.foe);l.position.set(s*4.4,-1.4,-1.6+k*1.5);l.scale.x=s;l.userData.k=k;G.add(l);an.legs.push(l)}
    for(const s of[-1,1]){const c=pair(BG.claw);c.scale.set(s*-1,1,1);add(c,2.7,.24,{claw:s,x:s*8.2,y:-.6,z:3.2})}
    const e=pair(BG.eye);e.scale.setScalar(1.15);add(e,2.3,.52,{core:1,x:0,y:-.2,z:4.3})}
  if(i===1){const b=pair(BG.gate);G.add(b);an.body=b;for(let k=0;k<4;k++)add(pair(BG.turret),2,.13,{orb:k*TAU/4,R:6.2,z:1.6});const e=pair(BG.eye);e.scale.setScalar(1.5);add(e,2.8,.48,{core:1,x:0,y:0,z:1.2})}
  if(i===2){const b=pair(BG.core);G.add(b);an.body=b;an.rings=[0,1].map(k=>{const r=pair(BG.ring);r.rotation.x=1.2-k*2.2;G.add(r);return r});for(let k=0;k<5;k++)add(pair(BG.armor),3,.1,{arm:k*TAU/5,x:0,y:0,z:0});const e=pair(BG.eye);e.scale.setScalar(1.35);add(e,2.6,.5,{core:1,x:0,y:0,z:4.3})}
  G.userData={an,parts};return G}
