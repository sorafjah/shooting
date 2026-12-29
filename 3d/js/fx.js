// 光・ばくはつ・弾の見た目（まとめて描いて軽くする）
import * as T from './three.js?v=2026-12-29a';
import {TAU,BEND,bend,glowMat,TEX,box,clamp} from './kit.js?v=2026-12-29a';
const M=new T.Matrix4(),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(),C=new T.Color(),E=new T.Euler(),Z=new T.Quaternion();
class Inst{ // まとめ描き
  constructor(s,geo,mat,n,col){this.m=new T.InstancedMesh(geo,mat,n);this.m.frustumCulled=false;this.n=n;this.i=0;if(col){for(let i=0;i<n;i++)this.m.setColorAt(i,C.set(0xffffff))}this.m.count=0;s.add(this.m)}
  begin(){this.i=0} put(x,y,z,sx,sy,sz,q=Z,col){if(this.i>=this.n)return;M.compose(P.set(x,y,z),q,S.set(sx,sy,sz));this.m.setMatrixAt(this.i,M);if(col!==undefined)this.m.setColorAt(this.i,C.set(col));this.i++}
  end(){this.m.count=this.i;this.m.instanceMatrix.needsUpdate=true;if(this.m.instanceColor)this.m.instanceColor.needsUpdate=true}}
export class FX{
  constructor(scene){
    this.s=scene;const q=new T.PlaneGeometry(1,1);
    const sg=new T.OctahedronGeometry(1,0);
    this.shotA=new Inst(scene,sg,glowMat({color:0x37d6ff,opacity:.75}),90);this.shotB=new Inst(scene,sg,glowMat({color:0xffffff}),90);
    this.eb=new Inst(scene,q,bend(new T.MeshBasicMaterial({map:TEX.ebullet,transparent:true,depthWrite:false,fog:false})),90);this.eb.m.renderOrder=6;
    this.mark=new Inst(scene,q,bend(new T.MeshBasicMaterial({map:TEX.ring,transparent:true,depthWrite:false,fog:false,color:0xff4fa8})),16);this.mark.m.renderOrder=7;
    this.rings=new Inst(scene,q,glowMat({map:TEX.ring}),24,true);this.puffs=new Inst(scene,q,glowMat({map:TEX.glow}),60,true);
    this.deb=new Inst(scene,box(1,1,1),bend(new T.MeshLambertMaterial({fog:false,emissive:0x331a14})),160,true);
    this.rl=[];this.pl=[];this.dl=[];this.q=1;
    const N=this.N=700,g=new T.BufferGeometry();this.pp=new Float32Array(N*3);this.pc=new Float32Array(N*4);this.pv=new Float32Array(N*3);this.pd=new Float32Array(N*3);this.pi=0; // pd:寿命,最大,大きさ
    g.setAttribute('position',new T.BufferAttribute(this.pp,3));g.setAttribute('col',new T.BufferAttribute(this.pc,4));this.ps=new Float32Array(N);g.setAttribute('sz',new T.BufferAttribute(this.ps,1));
    this.pts=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uBend:BEND,h:{value:300},m:{value:TEX.glow}},
      vertexShader:'uniform vec2 uBend;uniform float h;attribute vec4 col;attribute float sz;varying vec4 c;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);p.xy+=uBend*p.z*p.z;gl_Position=projectionMatrix*p;gl_PointSize=min(90.,sz*h/max(1.,-p.z));}',
      fragmentShader:'uniform sampler2D m;varying vec4 c;void main(){float a=texture2D(m,gl_PointCoord).r*texture2D(m,gl_PointCoord).a;gl_FragColor=vec4(c.rgb,c.a*min(1.,a*1.6));}'}));this.pts.frustumCulled=false;scene.add(this.pts);
    this.nums=[];
  }
  spark(x,y,z,n,sp,col,size=.9,life=.6,vz=0){C.set(col);n=Math.ceil(n*this.q);for(let k=0;k<n;k++){const i=this.pi=(this.pi+1)%this.N,a=Math.random()*TAU,u=Math.random()*2-1,w=Math.sqrt(1-u*u),v=sp*(.3+Math.random()*.7);
    this.pp.set([x,y,z],i*3);this.pv.set([Math.cos(a)*w*v,Math.sin(a)*w*v,u*v+vz],i*3);this.pc.set([C.r,C.g,C.b,1],i*4);const l=life*(.5+Math.random()*.6);this.pd.set([l,l,size*(.5+Math.random()*.8)],i*3)}}
  ring(x,y,z,s,col,life=.45){if(this.rl.length<24)this.rl.push({x,y,z,s,col,t:0,life})}
  puff(x,y,z,s,col,life=.35){if(this.pl.length<60)this.pl.push({x,y,z,s,col,t:0,life})}
  debris(x,y,z,n,sp,cols,s=.5){n=Math.ceil(n*this.q);for(let i=0;i<n&&this.dl.length<160;i++){const a=Math.random()*TAU,v=sp*(.4+Math.random());this.dl.push({x,y,z,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:14+Math.random()*30,r:Math.random()*6,w:(Math.random()-.5)*16,s:s*(.4+Math.random()),k:.4+Math.random(),col:cols[i%cols.length],t:0,life:.7+Math.random()*.6})}}
  boom(x,y,z,k,cols=[0xff4326,0xffd23c,0x3b2140]){ // k=大きさ
    this.puff(x,y,z,7*k,0xffb060,.38);this.puff(x,y,z,3.4*k,0xffffff,.16);this.ring(x,y,z,10*k,0xffc27a,.42);this.spark(x,y,z,16*Math.min(k,2.4),17*k,0xffb648,.95*Math.sqrt(k),.65,12);this.spark(x,y,z,7*Math.min(k,2.4),9*k,0xffffff,.8*Math.sqrt(k),.4,8);this.debris(x,y,z,7*Math.min(k,2.6),12*k,cols,.55*k)}
  update(dt,h){
    this.pts.material.uniforms.h.value=h*1.0;
    for(let i=0;i<this.N;i++){const j=i*3;if(this.pd[j]<=0){this.ps[i]=0;continue}this.pd[j]-=dt;const f=clamp(this.pd[j]/this.pd[j+1],0,1),dr=1-1.8*dt;this.pv[j]*=dr;this.pv[j+1]*=dr;this.pp[j]+=this.pv[j]*dt;this.pp[j+1]+=this.pv[j+1]*dt;this.pp[j+2]+=this.pv[j+2]*dt;this.pc[i*4+3]=f;this.ps[i]=this.pd[j+2]*(.4+f*.6)}
    const a=this.pts.geometry.attributes;a.position.needsUpdate=a.col.needsUpdate=a.sz.needsUpdate=true;
    const run=(L,I,f)=>{I.begin();for(let i=L.length;i--;){const o=L[i];o.t+=dt;if(o.t>=o.life){L.splice(i,1);continue}f(o,o.t/o.life)}I.end()};
    run(this.rl,this.rings,(o,u)=>{const s=o.s*(1-(1-u)**3);C.set(o.col).multiplyScalar((1-u)*.8);this.rings.put(o.x,o.y,o.z,s,s,1,Z,C.getHex())});
    run(this.pl,this.puffs,(o,u)=>{const s=o.s*(.6+.5*u);C.set(o.col).multiplyScalar((1-u)*.75);this.puffs.put(o.x,o.y,o.z,s,s,1,Z,C.getHex())});
    run(this.dl,this.deb,(o,u)=>{o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.r+=o.w*dt;const s=o.s*(1-u*.8);Q.setFromEuler(E.set(o.r,o.r*.7,o.r*.3));this.deb.put(o.x,o.y,o.z,s,s*o.k,s*.8,Q,o.col)});
  }
  clear(){this.rl.length=this.pl.length=this.dl.length=0;this.pd.fill(0)}
}
// ギガビーム
export class Beam{
  constructor(scene){const G=this.g=new T.Group(),c=(r,o,m)=>{const g=new T.CylinderGeometry(r,r,1,22,1,true);g.translate(0,.5,0);g.rotateX(-Math.PI/2);const x=new T.Mesh(g,glowMat({side:T.DoubleSide,...o}));x.frustumCulled=false;G.add(x);return x};
    this.tex=TEX.beam;this.tex.repeat.set(3,5);this.a=c(1,{color:0x1f8dff,opacity:.4,map:this.tex});this.b=c(.62,{color:0x52e0ff,opacity:.45,map:this.tex});this.c=c(.3,{color:0xffffff,opacity:.6});
    this.f=new T.Mesh(new T.PlaneGeometry(1,1),glowMat({map:TEX.glow,color:0x9fe8ff}));G.add(this.f);G.visible=false;scene.add(G)}
  set(on,x,y,ax,ay,k,t){this.g.visible=on;if(!on)return;this.g.position.set(x,y,-2.6);this.g.lookAt(x*2-ax,y*2-ay,39.8);const w=k*(1.9+Math.sin(t*50)*.12);for(const m of[this.a,this.b,this.c])m.scale.set(w,w,260);this.tex.offset.y=-t*4%1;this.f.scale.setScalar(k*7)}
}
