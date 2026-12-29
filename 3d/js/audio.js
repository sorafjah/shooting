// 音はすべて合成
let A,out,mus,sfx,nb,on=true,step=0,next=0,timer,song=null,boss=false;
const mt=m=>440*2**((m-69)/12);
export const audio={
  get on(){return on},
  start(){if(!A){A=new(window.AudioContext||window.webkitAudioContext)();const c=A.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;out=A.createGain();out.gain.value=on?.8:0;out.connect(c);c.connect(A.destination);
      mus=A.createGain();mus.gain.value=.34;mus.connect(out);sfx=A.createGain();sfx.gain.value=.62;sfx.connect(out);
      nb=A.createBuffer(1,A.sampleRate,A.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
    if(A.state!=='running')A.resume()},
  toggle(){on=!on;if(A)out.gain.setTargetAtTime(on?.8:0,A.currentTime,.03);return on},
  pause(p){if(A)p?A.suspend():A.resume()},
  music(k,b=false){song=k;boss=b;if(!A)return;if(k===null)return;if(!timer){next=A.currentTime+.08;timer=setInterval(tick,55)}},
  duck(v){if(A)mus.gain.setTargetAtTime(v?.13:.34,A.currentTime,.1)},
  play(n,a){if(A&&on&&A.state==='running')S[n]?.(A.currentTime,a)},
};
function tone(t,f,d,{type='square',v=.2,to,at=.004,bus=sfx,cut,cto}={}){const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0008,t+d);let x=o;if(cut){const q=A.createBiquadFilter();q.type='lowpass';q.frequency.setValueAtTime(cut,t);if(cto)q.frequency.exponentialRampToValueAtTime(cto,t+d);q.Q.value=3;o.connect(q);x=q}x.connect(g);g.connect(bus);o.start(t);o.stop(t+d+.02)}
function hiss(t,d,{v=.3,f=1200,to,type='lowpass',q=1,bus=sfx,at=.003}={}){const s=A.createBufferSource(),g=A.createGain(),b=A.createBiquadFilter();s.buffer=nb;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(g);g.connect(bus);s.start(t,Math.random());s.stop(t+d+.02)}
let lh=0,lb=0;const PENT=[0,2,4,7,9];
const S={
  shot(t){tone(t,980,.08,{type:'triangle',v:.075,to:330});hiss(t,.035,{v:.03,f:5000,type:'highpass'})},
  hit(t){if(t-lh<.05)return;lh=t;tone(t,520,.05,{v:.05,to:260})},
  boom(t,k=1){if(t-lb<.03)return;lb=t;hiss(t,.35+.25*k,{v:.42,f:2600,to:90});tone(t,170,.28+.12*k,{type:'sine',v:.5,to:36})},
  big(t){for(const[o,k]of[[0,1],[.13,.8],[.3,1.2]]){hiss(t+o,1.1*k,{v:.5,f:3200,to:60});tone(t+o,130,.9*k,{type:'sine',v:.6,to:28})}},
  gem(t,n=0){const m=76+12*Math.floor((n%15)/5)+PENT[n%5];tone(t,mt(m),.16,{type:'triangle',v:.13});tone(t,mt(m+12),.1,{type:'sine',v:.06})},
  power(t){[72,76,79,84,88].forEach((m,i)=>tone(t+i*.055,mt(m),.24,{v:.09,cut:3600}))},
  full(t){[79,84,91].forEach((m,i)=>tone(t+i*.08,mt(m),.35,{type:'triangle',v:.16}))},
  hurt(t){tone(t,240,.35,{type:'sawtooth',v:.2,to:70,cut:1400});hiss(t,.25,{v:.3,f:900})},
  eshot(t){tone(t,330,.13,{v:.045,to:640,cut:1800})},
  warn(t){tone(t,660,.13,{v:.08,cut:2200});tone(t+.19,660,.13,{v:.08,cut:2200})},
  laser(t){tone(t,150,.6,{type:'sawtooth',v:.17,to:85,cut:1900});hiss(t,.6,{v:.13,f:2400})},
  beam(t){tone(t,90,2.6,{type:'sawtooth',v:.24,to:210,at:.1,cut:700,cto:3200});tone(t,1400,2.5,{type:'triangle',v:.05,to:700,at:.05});hiss(t,2.6,{v:.24,f:900,to:3800,at:.12,type:'bandpass',q:.7})},
  boss(t){for(let i=0;i<3;i++){tone(t+i*.42,220,.34,{type:'sawtooth',v:.15,to:330,cut:1700})}},
  warp(t){hiss(t,2.3,{v:.36,f:300,to:5200,at:1.1,type:'bandpass',q:.8});tone(t,70,2.2,{type:'sawtooth',v:.14,to:520,at:.9,cut:1600})},
  go(t){[67,72,76,79].forEach((m,i)=>tone(t+i*.07,mt(m),.3,{v:.1,cut:3000}))},
  count(t){tone(t,520,.12,{type:'triangle',v:.15})},
  star(t,i){[0,4,7].forEach((k,j)=>tone(t+j*.03,mt(79+i*5+k),.5,{type:'triangle',v:.13}))},
  whoosh(t){hiss(t,.4,{v:.16,f:500,to:2400,at:.14,type:'bandpass'})},
};
// 曲：ステージごとに和音とベースを変える
const SONG=[
  {bpm:138,ch:[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],arp:[0,1,2,1,3,2,1,2]},
  {bpm:144,ch:[[52,55,59],[48,52,55],[50,54,57],[47,51,54]],arp:[0,2,1,2,3,2,1,3]},
  {bpm:150,ch:[[50,53,57],[46,50,53],[53,57,60],[48,52,55]],arp:[3,2,1,0,3,2,1,2]},
];
const BASS=[1,0,1,1,0,1,1,0,1,0,1,1,0,1,0,1],MEL=[[76,,,74,,,72,,71,,72,,74,,,],[72,,,,69,,72,,76,,,,74,,,],[79,,,76,,,74,,72,,74,,76,,,],[74,,,,71,,74,,79,,78,,74,,,]];
function tick(){
  if(!A||A.state!=='running'||song===null){if(A)next=Math.max(next,A.currentTime+.05);return}
  const s=SONG[song],d=60/s.bpm/4;if(next<A.currentTime)next=A.currentTime+.03;
  while(next<A.currentTime+.16){const i=step%16,bar=(step>>4),c=s.ch[bar%4],t=next,o={bus:mus};
    if(i%4===0){tone(t,150,.16,{type:'sine',v:.85,to:42,...o})}
    if(i%8===4){hiss(t,.15,{v:.36,f:1900,type:'bandpass',q:.6,...o});tone(t,210,.09,{type:'triangle',v:.22,to:130,...o})}
    if(i%2===0)hiss(t,.04,{v:i%4===2?.2:.1,f:8000,type:'highpass',...o});
    if(BASS[i])tone(t,mt(c[0]-24+(boss&&i%8===6?1:0)),.15,{type:'sawtooth',v:.42,cut:620,cto:180,...o});
    const n=[c[0],c[1],c[2],c[0]+12][s.arp[i%8]]+12;tone(t,mt(n),.13,{v:.085,cut:2300,cto:700,...o});
    if(i===0)for(const m of c)tone(t,mt(m),d*15,{type:'sawtooth',v:.05,at:.12,cut:1100,...o});
    if(!boss&&(bar>>2)%2===1){const m=MEL[bar%4][i];if(m)tone(t,mt(m+(c[0]-SONG[0].ch[bar%4][0])),d*2.8,{v:.09,cut:2800,cto:900,...o})}
    if(boss&&i%4===2)tone(t,mt(c[0]+(bar%2?13:12)),.12,{type:'sawtooth',v:.11,cut:1900,...o});
    step++;next+=d}
}
