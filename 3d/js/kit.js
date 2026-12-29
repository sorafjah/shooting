// 形・絵づくりの道具
import * as T from './three.js?v=2026-12-29a';
export const TAU=Math.PI*2, clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const ease=t=>t*t*(3-2*t);

// 遠くの景色ほど横や上へ曲げる（まがりくねった道に見せる）。全部の材質に同じ式を入れる
export const BEND={value:new T.Vector2(0,0)};
export function bend(m){
  m.onBeforeCompile=s=>{s.uniforms.uBend=BEND;
    s.vertexShader='uniform vec2 uBend;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nmvPosition.xy+=uBend*mvPosition.z*mvPosition.z;gl_Position=projectionMatrix*mvPosition;')};
  return m;
}
export const glowMat=(o={})=>bend(new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,...o}));

// いくつもの形を1つにまとめる
export class Geo{
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[]}
  add(g,{at=[0,0,0],rot=[0,0,0],s=1,color=0xffffff,uv=0}={}){
    if(g.index)g=g.toNonIndexed();else g=g.clone();
    const sc=Array.isArray(s)?new T.Vector3(...s):new T.Vector3(s,s,s);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...at),new T.Quaternion().setFromEuler(new T.Euler(...rot)),sc));
    const P=g.attributes.position.array,N=g.attributes.normal.array,U=g.attributes.uv?.array,c=new T.Color(color),flip=sc.x*sc.y*sc.z<0;
    for(let i=0;i<P.length/3;i++){
      const k=flip?(i%3===1?i+1:i%3===2?i-1:i):i;
      this.p.push(P[k*3],P[k*3+1],P[k*3+2]);this.n.push(N[k*3],N[k*3+1],N[k*3+2]);this.c.push(c.r,c.g,c.b);
      if(uv){const ax=Math.abs(N[k*3]),ay=Math.abs(N[k*3+1]),az=Math.abs(N[k*3+2]);   // 箱の絵を実寸で貼る
        const a=ax>ay&&ax>az?P[k*3+2]:P[k*3],b=ay>ax&&ay>az?P[k*3+2]:P[k*3+1];this.u.push(a/uv,b/uv)}
      else this.u.push(U?U[k*2]:0,U?U[k*2+1]:0);
    }
    return this;
  }
  build(){const g=new T.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));
    f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);f('color',this.c,3);g.computeBoundingSphere();return g}
}
export const box=(x,y,z)=>new T.BoxGeometry(x,y,z);
export const cyl=(a,b,h,n=12,open=false)=>new T.CylinderGeometry(a,b,h,n,1,open);
export const flat=g=>{g=g.index?g.toNonIndexed():g;g.computeVertexNormals();return g};

// 断面をつないで胴体を作る  sec:[z,幅,高さ,中心y,角ばり]
export function loft(sec,n=12){
  const P=[],ring=sec.map(([z,w,h,y=0,e=1])=>{const r=[];for(let i=0;i<n;i++){const a=i/n*TAU,c=Math.cos(a),s=Math.sin(a);
    r.push([Math.sign(c)*Math.abs(c)**e*w,y+Math.sign(s)*Math.abs(s)**e*h,z])}return r});
  const tri=(a,b,c)=>P.push(...a,...b,...c);
  for(let k=0;k<ring.length-1;k++)for(let i=0;i<n;i++){const j=(i+1)%n,a=ring[k][i],b=ring[k][j],c=ring[k+1][i],d=ring[k+1][j];tri(a,c,b);tri(b,c,d)}
  for(const [r,f] of [[ring[0],0],[ring.at(-1),1]]){const m=[0,(r[0][1]+r[n>>1][1])/2,r[0][2]];for(let i=0;i<n;i++){const j=(i+1)%n;f?tri(m,r[j],r[i]):tri(m,r[i],r[j])}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();
  // 向きが裏なら直す
  const N=g.attributes.normal,Q=g.attributes.position;let s=0;for(let i=0;i<N.count;i++)s+=N.getX(i)*Q.getX(i);
  if(s<0){for(let i=0;i<P.length;i+=9)for(let k=0;k<3;k++){const t=P[i+3+k];P[i+3+k]=P[i+6+k];P[i+6+k]=t}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals()}
  return g;
}
// 平たい板（つばさ）  pts:[x,z]  厚み th
export function plate(pts,th){
  const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],-p[1])));
  const g=new T.ExtrudeGeometry(s,{depth:th*.5,bevelEnabled:true,bevelThickness:th*.25,bevelSize:th*.35,bevelSegments:1});
  g.rotateX(-Math.PI/2);g.translate(0,-th*.25,0);return g;
}

// ---- 絵 ----
export function canvas(w,h,f,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(o.repeat){t.wrapS=t.wrapT=T.RepeatWrapping}t.anisotropy=4;return t}
export const radial=(stops,s=128)=>canvas(s,s,(g,w)=>{const r=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);stops.forEach(([o,c])=>r.addColorStop(o,c));g.fillStyle=r;g.fillRect(0,0,w,w)});
export const TEX={};
export function makeTextures(){
  TEX.glow=radial([[0,'rgba(255,255,255,1)'],[.18,'rgba(255,255,255,.62)'],[.45,'rgba(255,255,255,.17)'],[1,'rgba(255,255,255,0)']]);
  TEX.ring=radial([[0,'rgba(255,255,255,0)'],[.7,'rgba(255,255,255,0)'],[.86,'rgba(255,255,255,.9)'],[.93,'rgba(255,255,255,.35)'],[1,'rgba(255,255,255,0)']]);
  // 敵の弾：白いしん・こいピンク・暗いふち。どんな背景でも見える
  TEX.ebullet=radial([[0,'#fff'],[.3,'#fff'],[.42,'#ff8ad8'],[.62,'#ff1f8f'],[.74,'#c4005f'],[.78,'#2a0018'],[.86,'rgba(42,0,24,.9)'],[.9,'rgba(255,60,160,.45)'],[1,'rgba(255,60,160,0)']]);
  TEX.lock=canvas(256,256,g=>{g.strokeStyle='#fff';g.lineWidth=13;g.lineCap='round';for(let i=0;i<4;i++){g.save();g.translate(128,128);g.rotate(i*Math.PI/2);g.beginPath();g.moveTo(-108,-58);g.lineTo(-108,-108);g.lineTo(-58,-108);g.stroke();g.restore()}});
  TEX.aim=canvas(128,128,g=>{g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=5;g.beginPath();g.arc(64,64,42,0,7);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(64,64,6,0,7);g.fill()});
  TEX.stripe=canvas(256,256,g=>{g.fillStyle='#ffc21a';g.fillRect(0,0,256,256);g.fillStyle='#1d1a26';for(let i=-4;i<8;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64+32,0);g.lineTo(i*64+32-256,256);g.lineTo(i*64-256,256);g.fill()}},{repeat:1});
  TEX.arrow=canvas(128,128,g=>{g.strokeStyle='#fff';g.lineWidth=17;g.lineJoin=g.lineCap='round';for(const x of[28,66]){g.beginPath();g.moveTo(x,24);g.lineTo(x+36,64);g.lineTo(x,104);g.stroke()}});
  TEX.beam=canvas(64,256,(g,w,h)=>{g.fillStyle='#888';g.fillRect(0,0,w,h);const r=rng(5);for(let i=0;i<60;i++){g.fillStyle=`rgba(255,255,255,${r()*.5})`;g.fillRect(r()*w,r()*h,2+r()*7,20+r()*90)}},{repeat:1});
}
// なめらかな雑音
export function noise(seed){const r=rng(seed),t=new Float32Array(4096);for(let i=0;i<4096;i++)t[i]=r();
  const at=(x,y,m)=>t[((y&63)*64+(((x%m)+m)%m&63))];
  return(x,y,oct=5,px=8)=>{let v=0,a=.5;for(let o=0;o<oct;o++){const X=Math.floor(x),Y=Math.floor(y),u=ease(x-X),w=ease(y-Y);
    v+=a*lerp(lerp(at(X,Y,px),at(X+1,Y,px),u),lerp(at(X,Y+1,px),at(X+1,Y+1,px),u),w);x*=2;y*=2;px=Math.min(64,px*2);a*=.5}return v}}
