// 景色：宇宙の空・小惑星帯・要塞のみぞ・トンネル
import * as T from './three.js?v=2026-12-29a';
import {TAU,clamp,lerp,rng,ease,BEND,bend,glowMat,Geo,box,cyl,flat,canvas,TEX,noise} from './kit.js?v=2026-12-29a';
const PAL=[
  {a:[8,12,38],b:[46,52,150],c:[126,64,170],fog:0x141a48,sun:0xfff0d8,amb:0x6f86ff,seed:3},
  {a:[5,18,34],b:[14,84,120],c:[70,60,170],fog:0x0f3350,sun:0xe6f4ff,amb:0x4fb6e8,seed:8},
  {a:[7,7,26],b:[30,30,96],c:[20,96,130],fog:0x10143c,sun:0xdfe8ff,amb:0x5a74ff,seed:12},
];
function skyTex(p){return canvas(1024,512,(g,w,h)=>{
  const W=512,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d'),im=q.createImageData(W,H),n=noise(p.seed),m=noise(p.seed+50);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=x/W*8,v=y/H*4,a=n(u+m(u,v,3)*1.6-1,v,5),b=m(u+3,v+1,5),band=Math.exp(-(((y/H-.5)*3.2)**2));
    const k=clamp((a-.34)*2.3,0,1)*(.35+.65*band),l=clamp((b-.46)*3.2,0,1)*band,i=(y*W+x)*4;
    for(let j=0;j<3;j++)im.data[i+j]=p.a[j]+(p.b[j]-p.a[j])*k+(p.c[j])*l*.62;im.data[i+3]=255}
  q.putImageData(im,0,0);g.imageSmoothingQuality='high';g.drawImage(c,0,0,w,h)})}

export class World{
  constructor(scene){
    this.s=scene;this.r=rng(77);this.speed=62;this.stage=-1;this.t=0;this.bendT=[0,0];this.camX=0;
    this.sun=new T.DirectionalLight(0xffffff,2.6);this.sun.position.set(-6,9,5);scene.add(this.sun);
    this.hemi=new T.HemisphereLight(0x8899ff,0x20203a,1.5);scene.add(this.hemi);
    scene.fog=new T.Fog(0x141a48,70,330);
    this.sky=new T.Mesh(new T.SphereGeometry(900,32,20),new T.MeshBasicMaterial({side:T.BackSide,fog:false,depthWrite:false}));this.sky.renderOrder=-10;this.sky.rotation.y=-Math.PI/2;scene.add(this.sky);
    this.skies=[];this._stars();this._planet();this._streaks();
    this.sets=[this._rocks(),this._trench(),this._tunnel()];
  }
  _stars(){const r=this.r,P=[],C=[];for(let i=0;i<1300;i++){const a=r()*TAU,y=r()*2-1,k=Math.sqrt(1-y*y);P.push(Math.cos(a)*k*860,y*860,Math.sin(a)*k*860);const b=.35+r()**3*.65,h=r();C.push(b*(h>.8?1:.8),b*.88,b*(h<.2?.75:1))}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));
    this.stars=new T.Points(g,new T.PointsMaterial({size:2.4,sizeAttenuation:false,vertexColors:true,fog:false,transparent:true,depthWrite:false}));this.stars.renderOrder=-9;this.s.add(this.stars)}
  _planet(){
    const n=noise(21),tex=(A,B,C)=>canvas(512,256,(g,w,h)=>{const im=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const d=n(x/w*8,y/h*6,4)*.16,v=n(1,(y/h+d)*11,3,64),k=clamp((v-.25)*2,0,1),l=clamp((n(x/w*8+3,y/h*14,4)-.5)*2.4,0,1),i=(y*w+x)*4;for(let j=0;j<3;j++)im.data[i+j]=lerp(lerp(A[j],B[j],k),C[j],l*.6);im.data[i+3]=255}g.putImageData(im,0,0)});
    const G=this.planet=new T.Group();
    const ball=new T.Mesh(new T.SphereGeometry(100,48,32),new T.MeshLambertMaterial({map:tex([96,74,190],[236,170,210],[255,226,200]),fog:false}));G.add(ball);this.ball=ball;
    const halo=new T.Mesh(new T.PlaneGeometry(330,330),new T.MeshBasicMaterial({map:TEX.glow,color:0x8f7bff,transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false,fog:false}));halo.position.z=-30;G.add(halo);
    const rt=canvas(512,4,(g,w)=>{const r=rng(4);for(let x=0;x<w;x++){const u=x/w,a=(u>.62&&u<.68?.06:.25+r()*.55)*Math.min(1,(1-u)*9)*Math.min(1,u*9);g.fillStyle=`rgba(${230+r()*25},${200+r()*30},${225+r()*30},${a})`;g.fillRect(x,0,1,4)}});
    const rg=new T.RingGeometry(128,215,96,1),uv=rg.attributes.uv,p=rg.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(Math.hypot(p.getX(i),p.getY(i))-128)/87,.5);
    const ring=new T.Mesh(rg,new T.MeshBasicMaterial({map:rt,side:T.DoubleSide,transparent:true,depthWrite:false,fog:false}));ring.rotation.set(-1.28,.32,0);G.add(ring);
    G.position.set(185,85,-640);G.traverse(o=>{o.renderOrder=-8});this.s.add(G)}
  _streaks(){ // 流れる星くず。速さが伝わる
    const N=this.nS=150,g=new T.BufferGeometry();this.sp=[];const r=this.r;for(let i=0;i<N;i++){const a=r()*TAU,d=13+r()*42;this.sp.push([Math.cos(a)*d,Math.sin(a)*d*.75,-r()*260])}
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*6),3).setUsage(T.DynamicDrawUsage));
    this.streak=new T.LineSegments(g,bend(new T.LineBasicMaterial({color:0xbfe2ff,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false,fog:false})));this.streak.frustumCulled=false;this.s.add(this.streak)}
  _chunks(geos,mat,len,n,extra){const g=new T.Group();g.visible=false;g.len=len;g.n=n;for(let i=0;i<n;i++){const c=new T.Group(),ge=geos[i%geos.length];const m=new T.Mesh(ge.body||ge,mat);m.frustumCulled=false;c.add(m);if(extra&&ge.glow){const e=new T.Mesh(ge.glow,extra);e.frustumCulled=false;c.add(e)}c.position.z=30-i*len;g.add(c)}this.s.add(g);return g}
  _rocks(){
    const r=rng(9),shapes=[];for(let k=0;k<4;k++)shapes.push(rockGeo(k+1,k<2?2:1));
    const mk=()=>{const G=new Geo();for(let i=0;i<30;i++){const a=r()*TAU,d=17+r()**1.4*75,s=1+r()**3*9*(d/45),x=Math.cos(a)*(d+s),y=Math.sin(a)*(d*.8+s),z=-r()*110;
      const v=.13+r()*.17,c=new T.Color(v*.78,v*.7,v*1.05);G.add(shapes[i%4],{at:[x,y,z],rot:[r()*6,r()*6,r()*6],s:[s,s*(.7+r()*.4),s],color:c})}return G.build()};
    return this._chunks([mk(),mk(),mk()],bend(new T.MeshLambertMaterial({vertexColors:true})),110,4)}
  _panel(){ // 機械のかべの絵：[色, 光るまど]
    const r=rng(31),R=[];const cut=(x,y,w,h,d)=>{if(d>0&&(w>40||h>40)){if(w>h){const k=Math.round(w*(.3+r()*.4)/8)*8;cut(x,y,k,h,d-1);cut(x+k,y,w-k,h,d-1)}else{const k=Math.round(h*(.3+r()*.4)/8)*8;cut(x,y,w,k,d-1);cut(x,y+k,w,h-k,d-1)}}else R.push([x,y,w,h,r(),r()])};cut(0,0,512,512,5);
    const map=canvas(512,512,g=>{for(const[x,y,w,h,a,b]of R){const v=132+a*34|0;g.fillStyle=`rgb(${v*.82|0},${v*.94|0},${v+12})`;g.fillRect(x,y,w,h);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x,y,w,2);g.fillStyle='rgba(6,16,34,.5)';g.fillRect(x,y+h-3,w,3);g.fillRect(x+w-3,y,3,h);if(b>.8){g.fillStyle='rgba(8,20,40,.35)';g.fillRect(x+w*.2,y+h*.25,w*.6,h*.4)}}},{repeat:1});
    const em=canvas(512,512,g=>{g.fillStyle='#000';g.fillRect(0,0,512,512);for(const[x,y,w,h,a,b]of R)if(b<.16)for(let i=x+8;i<x+w-8;i+=12)for(let j=y+8;j<y+h-8;j+=16)if(r()<.4){g.fillStyle=a<.2?'#5fc4b8':'#5a9fd8';g.fillRect(i,j,6,5)}},{repeat:1});
    return{map,em}}
  _trench(){
    const pn=this.pn=this._panel(),r=rng(15),L=80;
    const mk=()=>{const B=new Geo(),E=new Geo(),o={uv:16};
      B.add(box(44,4,L),{at:[0,-13,-L/2],color:0x8fa4c4,...o});
      for(const s of[-1,1]){B.add(box(5,16,L),{at:[s*21.5,-5,-L/2],color:0x9db2d2,...o});B.add(box(60,4,L),{at:[s*52,1,-L/2],color:0x8399bb,...o});
        for(let i=0;i<9;i++){const h=2+r()*5,w=1+r()*1.8;B.add(box(w,h,3+r()*7),{at:[s*(19-w/2+.2),-11+h/2+r()*9,-r()*L],color:r()<.25?0x5f7aa8:0xb4c6e0,...o})}
        for(let i=0;i<13;i++){const h=3+r()**2*26,w=4+r()*8,x=s*(30+r()*46);B.add(box(w,h,w),{at:[x,3+h/2,-r()*L],color:0x7088ad,...o});if(h>12)E.add(box(.5,.5,.5),{at:[x,3+h+.6,-r()*L],color:0x66f0ff})}
        for(const y of[-10.6,2.8])E.add(box(.28,.28,L),{at:[s*18.9,y,-L/2],color:0x2fd8ff});
        for(let i=0;i<5;i++)E.add(box(.2,5,.7),{at:[s*18.9,-5,-8-i*16],color:0x3fb4ff})}
      for(let i=0;i<8;i++){const w=2+r()*5;B.add(box(w,.6+r()*1.6,3+r()*6),{at:[(r()-.5)*30,-10.7,-r()*L],color:r()<.3?0x5f7aa8:0xa9bcd8,...o})}
      for(let i=0;i<10;i++)E.add(box(.35,.1,4),{at:[0,-10.9,-4-i*8],color:0x9af0ff});
      B.add(box(44,2.2,3),{at:[0,13,-L*.5],color:0xa9bcd8,...o});for(const s of[-1,1])B.add(box(3,13,3),{at:[s*21,8,-L*.5],color:0x7f97bb,...o});E.add(box(38,.3,.3),{at:[0,11.8,-L*.5+1.5],color:0x37c9ff});
      return{body:B.build(),glow:E.build()}};
    this.panelMat=bend(new T.MeshLambertMaterial({map:pn.map,emissiveMap:pn.em,emissive:0xffffff,emissiveIntensity:1,vertexColors:true}));
    this.lineMat=bend(new T.MeshBasicMaterial({vertexColors:true}));
    return this._chunks([mk(),mk()],this.panelMat,L,5,this.lineMat)}
  _tunnel(){
    const L=60,r=rng(44),N=10,mk=(q)=>{const B=new Geo(),E=new Geo();
      for(let i=0;i<N;i++){const a=(i+.5)/N*TAU,R=21,w=2*R*Math.tan(Math.PI/N)+1,x=Math.cos(a)*R*1.25,y=Math.sin(a)*R*.86,rz=Math.atan2(Math.sin(a)*.86,Math.cos(a)*1.25)+Math.PI/2;
        B.add(box(w*1.12,1.4,L),{at:[x*1.04,y*1.04,-L/2],rot:[0,0,rz],color:i%2?0x5d70b8:0x4b5aa0,uv:16});
        for(let k=0;k<2;k++){const z=-r()*L,s=1.5+r()*3.5;B.add(box(s,1.6,3+r()*8),{at:[x*.985,y*.985,z],rot:[0,0,rz],color:0x8ea2e0,uv:16})}
        if(i%2===q)E.add(box(.5,.3,L*.8),{at:[x*.99,y*.99,-L/2],rot:[0,0,rz],color:0x2bd0ff});
        for(const z of[-15,-45]){B.add(box(w*1.1,3.4,3),{at:[x*.98,y*.98,z],rot:[0,0,rz],color:0x93a5e6,uv:16});E.add(box(w*.78,.25,.5),{at:[x*.9,y*.9,z],rot:[0,0,rz],color:z===-15?0x58e6ff:0x8a7bff})}}
      return{body:B.build(),glow:E.build()}};
    return this._chunks([mk(0),mk(1)],this.panelMat,L,6,this.lineMat)}
  set(i){this.stage=i;const p=PAL[i];this.skies[i]??=skyTex(p);this.sky.material.map=this.skies[i];this.sky.material.needsUpdate=true;
    this.s.fog.color.setHex(p.fog);this.s.fog.near=[90,60,30][i];this.s.fog.far=[420,330,290][i];this.sun.color.setHex(p.sun);this.hemi.color.setHex(p.amb);this.hemi.intensity=[1.5,1.5,1.6][i];this.sun.intensity=[2.9,1.7,1.2][i];
    this.sets.forEach((g,k)=>g.visible=k===i);this.planet.visible=i<2;this.planet.position.set(...[[190,85,-640],[-210,170,-640],[0,0,0]][i]);this.stars.visible=i<2;this.streak.material.opacity=[.5,.35,.3][i]}
  update(dt,speed,cam){
    this.t+=dt;this.speed=speed;const g=this.sets[this.stage],k=[.7,1,1][this.stage];
    for(const c of g.children){c.position.z+=speed*dt;if(c.position.z>30+g.len)c.position.z-=g.len*g.n}
    if(this.stage===2)g.rotation.z=Math.sin(this.t*.13)*.35;
    BEND.value.set(Math.sin(this.t*.21)*.00042*k,Math.sin(this.t*.16+1)*.00028*k);
    this.sky.position.copy(cam.position);this.stars.position.copy(cam.position);this.ball.rotation.y+=dt*.01;
    const a=this.streak.geometry.attributes.position,l=speed*.05;for(let i=0;i<this.nS;i++){const s=this.sp[i];s[2]+=speed*1.5*dt;if(s[2]>14)s[2]-=270;a.setXYZ(i*2,s[0],s[1],s[2]);a.setXYZ(i*2+1,s[0],s[1],s[2]-l)}a.needsUpdate=true}
}
export function rockGeo(seed,det=1){const g=new T.IcosahedronGeometry(1,det),p=g.attributes.position,n=noise(seed*7);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.72+n(x*1.7+9,y*1.7+z*1.3+9,3,64)*.62;p.setXYZ(i,x*k,y*k,z*k)}return flat(g)}
