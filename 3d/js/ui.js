// 画面の文字・ボタン・説明の絵
import * as T from './three.js?v=2026-12-29a';
import {CFG} from './cfg.js?v=2026-12-29a';
import {clamp,BEND} from './kit.js?v=2026-12-29a';
import {audio} from './audio.js?v=2026-12-29a';
const $=i=>document.getElementById(i),R=(a,b)=>`<ruby>${a}<rt>${b}</rt></ruby>`;
const STAGE=[`${R('流星','りゅうせい')}の うみ`,`${R('機械','きかい')}の ${R('谷','たに')}`,`${R('敵','てき')}の ${R('基地','きち')}`];
const BOSS=['カニメカ','ゲートキング','ギガコア'];
const SHIP='<g><path d="M0-26 7-4 30 12 30 18 8 15 6 20-6 20-8 15-30 18-30 12-7-4z" fill="#f2f6ff"/><path d="M14 2 30 12 30 18 20 16zM-14 2-30 12-30 18-20 16z" fill="#2f6bff"/><path d="M0-14 3.5-2 0 4-3.5-2z" fill="#0d3a66"/><path d="M-7 20-4 32-1 20zM1 20 4 32 7 20z" fill="#5fd0ff"/></g>';
const FOE='<g><circle r="15" fill="#ff4326"/><path d="M-14-4-30-10-28 6-14 6zM14-4 30-10 28 6 14 6z" fill="#ffb02e"/><circle r="9.5" fill="#fff0d8"/><circle r="6.5" fill="#1d1026"/><circle r="4.2" fill="#ffd84a"/></g>';
const HAND='<path d="M-5 0c0-4 6-4 6 0v11l11 3c4 1 5 4 4 8l-3 11H-5l-9-13c-2-4 3-6 5-3l4 4z" fill="#fff" stroke="#22306e" stroke-width="2.4" stroke-linejoin="round"/>';
const sv=s=>`<svg viewBox="0 0 160 88">${s}</svg>`,an=(a,v,d,x='')=>`<animateTransform attributeName="transform" type="${a}" values="${v}" dur="${d}s" repeatCount="indefinite" ${x}/>`;
export class UI{
  constructor(){this.sh=$('shield');for(let i=0;i<CFG.ship.shield;i++)this.sh.append(document.createElement('i'));this.pool=[];for(let i=0;i<9;i++){const s=document.createElement('span');$('pts').append(s);this.pool.push({e:s,t:9})}this.pi=0;this.high=0;this.v=new T.Vector3();
    this.touch=matchMedia('(pointer:coarse)').matches;this.pics();this.last={}}
  pics(){const t=this.touch,m=t?`<g transform="translate(80 54)"><g>${HAND}${an('translate','-34 0;34 0;-34 0',2.4,'calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1" keyTimes="0;.5;1"')}</g></g>`:`<g transform="translate(46 68)" fill="#fff" stroke="#22306e" stroke-width="2"><rect x="-13" y="-17" width="26" height="33" rx="13"/><path d="M0-17v13M-13-4h26"/></g><g transform="translate(108 66)" fill="#fff" stroke="#22306e" stroke-width="2" font-size="10"><rect x="-8" y="-18" width="16" height="16" rx="3"/><rect x="-26" y="0" width="16" height="16" rx="3"/><rect x="-8" y="0" width="16" height="16" rx="3"/><rect x="10" y="0" width="16" height="16" rx="3"/><path d="M0-13v7M-3-10l3-3 3 3M-21 8h7M-18 5l-3 3 3 3M0 4v7M-3 9l3 3 3-3M15 8h7M19 5l3 3-3 3" fill="none"/></g>`;
    $('pmove').innerHTML=sv(`<g transform="translate(80 30) scale(.86)"><g>${SHIP}${an('translate','-40 0;40 0;-40 0',2.4,'calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1" keyTimes="0;.5;1"')}</g></g>${m}`);
    $('pauto').innerHTML=sv(`<g transform="translate(80 20)">${FOE}</g><path d="M59 7v-6h8M101 7v-6h-8M59 33v6h8M101 33v6h-8" fill="none" stroke="#7dfff0" stroke-width="3"/><g stroke="#5fe4ff" stroke-width="4" stroke-linecap="round"><path d="M72 58v-9M88 58v-9"/><path d="M75 44v-5M85 44v-5"/><animate attributeName="opacity" values="1;.2;1" dur=".4s" repeatCount="indefinite"/></g><g transform="translate(80 70) scale(.62)">${SHIP}</g>`);
    $('pbeam').innerHTML=sv(`<path d="M44 62 60 2H28z" fill="#48cfff" opacity=".8"><animate attributeName="opacity" values=".85;.35;.85" dur=".7s" repeatCount="indefinite"/></path><path d="M44 62 50 2H38z" fill="#fff"/><g transform="translate(44 68) scale(.6)">${SHIP}</g><g transform="translate(116 38)"><circle r="25" fill="#0a7fd6" stroke="#fff27a" stroke-width="5"/><path d="M4-19-12 4H-2L-5 21 12-5H2z" fill="#fff27a"/></g>${t?`<g transform="translate(118 50)">${HAND}</g>`:'<text x="114" y="80" text-anchor="middle" font-size="10" fill="#fff">クリック・スペース</text>'}`);
    $('pdodge').innerHTML=sv(`<g><circle r="13" fill="#2a0018"/><circle r="11.5" fill="#ff1f8f"/><circle r="6" fill="#fff"/><animateMotion path="M80 4 L64 92" dur="1.5s" repeatCount="indefinite"/></g><path d="M84 66q16-14 30-4M114 62l-9-5M114 62l-7 7" fill="none" stroke="#7dffc0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(130 58) scale(.66)">${SHIP}</g>`)}
  banner(b,s='',c=''){const e=$('banner');e.className='';void e.offsetWidth;e.firstElementChild.innerHTML=b;e.lastElementChild.innerHTML=s;e.className='on '+c}
  stage(i,l){$('boss').hidden=true;this.banner(STAGE[i],l>1?`レベル${l}`:'')}
  boss(i){$('boss').hidden=false;$('boss').firstElementChild.textContent=BOSS[i];this.banner(BOSS[i],'あらわれた！','warn')}
  cleared(i,nd){$('boss').hidden=true;this.banner(i<2?'やった！':'ぜんぶ たおした！',nd?'ノーダメージ！ +4000':i<2?'つぎの ばしょへ':'','good')}
  fade(v){$('fade').classList.toggle('on',!!v)}
  hurt(){const e=$('edge');e.className='';void e.offsetWidth;e.className='on'}
  power(p){this.pop('パワーアップ！')} full(){}
  pop(t){this.points({...this.g3,y:this.g3.y+2},t,99)}
  points(f,p,c){if(typeof p==='number'&&p<250)return;const s=this.pool[this.pi++%9];s.t=0;s.x=f.x;s.y=f.y+(f.r||1);s.z=f.z;const big=typeof p==='string'||p>=1000;s.e.className=big?'m':'';s.e.textContent=typeof p==='string'?p:'+'+p}
  askContinue(){$('cont').hidden=false;this.cd=CFG.continueSec;this.cs=0;audio.duck(1)}
  result(won){const g=this.g;g.won=won;const s=CFG.stars,n=s.filter(v=>g.score>=v).length,rec=g.score>this.high&&this.high>0;this.high=Math.max(this.high,g.score);
    $('res').hidden=false;$('hud').hidden=true;$('res').querySelector('h2').innerHTML=won?(g.level>1?`レベル${g.level} クリア！`:'クリア！'):'ナイス ファイト！';
    $('stars').innerHTML=s.map((_,i)=>`<svg viewBox="0 0 100 100" class="${i<n?'on':''}" style="animation-delay:${.25+i*.3}s"><path d="M50 8 62 38 94 40 69 60 78 92 50 74 22 92 31 60 6 40 38 38z"/></svg>`).join('');for(let i=0;i<n;i++)setTimeout(()=>audio.play('star',i),(.25+i*.3)*1000);
    $('rs').innerHTML=`${g.score.toLocaleString()}<small>${rec?'さいこう きろく！':'さいこう '+this.high.toLocaleString()}</small>`;
    $('nx').textContent=n<3?`つぎの ほしまで あと ${(s[n]-g.score).toLocaleString()}`:`さいだい ${g.best} れんぞく`;
    $('next').hidden=!won;$('next').innerHTML=`レベル${g.level+1}へ`;document.body.classList.remove('play');audio.duck(1)}
  hint(h){const e=$('hint');if(h){const t=this.touch;e.innerHTML=h==='move'?(t?`<svg viewBox="0 0 120 56"><path d="M18 14h84M18 14l9-7M18 14l9 7M102 14l-9-7M102 14l-9 7" stroke="#8ff0ff" stroke-width="4" fill="none" stroke-linecap="round"/><g transform="translate(60 18)"><g>${HAND}${an('translate','-30 0;30 0;-30 0',1.6)}</g></g></svg><b>ゆびで うごかす</b>`:'<b>マウスか やじるしキーで うごかす</b>'):(t?'<b>ひかったら ボタンで ビーム！ →</b>':'<b>クリックか スペースで ビーム！</b>')}e.classList.toggle('on',!!h)}
  update(dt,g,cam,w,h){const L=this.last;this.g3={x:g.x,y:g.y,z:0};
    if(L.s!==g.shield){[...this.sh.children].forEach((e,i)=>{e.className=i<g.shield?'on':(L.s>i?'lost':'')});this.sh.className=g.shield<=2?'low':'';L.s=g.shield}
    if(L.p!==g.score){L.d=(L.d??0)+(g.score-(L.d??0))*Math.min(1,dt*14);if(Math.abs(L.d-g.score)<6){L.d=g.score;L.p=g.score}$('score').textContent=Math.round(L.d/10)*10}
    if(L.c!==g.combo){const e=$('combo');if(g.combo>=3){e.innerHTML=`<b>${g.combo}</b> れんぞく`;e.classList.remove('p');void e.offsetWidth;e.classList.add('on','p')}else e.classList.remove('on');L.c=g.combo}
    const q=g.beamT>0?g.beamT/CFG.beam.time:g.gauge;if(Math.abs((L.g??-1)-q)>.004){$('beam').querySelector('.gg').style.strokeDasharray=`${q*100} 100`;$('beam').classList.toggle('full',g.gauge>=1);L.g=q}
    if(g.boss){$('boss').querySelector('u').style.transform=`scaleX(${clamp(g.bossHp(),0,1)})`}
    for(const s of this.pool){if(s.t>1)continue;s.t+=dt/.9;const v=this.v.set(s.x,s.y+s.t*1.6,s.z).applyMatrix4(cam.matrixWorldInverse);v.x+=BEND.value.x*v.z*v.z;v.y+=BEND.value.y*v.z*v.z;v.applyMatrix4(cam.projectionMatrix);s.e.style.transform=`translate(${(v.x*.5+.5)*w|0}px,${(-v.y*.5+.5)*h|0}px) translate(-50%,-50%)`;s.e.style.opacity=s.t<.6?1:Math.max(0,(1-s.t)/.4)}
    if(g.mode==='continue'&&!$('cont').hidden){this.cd-=dt;const n=Math.ceil(this.cd);if(n!==this.cs){this.cs=n;$('cn').textContent=Math.max(0,n);if(n>0)audio.play('count')}$('cr').style.strokeDasharray=`${clamp(this.cd/CFG.continueSec,0,1)*100} 100`;if(this.cd<=0)this.onQuit()}}
}
