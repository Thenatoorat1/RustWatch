(()=>{
const $=id=>document.getElementById(id);
const C=$('c'),g=C.getContext('2d');
const W=960,H=600,CX=480,CY=300;
let cam={sc:1,ox:0,oy:0,cw:960,ch:600,dpr:1};
let drag=null;
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- dane ---------- */
const UNITS=[
 {n:'Strzelec', col:'#ffb629',range:125,rate:.7, dmg:9, cost:30,sp:420},
 {n:'Karabin',  col:'#9bff6f',range:105,rate:.2, dmg:3, cost:40,sp:520},
 {n:'Snajper',  col:'#ff5d73',range:270,rate:1.9,dmg:46,cost:55,sp:800},
 {n:'Moździerz',col:'#c08bff',range:190,rate:1.7,dmg:15,cost:60,sp:260,splash:48},
 {n:'Mróz',     col:'#6fe3ff',range:115,rate:.9, dmg:3, cost:45,sp:380,slow:1},
 {n:'Piła',     col:'#ff9a3c',range:62, rate:.25,dmg:4, cost:50,aura:1}
];
const DESC=['Pewny strzał ze średniej odległości. Uniwersalny.','Seria lekkich pocisków. Słaby wobec pancerza.','Daleki, potężny strzał. Strzela rzadko.','Pocisk obszarowy rani całą grupę wrogów.','Spowalnia trafionych wrogów.','Rani wszystkich blisko toru. Krótki zasięg.'];
const ENEMIES=[
 {n:'Pełzak',  hp:22, sp:40, r:9, col:'#7fb069',gold:3, arm:0,sz:84},
 {n:'Biegacz', hp:13, sp:85, r:7, col:'#e0e36b',gold:3, arm:0,sz:84},
 {n:'Grubas',  hp:75, sp:28, r:14,col:'#d98a5f',gold:6, arm:0,sz:100},
 {n:'Pancerny',hp:110,sp:24, r:12,col:'#9aa7b8',gold:7, arm:2,sz:86},
 {n:'Rój',     hp:7,  sp:62, r:5, col:'#f2a1d2',gold:2, arm:0,sz:78,crawl:1},
 {n:'Skoczek', hp:32, sp:58, r:8, col:'#4fd1c5',gold:4, arm:0,sz:84},
 {n:'Szarżer', hp:48, sp:98, r:9, col:'#ff6b6b',gold:5, arm:0,sz:86},
 {n:'Tarcza',  hp:210,sp:20, r:15,col:'#5b7cfa',gold:10,arm:4,sz:90},
 {n:'Guzik',   hp:65, sp:36, r:11,col:'#f2c94c',gold:6, arm:1,sz:84},
 {n:'Boss',    hp:1500,sp:15,r:28,col:'#b4234a',gold:80,arm:3,sz:190},
 {n:'Mutant',  hp:520, sp:21,r:19,col:'#a855c8',gold:45,arm:2,sz:140}
];
const CARDS=[
 {n:'Ostrzejsza amunicja',d:'+20% obrażeń wszystkich jednostek.',f:m=>m.dmg*=1.2},
 {n:'Szybkie palce',d:'+15% szybkości strzału.',f:m=>m.rate*=1.15},
 {n:'Dalekie spojrzenie',d:'+15% zasięgu.',f:m=>m.range*=1.15},
 {n:'Szybszy pas',d:'+25% prędkości pasa.',f:m=>m.belt*=1.25},
 {n:'Wolniejszy pas',d:'Pas −30%, ale +20% obrażeń. Dłużej pilnujesz jednej strony.',f:m=>{m.belt*=.7;m.dmg*=1.2}},
 {n:'Naprawa bazy',d:'+25 maks. życia bazy i +35 HP.',f:(m,s)=>{s.core.max+=25;s.core.hp=Math.min(s.core.max,s.core.hp+35)}},
 {n:'Złoty trybik',d:'+25% złota z wrogów.',f:m=>m.gold*=1.25},
 {n:'Dostawa',d:'Dostajesz od razu losową jednostkę.',f:(m,s)=>{const o=[0,1,2,3,4,5].filter(Meta.unitOpen);addUnit(s,o[Math.floor(Math.random()*o.length)],true)}},
 {n:'Recykling',d:'Scalanie zwraca 15 złota.',f:m=>m.refund+=15},
 {n:'Mroźny dotyk',d:'Spowolnienie silniejsze o 20 pp.',f:m=>m.slow=Math.min(.8,m.slow+.2)},
 {n:'Szrapnel',d:'+30% promienia wybuchów.',f:m=>m.splash*=1.3},
 {n:'Trafienie krytyczne',d:'+15% szansy na podwójne obrażenia.',f:m=>m.crit+=.15},
 {n:'Szklane działo',d:'+50% obrażeń, ale −15% szybkości strzału.',f:m=>{m.dmg*=1.5;m.rate*=.85}},
 {n:'Deszcz ołowiu',d:'+40% szybkości strzału, ale −20% obrażeń.',f:m=>{m.rate*=1.4;m.dmg*=.8}},
 {n:'Twierdza',d:'Barykady mają +60% wytrzymałości (także postawione).',f:(m,s)=>{m.wallhp*=1.6;for(const w of s.walls){w.hp*=1.6;w.max*=1.6}}},
 {n:'Zapas bomb',d:'Nalot kosztuje 40% mniej i wraca szybciej.',f:m=>m.air*=.6},
 {n:'Polowy szpital',d:'Po każdej fali baza odzyskuje 12% życia.',f:m=>m.regen+=.12},
 {n:'Lichwiarz',d:'Od razu +60 ZŁ, ale −15% złota z wrogów.',f:(m,s)=>{s.gold+=60;m.gold*=.85}}
];
/* ---------- rodzaje fal (zapowiadane z góry) ---------- */
const MODS={
 rush:{n:'Szturm',d:'Szybcy wrogowie, gęsto jeden za drugim.',c:'#ffd23c'},
 horde:{n:'Horda',d:'Mnóstwo słabszych wrogów naraz.',c:'#ff8a5a'},
 armor:{n:'Pancerna kolumna',d:'Mało wrogów, ale twardych. Bierz Snajpera i Moździerz.',c:'#9ab4ff'},
 sides:{n:'Oblężenie',d:'Wrogowie atakują z trzech kierunków.',c:'#ff6b6b'},
 fog:{n:'Mgła',d:'Zła widoczność przez całą falę, +10 ZŁ premii.',c:'#b9c6d6'},
 start:{n:'Pierwszy kontakt',d:'Wrogowie z kilku stron.',c:'#ffb629'},
 boss:{n:'BOSS',d:'Wielki mutant prowadzi falę.',c:'#ff3b5c'},
 mini:{n:'Mini-boss: Mutant',d:'Fioletowy mutant z młotem rusza razem z falą. Bardzo wytrzymały.',c:'#c77dff'}
};
function genPlan(){
 const p=[null],keys=['rush','horde','armor','sides','fog'];let prev='';
 for(let w=1;w<=LASTWAVE;w++){
  if(w===1){p.push('start');continue}
  if(w===LASTWAVE){p.push('boss');continue}
  let m='';
  if(w===2||Math.random()<.7){const ok=keys.filter(k=>k!==prev&&(k!=='armor'||w>=4));m=ok[Math.floor(Math.random()*ok.length)]}
  p.push(m);prev=m;
 }
 p[5]='mini';p[8]='mini';
 return p;
}
const modName=w=>{const m=MODS[S&&S.plan&&S.plan[w]];return m?m.n:''};
const AIRCD=26;

/* ---------- mapy i pas ---------- */
const MAPS=[
 {n:'Bunkier',d:'Zwarty tor, 12 strażników',hw:280,hh:185,r:81,base:'base_0',bw:220,by:-18,reach:67,maxu:12},
 {n:'Przyczepa',d:'Długi tor, 14 strażników',hw:390,hh:175,r:130,base:'base_1',bw:260,by:-8,reach:88,maxu:14},
 {n:'Osada',d:'Duża baza, nierówny tor, 18 strażników',hw:494,hh:299,r:0,base:'base_0',bw:0,by:0,reach:106,maxu:18,belt:1,
  poly:[[-390,-208],[-52,-266],[390,-202],[474,26],[344,228],[52,162],[-195,266],[-448,156]],
  sites:[[-416,-228],[436,-234],[448,195],[-448,195]],
  cluster:[['bunker',0,29,188],['tent',-136,49,133],['hut',130,68,102],['genny',-75,114,80],['dish',94,-26,77],['hut2',-159,-39,88],['tower',195,-8,62]]},
 {n:'Wieża ciśnień',d:'Okrągły tor, 10 strażników',hw:214,hh:214,r:214,base:'base_2',bw:160,by:-29,reach:57,maxu:10},
 {n:'Garnizon',d:'3 bazy do obrony, 20 strażników',hw:600,hh:410,r:0,base:'base_0',bw:232,by:0,reach:71,maxu:20,belt:1,multi:1,
  poly:[[-420,-330],[0,-385],[420,-330],[570,-100],[540,200],[330,360],[0,390],[-330,360],[-540,200],[-570,-100]],
  bases:[{k:'base_0',n:'Bunkier',x:0,y:-120,bw:232,fy:57,reach:71,hp:100},{k:'base_2',n:'Wieża ciśnień',x:-290,y:115,bw:166,fy:57,reach:60,hp:80},{k:'base_1',n:'Przyczepa',x:290,y:115,bw:221,fy:42,reach:78,hp:80}],
  sites:[[-440,5],[440,5],[-175,-205],[175,-205],[0,255],[-440,255]]}
];
/* fy = wysokość (względem środka mapy), na której leży DÓŁ bryły budynku bazy; sprite jest ustawiany wg podstawy z alfa-maski, nie wg środka grafiki */
MAPS[0].fy=57;MAPS[1].fy=52;MAPS[2].fy=39;MAPS[3].fy=57;
function baseTop(m,bi){const h=m.bw*bi.height/bi.width;return CY+m.fy-Assets.foot(m.base).b*h}
/* lista baz mapy (współrzędne względem środka); mapy jednobazowe mają jedną na środku */
function baseList(m){return m.bases||[{k:m.base,n:m.n,x:0,y:0,bw:m.bw,fy:m.fy,reach:m.reach,hp:100}]}
/* ruina zniszczonej placówki (assets/fx/fx_ruin_<n>.webp): ta sama szerokość podstawy co budynek, ta sama linia gruntu */
function ruinBox(b){const nm='fx_ruin_'+b.k.slice(-1),ri=Assets.img(nm),bi=Assets.img(b.k);if(!ri||!bi||b.main)return null;
 const fb=Assets.foot(b.k),fr=Assets.foot(nm),h=b.bw*bi.height/bi.width,top=bTop({k:b.k,y:b.y-CY,fy:b.fy,bw:b.bw},bi),bottom=top+h*fb.b,w=fb.w*b.bw/fr.w,hh=w*ri.height/ri.width,x0=b.x+(fb.cx-.5)*b.bw;
 return {nm,left:x0-fr.cx*w,top:bottom-fr.b*hh,w,h:hh,bottom,cx:x0}}
function bTop(b,bi){const h=b.bw*bi.height/bi.width;return CY+b.y+b.fy-Assets.foot(b.k).b*h}
const tgtOf=(e)=>e.tb||{x:CX,y:CY};
let M=MAPS[0],pts=[],cum=[0],LEN=1;
function buildPath(m){
 pts=[];cum=[0];
 if(m.poly){
  let q=m.poly.map(p=>[CX+p[0],CY+p[1]]);
  for(let it=0;it<4;it++){const n=[];for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];n.push([.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]],[.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]])}q=n}
  // równomierne próbkowanie co ok. 3 px
  const raw=[];let acc=[0];for(let i=1;i<=q.length;i++){const a=q[i-1],b=q[i%q.length];acc.push(acc[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
  const tot=acc[acc.length-1],N=Math.round(tot/3);let k=0;
  for(let i=0;i<N;i++){const d=tot*i/N;while(acc[k+1]<d)k++;const a=q[k],b=q[(k+1)%q.length],f=(d-acc[k])/((acc[k+1]-acc[k])||1);pts.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}
  for(let i=1;i<=pts.length;i++){const a=pts[i-1],c=pts[i%pts.length];cum.push(cum[i-1]+Math.hypot(c[0]-a[0],c[1]-a[1]))}
  LEN=cum[cum.length-1];return}
 const R=m.r;
 const seg=(x1,y1,x2,y2)=>{const n=Math.ceil(Math.hypot(x2-x1,y2-y1)/3);for(let i=0;i<n;i++)pts.push([x1+(x2-x1)*i/n,y1+(y2-y1)*i/n])};
 const arc=(cx,cy,a0)=>{const n=Math.ceil(R*Math.PI/2/3);for(let i=0;i<n;i++){const a=a0+Math.PI/2*i/n;pts.push([cx+Math.cos(a)*R,cy+Math.sin(a)*R])}};
 const l=CX-m.hw,r=CX+m.hw,t=CY-m.hh,b=CY+m.hh;
 seg(l+R,t,r-R,t);arc(r-R,t+R,-Math.PI/2);
 seg(r,t+R,r,b-R);arc(r-R,b-R,0);
 seg(r-R,b,l+R,b);arc(l+R,b-R,Math.PI/2);
 seg(l,b-R,l,t+R);arc(l+R,t+R,Math.PI);
 for(let i=1;i<=pts.length;i++){const a=pts[i-1],c=pts[i%pts.length];cum.push(cum[i-1]+Math.hypot(c[0]-a[0],c[1]-a[1]))}
 LEN=cum[cum.length-1];
}
buildPath(M);
function posAt(d){
 d=((d%LEN)+LEN)%LEN;let lo=0,hi=cum.length-1;
 while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=d)lo=m;else hi=m}
 const a=pts[lo%pts.length],b=pts[(lo+1)%pts.length],f=(d-cum[lo])/((cum[lo+1]-cum[lo])||1);
 return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
}

/* ---------- stan ---------- */
let MAXU=12;const MAXLVL=4,LASTWAVE=10;
let dgU=0,dgD=0,fpsA=0,fpsN=0,fpsEma2=.016,lowT2=0,hinted=false;let S=null,running=false,paused=false,speed=1,last=0,sel=null,hudT=0;

function newState(){
 return {weather:{type:null,t:0,dur:0,at:0},core:{hp:100,max:100},gold:90,bought:0,wave:0,state:'countdown',cd:3,
  units:[],dying:[],walls:[],sites:[],obs:[],decor:[],pend:[],enemies:[],shots:[],fx:[],queue:[],spawnT:0,kills:0,
  plan:genPlan(),air:0,spMul:1,
  m:{dmg:1,rate:1,range:1,belt:1,gold:1,refund:0,slow:.45,splash:1,crit:0,wallhp:1,air:1,regen:0}};
}
const cost=(s,t)=>UNITS[t].cost+s.bought*4;
const beltN=s=>s.units.filter(u=>!u.fixed).length;
let GLON=false,wDir=0,wSty=0;
const WORI=[0,Math.atan(.5),Math.PI/2,Math.PI-Math.atan(.5)],WSTY=['sand','fence','jersey'],WSN=['Worki','Płot','Zapora'],WON=['—','\\','|','/'];
function wallSprite(w){
 const st=WSTY[w.st],o=w.o,has=n=>Assets.img(n);
 const d1=st==='sand'?['w_horiz',1]:st==='fence'?['w_fenceA',-1]:['w_jersey',1];
 const d3=st==='sand'?['w_bagA',1]:st==='fence'?['w_fenceA',1]:['w_jersey',-1];
 let r;
 if(o===0){const n='w_'+st+'_h';r=has(n)?[n,1,104]:[...d1,104]}
 else if(o===2){const n='w_'+st+'_v';r=has(n)?[n,1,44]:[...d3,104]}
 else r=o===1?[...d1,104]:[...d3,104];
 return{nm:r[0],flip:r[1],ww:r[2]};
}
window.wallSprite=wallSprite;
function wallUI(){
 document.querySelectorAll('#bar2 .wb[data-w]').forEach(b=>{const k=+b.dataset.w,r=wallSprite({st:k,o:wDir}),im=b.querySelector('img');
  if(Assets.img(r.nm)){im.src='assets/wall/'+r.nm.slice(2)+'.png';im.style.transform=r.flip<0?'scaleX(-1)':''}});
 const rb=$('bRot');if(rb)rb.innerHTML='⟳ '+WON[wDir]+'<small>OBRÓĆ (R)</small>'}
function rotWall(d){wDir=(wDir+d+4)%4;wallUI()}
function styWall(){wSty=(wSty+1)%3;wallUI()}
function setMode(m){wallMode=m==='w';towerMode=m==='t';airMode=m==='a';syncModes()}
const airCost=()=>Math.round(70*S.m.air),repCost=()=>50;
function useAir(x,y){
 if(S.air>0||S.gold<airCost())return;
 S.gold-=airCost();S.air=AIRCD*(S.m.air<1?.7:1);Sfx.play('buy');Meta.ev('air');
 S.strikes=S.strikes||[];S.strikes.push({x,y,r:95*S.m.splash,dmg:170*S.m.dmg,t:1});
 for(let i=0;i<5;i++){const a=i/5*Math.PI*2+Math.random(),d=70+Math.random()*30;S.strikes.push({x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,r:55*S.m.splash,dmg:90*S.m.dmg,t:1.15+i*.12})}
 setMode('');updShop();
}
function repairBase(){
 if(S.core.hp>=S.core.max||S.gold<repCost())return;
 S.gold-=repCost();S.core.hp=Math.min(S.core.max,S.core.hp+30);Sfx.play('merge');
 S.fx.push({x:CX,y:CY,r:60,t:.3,col:'#7dff7a',ring:1});toast('Baza naprawiona: +30 HP');updShop();
}
function syncModes(){const ab=$('bAir');if(ab)ab.classList.toggle('act',airMode);document.querySelectorAll('#bar2 .wb[data-w]').forEach(b=>b.classList.toggle('act',wallMode&&+b.dataset.w===wSty));const t=$('bTow');if(t)t.classList.toggle('act',towerMode)}
const freeSites=()=>S?S.sites.filter(t=>!t.u):[];
const GKEY='rw-gfx';
const PRESETS={low:{shadows:'off',weather:true,glow:false,vignette:false,particles:'low',fx:'low',res:.5,fps:60},medium:{shadows:'hard',weather:true,glow:true,vignette:true,particles:'med',fx:'med',res:.6,fps:60},high:{shadows:'soft',weather:true,glow:true,vignette:true,particles:'high',fx:'high',res:1,fps:60}};
let gfx={preset:'auto',renderer:'auto',custom:Object.assign({},PRESETS.high)},autoLevel='high',autoT=0,fpsEma=1/60;
try{const q=JSON.parse(localStorage.getItem(GKEY));if(q&&q.custom)gfx=q}catch(e){}
function guessLevel(){const w=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4;
 if(GL.ready&&/swiftshader|llvmpipe|software/i.test(GL.gpu||''))return'low';return w?'medium':'high'}
function applyGfx(){
 const eff=gfx.preset==='auto'?PRESETS[autoLevel]:gfx.preset==='custom'?gfx.custom:PRESETS[gfx.preset];
 GL.settings=Object.assign({},eff);if(window.FX)FX.setQ(GL.settings.fx||'high');
 const was=GLON;GLON=GL.ready&&gfx.renderer!=='2d';
 document.body.classList.toggle('gl2d',!GLON);
 if(GL.ready){GL.apply();GL.resize(cam.cw,cam.ch,cam.dpr);if(GLON&&!was&&S&&running)GL.build({M,S,CX,CY,pts,LEN,posAt,pathCv,pathBox,PS})}
 try{localStorage.setItem(GKEY,JSON.stringify(gfx))}catch(e){}
 const gs=$('gfxInfo');if(gs)gs.textContent=(GLON?'Renderer: WebGL2':GL.ready?'Renderer: Canvas 2D (wybrany)':'Renderer: Canvas 2D (WebGL2 niedostępny)')+(gfx.preset==='auto'?' · poziom auto: '+({low:'niski',medium:'średni',high:'wysoki'})[autoLevel]:'');
}
function toast(t){let e=$('toast');if(!e){e=document.createElement('div');e.id='toast';document.body.appendChild(e)}e.textContent=t;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),3500)}
function buildGfxUI(){
 const $v=id=>$(id);
 const sync=()=>{$v('gPreset').value=gfx.preset;$v('gRend').value=gfx.renderer;const c=GL.settings||PRESETS.high;$v('gShadow').value=c.shadows;$v('gWeather').checked=c.weather;$v('gGlow').checked=c.glow;$v('gVig').checked=c.vignette;$v('gPart').value=c.particles;$v('gFx').value=c.fx||'high';$v('gRes').value=String(c.res);$v('gFps').value=String(c.fps);
  document.querySelectorAll('#gfx .cu').forEach(e=>e.disabled=!GL.ready)};
 const custom=()=>{gfx.custom={shadows:$v('gShadow').value,weather:$v('gWeather').checked,glow:$v('gGlow').checked,vignette:$v('gVig').checked,particles:$v('gPart').value,fx:$v('gFx').value,res:+$v('gRes').value,fps:+$v('gFps').value};gfx.preset='custom';applyGfx();sync()};
 $v('gPreset').onchange=()=>{gfx.preset=$v('gPreset').value;if(gfx.preset==='custom')gfx.custom=Object.assign({},GL.settings);applyGfx();sync()};
 const shF=()=>$('fpsC').classList.toggle('hide',!(gfx.fps||gfx.diag));$v('gShowFps').checked=!!gfx.fps;$v('gDiag').checked=!!gfx.diag;$v('gShowFps').onchange=()=>{gfx.fps=$v('gShowFps').checked;shF();applyGfx()};$v('gDiag').onchange=()=>{gfx.diag=$v('gDiag').checked;shF();applyGfx()};shF();
 $v('gRend').onchange=()=>{gfx.renderer=$v('gRend').value;applyGfx();sync()};
 ['gShadow','gWeather','gGlow','gVig','gPart','gRes','gFps'].forEach(id=>$v(id).onchange=custom);
 const open=()=>{sync();$('gfx').classList.remove('hide');if(running&&!paused){togglePause();$('gfx').dataset.p=1}};
 const close=()=>{$('gfx').classList.add('hide');if($('gfx').dataset.p){$('gfx').dataset.p='';if(paused)togglePause()}};
 $('gear').onclick=()=>openPm();$('gearM').onclick=open;$('pmGfx').onclick=open;$('gfxClose').onclick=close;
}
let mapSel=0;const MAXW=12,UPC=[40,70,110];let wallMode=false,towerMode=false,airMode=false,hov=null,lastType=0,BOX={bx:600,by0:400,by1:330};
const wallCost=()=>25+5*S.walls.length;
const CAT={sedan:[130,.17,2],sedan2:[130,.17,2],pickup:[135,.17,2],pickup2:[130,.17,2],trailer:[190,.17,3],crates:[100,.3,1],crates2:[100,.3,1],sandbag:[120,.15,3],fence:[120,.13,3],tent:[130,.22,2],bunker:[140,.28,1],hut:[100,.3,1],hut2:[100,.3,1],hangar:[150,.2,3],genny:[90,.25,1],tank:[140,.18,2],barrier:[130,.14,3],busstop:[110,.18,2],tarp:[100,.28,1],fence2:[100,.14,2],fire:[60,.3,1],tree:[46,.2,1],tree2:[46,.2,1],dish:[80,.2,1],tower:[64,.25,1],bush:[70,.0,1]};
const DECOR_POOL=['sedan','sedan2','pickup','pickup2','trailer','crates','crates2','sandbag','sandbag','fence','tent','bunker','hut','hut2','hangar','genny','tank','barrier','busstop','tarp','fence2','fire','dish','tower'];
/* Las na brzegach: lista sprite'ów w jednym miejscu. Pliki assets/obj/<nazwa>.png ładują się opcjonalnie (brak pliku = pominięty). Waga = jak często losowany, FOREST_W = mnożnik szerokości względem CAT. */
const FOREST=[['tree_oak',3,150,.09],['tree_leaf',3,160,.08],['tree_spruce',3,180,.07],['tree_pine',2,170,.06],['tree_dead',1.5,135,.07],['tree_split',1,130,.07],['bush_green',3,44,0],['bush_pink',2,42,0],['bush_thorn',2,44,0],['bush_dry',2,40,0]],FOREST_MAX=95,FOREST_DEPTH=200;
for(const f of FOREST)for(let i=1;i<=5;i++)CAT[f[0]+i]=[f[2],0,1];
/* wybór klasy i wariantu (1-5) z dostępnych obrazków; zwraca [nazwa, wysokość bazowa, promień pnia (ułamek szerokości)] */
function pickForest(r){const av=FOREST.filter(f=>Assets.img('o_'+f[0]+'1'));if(!av.length)return null;let t=av.reduce((a,f)=>a+f[1],0)*r();let f=av[av.length-1];for(const q of av){t-=q[1];if(t<=0){f=q;break}}
 const vs=[];for(let i=1;i<=5;i++)if(Assets.img('o_'+f[0]+i))vs.push(i);return[f[0]+vs[Math.floor(r()*vs.length)],f[2],f[3]]}
function makeDecor(){
 let sd=(mapSel+1)*7919;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const out=[],obs=[];
 for(let tries=0;tries<500&&out.length<15;tries++){
  const nm=DECOR_POOL[Math.floor(r()*DECOR_POOL.length)],[w,rf,n]=CAT[nm],im=Assets.img('o_'+nm);
  const h=im?w*im.height/im.width:w*.6,x=CX+(r()*2-1)*(BOX.bx-70),y=CY-BOX.by0+60+r()*(BOX.by0+BOX.by1-120);
  const cr=w*rf,cy=y-h*.26,cs=[];
  for(let i=0;i<n;i++)cs.push({x:x+(n===1?0:(i/(n-1)-.5)*(w*.62)),y:cy,r:cr});
  let ok=true;
  for(const c of cs){
   if(inPoly(c.x,c.y)||nearestTrack(c.x,c.y).dist<c.r+72){ok=false;break}
   for(const t of S.sites)if(Math.hypot(t.x-c.x,t.y-c.y)<c.r+80){ok=false;break}
   for(const o of obs)if(Math.hypot(o.x-c.x,o.y-c.y)<o.r+c.r+34){ok=false;break}
   if(!ok)break}
  if(!ok)continue;
  out.push({nm,x,y,w,h});for(const c of cs)obs.push({x:c.x,y:c.y,r:c.r,th:c.r,hl:0,ang:0,hp:Infinity,max:1})
 }
 for(let tries=0;tries<500&&out.length<15+24;tries++){
  const pv=pickForest(r);if(!pv)break;if(!pv[0].startsWith('bush'))continue; // w głębi mapy tylko krzaki
  const nm=pv[0],im=Assets.img('o_'+nm),w=Math.round(pv[1]*(.8+r()*.4)*im.width/im.height),rf=0;
  const h=im?w*im.height/im.width:w*.6,x=CX+(r()*2-1)*(BOX.bx-50),y=CY-BOX.by0+50+r()*(BOX.by0+BOX.by1-90),cr=w*rf;
  if(inPoly(x,y)||nearestTrack(x,y).dist<64)continue;
  let ok=true;for(const t of S.sites)if(Math.hypot(t.x-x,t.y-y)<70)ok=false;
  for(const o of obs)if(Math.hypot(o.x-x,o.y-(y-h*.2))<o.r+cr+20)ok=false;
  if(!ok)continue;
  out.push({nm,x,y,w,h});if(cr>0)obs.push({x,y:y-h*.15,r:cr,th:cr,hl:0,ang:0,hp:Infinity,max:1})
 }

 // zalesiony pas przy krawędziach mapy: gęsty przy brzegu, rzedniejący ku środkowi; omija tor, bazy, miejsca wież i istniejące przeszkody.
 // Kotwica = podstawa pnia (dół sprite'a), losowa skala i odbicie lustrzane; drzewa blokują tylko pniem, krzaki wcale.
 const Bs=baseList(M);
 for(let tries=0,cnt=0;tries<3200&&cnt<FOREST_MAX;tries++){
  const pv=pickForest(r);if(!pv)break;const nm=pv[0],im=Assets.img('o_'+nm),bush=nm.startsWith('bush'),sc=.8+r()*.55;
  const h=Math.round(pv[1]*sc),w=Math.round(h*im.width/im.height),flip=r()<.5?-1:1;
  const x=CX+(r()*2-1)*(BOX.bx+40),y=CY-BOX.by0-20+r()*(BOX.by0+BOX.by1+40);
  const d=Math.min(BOX.bx-Math.abs(x-CX),y-(CY-BOX.by0),CY+BOX.by1-y); // odległość od krawędzi (ujemna = poza)
  if(d<-40||d>FOREST_DEPTH)continue;
  if(r()>Math.pow(1-(d+40)/(FOREST_DEPTH+40),1.3)*(bush?1:.9))continue;
  const cr=bush?0:Math.max(5,w*pv[2]);
  if(inPoly(x,y)||nearestTrack(x,y).dist<(bush?95:125)+cr)continue;
  if(!bush&&nearestTrack(x,y-h*.5).dist<90+w*.4)continue; // korona nie zasłania toru
  let ok=true;for(const t of S.sites)if(Math.hypot(t.x-x,t.y-y)<cr+(bush?60:80)){ok=false;break}
  if(!ok)continue;
  for(const b of Bs)if(Math.hypot(x-(CX+b.x),y-(CY+b.y))<b.bw*.55+(bush?20:40)){ok=false;break}
  if(!ok)continue;
  for(const o of obs)if(Math.hypot(o.x-x,o.y-(y-h*.1))<o.r+Math.max(cr,w*.1)+(o.hp===Infinity&&o.r>20?10:-2)){ok=false;break}
  if(!ok)continue;
  out.push({nm,x,y,w,h,flip});cnt++;if(cr>0)obs.push({x,y:y-h*.05,r:cr,th:cr,hl:0,ang:0,hp:Infinity,max:1})
 }
 S.decor=out;S.obs=obs;fieldDirty=true;
 OUTER=null;bakeOuter();
}

/* Las poza mapą: statyczna warstwa wypiekana raz do canvasu (jedna tekstura zamiast tysięcy sprite'ów), sięga poza widok przy najmniejszym zoomie.
   Drzewa z deterministycznej siatki (hash komórki), więc zmiana rozmiaru okna dokłada tylko nowe komórki; przy brzegu mapy zagęszczenie narasta płynnie (bez prostej linii). */
let OUTER=null,outerT=0;
function bakeOuter(){
 if(!S||!BOX||!baseCam||!M)return;
 const sc=baseCam.sc*.7,cy=CY+(BOX.by1-BOX.by0)/2;
 const hw=Math.min(3600,Math.max(cam.cw/sc/2+260,BOX.bx+300)),hh=Math.min(3200,Math.max(cam.ch/sc/2+260,Math.max(BOX.by0,BOX.by1)+300));
 const x0=Math.floor(CX-hw),x1=Math.ceil(CX+hw),y0=Math.floor(Math.min(cy-hh,CY-BOX.by0-300)),y1=Math.ceil(Math.max(cy+hh,CY+BOX.by1+300));
 const sig=[mapSel,BOX.bx,BOX.by0,BOX.by1,x0,x1,y0,y1].join();
 if(OUTER&&OUTER.sig===sig)return;
 if(!pickForest(()=>.5))return;
 const W=x1-x0,H=y1-y0,res=Math.min(1,Math.sqrt(5e6/(W*H)),4096/Math.max(W,H));
 const cv=document.createElement('canvas');cv.width=Math.ceil(W*res);cv.height=Math.ceil(H*res);const c=cv.getContext('2d');c.scale(res,res);c.translate(-x0,-y0);
 const CS=54,items=[];
 for(let j=Math.floor(y0/CS)-3;j<=Math.ceil((y1+60)/CS);j++)for(let i=Math.floor(x0/CS)-3;i<=Math.ceil(x1/CS);i++){
  let sd=(((i*73856093)^(j*19349663)^((mapSel+1)*83492791))>>>0)%2147483646+1;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;r();r();
  const x=(i+r())*CS,y=(j+r())*CS,d=Math.min(BOX.bx-Math.abs(x-CX),y-(CY-BOX.by0),CY+BOX.by1-y);
  if(d>-6)continue;
  if(r()>Math.min(.75,(-6-d)/140+.14))continue;
  let pv=pickForest(r);if(pv[0].startsWith('bush')&&r()<.6)pv=pickForest(r);
  const nm=pv[0],im=Assets.img('o_'+nm);if(!im)continue;
  const h=Math.round(pv[1]*(.8+r()*.55)),w=Math.round(h*im.width/im.height);
  items.push({nm,im,x,y,w,h,flip:r()<.5?-1:1});
 }
 items.sort((a,b)=>a.y-b.y);
 for(const t of items){
  const f=Assets.foot('o_'+t.nm),fy=t.y-(1-f.b)*t.h,fw=f.w*t.w,gx=t.x+(f.cx-.5)*t.w*t.flip;
  c.fillStyle='rgba(0,0,0,.4)';c.beginPath();c.ellipse(gx,fy-fw*.05,fw*.58,fw*.19,0,0,7);c.fill();
  c.save();c.translate(t.x,t.y);c.scale(t.flip,1);c.drawImage(t.im,-t.w/2,-t.h,t.w,t.h);c.restore();
 }
 c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-atop';c.fillStyle='rgba(12,9,6,.34)';c.fillRect(0,0,cv.width,cv.height);c.globalCompositeOperation='source-over';
 OUTER={cv,x0,y0,w:W,h:H,sig,n:items.length};
 if(GL.ready&&GL.setOuter)GL.setOuter(OUTER);
 }
function scheduleOuter(){clearTimeout(outerT);outerT=setTimeout(bakeOuter,120)}
function dirtTile(){
 const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');
 x.fillStyle='#7b684b';x.fillRect(0,0,n,n);let sd=11;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const blob=(px,py,rad,col)=>{for(const ox of[-n,0,n])for(const oy of[-n,0,n]){x.fillStyle=col;x.beginPath();x.ellipse(px+ox,py+oy,rad,rad*(.45+r()*.5),r()*3,0,7);x.fill()}};
 for(let i=0;i<260;i++)blob(r()*n,r()*n,6+r()*22,r()<.5?'rgba(255,235,190,.05)':'rgba(40,26,12,.07)');
 for(let i=0;i<900;i++){const q=r()<.5;blob(r()*n,r()*n,.8+r()*2.2,q?'rgba(255,240,205,.22)':'rgba(30,20,10,.3)')}
 return c;
}
let fieldDirty=true,FLD=null,FBLK=null,FX0=0,FY0=0,FW=0,FH=0;const GC=20;
function buildField(){
 FX0=CX-BOX.bx-140;FY0=CY-BOX.by0-140;FW=Math.ceil((2*BOX.bx+280)/GC);FH=Math.ceil((BOX.by0+BOX.by1+280)/GC);
 const n=FW*FH;FBLK=new Uint8Array(n);const cost=new Float32Array(n).fill(1);
 for(let j=0;j<FH;j++)for(let i=0;i<FW;i++){
  const x=FX0+(i+.5)*GC,y=FY0+(j+.5)*GC,k=j*FW+i;
  for(const o of S.obs){if(Math.hypot(x-o.x,y-o.y)<o.r+20){FBLK[k]=1;break}}
  if(!FBLK[k])for(const w of S.walls){const tx=Math.cos(w.ang),ty=Math.sin(w.ang);let t=(x-w.x)*tx+(y-w.y)*ty;t=Math.max(-w.hl,Math.min(w.hl,t));if(Math.hypot(x-(w.x+tx*t),y-(w.y+ty*t))<w.th+14){cost[k]=30;FBLK[k]=2;break}}
 }
 FLD=new Float32Array(n).fill(Infinity);
 const hp=[];for(const b of S.bases){if(!b.alive)continue;const ci=Math.floor((b.y-FY0)/GC)*FW+Math.floor((b.x-FX0)/GC);FLD[ci]=0;hp.push([0,ci])}
 const push=(d,i)=>{hp.push([d,i]);let c=hp.length-1;while(c>0){const p=(c-1)>>1;if(hp[p][0]<=hp[c][0])break;[hp[p],hp[c]]=[hp[c],hp[p]];c=p}};
 const pop=()=>{const t=hp[0],l=hp.pop();if(hp.length){hp[0]=l;let c=0;for(;;){let a=2*c+1,b=a+1,m=c;if(a<hp.length&&hp[a][0]<hp[m][0])m=a;if(b<hp.length&&hp[b][0]<hp[m][0])m=b;if(m===c)break;[hp[m],hp[c]]=[hp[c],hp[m]];c=m}}return t};
 while(hp.length){const [d,i]=pop();if(d>FLD[i])continue;const cx=i%FW,cy=(i/FW)|0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=FW||y>=FH)continue;const k=y*FW+x;if(FBLK[k]===1)continue;
   if(dx&&dy&&(FBLK[cy*FW+x]===1||FBLK[y*FW+cx]===1))continue;
   const nd=d+(dx&&dy?1.414:1)*cost[k];if(nd<FLD[k]){FLD[k]=nd;push(nd,k)}}}
 fieldDirty=false;
}
function losClear(x,y,TX,TY){const d=Math.hypot(TX-x,TY-y),n=Math.ceil(d/10);for(let q=1;q<n;q++){const px=x+(TX-x)*q/n,py=y+(TY-y)*q/n,i=Math.floor((px-FX0)/GC),j=Math.floor((py-FY0)/GC);if(i<0||j<0||i>=FW||j>=FH)return true;if(FBLK[j*FW+i])return false}return true}
function flowDir(e,ux,uy){
 e.losT=(e.losT||0)-1;
 if(e.losT<=0){e.los=losClear(e.x,e.y,tgtOf(e).x,tgtOf(e).y);e.losT=8+Math.floor(Math.random()*6)}
 if(e.los)return[ux,uy];
 const i=Math.floor((e.x-FX0)/GC),j=Math.floor((e.y-FY0)/GC);
 if(i<0||j<0||i>=FW||j>=FH)return[ux,uy];
 let best=FLD[j*FW+i],bi=i,bj=j;
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const x=i+dx,y=j+dy;if(x<0||y<0||x>=FW||y>=FH)continue;const v=FLD[y*FW+x];if(v<best){best=v;bi=x;bj=y}}
 if(best===Infinity||(bi===i&&bj===j))return[ux,uy];
 const tx=FX0+(bi+.5)*GC-e.x,ty=FY0+(bj+.5)*GC-e.y,l=Math.hypot(tx,ty)||1;
 return[tx/l,ty/l];
}
let pathCv=null,pathBox=null,PS=1;
function buildPathCache(){
 const pad=70;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of pts){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}
 x0-=pad;y0-=pad;x1+=pad;y1+=pad;PS=Math.min(2,3800/Math.max(x1-x0,y1-y0));const c=document.createElement('canvas');c.width=Math.ceil((x1-x0)*PS);c.height=Math.ceil((y1-y0)*PS);
 const x=c.getContext('2d');x.scale(PS,PS);x.translate(-x0,-y0);x.imageSmoothingQuality='high';
 const trace=()=>{x.beginPath();pts.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.lineJoin='round';x.lineCap='round'};
 trace();x.strokeStyle='rgba(38,26,14,.5)';x.lineWidth=60;x.shadowColor='rgba(38,26,14,.8)';x.shadowBlur=16;x.stroke();x.shadowBlur=0;
 x.save();const ta=Assets.img('path_a'),tb=Assets.img('path_b');
 trace();{const pa=x.createPattern(ta||dirtTile(),'repeat');if(ta&&pa.setTransform)pa.setTransform(new DOMMatrix().scale(256/ta.width));x.strokeStyle=pa}x.lineWidth=52;x.stroke();
 if(tb){trace();x.globalAlpha=.35;{const pb=x.createPattern(tb,'repeat');if(pb.setTransform)pb.setTransform(new DOMMatrix().scale(256/tb.width));x.strokeStyle=pb}x.lineWidth=40;x.stroke();x.globalAlpha=1}
 trace();x.strokeStyle='rgba(130,95,50,.22)';x.lineWidth=52;x.stroke();
 trace();x.strokeStyle='rgba(255,235,190,.10)';x.lineWidth=26;x.stroke();
 trace();x.strokeStyle='rgba(30,20,10,.22)';x.lineWidth=52;x.setLineDash([2,9]);x.stroke();x.restore();
 pathCv=c;pathBox=[x0,y0];
}
const mkSite=(x,y)=>({x,y,u:null,v:Tower.key(x,y,CX,CY)});
function makeSites(){
 if(M.sites)return M.sites.map(p=>mkSite(CX+p[0],CY+p[1]));const a=M.hw-M.r,b=M.hh-M.r,d=(M.r+52)*.7071,o=[];for(const sx of[-1,1])for(const sy of[-1,1])o.push(mkSite(CX+sx*(a+d),CY+sy*(b+d)));return o}
function inPoly(x,y){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function wallOK(x,y){
 if(!S||S.walls.length>=MAXW)return false;
 if(Math.abs(x-CX)>BOX.bx-50||y<CY-BOX.by0+50||y>CY+BOX.by1-50)return false;
 if(nearestTrack(x,y).dist<46)return false;
 for(const b of baseList(M))if(Math.hypot(x-(CX+b.x),y-(CY+b.y+b.fy*.2))<b.reach+14)return false;
 if(M.cluster)for(const c of M.cluster)if(Math.hypot(x-(CX+c[1]),y-(CY+c[2]-c[3]*.15))<c[3]*.42+30)return false;
 for(const t of S.sites)if(Math.hypot(t.x-x,t.y-y)<66)return false;
 for(const w of S.walls)if(Math.hypot(w.x-x,w.y-y)<56)return false;
 for(const o of S.obs)if(Math.hypot(o.x-x,o.y-y)<o.r+40)return false;
 return true}
function placeWall(x,y){fieldDirty=true;
 if(!running||paused||S.state==='over'||S.state==='cards')return false;
 const c=wallCost();if(S.gold<c||!wallOK(x,y))return false;
 S.gold-=c;Sfx.play('wallbuild');Meta.ev('wall');S.walls.push({x,y,ang:WORI[wDir],hl:38,th:9,hp:120*S.m.wallhp,max:120*S.m.wallhp,o:wDir,st:wSty});
 S.fx.push({x,y,r:30,t:.25,col:'#ffb629',ring:1});updShop();return true}
const tCost=s=>Tower.cost(s,cost);
function placeTower(t,site){
 t=Tower.TYPE; // na wieży zawsze stoi Snajper
 if(!running||paused||S.state==='over'||S.state==='cards'||site.u)return false;
 const c=tCost(S);if(S.gold<c)return false;
 S.gold-=c;S.bought++;Sfx.play('buy');Meta.ev('tower');
 const u={type:t,lvl:1,fixed:true,site,cd:.3,aim:0,x:site.x+Tower.dx(site.v),y:site.y+Tower.GY0-Tower.dk(site.v)-Math.round(66*.45),flash:0,up:0};site.u=u;S.units.push(u);
 S.fx.push({x:site.x,y:site.y,r:30,t:.25,col:'#ffb629',ring:1});updShop();return true}
function upgrade(){
 if(!sel||!S||!S.units.includes(sel))return;const c=UPC[sel.up||0];if(c==null||S.gold<c)return;
 S.gold-=c;sel.up=(sel.up||0)+1;Sfx.play('merge');S.fx.push({x:sel.x,y:sel.y,r:30,t:.25,col:'#6fe3ff',ring:1});updShop()}
const SELLK=.6;
function unitVal(u){let v=UNITS[u.type].cost*Math.pow(2,u.lvl-1);for(let i=0;i<(u.up||0);i++)v+=UPC[i];if(u.fixed)v+=Tower.EXTRA;return v}
const sellVal=u=>Math.round(unitVal(u)*SELLK);
function sell(){
 if(!sel||!S||!S.units.includes(sel)||S.state==='over')return;const u=sel,v=sellVal(u);
 S.gold+=v;if(u.site)u.site.u=null;S.units.splice(S.units.indexOf(u),1);Sfx.play('wallbuild');
 S.fx.push({x:u.x,y:u.y,r:30,t:.25,col:'#ffd23c',ring:1});sel=null;updShop();toast('Sprzedano: +'+v+' ZŁ')}
function addUnit(s,type,free){
 if(beltN(s)>=MAXU)return false;
 let best=0,bd=-1;
 for(let i=0;i<60;i++){const d=LEN*i/60;let md=1e9;
  for(const u of s.units){if(u.fixed)continue;let q=Math.abs(u.d-d);q=Math.min(q,LEN-q);md=Math.min(md,q)}
  if(md>bd){bd=md;best=d}}
 s.units.push({type,lvl:1,d:best,cd:rnd(0,.5),aim:0,x:0,y:0,flash:0});
 return true;
}
function nearestTrack(x,y){let bi=0,bd=1e9;for(let i=0;i<pts.length;i+=2){const d=(pts[i][0]-x)**2+(pts[i][1]-y)**2;if(d<bd){bd=d;bi=i}}return{d:cum[bi],x:pts[bi][0],y:pts[bi][1],dist:Math.sqrt(bd)}}
function slotFree(d){for(const u of S.units){if(u.fixed)continue;const q=Math.abs(((u.d%LEN)+LEN)%LEN-d);if(Math.min(q,LEN-q)<70)return false}return true}
function placeAt(t,d){
 if(!running||paused||S.state==='over'||S.state==='cards')return false;
 const c=cost(S,t);
 if(S.gold<c||beltN(S)+S.pend.length>=MAXU||!slotFree(d))return false;
 S.gold-=c;S.bought++;lastType=t;Sfx.play('buy');
 const p=posAt(d);S.units.push({type:t,lvl:1,d,cd:.3,aim:0,x:p[0],y:p[1],flash:0});S.fx.push({x:p[0],y:p[1],r:26,t:.25,col:'#ffb629',ring:1});
 updShop();return true;
}
function buy(t){
 if(!running||paused||S.state==='over'||!Meta.unitOpen(t))return;
 const c=cost(S,t);
 if(S.gold<c||beltN(S)+S.pend.length>=MAXU)return;
 lastType=t;Sfx.play('buy');S.gold-=c;S.bought++;S.pend.push(t);updShop();
}
function startWave(){
 S.wave++;S.state='wave';Meta.ev('wave',S.wave);
 const w=S.wave,wp=wavePool(w),zomb=wp.zomb,mod=S.plan[w],pool=wp.pool,kinds=wp.kinds,cm=wp.cm;
 S.spMul=1;let hpm=1;
 if(mod==='rush'){S.spMul=.6;hpm=.85}else if(mod==='horde'){S.spMul=.55;hpm=.8}else if(mod==='armor'){S.spMul=1.3;hpm=1.15}
 const n=Math.round((6+w*3)*cm*(M.multi?1.35:1)),list=[];
 for(let i=0;i<n;i++){
  const k=Math.min(kinds-1,Math.floor(Math.pow(Math.random(),.7)*kinds));
  list.push(pool[k]);
 }
 if(w===LASTWAVE)list.splice(Math.floor(list.length/2),0,9);
 if(mod==='mini')for(let i=0;i<(w>=8?2:1);i++)list.splice(Math.floor(list.length*(.35+.3*i)),0,10);
 S.qa=null;
 if(w===1){ // fala 1: scenariusz, wrogowie z różnych stron w kolejnych grupach
  const P=Math.PI,seq=[[0,5,P],[1,4,0],[4,3,-P/2],[2,1,P/2]],ks=[],as=[];
  for(const [k,c,a] of seq)for(let i=0;i<c;i++){ks.push(k);as.push(a+rnd(-.35,.35))}
  list.length=0;list.push(...ks.reverse());S.qa=as.reverse();
 }
 if(mod==='sides'){const P=Math.PI*2,b=Math.random()*P,as=[];for(let i=0;i<list.length;i++)as.push(b+Math.floor(i/Math.ceil(list.length/3))*P/3+rnd(-.3,.3));list.sort(()=>Math.random()-.5);S.qa=as.reverse()}
 S.weather.at=Math.random()<.4?6+Math.random()*18:0;S.queue=list;S.spawnT=0;S.hpMul=(1+(w-1)*.18)*hpm;
 if(mod==='fog'){S.weather.type='fog';S.weather.t=0;S.weather.dur=40;S.weather.at=0}
 Sfx.play('wave');S.banner={t:2.6,txt:w===LASTWAVE?'Fala 10: BOSS!':w===1?'Fala 1: z dwóch stron!':'Fala '+w+': '+(zomb?'Zombie':'Szabrownicy')+(mod&&MODS[mod]?' · '+MODS[mod].n.toUpperCase():'')};
}
function spawn(k,ang){
 const x0=CX-BOX.bx+20,y0=CY-BOX.by0+20,x1=CX+BOX.bx-20,y1=CY+BOX.by1-20;
 const a=ang==null?Math.random()*Math.PI*2:ang,dx=Math.cos(a),dy=Math.sin(a);
 if(M.multi){const x=CX+dx*(M.hw+120),y=CY+dy*(M.hh+120),e=ENEMIES[k],hp=e.hp*S.hpMul;S.enemies.push({k,x,y,hp,max:hp,sp:e.sp*rnd(.9,1.1),slowT:0,side:Math.random()<.5?-1:1});return}
 let t=1e9;
 if(dx>0)t=Math.min(t,(x1-CX)/dx);else if(dx<0)t=Math.min(t,(x0-CX)/dx);
 if(dy>0)t=Math.min(t,(y1-CY)/dy);else if(dy<0)t=Math.min(t,(y0-CY)/dy);
 t=Math.max(M.hw+150,Math.min(t,680));
 const x=CX+dx*t,y=CY+dy*t;
 const e=ENEMIES[k];
 const hp=e.hp*S.hpMul;
 S.enemies.push({k,x,y,hp,max:hp,sp:e.sp*rnd(.9,1.1),slowT:0,side:Math.random()<.5?-1:1});
}
function uStat(u){
 const b=UNITS[u.type],L=u.lvl-1,m=S.m;
 const up=u.up||0,tw=u.fixed?1:0;
 return {dmg:b.dmg*Math.pow(1.9,L)*m.dmg*(1+.2*up)*(tw?1.15:1),rate:b.rate*Math.pow(.88,L)*Math.pow(.93,up)/m.rate,range:b.range*(1+.08*L)*(1+.08*up)*(tw?1.25:1)*m.range};
}
function hit(e,dmg,slow){
 if(Math.random()<S.m.crit)dmg*=2;
 const a=ENEMIES[e.k].arm;
 e.hp-=Math.max(1,dmg-a);Sfx.play('hit');
 if(slow)e.slowT=1.6;
 e.flash=.08;EnemyAnim.onHit(e);FX.hit(e.x,e.y,ENEMIES[e.k].col,dmg,slow);
}
function boom(x,y,r,dmg,slow,col){
 S.fx.push({x,y,r,t:.25,col});FX.explode(x,y,r,col);Sfx.play('boom');
 for(const e of S.enemies){if(Math.hypot(e.x-x,e.y-y)<r+ENEMIES[e.k].r)hit(e,dmg,slow)}
}

/* ---------- aktualizacja ---------- */
function update(dt){
 const s=S,m=s.m;FX.update(dt);
 if(s.banner){s.banner.t-=dt;if(s.banner.t<=0)s.banner=null}
 {const wz=s.weather;if(wz.type){wz.t+=dt;if(wz.t>wz.dur)wz.type=null}
  else if(s.state==='wave'&&wz.at>0){wz.at-=dt;if(wz.at<=0){wz.type=['rain','dust','fog'][Math.floor(Math.random()*3)];wz.t=0;wz.dur=14+Math.random()*16}}}
 if(s.state==='countdown'){if(!s.hold)s.cd-=dt;if(s.cd<=0)startWave()}
 // pas
 for(const u of s.units){
  u.flash=Math.max(0,u.flash-dt);u.aimT=Math.max(0,(u.aimT||0)-dt);u.rec=Math.max(0,(u.rec||0)-dt*5);if(u.fixed)continue;
  u.d+=45*m.belt*dt; // wybrany strażnik nie staje: przyciski (#ufl) podążają za nim
  const p=posAt(u.d),p2=posAt(u.d+8);u.x=p[0];u.y=p[1];if(Math.abs(p2[0]-p[0])>1.5)u.mv=p2[0]<p[0]?-1:1;
 }
 s.air=Math.max(0,s.air-dt);
 if(s.strikes&&s.strikes.length){for(const k of s.strikes){k.t-=dt;if(k.t<=0&&!k.done){k.done=1;boom(k.x,k.y,k.r,k.dmg,0,'#ffb629')}}s.strikes=s.strikes.filter(k=>!k.done)}
 // spawn
 if(s.state==='wave'&&s.queue.length){
  s.spawnT-=dt;
  if(s.spawnT<=0){spawn(s.queue.pop(),s.qa?s.qa.pop():undefined);s.spawnT=Math.max(.14,(.7-s.wave*.04)*(s.spMul||1))}
 }
 // wystawianie kupionych strażników na punkcie startu
 if(s.pend.length){let free=true;for(const u of s.units){if(u.fixed)continue;const q=((u.d%LEN)+LEN)%LEN;if(Math.min(q,LEN-q)<95)free=false}
  if(free){const t=s.pend.shift(),p=posAt(0);s.units.push({type:t,lvl:1,d:0,cd:.3,aim:0,x:p[0],y:p[1],flash:0});s.fx.push({x:p[0],y:p[1],r:26,t:.25,col:'#ffb629',ring:1})}}
 // wrogowie
 const blk=s.walls.concat(s.obs);
 if(fieldDirty||!FLD)buildField();
 for(const e of s.enemies){
  const def=ENEMIES[e.k];
  e.slowT=Math.max(0,e.slowT-dt);e.flash=Math.max(0,(e.flash||0)-dt);
  const f=e.slowT>0?1-m.slow:1;
  {let bd=1e9,bb=null;for(const b of s.bases){if(!b.alive)continue;const q=(b.x-e.x)**2+(b.y-e.y)**2;if(q<bd){bd=q;bb=b}}e.tb=bb||s.core}
  const tb=e.tb,dx=tb.x-e.x,dy=tb.y-e.y,d=Math.hypot(dx,dy);
  let ux=dx/d,uy=dy/d;
  [ux,uy]=flowDir(e,ux,uy);
  e.ux=e.ux===undefined?ux:e.ux+(ux-e.ux)*Math.min(1,dt*7);e.uy=e.uy===undefined?uy:e.uy+(uy-e.uy)*Math.min(1,dt*7);
  {const l=Math.hypot(e.ux,e.uy)||1;ux=e.ux/l;uy=e.uy/l}
  e.x+=ux*e.sp*f*dt;e.y+=uy*e.sp*f*dt;e.tr=(e.tr||0)+e.sp*f*dt;if(Math.abs(ux)>.05)e.face=ux<0?-1:1;
  for(const w of blk){
   if(w.hp<=0)continue;
   const tx=Math.cos(w.ang),ty=Math.sin(w.ang);
   let t=(e.x-w.x)*tx+(e.y-w.y)*ty;t=Math.max(-w.hl,Math.min(w.hl,t));
   const qx=w.x+tx*t,qy=w.y+ty*t,vx=e.x-qx,vy=e.y-qy,od=Math.hypot(vx,vy)||.01,R=w.th+def.r*.5+8;
   if(od<R){e.x+=vx/od*(R-od);e.y+=vy/od*(R-od);w.hp-=(e.k>=9?(e.k===9?22:15):def.r>12?5:3)*dt;if(w.hp<1e8)e.hitW=.6}
  }
  e.stT=(e.stT||0)+dt;e.hitW=Math.max(0,(e.hitW||0)-dt);
  if(e.stT>=1){const mv=Math.hypot(e.x-(e.sx||e.x),e.y-(e.sy||e.y));e.stuck=mv<9&&!e.hitW?(e.stuck||0)+1:0;e.sx=e.x;e.sy=e.y;e.stT=0;
   if(e.stuck>=5){e.hp=-999;e.reached=true;s.fx.push({x:e.x,y:e.y,r:20,t:.25,col:'#888'})}}
  if(d<tb.reach+def.r*.3){tb.hp-=e.k>=9?(e.k===9?30:20):(def.r>12?4:2);e.hp=-999;e.reached=true;FX.baseHit(tb.x,tb.y);s.fx.push({x:tb.x,y:tb.y,r:34,t:.2,col:'#ff5d73'});
   if(tb.hp<=0&&!tb.main&&tb.alive){tb.hp=0;tb.alive=false;fieldDirty=true;FX.explode(tb.x,tb.y,95,'#ff8a3c',true);s.fx.push({x:tb.x,y:tb.y,r:90,t:.5,col:'#ff8a3c'});Sfx.play('lose');toast('Utracono placówkę: '+tb.n+'!');{const rb=ruinBox(tb);if(rb)FX.ruinFire(rb.cx,rb.bottom,rb.w);if(GLON)GL.baseDead(s.bases.indexOf(tb),rb)}}}
 }
 for(const w of s.walls)if(w.hp<=0){FX.debris(w.x,w.y,'#a98657');s.fx.push({x:w.x,y:w.y,r:36,t:.25,col:'#c8a06a'});Sfx.play('wallbreak')}
 if(s.walls.some(w=>w.hp<=0))fieldDirty=true;
 s.walls=s.walls.filter(w=>w.hp>0);
 // jednostki strzelają
 for(const u of s.units){
  const b=UNITS[u.type],st=uStat(u);
  u.cd-=dt;
  if(u.cd>0)continue;
  let tgt=null,bd=1e9;
  for(const e of s.enemies){if(e.hp<=0)continue;const d=Math.hypot(e.x-u.x,e.y-u.y)-ENEMIES[e.k].r;if(d<st.range&&d<bd){bd=d;tgt=e}}
  if(!tgt)continue;
  u.cd=st.rate;u.aim=Math.atan2(tgt.y-u.y,tgt.x-u.x);u.face=Math.cos(u.aim)<0?-1:1;u.flash=.08;u.aimT=.8;u.rec=1;
  if(b.aura){
   s.fx.push({x:u.x,y:u.y,r:st.range,t:.12,col:b.col,ring:1});
   for(const e of s.enemies)if(e.hp>0&&Math.hypot(e.x-u.x,e.y-u.y)<st.range+ENEMIES[e.k].r){hit(e,st.dmg);FX.spark(e.x+rnd(-6,6),e.y+rnd(-4,8));s.fx.push({x:e.x+rnd(-6,6),y:e.y+rnd(-4,8),r:3+Math.random()*3,t:.12,col:'#ffd27a'})} // iskry spod piły
  }else{
   Sfx.play('shoot');FX.muzzle(u.x+Math.cos(u.aim)*24,u.y+Math.sin(u.aim)*14-6,u.aim,b.col,u.type);s.shots.push({sx:u.x+Math.cos(u.aim)*24,sy:u.y+Math.sin(u.aim)*14-6,x:u.x+Math.cos(u.aim)*24,y:u.y+Math.sin(u.aim)*14-6,t:tgt,tx:tgt.x,ty:tgt.y,sp:b.sp,dmg:st.dmg,splash:b.splash?b.splash*m.splash:0,slow:b.slow,col:b.col,ut:u.type});
  }
 }
 // pociski
 for(const p of s.shots){
  if(p.t&&p.t.hp>0){p.tx=p.t.x;p.ty=p.t.y}
  const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),st=p.sp*dt;
  if(p.tot==null)p.tot=d||1;p.z=p.splash?Math.max(0,4*34*(1-d/p.tot)*(d/p.tot)):0;FX.trail(p,dt);
  if(d<=st+3){
   p.done=true;
   if(p.splash)boom(p.tx,p.ty,p.splash,p.dmg,p.slow,p.col);
   else if(p.t&&p.t.hp>0)hit(p.t,p.dmg,p.slow);
  }else{p.x+=dx/d*st;p.y+=dy/d*st}
 }
 // śmierć
 for(const e of s.enemies)if(e.hp<=0&&!e.reached&&!e.dead){e.dead=true;s.kills++;Meta.ev('kill',e.k);s.gold+=Math.round(ENEMIES[e.k].gold*m.gold);FX.death(e.x,e.y,ENEMIES[e.k].r,ENEMIES[e.k].col,e.k>=9,e.k);FX.text(e.x,e.y-ENEMIES[e.k].r,'+'+Math.round(ENEMIES[e.k].gold*m.gold));s.fx.push({x:e.x,y:e.y,r:ENEMIES[e.k].r+6,t:.2,col:ENEMIES[e.k].col})}
 for(const e of s.enemies)if(e.hp<=0&&!e.reached)s.dying.push({k:e.k,x:e.x,y:e.y,face:e.face||1,t:0,af:e.af});
 for(const q of s.dying)q.t+=dt;s.dying=s.dying.filter(q=>q.t<(q.af&&q.af.t.DT||.8));
 s.enemies=s.enemies.filter(e=>e.hp>0);
 s.shots=s.shots.filter(p=>!p.done);
 for(const f of s.fx)f.t-=dt;
 s.fx=s.fx.filter(f=>f.t>0);
 // koniec?
 if(s.core.hp<=0){s.core.hp=0;finish(false);return}
 if(s.state==='wave'&&!s.queue.length&&!s.enemies.length){
  if(s.wave>=LASTWAVE){finish(true);return}
  waveEnd(s);showCards();
 }
}
function waveEnd(s){
 let g=0;for(const b of s.bases){if(b.main||!b.alive)continue;g+=12;b.hp=Math.min(b.max,b.hp+b.max*.3)}
 if(g){s.gold+=g;toast('Placówki: +'+g+' ZŁ i naprawa 30%')}
 if(s.plan[s.wave]==='fog'){s.gold+=10}
 if(s.m.regen)s.core.hp=Math.min(s.core.max,s.core.hp+s.core.max*s.m.regen)
}

/* ---------- UI ---------- */
function finish(win){
 S.state='over';running=false;Sfx.play(win?'win':'lose');Meta.end(win,S.wave,S.core.hp>=S.core.max);
 $('endT').textContent=win?'Zwycięstwo!':(M.multi?'Główna baza zniszczona':'Rdzeń zniszczony');
 $('endT').style.color=win?'#9bff6f':'#ff5d73';
 $('endS').textContent=(win?'Przetrwałeś wszystkie 10 fal. ':'Dotarłeś do fali '+S.wave+'. ')+'Pokonani wrogowie: '+S.kills+'.';
 S.score=S.wave*100+S.kills*2+(win?Math.round(S.core.hp)*5+S.bases.filter(b=>!b.main&&b.alive).length*150:0);
 $('endS').textContent+=' Wynik: '+S.score+'.';
 $('nameRow').classList.remove('hide');$('board').innerHTML='';
 $('end').classList.remove('hide');
}
function renderBoard(el,res){
 if(!res.list.length){el.innerHTML='';return}
 el.innerHTML='<b>'+(res.global?'Najlepsze wyniki (globalne)':'Najlepsze wyniki (na tym urządzeniu)')+'</b>'+
  res.list.slice(0,10).map((r,i)=>'<div>'+(i+1)+'. '+String(r.name).replace(/[<>&]/g,'')+' — '+r.score+' (fala '+r.wave+')</div>').join('');
}
async function refreshMenuBoard(){buildMaps();renderBoard($('menuBoard'),await Scores.top())}
$('saveScore').onclick=async()=>{
 const n=($('pname').value||'Gracz').slice(0,14);$('nameRow').classList.add('hide');
 await Scores.submit(n,S.score,S.wave);renderBoard($('board'),await Scores.top());
};
function showCards(){
 S.state='cards';
 const pool=CARDS.slice().sort(()=>Math.random()-.5).slice(0,3);
 const box=$('cards');box.innerHTML='<h2>Fala '+S.wave+' odparta. Wybierz kartę</h2>';{const nm=S.wave<LASTWAVE?MODS[S.plan[S.wave+1]]:null,hd=document.createElement('p');hd.style.cssText='width:100%;margin:0 0 4px;font-size:1.1rem';hd.innerHTML='Następna fala '+(S.wave+1)+': '+(nm?'<b style="color:'+nm.c+'">'+nm.n.toUpperCase()+'</b> — '+nm.d:'zwykła ('+(wavePool(S.wave+1).zomb?'zombie':'szabrownicy')+')');box.appendChild(hd)}
 for(const c of pool){
  const b=document.createElement('button');b.className='card';
  b.innerHTML='<b></b><span></span>';b.firstChild.textContent=c.n;b.lastChild.textContent=c.d;
  b.onclick=()=>{c.f(S.m,S);box.classList.add('hide');S.cards=(S.cards||0)+1;S.state='countdown';S.cd=2.5;S.gold+=15;updShop()};
  box.appendChild(b);
 }
 box.classList.remove('hide');
}
function buildMaps(){
 const box=$('maps');box.innerHTML='';
 MAPS.forEach((m,i)=>{
  const b=document.createElement('button');b.className='map'+(i===mapSel?' on':'');
  b.innerHTML='<img src="assets/'+m.base+'.png" alt=""><b></b><span></span>';
  b.querySelector('b').textContent=m.n;b.querySelector('span').textContent=m.d;
  const lk=Meta.cond('map',i);if(lk){b.classList.add('lock');b.querySelector('span').textContent='🔒 Odblokuj: '+lk}
  b.onclick=()=>{if(lk){toast('Mapa zablokowana: '+lk);return}mapSel=i;buildMaps()};box.appendChild(b);
 });
}
function seg(n,tot){let h='';for(let i=0;i<tot;i++)h+='<i'+(i<n?' class="on"':'')+'></i>';return h}
function buildBar(){
 const sh=$('bar');sh.innerHTML='';
 UNITS.forEach((u,i)=>{
  const b=document.createElement('button');b.className='slot';b.dataset.i=i;
  b.innerHTML='<span class="k">'+(i+1)+'</span><img src="assets/portrait_'+i+'.jpg" alt=""><span class="c"></span>';
  b.onpointerdown=e=>{if(b.disabled||!running||paused||!Meta.unitOpen(i))return;if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();drag={i,sx:e.clientX,sy:e.clientY,moved:false,ok:false,snap:null};};
 const show=()=>{const t=$('tip'),st=u,lk=Meta.cond('unit',i);t.innerHTML='<div class="th"><img src="assets/portrait_'+i+'.jpg" alt=""><b>'+u.n.toUpperCase()+'</b><span>'+(S?cost(S,i):u.cost)+' ZŁ</span></div><p>'+DESC[i]+(lk?'</p><p style="color:#ffb629">🔒 Odblokuj: '+lk:'')+'</p>';t.classList.remove('hide')};
  b.onmouseenter=show;b.onmouseleave=()=>$('tip').classList.add('hide');
  sh.appendChild(b);
 });
 {const b2=$('bar2');b2.innerHTML='';
  WSN.forEach((nm,k)=>{const b=document.createElement('button');b.className='wb';b.dataset.w=k;
   b.innerHTML='<img src="" alt=""><span class="t"><span>'+nm.toUpperCase()+'</span><span class="c"></span></span>';
   b.onpointerdown=e=>{if(b.disabled||!running||paused)return;if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();const was=wallMode&&wSty===k;wSty=k;drag={i:6,wall:true,sty:k,was,sx:e.clientX,sy:e.clientY,moved:false,ok:false,snap:null};wallUI()};
   b.onmouseenter=()=>{const t=$('tip'),d=['Worki z piaskiem: tanie, średnia wytrzymałość.','Płot: lekki, szybko pęka.','Betonowa zapora: solidna przeszkoda.'][k];t.innerHTML='<div class="th"><img src="'+b.querySelector('img').src+'" alt=""><b>BARYKADA: '+nm.toUpperCase()+'</b><span>'+(S?wallCost():25)+' ZŁ</span></div><p>'+d+' Zombie muszą ją zniszczyć lub obejść. Stawiaj też w środku pętli, wokół bazy (maks. '+MAXW+'). Kliknij uszkodzoną, by naprawić.</p>';t.classList.remove('hide')};
   b.onmouseleave=()=>$('tip').classList.add('hide');b2.appendChild(b)});
  const tb=document.createElement('button');tb.className='wb';tb.id='bTow';
  tb.innerHTML='<img src="assets/unit_0.png" alt=""><span class="t"><span>WIEŻA</span><span class="c"></span></span>';
  tb.onclick=()=>{if(tb.disabled||!running||paused)return;setMode(towerMode?'':'t')};
  tb.onmouseenter=()=>{const t=$('tip');t.innerHTML='<div class="th"><img src="assets/unit_'+Tower.TYPE+'.png" alt=""><b>WIEŻA SNAJPERA</b><span>'+(S?tCost(S):UNITS[Tower.TYPE].cost+Tower.EXTRA)+' ZŁ</span></div><p>Kliknij, aby podświetlić wolne pola, potem kliknij pole. Na platformie stoi Snajper (daleki zasięg, bonus wieży). Koszt: Snajper + '+Tower.EXTRA+' ZŁ.</p>';t.classList.remove('hide')};
  tb.onmouseleave=()=>$('tip').classList.add('hide');b2.appendChild(tb);
  const ab=document.createElement('button');ab.className='wb';ab.id='bAir';
  ab.innerHTML='<img src="assets/unit_3.png" alt=""><span class="t"><span>NALOT</span><span class="c"></span></span>';
  ab.onclick=()=>{if(ab.disabled||!running||paused)return;setMode(airMode?'':'a')};
  ab.onmouseenter=()=>{const t=$('tip');t.innerHTML='<div class="th"><img src="assets/unit_3.png" alt=""><b>NALOT</b><span>'+(S?airCost():70)+' ZŁ</span></div><p>Kliknij, potem wskaż miejsce na mapie: po chwili spada seria bomb raniąca wrogów w okolicy. Przeładowanie '+AIRCD+' s. Klawisz 9.</p>';t.classList.remove('hide')};
  ab.onmouseleave=()=>$('tip').classList.add('hide');b2.appendChild(ab);
  const hb=document.createElement('button');hb.className='wb';hb.id='bRep';
  hb.innerHTML='<img src="assets/'+M.base+'.png" alt=""><span class="t"><span>NAPRAW</span><span class="c"></span></span>';
  hb.onclick=repairBase;
  hb.onmouseenter=()=>{const t=$('tip');t.innerHTML='<div class="th"><b>NAPRAWA BAZY</b><span>'+repCost()+' ZŁ</span></div><p>Przywraca 30 punktów życia bazy. Klawisz 0.</p>';t.classList.remove('hide')};
  hb.onmouseleave=()=>$('tip').classList.add('hide');b2.appendChild(hb);
  const rb=document.createElement('button');rb.className='wb rot';rb.id='bRot';rb.title='Obróć barykadę (R)';rb.onclick=()=>rotWall(1);b2.appendChild(rb)}
 $('bUp').onclick=upgrade;$('bSell').onclick=sell;$('fUp').onclick=upgrade;$('fSell').onclick=sell;wallUI();
 $('bP').onclick=togglePause;
 $('pmRes').onclick=closePm;$('vM').oninput=e=>Sfx.setVol('m',e.target.value/100);$('vS').oninput=e=>{Sfx.setVol('s',e.target.value/100)};$('vS').onchange=()=>Sfx.play('click');
 $('pmMenu').onclick=()=>{const b=$('pmMenu');if(b.textContent!=='Na pewno? Postęp przepadnie'){b.textContent='Na pewno? Postęp przepadnie';return}$('pm').classList.add('hide');$('pm').dataset.p='';paused=false;$('bP').textContent='Pauza';running=false;Sfx.music('menu');refreshMenuBoard();$('menu').classList.remove('hide')};
 const upM=()=>{$('bM').textContent=Sfx.muted?'🔇 Dźwięk: wył.':'🔊 Dźwięk: wł.';$('spk').textContent=Sfx.muted?'🔇':'🔊'};
 $('bM').onclick=()=>{Sfx.toggle();upM()};$('spk').onclick=()=>{Sfx.toggle();upM()};upM();
 document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.ov button'))Sfx.play('click')});
 $('bS').onclick=()=>{speed=speed===1?2:1;$('bS').textContent='Tempo x'+speed};
 $('bGo').onclick=()=>{if(running&&S&&S.state==='countdown'){S.hold=false;S.cd=0}};
}
function wavePool(w){
 const zomb=w%2===1;let pool=zomb?[0,1,2,3,4]:[5,6,7,8],kinds=Math.min(pool.length,2+Math.floor(w/2));
 const mod=S&&S.plan&&S.plan[w];
 if(mod==='rush'){pool=zomb?[1,4]:[6,5];kinds=2}
 else if(mod==='horde'){pool=zomb?[0,4,1]:[5,8,6];kinds=3}
 else if(mod==='armor'){pool=zomb?[2,3]:[7,8];kinds=2}
 return{zomb,pool,kinds,cm:mod==='rush'?1.3:mod==='horde'?1.7:mod==='armor'?.6:1}}
let wSig='';
function updHud(){
 if(!S)return;
 $('oMap').textContent=M.n.toUpperCase();
 const done=S.wave-(S.state==='wave'?1:0);
 $('t1').textContent='Przetrwaj '+LASTWAVE+' fal ('+Math.max(0,done)+'/'+LASTWAVE+')';
 $('t3').textContent='(Opcjonalnie) Pokonaj 80 wrogów ('+Math.min(S.kills,80)+'/80)';
 $('c3').className='cb'+(S.kills>=80?' ok':'');
 $('sGold').textContent=S.gold;$('sU').textContent=(beltN(S)+S.pend.length)+'/'+MAXU+' · W '+S.sites.filter(t=>t.u).length+'/'+S.sites.length;
 // fala
 const w=S.state==='wave'||S.state==='over'?S.wave:S.wave+1,wp=wavePool(Math.max(1,w));
 {const mo=MODS[S.plan[Math.min(LASTWAVE,Math.max(1,w))]];$('wTab').innerHTML='FALA <b>'+Math.min(LASTWAVE,Math.max(1,w))+' / '+LASTWAVE+'</b> &nbsp;·&nbsp; '+(wp.zomb?'ZOMBIE':'SZABROWNICY')+(mo?' &nbsp;·&nbsp; <span style="color:'+mo.c+'">'+mo.n.toUpperCase()+'</span>':'');$('wTab').title=mo?mo.n+': '+mo.d:''}
 if(!$('wList').children.length){for(let k=0;k<11;k++){const d=document.createElement('div');d.className='wp '+(k<5?'z':'');d.innerHTML='<img src="assets/enemy_'+k+'.png" alt=""><i></i>';d.style.display='none';$('wList').appendChild(d)}}
 const cnt={};
 if(S.state==='wave'){for(const k of S.queue)cnt[k]=(cnt[k]||0)+1;for(const e of S.enemies)cnt[e.k]=(cnt[e.k]||0)+1}
 else{wp.pool.slice(0,wp.kinds).forEach(k=>cnt[k]=0);if(w>=LASTWAVE)cnt[9]=0;if(S.plan[w]==='mini')cnt[10]=w>=8?2:1}
 const sig=JSON.stringify(cnt);
 if(sig!==wSig){wSig=sig;[...$('wList').children].forEach((d,k)=>{d.style.display=k in cnt?'':'none';d.lastChild.textContent=cnt[k]>0?cnt[k]:''})}
 const go=$('bGo');
 if(S.state==='countdown'){go.disabled=false;go.innerHTML='&raquo; START FALI'+(S.hold?'':' ('+Math.max(0,Math.ceil(S.cd))+')')}
 else{go.disabled=true;go.innerHTML=S.state==='wave'?'FALA TRWA':'WYBIERZ KARTĘ'}
 // wybrany strażnik / baza
 $('hImg').src='assets/'+M.base+'.png';$('hB1').innerHTML=seg(Math.round(10*S.core.hp/S.core.max),10);$('hB2').innerHTML=seg(Math.round(10*beltN(S)/MAXU),10);
 $('selp').classList.toggle('idle',!(sel&&S.units.includes(sel)));
 if(sel&&S.units.includes(sel)){
  const b=UNITS[sel.type],st=uStat(sel);
  $('sImg').src='assets/portrait_'+sel.type+'.jpg';
  $('sName').textContent=b.n.toUpperCase();$('sSub').textContent=(sel.fixed?'WIEŻA':'STRAŻNIK')+' · POZ. '+sel.lvl+(sel.up?' · ★'+sel.up:'');
  const uc=UPC[sel.up||0],bu=$('bUp'),sv=sellVal(sel);$('sBtns').style.display='';bu.disabled=uc==null||S.gold<uc;bu.dataset.tip=bu.title=uc==null?'Maksymalne ulepszenie':'Ulepsz za '+uc+' ZŁ';$('bUpP').textContent=uc==null?'MAKS':uc;
  const sb=$('bSell');sb.dataset.tip=sb.title='Sprzedaj za '+sv+' ZŁ (zwrot 60%)';$('bSellP').textContent='+'+sv;
  $('sB1').className='seg or';$('sB1').innerHTML=seg(Math.max(1,Math.round(Math.min(1,st.dmg/st.rate/40)*10)),10);
  $('sB2').innerHTML=seg(Math.max(1,Math.round(Math.min(1,st.range/320)*10)),10);
 }else{
  $('sImg').src='assets/'+M.base+'.png';
  $('sName').textContent=M.n.toUpperCase();$('sSub').textContent='BAZA · ŻYCIE '+Math.ceil(S.core.hp)+' / '+S.core.max+(M.multi?' · PLACÓWKI '+S.bases.filter(b=>!b.main&&b.alive).length+'/'+(S.bases.length-1):'');
  $('sB1').className='seg r';$('sB1').innerHTML=seg(Math.round(10*S.core.hp/S.core.max),10);
  $('sB2').innerHTML=seg(Math.round(10*beltN(S)/MAXU),10);$('sBtns').style.display='none';
 }
}
const TOUCH=matchMedia('(pointer:coarse)').matches;
function hint(t,col){g.save();g.font='700 15px Rajdhani,system-ui';g.textAlign='center';g.textBaseline='middle';g.shadowBlur=0;const w=Math.min(cam.cw-24,g.measureText(t).width+26),x=cam.cw/2;g.fillStyle='rgba(12,13,15,.82)';g.fillRect(x-w/2,48,w,26);g.strokeStyle=col;g.lineWidth=1.5;g.strokeRect(x-w/2,48,w,26);g.fillStyle=col;g.fillText(t,x,62,w-14);g.restore()}
function updShop(){
 if(!S)return;
 document.querySelectorAll('.slot').forEach(b=>{
  const i=+b.dataset.i;
  const c=cost(S,i);
  const lk=!Meta.unitOpen(i);b.classList.toggle('lock',lk);b.querySelector('.c').textContent=lk?'🔒':c;
  b.disabled=lk||!running||S.gold<c||beltN(S)+S.pend.length>=MAXU;
 });
 {const wc=wallCost(),wd=!running||S.gold<wc||S.walls.length>=MAXW;
  document.querySelectorAll('#bar2 .wb[data-w]').forEach(b=>{b.querySelector('.c').textContent=S.walls.length>=MAXW?'MAX':wc+' ZŁ';b.disabled=wd});
  const tb=$('bTow');if(tb){const tc=tCost(S),free=freeSites().length;tb.querySelector('.c').textContent=free?tc+' ZŁ':'BRAK POLA';tb.querySelector('img').src='assets/obj/watch.png';tb.disabled=!running||!free||S.gold<tc||!Meta.unitOpen(Tower.TYPE);if(tb.disabled&&towerMode)setMode('')}
  const ab=$('bAir');if(ab){ab.querySelector('.c').textContent=S.air>0?Math.ceil(S.air)+' s':airCost()+' ZŁ';ab.disabled=!running||S.air>0||S.gold<airCost();if(ab.disabled&&airMode)setMode('')}
  const hb=$('bRep');if(hb){hb.querySelector('.c').textContent=S.core.hp>=S.core.max?'PEŁNA':repCost()+' ZŁ';hb.disabled=!running||S.core.hp>=S.core.max||S.gold<repCost();hb.querySelector('img').src='assets/'+M.base+'.png'}
  syncModes()}
 updHud();tutUpd();
}
function openPm(){if(!running||S.state==='over')return;const pm=$('pm');if(!pm.classList.contains('hide'))return;
 pm.dataset.p=paused?'':1;if(!paused)togglePause();const v=Sfx.vol;$('vM').value=Math.round(v.m*100);$('vS').value=Math.round(v.s*100);$('pmMenu').textContent='Menu główne';pm.classList.remove('hide')}
function closePm(){const pm=$('pm');pm.classList.add('hide');if(pm.dataset.p){pm.dataset.p='';if(paused)togglePause()}}
function togglePause(){if(!running)return;paused=!paused;$('bP').textContent=paused?'Wznów':'Pauza'}
function layout(){
 const wr=$('wrap'),cw=wr.clientWidth||960,ch=wr.clientHeight||600,dpr=Math.min(2,window.devicePixelRatio||1);
 const portrait=cw/ch<1.05;wr.classList.toggle('portrait',portrait);
 const small=!portrait&&(cw<900||ch<480),s=portrait?1:small?Math.max(.74,Math.min(cw/1060,1)):Math.max(.55,Math.min(cw/1060,ch/640,1.3));
 if(small!==layout.sm){layout.sm=small;if(small)$('objs').classList.add('min')}
 wr.classList.toggle('small',small);
 $('ui').style.setProperty('--s',s);
 C.width=Math.round(cw*dpr);C.height=Math.round(ch*dpr);
 let top=8,bot=90*s;
 if(!$('ui').classList.contains('hide')){
  const R=id=>$(id).getBoundingClientRect(),wb=wr.getBoundingClientRect();
  if(portrait)top=R('wavep').bottom-wb.top+6;
  bot=wb.bottom-Math.min(R('bar2').top,R('bar').top,R('ctl2').top,...(portrait?[]:[R('selp').top]))+6;
 }
 const bx=M.hw+(M.multi?(portrait?100:small?150:300):(portrait?110:small?200:400)),by0=M.hh+(M.multi?(portrait?160:small?150:230):(portrait?220:small?150:300)),by1=M.hh+(M.multi?(portrait?100:small?110:170):(portrait?150:small?120:240));BOX={bx,by0,by1};const bw=2*bx,bh=by0+by1,ah=Math.max(120,ch-top-bot);
 const sc=Math.min(cw/bw,ah/bh,1.3);
 baseCam={sc,ox:cw/2-CX*sc,oy:top+ah/2-(CY+(by1-by0)/2)*sc};
 cam={dpr,cw,ch,sc:0,ox:0,oy:0};applyZoom();
 if(GL.ready)GL.resize(cw,ch,dpr);
 if(S)scheduleOuter();
}
let baseCam={sc:1,ox:0,oy:0},zf=1,ztx=0,zty=0;
function applyZoom(){cam.sc=baseCam.sc*zf;cam.ox=baseCam.ox*zf+ztx;cam.oy=baseCam.oy*zf+zty;
 if(BOX){ // kamera zostaje przy mapie: widok nie wychodzi poza obszar gry + niewielki margines (przy oddaleniu centruje się)
  const vw=cam.cw/cam.sc,vh=cam.ch/cam.sc,m=150;let vx=-cam.ox/cam.sc,vy=-cam.oy/cam.sc;
  const bx0=CX-BOX.bx-m,bx1=CX+BOX.bx+m,by0=CY-BOX.by0-m,by1=CY+BOX.by1+m;
  const nx=(bx1-bx0)>vw?Math.max(bx0,Math.min(bx1-vw,vx)):(bx0+bx1-vw)/2,ny=(by1-by0)>vh?Math.max(by0,Math.min(by1-vh,vy)):(by0+by1-vh)/2;
  if(Math.abs(nx-vx)>.01||Math.abs(ny-vy)>.01){ztx-=(nx-vx)*cam.sc;zty-=(ny-vy)*cam.sc;cam.ox=baseCam.ox*zf+ztx;cam.oy=baseCam.oy*zf+zty}}}
function zoomAt(mx,my,nf){
 nf=Math.max(.7,Math.min(2.6,nf));
 const wx=(mx-cam.ox)/cam.sc,wy=(my-cam.oy)/cam.sc;
 zf=nf;const sc=baseCam.sc*zf;ztx=mx-wx*sc-baseCam.ox*zf;zty=my-wy*sc-baseCam.oy*zf;
 if(Math.abs(zf-1)<.03){zf=1;ztx=zty=0}
 applyZoom()}
C.addEventListener('wheel',ev=>{ev.preventDefault();const r=C.getBoundingClientRect();zoomAt(ev.clientX-r.left,ev.clientY-r.top,zf*Math.exp(-ev.deltaY*.0015))},{passive:false});
const ptrs=new Map();let pinch=null,pan=null;
C.addEventListener('pointerdown',ev=>{ptrs.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
 if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),f:zf}}
 else if(ev.button===1||ev.button===2){pan={x:ev.clientX,y:ev.clientY};ev.preventDefault()}});
addEventListener('pointermove',ev=>{if(!ptrs.has(ev.pointerId))return;ptrs.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
 if(pinch&&ptrs.size>=2){const [a,b]=[...ptrs.values()],r=C.getBoundingClientRect();zoomAt((a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top,pinch.f*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d)}
 else if(pan){ztx+=ev.clientX-pan.x;zty+=ev.clientY-pan.y;pan={x:ev.clientX,y:ev.clientY};applyZoom()}});
const ptrUp=ev=>{ptrs.delete(ev.pointerId);if(ptrs.size<2)pinch=null;pan=null};
addEventListener('pointerup',ptrUp);addEventListener('pointercancel',ptrUp);
addEventListener('keydown',e=>{if(e.key==='+'||e.key==='='||e.key==='-'){zoomAt(cam.cw/2,cam.ch/2,zf*(e.key==='-'?1/1.2:1.2))}if(e.key==='0'){zf=1;ztx=zty=0;applyZoom()}});
{const ph=$('objs').querySelector('.ph');let mn=null;try{mn=localStorage.getItem('rw-objs-min')}catch(_){}
 const set=v=>{$('objs').classList.toggle('min',v);$('objs').querySelector('.chev').textContent=v?'▸':'▾';try{localStorage.setItem('rw-objs-min',v?'1':'0')}catch(_){}};
 set(mn===null?innerHeight<560:mn==='1');ph.onclick=()=>set(!$('objs').classList.contains('min'))}
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,200));

/* ---------- rysowanie ---------- */
function spr(im,x,y,sz,flip,bob){
 g.save();g.translate(x,y+bob);if(flip<0)g.scale(-1,1);g.drawImage(im,-sz/2,-sz/2,sz,sz);g.restore();
}
const shCache=new Map();
function shImg(im){let c=shCache.get(im);if(!c){c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#0a0806';x.fillRect(0,0,c.width,c.height);shCache.set(im,c)}return c}
function cast(im,x,y,w,h,flip){if(GL.settings&&GL.settings.shadows==='off')return;const c=shImg(im);g.save();g.globalAlpha=.34;g.translate(x,y);g.transform(1,0,-.42,-.22,0,0);if(flip<0)g.scale(-1,1);g.drawImage(c,-w/2,-h,w,h);g.restore()}
const RECK=[4,2,10,8,3,0];
const gsh=new Map();
function frameShadow(sheet,im,row,col){const k=sheet+row+col;let c=gsh.get(k);if(!c){const C=GuardAnim.CELL;c=document.createElement('canvas');c.width=c.height=C;const x=c.getContext('2d');x.drawImage(im,col*C,row*C,C,C,0,0,C,C);x.globalCompositeOperation='source-in';x.fillStyle='#0a0806';x.fillRect(0,0,C,C);gsh.set(k,c)}return c}
function drawGuardSheet(u,sz,now){
 const f=GuardAnim.pick(u,now,posAt),im=Assets.img(f.sheet),C=GuardAnim.CELL,S=sz*1.06,feet=u.y+(u.fixed?sz*.45:5),top=feet-GuardAnim.FEET*S;
 if(!u.fixed&&!(GL.settings&&GL.settings.shadows==='off')){const sc=frameShadow(f.sheet,im,f.row,f.col);g.save();g.globalAlpha=.34;g.translate(u.x,feet);g.transform(1,0,-.75,-.38,0,0);g.drawImage(sc,-S/2,-S*GuardAnim.FEET,S,S);g.restore();shadow(u.x,feet-2,16)}
 g.drawImage(im,f.col*C,f.row*C,C,C,u.x-S/2,top,S,S);
}
function drawGuard(u,im,sz,now,bob){
 const mv=u.mv||1,aimF=Math.cos(u.aim||0)<0?-1:1,tf=(u.aimT>0)?aimF:mv,lf=mv,walk=!u.fixed,ph=now*8+(u.d||0)*.08;
 const sp=im.width,split=Math.round(sp*.56),lh=sp-split,k=sz/sp,top=-sz/2,cut=split*k;
 g.save();g.translate(u.x,u.y);
 // nogi: zgodnie z kierunkiem trasy
 g.save();if(lf<0)g.scale(-1,1);g.translate(0,top+cut-2);g.transform(1,0,walk?Math.sin(ph)*.14:0,1,0,0);
 g.drawImage(im,0,split-3,sp,lh+3,-sz/2,-2,sz,lh*k+2);g.restore();
 // tułów: w stronę strzału
 const rc=(u.rec||0)*RECK[u.type],ax=Math.cos(u.aim||0),ay=Math.sin(u.aim||0);
 const sh=u.type===5&&u.flash>0?(Math.random()-.5)*3:0;
 g.save();g.translate(-ax*rc+sh,top+bob*.6-ay*rc*.4-(u.type===3?rc*.5:0));if(tf<0)g.scale(-1,1);
 g.rotate((tf!==lf&&u.aimT>0?.05:0)*tf);
 g.drawImage(im,0,0,sp,split+2,-sz/2,0,sz,(split+2)*k);g.restore();
 g.restore();
}
/* Podstawa obiektu = dolna krawędź bryły z alfa-maski (Assets.foot), nie dolny róg grafiki z chwastami.
   Zwraca y podstawy (do sortowania głębi) i rysuje cień: elipsa kontaktowa pod bryłą + krótki rzut w bok. */
function baseY(nm,y,w,h){const im=Assets.img(nm);if(!im)return y;h=h||w*im.height/im.width;return y-(1-Assets.foot(nm).b)*h}
function objShadow(nm,x,y,w,h,flip){
 const im=Assets.img(nm);if(!im)return y;const f=Assets.foot(nm),by=y-(1-f.b)*h;
 if(GL.settings&&GL.settings.shadows==='off')return by;
 const gx=x+(f.cx-.5)*w*(flip<0?-1:1),fw=f.w*w;
 g.save();g.globalAlpha=.38;g.translate(x,by);g.transform(1,0,-.5,-.07,0,0);if(flip<0)g.scale(-1,1);g.drawImage(shImg(im),-w/2,-h*f.b,w,h);g.restore();
 g.fillStyle='rgba(0,0,0,.46)';g.beginPath();g.ellipse(gx,by-fw*.05,fw*.5,fw*.15,0,0,7);g.fill();
 return by}
function shadow(x,y,w){g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(x,y,w,w*.32,0,0,7);g.fill()}
function ps(){return Math.min(2.4,Math.max(1,.8/cam.sc))}
function plate(cx,y,title,sub,acc,frac,minW){
 g.save();g.translate(cx,y);const k=ps();g.scale(k,k);
 g.font='700 12px Rajdhani,system-ui';
 const tw=Math.max(minW||0,g.measureText(title).width+(sub?g.measureText(sub).width+10:0)+22),h=frac!=null?27:19,x=-Math.round(tw/2),y0=0;
 g.fillStyle='rgba(14,16,19,.92)';g.fillRect(x,y0-h,tw,h);
 g.strokeStyle='#6a7078';g.lineWidth=1;g.strokeRect(x+.5,y0-h+.5,tw-1,h-1);
 g.fillStyle=acc;g.fillRect(x,y0-h,3,h);
 g.textAlign='left';g.textBaseline='top';g.fillStyle='#e6dfd2';g.fillText(title,x+9,y0-h+3);
 if(sub){g.fillStyle=acc;g.textAlign='right';g.fillText(sub,x+tw-7,y0-h+3)}
 if(frac!=null){g.fillStyle='#000';g.fillRect(x+8,y0-9,tw-16,4);g.fillStyle=acc;g.fillRect(x+8,y0-9,(tw-16)*Math.max(0,Math.min(1,frac)),4)}
 g.restore();
}
let bgPat=null;
function draw(){
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,C.width,C.height);
 g.setTransform(cam.dpr*cam.sc,0,0,cam.dpr*cam.sc,cam.dpr*cam.ox,cam.dpr*cam.oy);
 const vx0=-cam.ox/cam.sc,vy0=-cam.oy/cam.sc,vw=cam.cw/cam.sc,vh=cam.ch/cam.sc;
 const bg=Assets.img('bg');
 if(GLON){}else if(bg){
  if(!bgPat){const iw=bg.width,ih=bg.height,mc=document.createElement('canvas');mc.width=iw*2;mc.height=ih*2;const mx=mc.getContext('2d');
   mx.drawImage(bg,0,0);mx.save();mx.translate(iw*2,0);mx.scale(-1,1);mx.drawImage(bg,0,0);mx.restore();
   mx.save();mx.translate(0,ih*2);mx.scale(1,-1);mx.drawImage(bg,0,0);mx.restore();mx.save();mx.translate(iw*2,ih*2);mx.scale(-1,-1);mx.drawImage(bg,0,0);mx.restore();bgPat=g.createPattern(mc,'repeat')}
  g.fillStyle=bgPat;g.fillRect(vx0,vy0,vw,vh);g.fillStyle='rgba(20,18,16,.27)';g.fillRect(vx0,vy0,vw,vh);
  if(OUTER)g.drawImage(OUTER.cv,OUTER.x0,OUTER.y0,OUTER.w,OUTER.h)}
 else{g.fillStyle='#10151f';g.fillRect(vx0,vy0,vw,vh)}
 if(!S)return;
 const now=performance.now()/1000;
 if(GLON){GL.ground(FX.D);GL.frame(S,cam,now,{ENEMIES})}
 // wydeptana ścieżka
 if(!GLON){
 if(pathCv)g.drawImage(pathCv,pathBox[0],pathBox[1],pathCv.width/PS,pathCv.height/PS);
 // tor patrolu: linia ruchu ze strzałkami
 g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();
 g.lineJoin='round';g.lineCap='round';
 g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=4.5;g.setLineDash([7,6]);g.lineDashOffset=-(now*45*S.m.belt)%13;g.stroke();
 g.strokeStyle='#ffd23c';g.lineWidth=2.6;g.stroke();
 g.setLineDash([]);
 const gap=48,off=(now*45*S.m.belt)%gap;
 g.strokeStyle='rgba(255,246,201,.45)';g.lineWidth=1.6;
 for(let d=off;d<LEN;d+=gap){
  const a=posAt(d-5),b=posAt(d+5),c=posAt(d),ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
  g.save();g.translate(c[0],c[1]);g.rotate(ang);
  g.beginPath();g.moveTo(-6,-7);g.lineTo(4,0);g.lineTo(-6,7);g.stroke();g.restore();
 }
 }
 // miejsca na wieżyczki
 for(const t of S.sites){
  g.save();g.translate(t.x,t.y);
  if(!t.u&&towerMode){const p=.5+.5*Math.sin(now*5),ok=S.gold>=tCost(S);g.fillStyle=ok?'rgba(125,255,122,'+(.16+.14*p)+')':'rgba(255,93,93,'+(.14+.1*p)+')';g.strokeStyle=ok?'rgba(125,255,122,.95)':'rgba(255,93,93,.9)';g.lineWidth=3;g.fillRect(-32,-32,64,64);g.strokeRect(-32-p*3,-32-p*3,64+p*6,64+p*6);g.fillStyle='#fff';g.font='700 13px Rajdhani,system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(tCost(S)+' ZŁ',0,0)}
  else if(!t.u){g.strokeStyle='rgba(255,210,60,.75)';g.lineWidth=2.5;g.setLineDash([7,6]);g.strokeRect(-26,-26,52,52);g.setLineDash([]);g.fillStyle='rgba(255,210,60,.12)';g.fillRect(-26,-26,52,52);g.fillStyle='#ffd23c';g.font='700 13px Rajdhani,system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('WIEŻA',0,-4);g.fillText('+',0,10)}
  g.restore()}
 // zasięg zaznaczonej
 if(sel&&S.units.includes(sel)){const st=uStat(sel);g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=1.5;g.beginPath();g.arc(sel.x,sel.y,st.range,0,7);g.stroke()}
 if(!GLON)FX.drawGround(g);
 // elementy sortowane po y
 const list=[];
 if(!GLON&&!M.cluster)for(const b of S.bases){const bi=Assets.img(b.k);list.push({y:b.y+b.fy,f:()=>{
  if(bi){const w=b.bw,h=w*bi.height/bi.width,top=bTop({k:b.k,y:b.y-CY,fy:b.fy,bw:b.bw},bi);const rb=!b.alive&&ruinBox(b);if(rb){g.drawImage(Assets.img(rb.nm),rb.left,rb.top,rb.w,rb.h)}else{if(!b.alive){g.save();g.globalAlpha=.55;g.filter='grayscale(1) brightness(.5)'}objShadow(b.k,b.x,top+h,w,h);g.drawImage(bi,b.x-w/2,top,w,h);if(!b.alive)g.restore()}}
  else{g.fillStyle='#1c2a3f';g.beginPath();g.arc(b.x,b.y,34,0,7);g.fill()}
 }})}
 for(const e of S.enemies)list.push({y:e.y,f:()=>{
  const d=ENEMIES[e.k],im=Assets.img('enemy_'+e.k),sz=d.sz||d.r*5.4,bob=Math.sin(now*9+e.x*.05)*2;
  if(!GLON&&!d.crawl&&!EnemyAnim.ok(e.k)){const ei=Assets.img('enemy_'+e.k);if(ei)cast(ei,e.x,e.y+sz*.32,sz,sz,e.face||1);shadow(e.x,e.y+sz*.3,sz*.14)}
  if(GLON){}else if(EnemyAnim.ok(e.k)){ // wróg z arkuszy: 8 kierunków, chód/bieg/czołganie i atak, kotwica = stała linia stóp, płaski cień
   const tg=tgtOf(e),nd=Math.hypot(tg.x-e.x,tg.y-e.y),att=nd<(tg.reach||M.reach)+46,f=EnemyAnim.pick(e,now,tg.x,tg.y,att),sh=Assets.img(f.sheet),C=EnemyAnim.CELL,S=sz*f.t.K,gy=e.y+sz*.38,fy=gy-EnemyAnim.FEET*S,w=EnemyAnim.sw(f.t,f.row,S);
   g.fillStyle='rgba(0,0,0,.42)';g.beginPath();g.ellipse(e.x,gy-1,w*.5,w*.11,0,0,7);g.fill();
   g.drawImage(sh,f.col*C,f.row*C,C,C,e.x-S/2,fy,S,S);
   if(e.flash>0){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.55;g.drawImage(sh,f.col*C,f.row*C,C,C,e.x-S/2,fy,S,S);g.restore()}
  }else if(d.crawl&&im){ // pełzak bez nóg: leży na ziemi; kotwica = dolna krawędź ciała, płaski cień pod ciałem, wężowe falowanie zamiast kroków/podskoków
   const ft=Assets.foot('enemy_'+e.k),gy=e.y+sz*.38,f=e.face||1,w=ft.w*sz,ph=now*5+e.x*.04,nd=Math.hypot(tgtOf(e).x-e.x,tgtOf(e).y-e.y),att=nd<(tgtOf(e).reach||M.reach)+46,lx=att?(CX-e.x)/nd*Math.sin(now*14+e.x)*3:0;
   g.fillStyle='rgba(0,0,0,.42)';g.beginPath();g.ellipse(e.x+lx,gy-1,w*.5,w*.11,0,0,7);g.fill();
   g.save();g.translate(e.x+lx+Math.sin(ph)*1.6,gy);g.rotate(Math.sin(ph)*.035);g.scale(f*(1+Math.sin(ph*1.3)*.025),1);g.drawImage(im,-sz/2,-ft.b*sz,sz,sz);if(e.flash>0){g.globalCompositeOperation='lighter';g.globalAlpha=.55;g.drawImage(im,-sz/2,-ft.b*sz,sz,sz);g.globalAlpha=1;g.globalCompositeOperation='source-over'}g.restore()
  }else if(im){
   const nd=Math.hypot(tgtOf(e).x-e.x,tgtOf(e).y-e.y),att=nd<(tgtOf(e).reach||M.reach)+46,lunge=att?Math.sin(now*16+e.x)*6:0,ex=att?(tgtOf(e).x-e.x)/nd*lunge:0,ey=att?(tgtOf(e).y-e.y)/nd*lunge*.5:0;
   g.save();g.translate(e.x+ex,e.y+sz*.3+ey);g.rotate(Math.sin(now*7+e.x*.07)*.07+(att?Math.sin(now*16+e.x)*.12*(e.face||1):0));if((e.face||1)<0)g.scale(-1,1);g.drawImage(im,-sz/2,-sz*.8+bob,sz,sz);if(e.flash>0){g.globalCompositeOperation='lighter';g.globalAlpha=.55;g.drawImage(im,-sz/2,-sz*.8+bob,sz,sz);g.globalAlpha=1;g.globalCompositeOperation='source-over'}g.restore()}
  else{g.fillStyle=e.flash>0?'#fff':d.col;g.beginPath();g.arc(e.x,e.y,d.r,0,7);g.fill()}
  if(e.slowT>0){g.strokeStyle='#6fe3ff';g.lineWidth=2;g.beginPath();g.ellipse(e.x,e.y+sz*.3,sz*.25,sz*.08,0,0,7);g.stroke()}
  if(e.hp<e.max||e.k>=9)plate(e.x,e.y-sz*.5+2,d.n.toUpperCase(),d.arm?'◈'+d.arm:'',e.k<5?'#c0603a':'#d0443c',e.hp/e.max);
 }});
 if(M.cluster&&!GLON)for(const c of M.cluster)list.push({y:baseY('o_'+c[0],CY+c[2],c[3]),f:()=>{const im=Assets.img('o_'+c[0]);if(!im)return;const w=c[3],h=w*im.height/im.width,x=CX+c[1],y=CY+c[2];objShadow('o_'+c[0],x,y,w,h);g.drawImage(im,x-w/2,y-h,w,h)}});
 if(!GLON)for(const q of S.dying)list.push({y:q.y,f:()=>{
  const d=ENEMIES[q.k],im=Assets.img('enemy_'+q.k),sz=d.sz||d.r*5.4,e1=Math.min(1,q.t/.35),ez=1-Math.pow(1-e1,3);
  g.save();g.globalAlpha=Math.max(0,1-Math.max(0,q.t-.45)/.35);
  if(q.af&&EnemyAnim.ok(q.k)){const a=q.af,C=EnemyAnim.CELL,S=sz*a.t.K,gy=q.y+sz*.38,w=EnemyAnim.sw(a.t,a.row,S);g.fillStyle='rgba(40,8,8,.5)';g.beginPath();g.ellipse(q.x,gy-1,w*.5*(1+ez*.2),w*.11,0,0,7);g.fill();g.translate(q.x,gy);const df=EnemyAnim.dframe(q);if(df){g.globalAlpha=df.alpha;g.drawImage(Assets.img(df.sheet),df.col*C,df.row*C,C,C,-S/2,-EnemyAnim.FEET*S,S,S)}else{if(a.t.crawl)g.scale(q.face*(1+ez*.08),1-ez*.35);else g.rotate(q.face*ez*Math.PI/2*.92);g.drawImage(Assets.img(a.sheet),a.col*C,a.row*C,C,C,-S/2,-EnemyAnim.FEET*S,S,S)}}
  else if(d.crawl&&im){const ft=Assets.foot('enemy_'+q.k),gy=q.y+sz*.38;g.fillStyle='rgba(40,8,8,.5)';g.beginPath();g.ellipse(q.x,gy-1,ft.w*sz*.5,ft.w*sz*.11,0,0,7);g.fill();g.translate(q.x,gy);g.scale(q.face*(1+ez*.08),1-ez*.35);g.drawImage(im,-sz/2,-ft.b*sz,sz,sz)}
  else{g.fillStyle='rgba(40,8,8,.5)';g.beginPath();g.ellipse(q.x,q.y+sz*.3,sz*.2*ez,sz*.07*ez,0,0,7);g.fill();}
  if(d.crawl||(q.af&&EnemyAnim.ok(q.k))){}else if(im){g.translate(q.x,q.y+sz*.3);g.rotate(q.face*ez*Math.PI/2*.92);if(q.face<0)g.scale(-1,1);g.drawImage(im,-sz/2,-sz*.8,sz,sz)}
  g.restore()
 }});
 if(!GLON)for(const d of S.decor)list.push({y:baseY('o_'+d.nm,d.y,d.w,d.h),f:()=>{
  const im=Assets.img('o_'+d.nm);if(im)objShadow('o_'+d.nm,d.x,d.y,d.w,d.h,d.flip);
  if(im){if(d.flip<0){g.save();g.translate(d.x,d.y);g.scale(-1,1);g.drawImage(im,-d.w/2,-d.h,d.w,d.h);g.restore()}else g.drawImage(im,d.x-d.w/2,d.y-d.h,d.w,d.h)}else{g.fillStyle='#5a4a3a';g.fillRect(d.x-d.w/2,d.y-d.h,d.w,d.h)}
 }});
 for(const w of S.walls)list.push({y:w.y,f:()=>{
  const fr=w.hp/w.max,ws=wallSprite(w),nm=ws.nm,flip=ws.flip;
  const wi=Assets.img(nm),ww=ws.ww;
  if(GLON){}else if(wi){const wh=ww*wi.height/wi.width;
   objShadow(nm,w.x,w.y+14,ww,wh,flip);
   g.save();g.translate(w.x,w.y+14);if(flip<0)g.scale(-1,1);if(fr<.5)g.globalAlpha=.78;g.drawImage(wi,-ww/2,-wh,ww,wh);g.restore()}
  else{g.save();g.translate(w.x,w.y);g.rotate(w.ang);g.fillStyle='#8a6a43';g.fillRect(-w.hl,-9,w.hl*2,18);g.restore()}
  if(fr<1)plate(w.x,w.y-32,'BARYKADA','NAPRAW '+Math.ceil((w.max-w.hp)*.3)+' ZŁ',fr>.4?'#f08a24':'#e0534a',fr)
 }});
 if(!GLON)for(const t of S.sites)if(t.u)list.push({y:t.y,f:()=>{const wi=Assets.img('o_watch_'+t.v);if(wi){const ww=Tower.W,wh=ww*wi.height/wi.width,gx=t.x,gy=t.y+Tower.GY0,ax=ww*Tower.gx,ay=wh*Tower.gy;
   if(!(GL.settings&&GL.settings.shadows==='off')){const fw=Tower.FP*ww*.8;g.save();g.globalAlpha=.38;g.translate(gx,gy);g.transform(1,0,-.5,-.16,0,0);g.drawImage(shImg(wi),-ax,-ay,ww,wh);g.restore();g.fillStyle='rgba(0,0,0,.46)';g.beginPath();g.ellipse(gx,gy,fw*.5,fw*.17,0,0,7);g.fill()}
   g.drawImage(wi,gx-ax,gy-ay,ww,wh)}else{g.fillStyle='#7d6240';g.fillRect(t.x-30,t.y-14,60,16)}}});
 for(const u of S.units)list.push({y:u.fixed?u.site.y+1:u.y,f:()=>{
  const b=UNITS[u.type],im=Assets.img('unit_'+u.type),sz=u.fixed?66:84,bob=Math.sin(now*8+(u.d||0)*.08)*2.2;
  const can=sel&&sel!==u&&sel.type===u.type&&sel.lvl===u.lvl&&u.lvl<MAXLVL;
  const gs=GuardAnim.ok(u.type);
  if(!GLON&&!gs){const ui=Assets.img('unit_'+u.type);if(ui&&!u.fixed)cast(ui,u.x,u.y+sz*.32,sz,sz,u.face||1);if(!u.fixed)shadow(u.x,u.y+sz*.3,16)}
  if(can||u===sel){g.strokeStyle=u===sel?'#fff':'#ffe066';g.lineWidth=3;g.beginPath();g.ellipse(u.x,u.y+(u.fixed?sz*.3:4),30,12,0,0,7);g.stroke()}
  if(GLON){}else if(gs)drawGuardSheet(u,sz,now);else if(im)drawGuard(u,im,sz,now,bob);
  else{g.fillStyle=b.col;g.beginPath();g.arc(u.x,u.y,14,0,7);g.fill()}
  if(u.flash>0&&!gs){g.fillStyle=b.col;g.globalAlpha=.8;g.beginPath();g.arc(u.x+Math.cos(u.aim)*30,u.y+Math.sin(u.aim)*20-4,6,0,7);g.fill();g.globalAlpha=1}
  g.fillStyle='#f08a24';
  for(let i=0;i<u.lvl;i++){g.beginPath();g.arc(u.x-(u.lvl-1)*5+i*10,u.y+(u.fixed?sz*.3:4)+14,3,0,7);g.fill()}
  if(u.fixed||u===sel||cam.sc>=.62)plate(u.x,u.y-sz*.5+2-(u.fixed?0:30),b.n.toUpperCase(),'POZ.'+u.lvl+(u.up?' ★'+u.up:''),'#f08a24');
 }});
 list.sort((a,b)=>a.y-b.y);for(const it of list)it.f();
 // tabliczka bazy (nad torem)
 if(M.multi){for(const b of S.bases){const bi=Assets.img(b.k),h=bi?b.bw*bi.height/bi.width:80,top=bi?bTop({k:b.k,y:b.y-CY,fy:b.fy,bw:b.bw},bi):b.y-60;
   plate(b.x,top-14,b.n.toUpperCase()+(b.main?' ★':''),b.alive?Math.ceil(b.hp)+' / '+b.max:'ZNISZCZONA',b.alive?(b.hp>b.max*.4?'#5fd06a':'#e0534a'):'#777',b.alive?b.hp/b.max:0,170)}}
 else plate(CX,CY-M.hh-74,M.n.toUpperCase(),Math.ceil(S.core.hp)+' / '+S.core.max,S.core.hp>S.core.max*.4?'#5fd06a':'#e0534a',S.core.hp/S.core.max,210);
 // miejsce wystawiania strażników
 {const sp=posAt(0),k=ps(),bounce=Math.sin(now*5)*4,y=-26+bounce;
  g.save();g.translate(sp[0],sp[1]);g.scale(k,k);
  const q=19;g.strokeStyle='#ffd23c';g.lineWidth=3;
  for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){g.beginPath();g.moveTo(sx*q,sy*(q-8));g.lineTo(sx*q,sy*q);g.lineTo(sx*(q-8),sy*q);g.stroke()}
  g.fillStyle='#ffb629';g.strokeStyle='#0b0e14';g.lineWidth=3;
  g.beginPath();g.moveTo(0,y+14);g.lineTo(-12,y-4);g.lineTo(-4,y-4);g.lineTo(-4,y-16);g.lineTo(4,y-16);g.lineTo(4,y-4);g.lineTo(12,y-4);g.closePath();g.stroke();g.fill();
  g.fillStyle='#ffb629';g.font='700 13px Rajdhani,system-ui';g.textAlign='center';g.textBaseline='bottom';
  g.fillText('START'+(S.pend.length?' x'+S.pend.length:''),0,y-18);g.restore()}
 // podświetlenie przeciąganego strażnika
 if(drag&&drag.moved&&drag.snap&&!drag.wall){const sn=drag.snap,col=drag.ok?'#7dff7a':'#ff5d5d',pulse=1+Math.sin(now*8)*.08;
  g.save();g.translate(sn.x,sn.y);g.scale(pulse,pulse);
  g.strokeStyle=col;g.lineWidth=3;g.setLineDash([6,5]);g.beginPath();g.arc(0,0,30,0,7);g.stroke();g.setLineDash([]);
  g.globalAlpha=.25;g.fillStyle=col;g.beginPath();g.arc(0,0,30,0,7);g.fill();g.globalAlpha=1;g.restore();
  const rg=UNITS[drag.i].range*(drag.site?1.25:1);g.strokeStyle=col;g.globalAlpha=.35;g.lineWidth=1.5;g.beginPath();g.arc(sn.x,sn.y,rg,0,7);g.stroke();g.globalAlpha=1;
  const im=Assets.img('unit_'+drag.i);if(im){g.globalAlpha=.75;spr(im,sn.x,sn.y,84,1,0);g.globalAlpha=1}}
 {const pv=drag&&drag.moved&&drag.wall?drag.snap:(wallMode?hov:null);
  if(pv){const ok=wallOK(pv.x,pv.y)&&S.gold>=wallCost();g.save();g.translate(pv.x,pv.y);g.globalAlpha=.7;const ws=wallSprite({st:wSty,o:wDir}),wi=Assets.img(ws.nm);if(wi){const ww=ws.ww,wh=ww*wi.height/wi.width;g.scale(ws.flip,1);g.drawImage(wi,-ww/2,-wh+10,ww,wh)}g.scale(ws.flip,1);g.rotate(WORI[wDir]);g.globalAlpha=.35;g.fillStyle=ok?'#7dff7a':'#ff5d5d';g.fillRect(-38,-9,76,18);g.restore();g.globalAlpha=1}}
 // efekty
 for(const f of S.fx){
  if(FX.on&&!f.ring)continue;
  g.globalAlpha=Math.max(0,f.t/.25);g.strokeStyle=f.col;g.fillStyle=f.col;g.lineWidth=2;
  g.beginPath();g.arc(f.x,f.y,f.r,0,7);f.ring?g.stroke():(g.globalAlpha*=.4,g.fill());
  g.globalAlpha=1;
 }
 // pociski
 for(const p of S.shots){
  if(p.slow){ // strumień mrozu: smuga drobinek lodu za pociskiem, od lufy Mroza
   if(p.ox==null){p.ox=p.x;p.oy=p.y}
   const dx=p.x-p.ox,dy=p.y-p.oy,dl=Math.hypot(dx,dy),n=9,L=Math.min(1,dl/70);
   for(let i=0;i<n;i++){const k=i/n,px=p.x-dx*k*L+Math.sin(now*40+i*2.3)*3*k,py=p.y-dy*k*L+Math.cos(now*37+i*1.7)*3*k;g.globalAlpha=(1-k)*.85;g.fillStyle=i<3?'#ffffff':'#8fe9ff';g.beginPath();g.arc(px,py,4.2*(1-k*.6),0,7);g.fill()}
   FX.bullet(g,p);g.globalAlpha=1;continue}
  if(p.splash){const z=p.z||0;g.globalAlpha=.3;g.fillStyle='#000';g.beginPath();g.ellipse(p.x,p.y,5,2.4,0,0,7);g.fill();g.globalAlpha=1;g.fillStyle='#2b2520';g.beginPath();g.arc(p.x,p.y-z,4.5,0,7);g.fill();if(!FX.bullet(g,p)){g.fillStyle=p.col;g.beginPath();g.arc(p.x,p.y-z,2.4,0,7);g.fill()}continue}
  {const dx=p.tx-p.x,dy=p.ty-p.y,dl=Math.hypot(dx,dy)||1,L=p.sp>700?30:p.sp>450?18:13,k=Math.min(L,Math.hypot(p.x-p.sx,p.y-p.sy))/dl;
   if(!FX.on){g.fillStyle=p.col;g.beginPath();g.arc(p.x,p.y,3,0,7);g.fill();continue}
   g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
   g.globalAlpha=.55;g.strokeStyle=p.col;g.lineWidth=4;g.beginPath();g.moveTo(p.x-dx*k,p.y-dy*k);g.lineTo(p.x,p.y);g.stroke();
   g.globalAlpha=1;g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.moveTo(p.x-dx*k*.7,p.y-dy*k*.7);g.lineTo(p.x,p.y);g.stroke();g.restore();FX.bullet(g,p)}}
 FX.draw(g,S,now,GL.settings);
 // baner fali (ekran)
 g.setTransform(cam.dpr,0,0,cam.dpr,0,0);
 if(!GLON&&FX.on&&GL.settings&&GL.settings.vignette)FX.vignette(g,cam.cw,cam.ch);
 if(S.banner){const fs=Math.min(46,cam.cw/11);g.shadowColor='#000';g.shadowBlur=8;g.globalAlpha=Math.min(1,S.banner.t);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f08a24';g.font='700 '+fs+'px Rajdhani,system-ui';g.fillText(S.banner.txt.toUpperCase(),cam.cw/2,cam.oy+(CY+M.hh+40)*cam.sc);g.globalAlpha=1}
 g.shadowBlur=0;

 if(GLON&&S.weather.type&&GL.settings.weather){const wz=S.weather,k=Math.max(0,Math.min(1,wz.t/3,(wz.dur-wz.t)/3));g.font='700 14px Rajdhani,system-ui';g.fillStyle='#cfd6dd';g.textAlign='center';g.textBaseline='top';g.globalAlpha=k;g.fillText('POGODA: '+{rain:'DESZCZ',dust:'BURZA PYŁOWA',fog:'MGŁA'}[wz.type],cam.cw/2,52);g.globalAlpha=1}
 {const wz=S.weather;if(wz.type&&!GLON){const k=Math.min(1,wz.t/3,(wz.dur-wz.t)/3),W=cam.cw,H=cam.ch;g.save();g.globalAlpha=Math.max(0,k);
  if(wz.type==='rain'){g.fillStyle='rgba(20,30,45,.28)';g.fillRect(0,0,W,H);g.strokeStyle='rgba(190,210,230,.45)';g.lineWidth=1.2;g.beginPath();
   for(let i=0;i<140;i++){const x=((i*137.5)+now*260)%(W+60)-30,y=((i*91.7)+now*900+i*13)%(H+60)-30;g.moveTo(x,y);g.lineTo(x-6,y+16)}g.stroke()}
  else if(wz.type==='dust'){g.fillStyle='rgba(150,110,60,.32)';g.fillRect(0,0,W,H);g.fillStyle='rgba(210,170,110,.35)';
   for(let i=0;i<90;i++){const x=((i*173.3)+now*380)%(W+80)-40,y=((i*67.1)+Math.sin(now+i)*30)%(H),r=1+(i%3);g.fillRect(x,y,r*3,r)}}
  else{const gr=g.createLinearGradient(0,0,W,0);gr.addColorStop(0,'rgba(190,195,200,.34)');gr.addColorStop(.5,'rgba(170,175,180,.22)');gr.addColorStop(1,'rgba(190,195,200,.34)');g.fillStyle=gr;g.fillRect(0,0,W,H);
   if(!window.__fogC){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),rg=x.createRadialGradient(64,64,4,64,64,64);rg.addColorStop(0,'rgba(220,225,230,.3)');rg.addColorStop(1,'rgba(220,225,230,0)');x.fillStyle=rg;x.fillRect(0,0,128,128);window.__fogC=c}
   for(let i=0;i<4;i++){const x=((i*330)+now*14)%(W+400)-200,y=H*(.15+.2*i);g.drawImage(window.__fogC,x-200,y-200,400,400)}}
  g.restore();
  const lb={rain:'DESZCZ',dust:'BURZA PYŁOWA',fog:'MGŁA'}[wz.type];g.font='700 14px Rajdhani,system-ui';g.fillStyle='#cfd6dd';g.textAlign='center';g.textBaseline='top';g.globalAlpha=Math.max(0,k);g.fillText('POGODA: '+lb,cam.cw/2,34);g.globalAlpha=1}}
 if(S&&S.strikes)for(const k of S.strikes){const p=Math.max(0,k.t/1.15);g.save();g.translate(k.x,k.y);g.strokeStyle='rgba(255,90,60,'+(.9-.4*p)+')';g.fillStyle='rgba(255,90,60,'+(.28*(1-p))+')';g.lineWidth=2.5;g.beginPath();g.arc(0,0,k.r*(.35+.65*(1-p)),0,7);g.fill();g.beginPath();g.arc(0,0,k.r,0,7);g.stroke();g.beginPath();g.moveTo(-8,0);g.lineTo(8,0);g.moveTo(0,-8);g.lineTo(0,8);g.stroke();g.restore()}
 if(airMode&&hov){g.save();g.translate(hov.x,hov.y);g.strokeStyle='#ff6a4a';g.lineWidth=2;g.setLineDash([6,5]);g.beginPath();g.arc(0,0,95*S.m.splash,0,7);g.stroke();g.restore();g.textAlign='center';g.textBaseline='top';g.font='700 16px Rajdhani,system-ui';g.fillStyle='#ff9a7a';g.shadowColor='#000';g.shadowBlur=6;hint(TOUCH?'NALOT: dotknij cel':'NALOT: kliknij cel (PPM / Esc - anuluj)','#ff9a7a')}
 if(towerMode){g.textAlign='center';g.textBaseline='top';g.font='700 16px Rajdhani,system-ui';g.fillStyle='#7dff7a';g.shadowColor='#000';g.shadowBlur=6;hint(TOUCH?'WIEŻA: dotknij pole':'WIEŻA: kliknij podświetlone pole (PPM / Esc - anuluj)','#7dff7a')}
 if(wallMode){g.textAlign='center';g.textBaseline='top';g.font='700 16px Rajdhani,system-ui';g.fillStyle='#ffd23c';g.shadowColor='#000';g.shadowBlur=6;hint(TOUCH?'BARYKADA: dotknij miejsce':'BARYKADA: kliknij miejsce (PPM / Esc - anuluj)','#ffd23c')}
 if(paused){g.fillStyle='#000a';g.fillRect(0,0,cam.cw,cam.ch);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='700 44px Rajdhani,system-ui';g.fillText('PAUZA',cam.cw/2,cam.ch/2)}
}

/* ---------- pętla ---------- */
let lfr=0,lowT=0;
function loop(t){
 const raw=(t-last)/1000||0,dt=Math.min(.05,raw);last=t;
 const tA=performance.now();
 if(running&&!paused&&S.state!=='cards'){for(let i=0;i<speed;i++)update(dt)}
 const tB=performance.now();dgU+=(tB-tA-dgU)*.1;
 lfr++;fpsA+=Math.min(raw,1);fpsN++;if(fpsA>=.5){if(gfx.fps||gfx.diag){const f=Math.round(fpsN/fpsA),el=$('fpsC');el.textContent=f+' FPS'+(GLON?' · GL':' · 2D')+(gfx.diag&&S?'\nwrogów '+S.enemies.length+' · pocisków '+S.shots.length+' · fx '+S.fx.length+' · trupów '+S.dying.length+(GLON&&GL.stats?' · scena '+GL.stats().ents:'')+'\nlogika '+dgU.toFixed(1)+' ms · render '+dgD.toFixed(1)+' ms · fala '+S.wave+'\n'+(gfx.preset==='auto'?'auto:'+autoLevel:gfx.preset)+' · res '+(GL.settings?GL.settings.res:'-')+' · dpr '+cam.dpr+(performance.memory?' · '+Math.round(performance.memory.usedJSHeapSize/1048576)+' MB':''):'');el.style.color=f<30?'#ff6a5a':f<50?'#ffd23c':'#8fe388'}fpsA=fpsN=0}
 if(!(GL.settings&&GL.settings.fps===30&&(lfr&1)))draw();
 placeFloat();
 dgD+=(performance.now()-tB-dgD)*.1;
 hudT-=dt;if(hudT<=0){hudT=.15;updShop()}
 // automatyczne obniżanie jakości, gdy gra zwalnia
 if(running&&!paused&&gfx.preset==='auto'&&GLON&&dt>0){
  fpsEma+=(dt-fpsEma)*.05;
  if(fpsEma>1/34){lowT+=dt;if(lowT>4&&autoLevel!=='low'){autoLevel=autoLevel==='high'?'medium':'low';lowT=0;fpsEma=1/60;applyGfx();toast('Wykryto słabszą wydajność: jakość grafiki obniżona (auto)')}}else lowT=Math.max(0,lowT-dt)
 }
 if(running&&!paused&&gfx.preset!=='auto'&&GLON&&dt>0){fpsEma2+=(Math.min(raw,.2)-fpsEma2)*.05;if(fpsEma2>1/24){lowT2+=dt;if(lowT2>8&&!hinted){hinted=true;toast('Niski FPS: w ⚙ wybierz jakość Średnia lub Niska albo Auto')}}else lowT2=Math.max(0,lowT2-dt)}
 requestAnimationFrame(loop);
}

/* ---------- przyciski nad wybraną jednostką ---------- */
function placeFloat(){
 const f=$('ufl');if(!f)return;
 if(!(running&&S&&sel&&S.units.includes(sel))||paused||S.state==='cards'||wallMode||towerMode){f.style.display='none';return}
 const r=C.getBoundingClientRect(),sz=sel.fixed?66:84,top=sel.y-sz*.5+2-(sel.fixed?0:30)-19*ps()-3; // tuż nad tabliczką jednostki (nie zasłania jej)
 const px=r.left+cam.ox+sel.x*cam.sc,py=r.top+cam.oy+top*cam.sc;
 f.style.display='flex';f.style.left=Math.max(60,Math.min(innerWidth-60,px))+'px';f.style.top=Math.max(48,py)+'px';
 const uc=UPC[sel.up||0],sv=sellVal(sel);
 $('fUp').disabled=uc==null||S.gold<uc;$('fUp').title=uc==null?'Maksymalne ulepszenie':'Ulepsz za '+uc+' ZŁ';$('fUpP').textContent=uc==null?'MAKS':uc;
 $('fSell').title='Sprzedaj za '+sv+' ZŁ';$('fSellP').textContent='+'+sv}
/* ---------- wejście ---------- */
C.addEventListener('pointerdown',ev=>{
 if(!running||paused||S.state==='cards')return;
 const r=C.getBoundingClientRect(),x=(ev.clientX-r.left-cam.ox)/cam.sc,y=(ev.clientY-r.top-cam.oy)/cam.sc;
 if(ev.button===2){setMode('');return}
 if(wallMode){if(placeWall(x,y)){if(S.walls.length>=MAXW||S.gold<wallCost())setMode('')}return}
 if(airMode){useAir(x,y);return}
 if(towerMode){let bt=null,bd2=56;for(const t of S.sites){const d=Math.hypot(t.x-x,t.y-y);if(!t.u&&d<bd2){bd2=d;bt=t}}if(bt)placeTower(0,bt);else toast('Kliknij podświetlone pole');return}
 let hitU=null,bd=Math.max(44,34/cam.sc); // spory obszar kliknięcia, bo strażnik się rusza
 for(const u of S.units){const d=Math.hypot(u.x-x,u.y-y);if(d<bd){bd=d;hitU=u}}
 if(!hitU){
  for(const w of S.walls){if(w.hp<w.max&&Math.hypot(w.x-x,w.y-y)<w.hl+14){const c=Math.ceil((w.max-w.hp)*.3);if(S.gold>=c){S.gold-=c;w.hp=w.max;Sfx.play('merge');S.fx.push({x:w.x,y:w.y,r:30,t:.25,col:'#7dff7a',ring:1});updShop()}return}}
  for(const t of S.sites){if(!t.u&&Math.hypot(t.x-x,t.y-y)<40){placeTower(0,t);return}}
  sel=null;return}
 if(sel&&sel!==hitU&&sel.type===hitU.type&&sel.lvl===hitU.lvl&&hitU.lvl<MAXLVL){
  hitU.lvl++;Meta.ev('merge',hitU.lvl);hitU.up=Math.max(hitU.up||0,sel.up||0);if(sel.site)sel.site.u=null;S.units.splice(S.units.indexOf(sel),1);S.gold+=S.m.refund;Sfx.play('merge');
  S.fx.push({x:hitU.x,y:hitU.y,r:30,t:.25,col:'#fff',ring:1});sel=null;updShop();
 }else sel=hitU;
});
function dragMove(e){
 if(!drag)return;
 if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>10){
  drag.moved=true;
  const gh=document.createElement('img');gh.className='ghost';gh.src=drag.wall?'assets/wall/bagA.png':'assets/unit_'+drag.i+'.png';document.body.appendChild(gh);drag.gh=gh;
 }
 if(!drag.moved)return;
 drag.gh.style.left=e.clientX+'px';drag.gh.style.top=e.clientY+'px';
 const r=C.getBoundingClientRect(),wx=(e.clientX-r.left-cam.ox)/cam.sc,wy=(e.clientY-r.top-cam.oy)/cam.sc;
 const over=document.elementFromPoint(e.clientX,e.clientY)===C;
 drag.over=over;
 if(drag.wall){drag.snap={x:wx,y:wy};drag.ok=over&&wallOK(wx,wy)&&S.gold>=wallCost();drag.gh.style.opacity=over?.35:.9;return}
 let site=null;if(over&&drag.i===Tower.TYPE){let b2=75;for(const t of S.sites){const d=Math.hypot(t.x-wx,t.y-wy);if(!t.u&&d<b2){b2=d;site=t}}}
 const n=nearestTrack(wx,wy);drag.site=site;
 if(site){drag.snap=site;drag.ok=S.gold>=tCost(S)}
 else{drag.snap=over&&n.dist<150?n:null;
 drag.ok=!!drag.snap&&slotFree(n.d)&&S.gold>=cost(S,drag.i)&&beltN(S)+S.pend.length<MAXU}
 drag.gh.style.opacity=over?.35:.9;
}
function dragEnd(e){
 if(!drag)return;const d=drag;drag=null;
 if(d.gh)d.gh.remove();
 if(!d.moved){if(d.wall){setMode(d.was?'':'w');updShop()}else buy(d.i);return}
 if(d.wall){if(d.ok&&d.snap)placeWall(d.snap.x,d.snap.y);return}
 if(d.ok&&d.snap){if(d.site)placeTower(d.i,d.site);else placeAt(d.i,d.snap.d)}
}
C.addEventListener('pointermove',ev=>{if(!cam)return;const r=C.getBoundingClientRect();hov={x:(ev.clientX-r.left-cam.ox)/cam.sc,y:(ev.clientY-r.top-cam.oy)/cam.sc}});
C.addEventListener('contextmenu',ev=>{ev.preventDefault();setMode('')});
addEventListener('pointermove',dragMove);addEventListener('pointerup',dragEnd);addEventListener('pointercancel',()=>{if(drag){if(drag.gh)drag.gh.remove();drag=null}});
addEventListener('keydown',e=>{
 if(e.code==='Space'){e.preventDefault();if($('pm').classList.contains('hide'))togglePause();return}
 if(e.code==='Escape'){setMode('');if(!$('gfx').classList.contains('hide'))$('gfxClose').click();else if(!$('pm').classList.contains('hide'))closePm();else openPm();return}
 if(e.code==='KeyR'){rotWall(e.shiftKey?-1:1);return}
 if(e.code==='KeyT'){styWall();return}
 const n=+e.key;if(n>=1&&n<=6)buy(n-1);if(n===7&&S&&running&&!paused&&S.walls.length<MAXW&&S.gold>=wallCost()){setMode(wallMode?'':'w');updShop()}if(n===8&&S&&running&&!paused&&freeSites().length){setMode(towerMode?'':'t');updShop()}if(n===9&&S&&running&&!paused&&S.air<=0&&S.gold>=airCost()){setMode(airMode?'':'a');updShop()}if(e.key==='0'&&S&&running&&!paused)repairBase();
});

/* ---------- samouczek (pierwsza gra) ---------- */
const TUT=[
 {t:'Kup drugiego Strzelca: dotknij „1” w pasku na dole. Pojawi się na starcie pasa.',hl:'#bar .slot[data-i="0"]',ok:s=>s.units.filter(u=>u.type===0&&u.lvl===1).length+s.pend.filter(t=>t===0).length>=2},
 {t:'Scal ich: dotknij Strzelca na torze, potem drugiego Strzelca. Powstanie mocniejszy.',ok:s=>s.units.some(u=>u.lvl>=2)},
 {t:'Barykada zatrzymuje wrogów. Wybierz ZAPORA i dotknij pole poza torem (opcjonalnie).',hl:'#bar2 .wb[data-w="2"]',ok:s=>s.walls.length>=1,opt:1},
 {t:'Gotowe? Naciśnij START FALI. Wrogowie nadejdą z kilku stron.',hl:'#bGo',ok:s=>s.state!=='countdown'},
 {t:'Strażnicy strzelają sami. Za zabitych dostajesz złoto, wydaj je na kolejnych.',ok:s=>s.state!=='wave'},
 {t:'Po każdej fali wybierasz kartę: stały bonus do końca gry.',ok:s=>s.state==='countdown'}
];
let tutI=-1,tutHl=null;
function tutStart(){let done=false;try{done=localStorage.getItem('rw-tut')==='1'}catch(e){}
 if(done){tutI=-1;$('tut').classList.add('hide');return}
 tutI=0;S.hold=true;S.gold+=20;tutShow()}
function tutEnd(){tutI=-1;if(S)S.hold=false;try{localStorage.setItem('rw-tut','1')}catch(e){}$('tut').classList.add('hide');tutClr()}
function tutClr(){if(tutHl){tutHl.classList.remove('hl');tutHl=null}}
function tutShow(){const st=TUT[tutI];tutClr();$('tutN').textContent=(tutI+1)+'/'+TUT.length;$('tutT').textContent=st.t;$('tut').classList.remove('hide');
 if(st.hl){const e=document.querySelector(st.hl);if(e){e.classList.add('hl');tutHl=e}}
 if(S&&tutI>=3)S.hold=false}
function tutUpd(){if(tutI<0||!S)return;
 let ch=false;while(tutI<TUT.length&&TUT[tutI].ok(S)){tutI++;ch=true}
 if(tutI>=TUT.length){tutEnd();return}
 if(ch)tutShow()}
$('tutX').onclick=()=>{if(tutI>=0&&tutI<TUT.length&&TUT[tutI].opt){tutI++;tutShow();return}tutEnd()};
function begin(){
 if(!Meta.mapOpen(mapSel)){toast('Mapa zablokowana: '+Meta.cond('map',mapSel));return}
 M=MAPS[mapSel];MAXU=M.maxu;buildPath(M);
 Sfx.load();Sfx.music('game');
 zf=1;ztx=zty=0;S=newState();FX.reset();S.bases=baseList(M).map((b,i)=>Object.assign({},b,{x:CX+b.x,y:CY+b.y,max:b.hp,main:!i,alive:true,kills:0}));if(!M.multi){S.bases[0].hp=100}S.core=S.bases[0];S.sites=makeSites();setMode('');wallUI();lastType=0;sel=null;buildPathCache();paused=false;speed=1;running=true;Meta.run();S.gold+=Meta.bonusGold();if(Meta.bonusGold())toast('Cele dnia: +'+Meta.bonusGold()+' ZŁ na start');
 $('menu').classList.add('hide');$('end').classList.add('hide');$('cards').classList.add('hide');
 $('bP').textContent='Pauza';$('bS').textContent='Tempo x1';$('ui').classList.remove('hide');layout();wSig='';makeDecor();
 if(GLON)GL.build({M,S,CX,CY,pts,LEN,posAt,pathCv,pathBox,PS});
 addUnit(S,0);addUnit(S,2);
 tutStart();updShop();
}
$('start').onclick=begin;
$('go').onclick=()=>{$('splash').classList.add('hide');$('menu').classList.remove('hide');Sfx.music('menu')};
$('ver2').textContent='Wersja '+window.VERSION;
(function(){const p=$('selp');let d=null,ox=0,oy=0;
 p.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;d={x:e.clientX,y:e.clientY,ox,oy,r:p.getBoundingClientRect(),w:$('wrap').getBoundingClientRect()};p.setPointerCapture(e.pointerId);e.preventDefault()});
 p.addEventListener('pointermove',e=>{if(!d)return;let dx=e.clientX-d.x,dy=e.clientY-d.y;
  dx=Math.max(d.w.left-d.r.left,Math.min(d.w.right-d.r.right,dx));dy=Math.max(d.w.top-d.r.top,Math.min(d.w.bottom-d.r.bottom,dy));
  ox=d.ox+dx;oy=d.oy+dy;p.style.translate=ox+'px '+oy+'px'});
 const end=()=>{d=null};p.addEventListener('pointerup',end);p.addEventListener('pointercancel',end);
 p.addEventListener('dblclick',()=>{ox=oy=0;p.style.translate=''});
})();
$('again').onclick=begin;
$('toMenu').onclick=()=>{Sfx.music('menu');refreshMenuBoard();$('end').classList.add('hide');$('menu').classList.remove('hide');running=false};
Meta.onToast=toast;
$('openProg').onclick=()=>{Meta.render($('progIn'));$('prog').classList.remove('hide')};$('closeProg').onclick=()=>$('prog').classList.add('hide');
$('openBrief').onclick=()=>$('brief').classList.remove('hide');
$('closeBrief').onclick=()=>$('brief').classList.add('hide');

$('ver').textContent='Wersja '+window.VERSION;document.title='Rustwatch v'+window.VERSION;
buildMaps();
buildBar();
layout();
S=null;updShop();
refreshMenuBoard();
Sfx.load();Sfx.music('menu');
Assets.load().then(async()=>{await GL.init($('wrap'));autoLevel=guessLevel();buildGfxUI();applyGfx();if(GL.ready)GL.resize(cam.cw,cam.ch,cam.dpr);requestAnimationFrame(loop)});
})();
