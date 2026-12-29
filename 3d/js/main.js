// 画面・操作・画質の調整
import * as T from './three.js?v=2026-12-29a';
import {CFG,VERSION} from './cfg.js?v=2026-12-29a';
import {makeTextures,clamp,lerp} from './kit.js?v=2026-12-29a';
import {World} from './world.js?v=2026-12-29a';
import {initModels} from './models.js?v=2026-12-29a';
import {FX,Beam} from './fx.js?v=2026-12-29a';
import {Game} from './game.js?v=2026-12-29a';
import {UI} from './ui.js?v=2026-12-29a';
import {audio} from './audio.js?v=2026-12-29a';
const $=i=>document.getElementById(i),cv=$('c');
const ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(56,1,.3,1200);scene.add(cam);
makeTextures();
// 機体や敵の金属に映りこむ、うその空
function envMap(){const s=new T.Scene();s.background=new T.Color(0x2a3a78);const b=(c,i,x,y,z,w,h)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  b(0xffffff,5,0,9,2,12,5);b(0xfff0d8,4,-9,4,5,5,7);b(0x7fc8ff,3,9,1,4,4,8);b(0xffffff,2,0,2,10,9,2);b(0x0a0e2a,1,0,-9,0,22,22);const p=new T.PMREMGenerator(ren),t=p.fromScene(s,.03).texture;p.dispose();return t}
initModels(envMap());
const world=new World(scene),fx=new FX(scene),beam=new Beam(scene),ui=new UI(),game=new Game(scene,world,fx,beam,ui);ui.g=game;
const rim=new T.DirectionalLight(0x9fc4ff,1.5);rim.position.set(4,3,12);scene.add(rim);

// ---- 大きさと画質 ----
let W=1,H=1,qi=0;const dpr=Math.min(window.devicePixelRatio||1,2),QS=[dpr,1.5,1.2,1,.8,.65].filter((q,i)=>!i||q<dpr);
function size(){W=innerWidth;H=innerHeight;ren.setPixelRatio(QS[qi]);ren.setSize(W,H,false);cam.aspect=W/H;fovBase=clamp(lerp(62,46,(cam.aspect-1.33)/.65),46,64);cam.updateProjectionMatrix()}
let fovBase=56;addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,200));size();
let slow=0,cnt=0;function perf(raw){if(raw>.25)return;slow+=raw>1/42;cnt++;if(cnt>=60){const a=slow/cnt;slow=cnt=0;if(a>.55&&qi<QS.length-1){qi++;fx.q=qi>1?.6:1;size()}}}

// ---- 操作 ----
let id=null,px=0,py=0,moved=0;const keys={};
const playing=()=>game.mode==='play';
const m2w=()=>{const d=12.5;return 2*d*Math.tan(cam.fov*Math.PI/360)/H};
cv.addEventListener('pointerdown',e=>{if(!playing())return;audio.start();if(e.pointerType==='mouse'){if(e.button===0)game.fireBeam();return}if(id===null){id=e.pointerId;px=e.clientX;py=e.clientY;cv.setPointerCapture?.(id)}});
addEventListener('pointermove',e=>{if(!playing())return;if(e.pointerType==='mouse'){const L=CFG.ship;game.tx=(e.clientX/W*2-1)*L.limX*1.25;game.ty=-(e.clientY/H*2-1.2)*L.limY*1.3;moved+=Math.abs(e.movementX||0);return}
  if(e.pointerId!==id)return;const k=m2w()*CFG.ship.touchGain*clamp(420/Math.min(W,H),.7,1.15);const dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;game.tx=clamp(game.tx+dx*k,-CFG.ship.limX,CFG.ship.limX);game.ty=clamp(game.ty-dy*k,-CFG.ship.limY,CFG.ship.limY);moved+=Math.abs(dx)+Math.abs(dy)});
const up=e=>{if(e.pointerId===id)id=null};addEventListener('pointerup',up);addEventListener('pointercancel',up);
$('beam').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();audio.start();game.fireBeam()});
const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d'};
addEventListener('keydown',e=>{const k=KM[e.code];if(k){keys[k]=1;e.preventDefault()}
  if(e.repeat)return;if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(playing())game.fireBeam();else if(!$('how').hidden)$('go').click();else if(!$('cont').hidden)$('goon').click();else if(!$('res').hidden)$('again').click()}
  if(e.code==='Escape'||e.code==='KeyP'){$('how').hidden?openHow():(started&&$('go').click())}if(e.code==='KeyM')$('snd').click()});
addEventListener('keyup',e=>{const k=KM[e.code];if(k)keys[k]=0});
function keyMove(dt){const x=(keys.r||0)-(keys.l||0),y=(keys.u||0)-(keys.d||0),n=x&&y?.75:1,v=CFG.ship.keySpeed*n;if(x||y){game.tx=clamp(game.tx+x*v*dt,-CFG.ship.limX,CFG.ship.limX);game.ty=clamp(game.ty+y*v*dt*.8,-CFG.ship.limY,CFG.ship.limY);moved+=9}}
document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});document.addEventListener('contextmenu',e=>e.preventDefault());
let lt=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lt<300&&!e.target.closest?.('button'))e.preventDefault();lt=n},{passive:false});document.addEventListener('dblclick',e=>e.preventDefault());

// ---- 画面の流れ ----
let started=false,back='play';
function openHow(){if(game.mode==='continue'||game.mode==='result'||!$('how').hidden)return;back=game.mode;game.mode='pause';$('how').hidden=false;$('go').innerHTML='つづける';document.body.classList.remove('play');keys.l=keys.r=keys.u=keys.d=0;id=null;audio.pause(true)}
function run(level){$('how').hidden=$('res').hidden=$('cont').hidden=true;$('hud').hidden=false;ui.fade(0);ui.last={};document.body.classList.add('play');game.begin(level);audio.duck(0);audio.play('go')}
$('go').onclick=()=>{audio.start();audio.pause(false);if(!started){started=true;moved=0;hintT=0;run(1)}else{$('how').hidden=true;game.mode=back;document.body.classList.add('play')}};
$('help').onclick=()=>{$('how').hidden?openHow():started&&$('go').click()};
$('snd').onclick=()=>{audio.start();$('snd').classList.toggle('off',!audio.toggle())};
$('goon').onclick=()=>{audio.start();$('cont').hidden=true;audio.duck(0);audio.play('power');game.goOn()};
ui.onQuit=$('quit').onclick=()=>{$('cont').hidden=true;game.mode='result';ui.result(false)};
$('again').onclick=()=>{audio.start();run(game.won?game.level:game.level)};$('next').onclick=()=>{audio.start();run(game.level+1)};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(playing())openHow();else audio.pause(true)}else if($('how').hidden)audio.pause(false)});
let hintT=0,hs='';function hints(dt){let h='';if(playing()&&started){hintT+=dt;if(moved<160&&hintT>.4)h='move';else if(!hintBeam&&game.gauge>=1&&game.beamT<=0)h='beam';if(game.beamT>0)hintBeam=1}if(h!==hs){hs=h;ui.hint(h)}}let hintBeam=0;

// ---- くりかえし ----
let last=0,manual=false,frames=0,wt=0;
function sim(dt){keyMove(dt);game.h=H*ren.getPixelRatio();game.step(dt);if(game.mode!=='pause'){world.update(dt,game.mode==='continue'?14:game.speed,cam)}hints(dt)}
function view(dt){game.pose(dt,cam);wt=lerp(wt,game.phase==='warp'?1:0,1-Math.exp(-2.6*dt));const f=fovBase+wt*24;if(Math.abs(cam.fov-f)>.01){cam.fov=f;cam.updateProjectionMatrix()}cam.updateMatrixWorld();ui.update(dt,game,cam,W,H)}
function loop(t){requestAnimationFrame(loop);if(manual)return;const raw=(t-last)/1000;last=t;const dt=clamp(raw,.0001,1/30);frames++;api.ms=raw*1000;if(document.visibilityState==='visible'&&frames>30)perf(raw);sim(dt);view(dt);ren.render(scene,cam)}
const api={ms:0,stop(){manual=true},play(){manual=false},tick(n=1,dt=1/60){for(let i=0;i<n;i++)sim(dt);view(dt)},render(){ren.render(scene,cam)},move(x,y){game.tx=x;game.ty=y},beam(){return game.fireBeam()},start(l=1,s=0){started=true;run(l);if(s)game.startStage(s)},get quality(){return QS[qi]},info(){return ren.info.render},
  state(){return{mode:game.mode,phase:game.phase,stage:game.stage,wave:game.wave,t:game.t,score:game.score,shield:game.shield,lost:game.lost,cont:game.cont,power:game.power,gauge:game.gauge,foes:game.foes.length,boss:game.bossHp()}}};
window.__game={state:game,game,entities:()=>({foes:game.foes,bullets:game.eb,gates:game.gates,lanes:game.lanes,gems:game.gems}),camera:cam,world,fx,ui,api,get frames(){return frames},ready:false,VERSION};
world.update(.016,60,cam);game.pose(.016,cam);ren.compile(scene,cam);
$('go').disabled=false;$('go').textContent='はじめる';window.__game.ready=true;requestAnimationFrame(t=>{last=t;loop(t)});
