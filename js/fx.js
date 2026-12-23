/* Efekty proceduralne: błyski wylotowe, smugi pocisków, iskry, dym, wybuchy, śmierć wrogów, światła.
   Rysowane na warstwie 2D nad sceną (działa tak samo w WebGL2 i Canvas 2D). Bez sprite'ów: cząsteczki + gradienty z cache. */
window.FX=(function(){
  const F={q:'high',on:true};
  const BUD={off:0,low:90,med:220,high:420},MUL={off:0,low:.4,med:.7,high:1};
  let P=[],free=[],cap=420,mul=1,vigCv=null,vigK='';
  const rnd=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2;
  F.setQ=function(q){if(!(q in BUD))q='high';F.q=q;F.on=q!=='off';cap=BUD[q];mul=MUL[q];if(P.length>cap){free.push(...P.splice(cap))}};
  F.reset=function(){free.push(...P);P=[]};
  /* gradienty z cache: promień 1 -> 0 w kolorze */
  const gcache={};
  function glowSpr(col){let c=gcache[col];if(c)return c;c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,col);gr.addColorStop(.35,col.replace(')',',.45)').replace('rgb(','rgba('));gr.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=gr;x.fillRect(0,0,64,64);return gcache[col]=c}
  function rgb(h){h=h.replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');return 'rgb('+parseInt(h.slice(0,2),16)+','+parseInt(h.slice(2,4),16)+','+parseInt(h.slice(4,6),16)+')'}
  const smokeSpr=(function(){let c=null;return()=>{if(c)return c;c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,32);
    gr.addColorStop(0,'rgba(70,64,58,.85)');gr.addColorStop(.6,'rgba(48,44,40,.4)');gr.addColorStop(1,'rgba(30,28,26,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return c}})();
  function add(o){if(P.length>=cap)return null;const p=free.pop()||{};p.k=o.k;p.x=o.x;p.y=o.y;p.z=o.z||0;p.vx=o.vx||0;p.vy=o.vy||0;p.vz=o.vz||0;p.g=o.g||0;p.dr=o.dr==null?0:o.dr;
    p.t=0;p.life=o.life||.5;p.s0=o.s0||4;p.s1=o.s1==null?p.s0:o.s1;p.a=o.a==null?1:o.a;p.col=o.col||'#fff';p.txt=o.txt||'';p.rot=o.rot||0;P.push(p);return p}
  const n=(k)=>Math.max(1,Math.round(k*mul));
  const sparkCol=['#fff6c8','#ffd27a','#ffb04a'];

  /* błysk wylotowy: aim = kąt (rzut izometryczny spłaszcza y), typ jednostki */
  F.muzzle=function(x,y,aim,col,type){if(!F.on)return;
    const big=type===2||type===3?1.5:type===1?.7:1,dx=Math.cos(aim),dy=Math.sin(aim)*.6;
    add({k:'g',x,y,z:0,life:.09,s0:22*big,s1:34*big,a:.9,col:'#ffe9a8'});
    add({k:'g',x,y,life:.16,s0:46*big,s1:70*big,a:.35,col:rgb(col)}); // światło otoczenia
    for(let i=0,m=n(type===1?2:4);i<m;i++){const sp=rnd(120,300)*big,a=rnd(-.35,.35);add({k:'s',x:x+dx*4,y,vx:(dx*Math.cos(a)-dy*Math.sin(a))*sp,vy:(dy*Math.cos(a)+dx*Math.sin(a)*.6)*sp,vz:rnd(0,50),g:260,dr:2,life:rnd(.1,.22),s0:rnd(5,9),col:sparkCol[i%3]})}
    if(mul>=.7&&type!==1||Math.random()<.3*mul)add({k:'m',x:x+dx*8,y:y-2,z:6,vx:dx*14+rnd(-6,6),vy:dy*8+rnd(-6,4),vz:rnd(10,24),dr:2.2,life:rnd(.5,.9),s0:6,s1:rnd(16,26)*big,a:.5});
    if(type<=2&&mul>=.7)add({k:'d',x,y,z:8,vx:-dy*rnd(30,70)*(Math.random()<.5?1:-1),vy:dx*rnd(10,30),vz:rnd(50,100),g:380,dr:.5,life:.5,s0:2.2,col:'#e6b34a'}) // łuska
  };
  /* trafienie w wroga */
  F.hit=function(x,y,col,dmg,slow){if(!F.on)return;
    add({k:'g',x,y,z:10,life:.08,s0:10,s1:20,a:.8,col:slow?'#c8f4ff':'#fff2b0'});
    const m=n(dmg>20?7:3);for(let i=0;i<m;i++){const a=rnd(0,TAU),sp=rnd(40,150);add({k:'s',x,y,z:rnd(4,16),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.55,vz:rnd(20,90),g:300,dr:2.5,life:rnd(.15,.32),s0:rnd(4,8),col:slow?'#aef0ff':sparkCol[i%3]})}
    for(let i=0,k=n(2);i<k;i++){const a=rnd(0,TAU),sp=rnd(20,70);add({k:'i',x,y,z:rnd(6,18),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.5,vz:rnd(30,80),g:320,life:rnd(.3,.5),s0:rnd(1.6,2.8),col})}
  };
  /* śmierć wroga */
  F.death=function(x,y,r,col,boss){if(!F.on)return;
    add({k:'g',x,y,z:8,life:.2,s0:r*2,s1:r*3.4,a:.5,col:'#ffd9a0'});
    const m=n(boss?36:6+Math.round(r*.6));for(let i=0;i<m;i++){const a=rnd(0,TAU),sp=rnd(30,boss?220:130);add({k:'i',x,y,z:rnd(4,r),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.55,vz:rnd(40,140),g:360,life:rnd(.35,.7),s0:rnd(1.8,boss?5:3.4),col})}
    for(let i=0,k=n(boss?8:2);i<k;i++)add({k:'m',x:x+rnd(-r,r)*.5,y:y+rnd(-r,r)*.3,z:6,vx:rnd(-12,12),vy:rnd(-8,8),vz:rnd(8,26),dr:2,life:rnd(.5,.9),s0:r*.7,s1:r*(boss?3.2:2),a:.4});
    if(boss)F.explode(x,y,70,'#b4234a')
  };
  /* wybuch obszarowy (moździerz, utrata placówki) */
  F.explode=function(x,y,r,col){if(!F.on)return;
    add({k:'g',x,y,z:4,life:.14,s0:r*1.2,s1:r*2.4,a:.95,col:'#fff1c0'});
    add({k:'g',x,y,z:4,life:.45,s0:r*.8,s1:r*1.9,a:.7,col:'#ff8a2a'});
    add({k:'g',x,y,life:.7,s0:r*2.2,s1:r*3,a:.28,col:'#ff6a1a'}); // poświata na ziemi
    add({k:'r',x,y,life:.4,s0:r*.3,s1:r*1.25,a:.8,col:rgb(col||'#ffb04a')});
    for(let i=0,m=n(18);i<m;i++){const a=rnd(0,TAU),sp=rnd(60,260)*(r/48);add({k:'s',x,y,z:rnd(0,10),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.55,vz:rnd(60,200),g:340,dr:1.4,life:rnd(.3,.7),s0:rnd(6,14),col:sparkCol[i%3]})}
    for(let i=0,m=n(7);i<m;i++){const a=rnd(0,TAU),sp=rnd(10,50);add({k:'m',x:x+Math.cos(a)*r*.3,y:y+Math.sin(a)*r*.2,z:4,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.5,vz:rnd(20,50),dr:1.4,life:rnd(.9,1.6),s0:r*.35,s1:r*rnd(.9,1.5),a:.7})}
    for(let i=0,m=n(8);i<m;i++){const a=rnd(0,TAU),sp=rnd(40,150);add({k:'d',x,y,z:4,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.55,vz:rnd(80,200),g:420,dr:.6,life:rnd(.5,.9),s0:rnd(1.6,3.4),col:i%2?'#5a4630':'#2c2620'})}
  };
  /* rozbita barykada / poszukiwanie kurzu */
  F.debris=function(x,y,col){if(!F.on)return;
    for(let i=0,m=n(10);i<m;i++){const a=rnd(0,TAU),sp=rnd(30,120);add({k:'d',x,y,z:rnd(4,16),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.55,vz:rnd(50,140),g:380,dr:.6,life:rnd(.5,.9),s0:rnd(2,4.5),col:i%2?col:'#4a3a28'})}
    for(let i=0,m=n(4);i<m;i++)add({k:'m',x:x+rnd(-14,14),y:y+rnd(-6,6),z:4,vx:rnd(-14,14),vy:rnd(-6,6),vz:rnd(10,24),dr:1.8,life:rnd(.6,1.1),s0:10,s1:rnd(24,38),a:.5})};
  /* iskry piły */
  F.spark=function(x,y,col){if(!F.on)return;for(let i=0,m=n(3);i<m;i++){const a=rnd(0,TAU),sp=rnd(60,160);add({k:'s',x,y,z:rnd(4,14),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.5,vz:rnd(30,100),g:320,dr:2,life:rnd(.12,.28),s0:rnd(4,8),col:col||sparkCol[i%3]})}};
  /* uderzenie we wrota bazy */
  F.baseHit=function(x,y){if(!F.on)return;add({k:'g',x,y,z:6,life:.12,s0:16,s1:34,a:.7,col:'#ff7a5a'});F.spark(x,y,'#ff9d7a')};
  /* wzlot pocisku: smuga dymu/ognia za pociskiem */
  F.trail=function(p,dt){if(!F.on||!p.splash||mul<.4)return;if(Math.random()<dt*34*mul)add({k:'m',x:p.x,y:p.y,z:(p.z||0)+2,vx:rnd(-6,6),vy:rnd(-4,4),vz:rnd(2,10),dr:1,life:rnd(.35,.6),s0:3,s1:rnd(8,12),a:.45});
    if(Math.random()<dt*30*mul)add({k:'s',x:p.x,y:p.y,z:p.z||0,vx:rnd(-20,20),vy:rnd(-10,10),vz:rnd(0,20),g:60,dr:3,life:.18,s0:4,col:'#ffb04a'})};
  F.text=function(x,y,s,col){if(mul<.7)return;add({k:'t',x,y,z:20,vz:34,dr:1.2,life:.8,s0:12,txt:s,col:col||'#ffd23c'})};

  F.update=function(dt){
    for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>=p.life){free.push(p);P[i]=P[P.length-1];P.pop();continue}
      const dr=Math.max(0,1-p.dr*dt);p.vx*=dr;p.vy*=dr;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vz-=p.g*dt;p.z+=p.vz*dt;
      if(p.z<0){p.z=0;if(p.k==='d'||p.k==='i'||p.k==='s'){p.vz*=-.25;p.vx*=.6;p.vy*=.6}else p.vz=0}}
  };

  /* rysowanie w układzie świata (g ma już transformację kamery) */
  F.draw=function(g,S,now,settings){
    if(!F.on)return;
    // światła stałe: lampy na wieżach i bazach
    if(settings&&settings.glow&&mul>=.7&&S){
      g.save();g.globalCompositeOperation='lighter';
      const fl=.85+Math.sin(now*7)*.08+Math.sin(now*19)*.05;
      for(const st of S.sites)if(st.u){const sp=glowSpr('rgb(255,170,80)');g.globalAlpha=.16*fl;g.drawImage(sp,st.x-46,st.y-116,92,92)}
      for(const b of (S.bases||[]))if(b.alive!==false){const sp=glowSpr('rgb(255,160,70)');g.globalAlpha=.12*fl;g.drawImage(sp,b.x-60,b.y+(b.fy||0)-70,120,120)}
      g.restore()}
    if(!P.length)return;
    g.save();
    // warstwa zwykła: dym, odłamki, krople, napisy
    for(const p of P){const u=p.t/p.life,y=p.y-p.z;
      if(p.k==='m'){const s=p.s0+(p.s1-p.s0)*u;g.globalAlpha=p.a*(1-u)*Math.min(1,u*8);g.drawImage(smokeSpr(),p.x-s,y-s,s*2,s*2)}
      else if(p.k==='d'||p.k==='i'){g.globalAlpha=Math.min(1,(1-u)*2);g.fillStyle=p.col;if(p.k==='i'){g.beginPath();g.arc(p.x,y,p.s0,0,7);g.fill()}else g.fillRect(p.x-p.s0/2,y-p.s0/2,p.s0,p.s0*.7)}
      else if(p.k==='t'){g.globalAlpha=Math.min(1,(1-u)*2.2);g.font='700 '+p.s0+'px Rajdhani,system-ui';g.textAlign='center';g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.7)';g.strokeText(p.txt,p.x,y);g.fillStyle=p.col;g.fillText(p.txt,p.x,y)}}
    // warstwa addytywna: błyski, iskry, fale uderzeniowe
    g.globalCompositeOperation='lighter';g.lineCap='round';
    for(const p of P){const u=p.t/p.life,y=p.y-p.z;
      if(p.k==='g'){const s=p.s0+(p.s1-p.s0)*u;g.globalAlpha=p.a*(1-u)*(1-u*.3);g.drawImage(glowSpr(p.col.charAt(0)==='#'?rgb(p.col):p.col),p.x-s,y-s*(p.z?1:.7),s*2,s*(p.z?2:1.4))}
      else if(p.k==='s'){const sp=Math.hypot(p.vx,p.vy*1.8,p.vz)||1,l=Math.min(p.s0,Math.max(2,sp*.035)),k=l/sp;g.globalAlpha=(1-u);g.strokeStyle=p.col;g.lineWidth=1.6;g.beginPath();g.moveTo(p.x,y);g.lineTo(p.x-p.vx*k,y-(p.vy*.6-p.vz)*k*.6);g.stroke()}
      else if(p.k==='r'){const s=p.s0+(p.s1-p.s0)*(1-(1-u)*(1-u));g.globalAlpha=p.a*(1-u);g.strokeStyle=p.col;g.lineWidth=3*(1-u)+.5;g.beginPath();g.ellipse(p.x,y,s,s*.6,0,0,7);g.stroke()}}
    g.restore();g.globalAlpha=1;
  };
  /* winieta w trybie Canvas 2D (w WebGL jest własna): rysować po setTransform(dpr) */
  F.vignette=function(g,w,h){const k=w+'x'+h;if(!vigCv||vigK!==k){vigK=k;vigCv=document.createElement('canvas');vigCv.width=256;vigCv.height=Math.max(64,Math.round(256*h/w));const x=vigCv.getContext('2d'),W=vigCv.width,H=vigCv.height,
    gr=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.hypot(W,H)*.55);gr.addColorStop(0,'rgba(8,5,2,0)');gr.addColorStop(1,'rgba(8,5,2,.55)');x.fillStyle=gr;x.fillRect(0,0,W,H)}
    g.drawImage(vigCv,0,0,w,h)};
  return F;
})();
