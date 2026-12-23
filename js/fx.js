/* Efekty: błyski wylotowe, smugi pocisków, iskry, dym, wybuchy, śmierć wrogów, światła, ślady na ziemi.
   Używa arkuszy assets/fx/fx_*.webp (1024x1024, siatka 4x4 po 256 px), a gdy pliku brak, cząsteczek proceduralnych.
   Rysowane na warstwie 2D nad sceną (WebGL2 i Canvas 2D); ślady na ziemi (F.D) rysuje się pod jednostkami (F.drawGround / GL.ground). */
window.FX=(function(){
  const F={q:'high',on:true};
  const BUD={off:0,low:90,med:220,high:420},MUL={off:0,low:.4,med:.7,high:1},DBUD={off:0,low:24,med:60,high:110};
  let P=[],free=[],cap=420,mul=1,vigCv=null,vigK='',dcap=110,lastFrost=0,clock=0;
  const D=[],dpool=[];F.D=D;
  const rnd=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2,ri=a=>a[Math.floor(Math.random()*a.length)];
  const CELL=256,SH=nm=>(window.Assets&&Assets.img(nm))||null;F.CELL=CELL;
  const cx=i=>(i&3)*CELL,cy=i=>(i>>2)*CELL;
  /* błysk wylotowy: typ strażnika -> [x,y kotwicy (ułamek komórki), długość w komórce, długość na ekranie]; klatki 2t (jasna) i 2t+1 (zanik) */
  const MUZ=[[.05,.57,.9,40],[.12,.58,.9,34],[.05,.58,.9,74],[.0,.6,.9,58],[.05,.56,.9,52]];
  F.setQ=function(q){if(!(q in BUD))q='high';F.q=q;F.on=q!=='off';cap=BUD[q];mul=MUL[q];dcap=DBUD[q];if(P.length>cap)free.push(...P.splice(cap));if(D.length>dcap)dpool.push(...D.splice(dcap))};
  F.reset=function(){free.push(...P);P=[];dpool.push(...D);D.length=0;lastFrost=0};
  const gcache={};
  function glowSpr(col){let c=gcache[col];if(c)return c;c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,col);gr.addColorStop(.35,col.replace(')',',.45)').replace('rgb(','rgba('));gr.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=gr;x.fillRect(0,0,64,64);return gcache[col]=c}
  function rgb(h){if(h.charAt(0)!=='#')return h;h=h.replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');return 'rgb('+parseInt(h.slice(0,2),16)+','+parseInt(h.slice(2,4),16)+','+parseInt(h.slice(4,6),16)+')'}
  const smokeSpr=(function(){let c=null;return()=>{if(c)return c;c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,32);
    gr.addColorStop(0,'rgba(70,64,58,.85)');gr.addColorStop(.6,'rgba(48,44,40,.4)');gr.addColorStop(1,'rgba(30,28,26,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return c}})();
  function add(o){if(P.length>=cap)return null;const p=free.pop()||{};p.k=o.k;p.x=o.x;p.y=o.y;p.z=o.z||0;p.vx=o.vx||0;p.vy=o.vy||0;p.vz=o.vz||0;p.g=o.g||0;p.dr=o.dr==null?0:o.dr;
    p.t=0;p.life=o.life||.5;p.s0=o.s0||4;p.s1=o.s1==null?p.s0:o.s1;p.a=o.a==null?1:o.a;p.col=o.col||'#fff';p.txt=o.txt||'';p.rot=o.rot||0;p.vr=o.vr||0;p.sh=o.sh||'';p.c0=o.c0||0;p.nf=o.nf||1;p.loop=o.loop||0;p.ax=o.ax==null?.5:o.ax;p.ay=o.ay==null?.5:o.ay;p.blend=o.blend||0;P.push(p);return p}
  const n=(k)=>Math.max(1,Math.round(k*mul));
  const sparkCol=['#fff6c8','#ffd27a','#ffb04a'];
  /* sprite'owa cząsteczka: arkusz sh, komórki c0..c0+nf-1 (animacja po czasie życia), szerokość s0->s1 na ekranie, kotwica ax,ay (ułamek komórki) */
  function anim(sh,c0,nf,x,y,z,w0,w1,life,o){if(!SH(sh))return null;o=o||{};return add({k:'a',sh,c0,nf,x,y,z,s0:w0,s1:w1,life,a:o.a,rot:o.rot,ax:o.ax,ay:o.ay,blend:o.blend,loop:o.loop})}
  /* ślady na ziemi (rysowane pod jednostkami): komórki cells arkusza sheet; anim: 1 = klatki po kolei w czasie życia, 2 = pętla */
  function decal(sheet,cells,x,y,w,life,o){if(!F.on||!SH(sheet)||D.length>=dcap)return null;o=o||{};const d=dpool.pop()||{};d.sheet=sheet;d.cells=cells;d.cell=cells[0];d.x=x;d.y=y;d.w=w;d.h=w*(o.sq||.62);d.rot=o.rot==null?(Math.random()-.5)*.5:o.rot;d.t=0;d.life=life;d.a0=o.a||.8;d.a=0;d.anim=o.anim||0;d.fade=o.fade||Math.min(5,life*.4);D.push(d);return d}
  F.decal=decal;
  function smoke(x,y,z,vx,vy,vz,s0,s1,life,a,dark){if(SH('fx_smoke'))return add({k:'p',x,y,z,vx,vy,vz,dr:1.6,life,s0,s1,a,c0:(dark?4:0)+Math.floor(Math.random()*4),rot:rnd(0,TAU),vr:rnd(-.6,.6)});
    return add({k:'m',x,y,z,vx,vy,vz,dr:1.6,life,s0:s0*.4,s1:s1*.5,a:a*.8})}

  /* błysk wylotowy: aim = kąt toru pocisku (ekran), typ jednostki 0..4 */
  F.muzzle=function(x,y,aim,col,type){if(!F.on)return;
    const big=type===2||type===3?1.5:type===1?.7:1,dx=Math.cos(aim),dy=Math.sin(aim)*.6,M=MUZ[type]||MUZ[0];
    if(SH('fx_muzzle')&&type<=4){const w=M[3]/M[2];
      anim('fx_muzzle',type*2,1,x,y,0,w,w*1.08,.07,{rot:aim,ax:M[0],ay:M[1]});
      const q=anim('fx_muzzle',type*2+1,1,x,y,0,w*1.08,w*1.2,.1,{rot:aim,ax:M[0],ay:M[1],a:.9});if(q)q.t=-.07}
    else add({k:'g',x,y,z:0,life:.09,s0:22*big,s1:34*big,a:.9,col:'#ffe9a8'});
    add({k:'g',x,y,life:.16,s0:46*big,s1:70*big,a:.35,col:rgb(col)}); // światło otoczenia
    for(let i=0,m=n(type===1?1:3);i<m;i++){const sp=rnd(120,300)*big,a=rnd(-.35,.35);add({k:'s',x:x+dx*4,y,vx:(dx*Math.cos(a)-dy*Math.sin(a))*sp,vy:(dy*Math.cos(a)+dx*Math.sin(a)*.6)*sp,vz:rnd(0,50),g:260,dr:2,life:rnd(.1,.22),s0:rnd(5,9),col:sparkCol[i%3]})}
    if(mul>=.7&&type!==1||Math.random()<.3*mul)smoke(x+dx*8,y-2,6,dx*14+rnd(-6,6),dy*8+rnd(-6,4),rnd(10,24),rnd(10,14)*big,rnd(26,38)*big,rnd(.5,.9),.55,false);
    if(type<=2&&mul>=.7){const vx=-dy*rnd(30,70)*(Math.random()<.5?1:-1),vy=dx*rnd(10,30),vz=rnd(50,100);
      if(SH('fx_proj'))add({k:'x',sh:'fx_proj',c0:ri([4,5]),x,y,z:8,vx,vy,vz,g:380,dr:.5,life:.55,s0:7,rot:rnd(0,TAU),vr:rnd(-14,14)});
      else add({k:'d',x,y,z:8,vx,vy,vz,g:380,dr:.5,life:.5,s0:2.2,col:'#e6b34a'})} // łuska
  };
  /* trafienie we wroga */
  F.hit=function(x,y,col,dmg,slow){if(!F.on)return;
    add({k:'g',x,y,z:10,life:.08,s0:10,s1:20,a:.8,col:slow?'#c8f4ff':'#fff2b0'});
    if(slow){if(mul>=.4)anim('fx_frost',0,8,x,y,4,44,58,.5,{a:.95});
      if(clock-lastFrost>.35){lastFrost=clock;decal('fx_frost',[8,9,10,11,12,13,14,15],x,y,40,2.2,{anim:1,a:.85,fade:.9,rot:0})}}
    else if(mul>=.7&&SH('fx_splash')&&Math.random()<.7)anim('fx_splash',ri([0,1,6,9,10]),1,x,y,6,rnd(24,34),rnd(34,44),.32,{a:.85,rot:rnd(-.5,.5)});
    if(!slow&&dmg>14&&SH('fx_splash')&&mul>=.4)anim('fx_splash',ri([12,13,14,15]),1,x,y,10,rnd(24,34),rnd(30,40),.18,{blend:1,rot:rnd(0,TAU)});
    const m=n(dmg>20?6:3);for(let i=0;i<m;i++){const a=rnd(0,TAU),sp=rnd(40,150);add({k:'s',x,y,z:rnd(4,16),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.55,vz:rnd(20,90),g:300,dr:2.5,life:rnd(.15,.32),s0:rnd(4,8),col:slow?'#aef0ff':sparkCol[i%3]})}
    if(!slow)for(let i=0,k=n(2);i<k;i++){const a=rnd(0,TAU),sp=rnd(20,70);add({k:'i',x,y,z:rnd(6,18),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.5,vz:rnd(30,80),g:320,life:rnd(.3,.5),s0:rnd(1.6,2.8),col})}
  };
  /* śmierć wroga; k = typ wroga */
  F.death=function(x,y,r,col,boss,k){if(!F.on)return;
    add({k:'g',x,y,z:8,life:.2,s0:r*2,s1:r*3.4,a:.5,col:'#ffd9a0'});
    if(k===2&&SH('fx_acid')){anim('fx_acid',4,4,x,y,2,r*4.4,r*5.4,.55,{a:.95});decal('fx_acid',[8,9,10,11,12,13,14,15],x,y,r*5,7,{anim:2,a:.8,fade:2.5,rot:0,sq:.58})}
    else{if(k===8&&SH('fx_fire')){anim('fx_fire',0,8,x,y,0,r*3,r*3.4,1.6,{ax:.5,ay:.97,loop:1,a:.95});decal('fx_decal',[6,7,8,9],x,y,r*4,14,{a:.7})}
      else if(SH('fx_decal')&&(mul>=.4||Math.random()<.4))decal('fx_decal',boss?[0,2,4,5]:[0,1,2,3,4,5],x,y,boss?r*3.2:Math.max(26,r*2.6),20,{a:.75,rot:rnd(0,TAU)});
      if(SH('fx_splash')&&mul>=.4)anim('fx_splash',ri([1,10]),1,x,y,4,r*3.4,r*4.4,.45,{a:.9})}
    const m=n(boss?30:5+Math.round(r*.5));for(let i=0;i<m;i++){const a=rnd(0,TAU),sp=rnd(30,boss?220:130);add({k:'i',x,y,z:rnd(4,r),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.55,vz:rnd(40,140),g:360,life:rnd(.35,.7),s0:rnd(1.8,boss?5:3.4),col})}
    for(let i=0,q=n(boss?6:1);i<q;i++)smoke(x+rnd(-r,r)*.5,y+rnd(-r,r)*.3,6,rnd(-12,12),rnd(-8,8),rnd(8,26),r*.8,r*(boss?3.2:2.2),rnd(.5,.9),.45,true);
    if(boss)F.explode(x,y,70,'#b4234a')
  };
  /* wybuch obszarowy (moździerz, utrata placówki); r = promień rażenia */
  F.explode=function(x,y,r,col,big){if(!F.on)return;
    add({k:'g',x,y,z:4,life:.14,s0:r*1.2,s1:r*2.4,a:.95,col:'#fff1c0'});
    add({k:'g',x,y,life:.9,s0:r*2.2,s1:r*3,a:.28,col:'#ff6a1a'}); // poświata na ziemi
    add({k:'r',x,y,life:.4,s0:r*.3,s1:r*1.25,a:.7,col:rgb(col||'#ffb04a')});
    if(SH('fx_boom'))anim('fx_boom',0,16,x,y,r*.35,r*2.9,r*3.5,big?1.3:.95,{a:1});
    else{add({k:'g',x,y,z:4,life:.45,s0:r*.8,s1:r*1.9,a:.7,col:'#ff8a2a'});
      for(let i=0,m=n(7);i<m;i++){const a=rnd(0,TAU),sp=rnd(10,50);smoke(x+Math.cos(a)*r*.3,y+Math.sin(a)*r*.2,4,Math.cos(a)*sp,Math.sin(a)*sp*.5,rnd(20,50),r*.35,r*rnd(.9,1.5),rnd(.9,1.6),.7,true)}}
    for(let i=0,m=n(14);i<m;i++){const a=rnd(0,TAU),v=rnd(60,260)*(r/48);add({k:'s',x,y,z:rnd(0,10),vx:Math.cos(a)*v,vy:Math.sin(a)*v*.55,vz:rnd(60,200),g:340,dr:1.4,life:rnd(.3,.7),s0:rnd(6,14),col:sparkCol[i%3]})}
    for(let i=0,m=n(8);i<m;i++){const a=rnd(0,TAU),v=rnd(40,150);
      if(SH('fx_proj'))add({k:'x',sh:'fx_proj',c0:ri([6,7,10,11]),x,y,z:4,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.55,vz:rnd(80,200),g:420,dr:.6,life:rnd(.6,1),s0:rnd(7,13),rot:rnd(0,TAU),vr:rnd(-10,10)});
      else add({k:'d',x,y,z:4,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.55,vz:rnd(80,200),g:420,dr:.6,life:rnd(.5,.9),s0:rnd(1.6,3.4),col:i%2?'#5a4630':'#2c2620'})}
    // krater i przypalenie (zostają na ziemi)
    decal('fx_decal',[6,7,8,9],x,y,r*2.6,26,{a:.85,rot:rnd(0,TAU)});
    if(r>=40)decal('fx_decal',[10,11,12],x,y,r*1.5,30,{a:.9,rot:rnd(0,TAU)});
  };
  /* rozbita barykada / kurz */
  F.debris=function(x,y,col){if(!F.on)return;
    for(let i=0,m=n(9);i<m;i++){const a=rnd(0,TAU),v=rnd(30,120);
      if(SH('fx_proj'))add({k:'x',sh:'fx_proj',c0:ri([8,9,10,11,6]),x,y,z:rnd(4,16),vx:Math.cos(a)*v,vy:Math.sin(a)*v*.55,vz:rnd(50,140),g:380,dr:.6,life:rnd(.6,1),s0:rnd(8,14),rot:rnd(0,TAU),vr:rnd(-10,10)});
      else add({k:'d',x,y,z:rnd(4,16),vx:Math.cos(a)*v,vy:Math.sin(a)*v*.55,vz:rnd(50,140),g:380,dr:.6,life:rnd(.5,.9),s0:rnd(2,4.5),col:i%2?col:'#4a3a28'})}
    for(let i=0,m=n(3);i<m;i++)smoke(x+rnd(-14,14),y+rnd(-6,6),4,rnd(-14,14),rnd(-6,6),rnd(10,24),12,rnd(28,40),rnd(.6,1.1),.5,false)};
  /* iskry piły */
  F.spark=function(x,y,col){if(!F.on)return;for(let i=0,m=n(3);i<m;i++){const a=rnd(0,TAU),v=rnd(60,160);add({k:'s',x,y,z:rnd(4,14),vx:Math.cos(a)*v,vy:Math.sin(a)*v*.5,vz:rnd(30,100),g:320,dr:2,life:rnd(.12,.28),s0:rnd(4,8),col:col||sparkCol[i%3]})}
    if(mul>=.7&&SH('fx_splash')&&Math.random()<.3)anim('fx_splash',ri([12,13,14,15]),1,x,y,10,rnd(22,30),rnd(28,36),.16,{blend:1,rot:rnd(0,TAU)})};
  /* uderzenie we wrota bazy */
  F.baseHit=function(x,y){if(!F.on)return;add({k:'g',x,y,z:6,life:.12,s0:16,s1:34,a:.7,col:'#ff7a5a'});F.spark(x,y,'#ff9d7a')};
  /* zniszczona placówka: pożar na ruinie (x,y = podstawa, w = szerokość ruiny) */
  F.ruinFire=function(x,y,w){if(!F.on)return;for(let i=0;i<3;i++)anim('fx_fire',(i*3)%8,8,x+(i-1)*w*.28,y-w*.1*(i%2),0,w*.3,w*.3,14,{ax:.5,ay:.97,loop:1,a:.95});
    for(let i=0,m=n(4);i<m;i++)smoke(x+rnd(-w*.2,w*.2),y-w*.1,30,rnd(-6,6),rnd(-4,4),rnd(10,20),20,rnd(50,80),rnd(3,5),.5,true)};
  /* lot pocisku: smuga dymu/ognia za moździerzem */
  F.trail=function(p,dt){if(!F.on||!p.splash||mul<.4)return;if(Math.random()<dt*34*mul)smoke(p.x,p.y,(p.z||0)+2,rnd(-6,6),rnd(-4,4),rnd(2,10),5,rnd(12,18),rnd(.35,.6),.45,false);
    if(Math.random()<dt*30*mul)add({k:'s',x:p.x,y:p.y,z:p.z||0,vx:rnd(-20,20),vy:rnd(-10,10),vz:rnd(0,20),g:60,dr:3,life:.18,s0:4,col:'#ffb04a'})};
  F.text=function(x,y,s,col){if(mul<.7)return;add({k:'t',x,y,z:20,vz:34,dr:1.2,life:.8,s0:12,txt:s,col:col||'#ffd23c'})};
  /* pocisk jako sprite z arkusza fx_proj: typ strażnika -> [komórka, długość]; zwraca false, gdy brak arkusza */
  const PRJ={0:[0,20],1:[0,16],2:[1,34],3:[2,24],4:[3,20]};
  F.bullet=function(g,p){const sp=SH('fx_proj'),q=PRJ[p.ut];if(!sp||!q)return false;const L=q[1],a=Math.atan2(p.ty-p.y,p.tx-p.x),c=q[0],z=p.z||0;
    g.save();g.translate(p.x,p.y-z);g.rotate(a);g.drawImage(sp,cx(c),cy(c),CELL,CELL,-L*.55,-L*.55,L*1.1,L*1.1);g.restore();return true};

  F.update=function(dt){
    clock+=dt;
    for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>=p.life){free.push(p);P[i]=P[P.length-1];P.pop();continue}
      const dr=Math.max(0,1-p.dr*dt);p.vx*=dr;p.vy*=dr;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vz-=p.g*dt;p.z+=p.vz*dt;p.rot+=p.vr*dt;
      if(p.z<0){p.z=0;if(p.k==='d'||p.k==='i'||p.k==='s'||p.k==='x'){p.vz*=-.25;p.vx*=.6;p.vy*=.6;p.vr*=.5}else p.vz=0}}
    for(let i=D.length-1;i>=0;i--){const d=D[i];d.t+=dt;if(d.t>=d.life){dpool.push(d);D[i]=D[D.length-1];D.pop();continue}
      const u=d.t/d.life,left=d.life-d.t;d.a=d.a0*Math.min(1,d.t*5,left/d.fade);
      d.cell=d.anim===1?d.cells[Math.min(d.cells.length-1,Math.floor(u*d.cells.length))]:d.anim===2?d.cells[Math.floor(d.t*7)%d.cells.length]:d.cells[0]}
  };

  /* ślady na ziemi: w układzie świata, przed jednostkami (tryb Canvas 2D) */
  F.drawGround=function(g){
    if(!F.on||!D.length)return;
    for(const d of D){const im=SH(d.sheet);if(!im||d.a<=.01)continue;g.globalAlpha=Math.min(1,d.a);
      g.save();g.translate(d.x,d.y);g.rotate(d.rot);g.scale(1,d.h/d.w);g.drawImage(im,cx(d.cell),cy(d.cell),CELL,CELL,-d.w/2,-d.w/2,d.w,d.w);g.restore()}
    g.globalAlpha=1};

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
    const sm=SH('fx_smoke');
    // warstwa zwykła: dym, sprite'y, odłamki, krople, napisy
    for(const p of P){const u=p.t/p.life,y=p.y-p.z;if(p.t<0)continue;
      if(p.k==='m'){const s=p.s0+(p.s1-p.s0)*u;g.globalAlpha=p.a*(1-u)*Math.min(1,u*8);g.drawImage(smokeSpr(),p.x-s,y-s,s*2,s*2)}
      else if(p.k==='p'){const s=(p.s0+(p.s1-p.s0)*u)*2,k=Math.min(1,Math.max(0,(u-.15)/.5)),al=p.a*Math.pow(1-u,.8)*Math.min(1,u*10),c1=p.c0*2;
        g.save();g.translate(p.x,y);g.rotate(p.rot);
        if(k<1){g.globalAlpha=al*(1-k);g.drawImage(sm,cx(c1),cy(c1),CELL,CELL,-s/2,-s/2,s,s)}
        if(k>0){g.globalAlpha=al*k;g.drawImage(sm,cx(c1+1),cy(c1+1),CELL,CELL,-s/2,-s/2,s,s)}
        g.restore()}
      else if(p.k==='a'&&!p.blend)drawAnim(g,p,u,y);
      else if(p.k==='x'){const im=SH(p.sh);if(!im)continue;g.globalAlpha=Math.min(1,(1-u)*2.5);g.save();g.translate(p.x,p.y-p.z);g.rotate(p.rot);g.drawImage(im,cx(p.c0),cy(p.c0),CELL,CELL,-p.s0/2,-p.s0/2,p.s0,p.s0);g.restore()}
      else if(p.k==='d'||p.k==='i'){g.globalAlpha=Math.min(1,(1-u)*2);g.fillStyle=p.col;if(p.k==='i'){g.beginPath();g.arc(p.x,y,p.s0,0,7);g.fill()}else g.fillRect(p.x-p.s0/2,y-p.s0/2,p.s0,p.s0*.7)}
      else if(p.k==='t'){g.globalAlpha=Math.min(1,(1-u)*2.2);g.font='700 '+p.s0+'px Rajdhani,system-ui';g.textAlign='center';g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.7)';g.strokeText(p.txt,p.x,y);g.fillStyle=p.col;g.fillText(p.txt,p.x,y)}}
    // warstwa addytywna: błyski, iskry, fale uderzeniowe
    g.globalCompositeOperation='lighter';g.lineCap='round';
    for(const p of P){const u=p.t/p.life,y=p.y-p.z;if(p.t<0)continue;
      if(p.k==='g'){const s=p.s0+(p.s1-p.s0)*u;g.globalAlpha=p.a*(1-u)*(1-u*.3);g.drawImage(glowSpr(rgb(p.col)),p.x-s,y-s*(p.z?1:.7),s*2,s*(p.z?2:1.4))}
      else if(p.k==='a'&&p.blend)drawAnim(g,p,u,y);
      else if(p.k==='s'){const sp=Math.hypot(p.vx,p.vy*1.8,p.vz)||1,l=Math.min(p.s0,Math.max(2,sp*.035)),k=l/sp;g.globalAlpha=(1-u);g.strokeStyle=p.col;g.lineWidth=1.6;g.beginPath();g.moveTo(p.x,y);g.lineTo(p.x-p.vx*k,y-(p.vy*.6-p.vz)*k*.6);g.stroke()}
      else if(p.k==='r'){const s=p.s0+(p.s1-p.s0)*(1-(1-u)*(1-u));g.globalAlpha=p.a*(1-u);g.strokeStyle=p.col;g.lineWidth=3*(1-u)+.5;g.beginPath();g.ellipse(p.x,y,s,s*.6,0,0,7);g.stroke()}}
    g.restore();g.globalAlpha=1;
  };
  function drawAnim(g,p,u,y){const im=SH(p.sh);if(!im)return;const f=p.loop?Math.floor(p.t*10)%p.nf:Math.min(p.nf-1,Math.floor(u*p.nf)),c=p.c0+f,w=p.s0+(p.s1-p.s0)*u;
    g.globalAlpha=p.a*(p.loop?Math.min(1,p.t*4,(p.life-p.t)*1.5):u>.85?(1-u)/.15:1);
    g.save();g.translate(p.x,y);if(p.rot)g.rotate(p.rot);g.drawImage(im,cx(c),cy(c),CELL,CELL,-w*p.ax,-w*p.ay,w,w);g.restore()}
  /* winieta w trybie Canvas 2D (w WebGL jest własna): rysować po setTransform(dpr) */
  F.vignette=function(g,w,h){const k=w+'x'+h;if(!vigCv||vigK!==k){vigK=k;vigCv=document.createElement('canvas');vigCv.width=256;vigCv.height=Math.max(64,Math.round(256*h/w));const x=vigCv.getContext('2d'),W=vigCv.width,H=vigCv.height,
    gr=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.hypot(W,H)*.55);gr.addColorStop(0,'rgba(8,5,2,0)');gr.addColorStop(1,'rgba(8,5,2,.55)');x.fillStyle=gr;x.fillRect(0,0,W,H)}
    g.drawImage(vigCv,0,0,w,h)};
  return F;
})();
