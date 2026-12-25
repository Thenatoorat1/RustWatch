/* Renderer WebGL2 (PixiJS 8). Rysuje świat: tło, ścieżkę, cienie, sprite'y, światła i pogodę.
   Etykiety, efekty 2D i interfejs zostają na nakładce canvas. Gdy WebGL2 niedostępny, gra używa canvasu 2D. */
window.GL=(()=>{
  const L={ready:false,on:false,settings:null};
  let app,world,bgS,pathS,trackG,arrows,shadowL,ents,lightL,decalL,decalSp=[],ruinSp=[],screen,veil,vig,rainC,dustC,fogC,flashS,blur;
  let P=null,texCache=new Map(),subCache=new Map(),pool={u:new Map(),e:new Map(),d:new Map(),w:new Map(),t:new Map()};
  let decorSp=[],baseSp=[],glows=[],arrowSp=[],cw=0,ch=0,res=1,lightning={t:0,next:6},tmpM=null;
  const T=n=>{const im=Assets.img(n);if(!im)return null;let t=texCache.get(n);if(!t){t=PIXI.Texture.from(im);texCache.set(n,t)}return t};
  function cvTex(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return PIXI.Texture.from(c)}
  const radial=(s,stops)=>cvTex(s,s,(x,w)=>{const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);stops.forEach(q=>g.addColorStop(q[0],q[1]));x.fillStyle=g;x.fillRect(0,0,w,w)});
  let TX={};
  function setM(sp,a,b,c,d,tx,ty){tmpM.set(a,b,c,d,tx,ty);sp.setFromMatrix(tmpM)}
  // cień obiektu wg podstawy z alfa-maski: rzut w bok zakotwiczony na dolnej krawędzi bryły + elipsa kontaktowa pod nią
  function footShadow(nm,t,x,y,w,h,flip){
    flip=flip||1;const f=Assets.foot(nm),by=y-(1-f.b)*h,fw=f.w*w,gx=x+(f.cx-.5)*w*flip;
    const sh=new PIXI.Sprite(t);sh.anchor.set(.5,f.b);sh.tint=0;sh.alpha=.38;
    setM(sh,flip*w/t.width,0,-.5*h/t.height*flip,-.07*h/t.height,x,by);shadowL.addChild(sh);
    const bl=new PIXI.Sprite(TX.blob);bl.anchor.set(.5);bl.tint=0;bl.alpha=.5;bl.width=fw*1.1;bl.height=fw*.34;bl.position.set(gx,by-fw*.05);shadowL.addChild(bl);
    return {sh,bl,by,gx,fw,f};
  }

  L.init=async function(host){
    try{
      if(!window.PIXI)return false;
      const test=document.createElement('canvas');if(!test.getContext('webgl2'))return false;
      app=new PIXI.Application();
      await app.init({width:host.clientWidth||960,height:host.clientHeight||600,preference:'webgl',backgroundAlpha:0,antialias:false,resolution:Math.min(2,devicePixelRatio||1),autoDensity:true,powerPreference:'high-performance'});
      app.ticker.stop();
      try{const gl=app.renderer.gl,ext=gl&&gl.getExtension('WEBGL_debug_renderer_info');L.gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):''}catch(e){L.gpu=''}
      app.canvas.id='gl';host.insertBefore(app.canvas,host.firstChild);
      tmpM=new PIXI.Matrix();
      world=new PIXI.Container();screen=new PIXI.Container();app.stage.addChild(world,screen);
      decalL=new PIXI.Container();shadowL=new PIXI.Container();ents=new PIXI.Container();ents.sortableChildren=true;lightL=new PIXI.Container();
      TX.rain=cvTex(4,24,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(200,220,240,0)');g.addColorStop(1,'rgba(200,220,240,.7)');x.fillStyle=g;x.fillRect(1,0,2,h)});
      TX.dust=cvTex(24,8,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(225,185,120,0)');g.addColorStop(1,'rgba(225,185,120,.7)');x.fillStyle=g;x.fillRect(0,2,w,4)});
      TX.blob=radial(128,[[0,'rgba(0,0,0,1)'],[.55,'rgba(0,0,0,.75)'],[1,'rgba(0,0,0,0)']]);
      TX.fog=radial(256,[[0,'rgba(225,230,235,.55)'],[1,'rgba(225,230,235,0)']]);
      TX.glow=radial(128,[[0,'rgba(255,170,70,.9)'],[.4,'rgba(255,120,30,.35)'],[1,'rgba(255,90,10,0)']]);
      TX.vig=cvTex(256,256,(x,w)=>{const g=x.createRadialGradient(w/2,w/2,w*.28,w/2,w/2,w*.72);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.75)');x.fillStyle=g;x.fillRect(0,0,w,w)});
      TX.arrow=cvTex(24,24,(x)=>{x.strokeStyle='#fff6c9';x.lineWidth=1.6;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(6,5);x.lineTo(17,12);x.lineTo(6,19);x.stroke()});
      L.ready=true;return true;
    }catch(e){console.warn('WebGL2 niedostępny:',e);L.ready=false;return false}
  };

  L.resize=function(w,h,dpr){
    if(!L.ready)return;cw=w;ch=h;
    const r=Math.max(.5,Math.min(2,dpr)*(L.settings?L.settings.res:1));
    app.renderer.resolution=r;app.renderer.resize(w,h);
    app.canvas.style.width=w+'px';app.canvas.style.height=h+'px';
    if(vig){vig.width=w;vig.height=h}
    if(veil){veil.clear().rect(0,0,w,h).fill(0xffffff)}
    if(flashS){flashS.clear().rect(0,0,w,h).fill(0xffffff)}
  };

  function clearAll(){
    for(const c of [world,screen])c.removeChildren().forEach(o=>o.destroy&&o.destroy());
    for(const k in pool)pool[k].clear();
    decorSp=[];baseSp=[];decalSp=[];ruinSp=[];glows=[];arrowSp=[];outerSp=null;
  }

  // statyczna warstwa lasu poza mapą (jedna tekstura z canvasu), tuż nad tłem
  let outerO=null,outerSp=null;
  function putOuter(){
    if(!world)return;if(outerSp){outerSp.destroy(true);outerSp=null}
    const t=PIXI.Texture.from(outerO.cv);outerSp=new PIXI.Sprite(t);outerSp.position.set(outerO.x0,outerO.y0);outerSp.width=outerO.w;outerSp.height=outerO.h;world.addChildAt(outerSp,Math.min(1,world.children.length));
  }
  L.setOuter=function(o){outerO=o;if(L.ready&&P)putOuter()};
  // budowa statycznych elementów mapy
  L.baseDead=function(i,rb){const b=baseSp[i];if(!b)return;if(b.sh)b.sh.visible=false;
    const t=rb&&T(rb.nm);if(t){b.sp.visible=false;const r=new PIXI.Sprite(t);r.anchor.set(0,0);r.position.set(rb.left,rb.top);r.width=rb.w;r.height=rb.h;r.zIndex=rb.bottom;ents.addChild(r);ruinSp.push(r);return}
    b.sp.tint=0x555555;b.sp.alpha=.6};
  /* ślady na ziemi z FX.D (pod cieniami i jednostkami): sprite'y z puli, podtekstury arkuszy 256 px */
  L.ground=function(list){if(!L.ready||!decalL)return;const C=FX.CELL;
    for(let i=0;i<list.length;i++){const d=list[i];let s=decalSp[i];if(!s){s=new PIXI.Sprite();s.anchor.set(.5);decalL.addChild(s);decalSp[i]=s}
      const t=sub(d.sheet,d.cell,[(d.cell&3)*C,(d.cell>>2)*C,C,C]);if(!t){s.visible=false;continue}
      s.visible=d.a>.01;s.texture=t;s.position.set(d.x,d.y);s.width=d.w;s.height=d.h;s.rotation=d.rot;s.alpha=Math.min(1,d.a)}
    for(let i=list.length;i<decalSp.length;i++)decalSp[i].visible=false};
  L.build=function(o){
    if(!L.ready)return;P=o;clearAll();
    const {M,S,CX,CY,pts,LEN,posAt,pathCv,pathBox}=o;
    // tło (cover na obszar świata)
    const bg=T('bg');
    const WW=9000,WH=7000;
    if(bg){const im=Assets.img('bg'),iw=im.width,ih=im.height,mc=document.createElement('canvas');mc.width=iw*2;mc.height=ih*2;const mx=mc.getContext('2d');
      mx.drawImage(im,0,0);mx.save();mx.translate(iw*2,0);mx.scale(-1,1);mx.drawImage(im,0,0);mx.restore();
      mx.save();mx.translate(0,ih*2);mx.scale(1,-1);mx.drawImage(im,0,0);mx.restore();mx.save();mx.translate(iw*2,ih*2);mx.scale(-1,-1);mx.drawImage(im,0,0);mx.restore();
      const mt=PIXI.Texture.from(mc);mt.source.style.addressMode='repeat';
      bgS=new PIXI.TilingSprite({texture:mt,width:WW,height:WH});bgS.anchor.set(.5);bgS.position.set(CX,CY);bgS.tint=0xb8b4b0}
    else{bgS=new PIXI.Sprite(PIXI.Texture.WHITE);bgS.anchor.set(.5);bgS.position.set(CX,CY);bgS.width=WW;bgS.height=WH;bgS.tint=0x2a2622}
    pathS=new PIXI.Sprite(PIXI.Texture.from(pathCv));pathS.position.set(pathBox[0],pathBox[1]);pathS.scale.set(1/(o.PS||1));
    trackG=new PIXI.Graphics();
    const dash=(w,col,a)=>{for(let d=0;d<LEN;d+=13){const p=posAt(d),q=posAt(d+7);trackG.moveTo(p[0],p[1]);trackG.lineTo(q[0],q[1])}trackG.stroke({width:w,color:col,alpha:a,cap:'round'})};
    dash(4.5,0x000000,.35);dash(2.6,0xffd23c,.95);
    arrows=new PIXI.Container();
    const na=Math.floor(LEN/48);for(let i=0;i<na;i++){const s=new PIXI.Sprite(TX.arrow);s.anchor.set(.5);s.alpha=.45;s.scale.set(.85);arrows.addChild(s);arrowSp.push(s)}
    blur=new PIXI.BlurFilter({strength:2.5,quality:1,resolution:.5});
    world.addChild(bgS,pathS,trackG,arrows,decalL,shadowL,ents,lightL);
    if(outerO)putOuter();
    // statyczne: dekoracje
    for(const d of S.decor){
      const t=T('o_'+d.nm);if(!t)continue;
      const sp=new PIXI.Sprite(t);sp.anchor.set(.5,1);sp.position.set(d.x,d.y);sp.width=d.w;sp.height=d.h;if(d.flip<0)sp.scale.x=-Math.abs(sp.scale.x);const fs=footShadow('o_'+d.nm,t,d.x,d.y,d.w,d.h,d.flip);sp.zIndex=fs.by;ents.addChild(sp);
      const sh=fs.sh;
      decorSp.push({sp,sh,kind:d.nm});
      if(d.nm==='fire'){const gl=new PIXI.Sprite(TX.glow);gl.anchor.set(.5);gl.position.set(d.x,d.y-d.h*.35);gl.blendMode='add';gl.scale.set(1.5);lightL.addChild(gl);glows.push({gl,ph:Math.random()*9,base:1.5})}
      if(d.nm==='genny'){const gl=new PIXI.Sprite(TX.glow);gl.anchor.set(.5);gl.position.set(d.x,d.y-d.h*.6);gl.blendMode='add';gl.tint=0xffe060;gl.scale.set(.6);lightL.addChild(gl);glows.push({gl,ph:0,base:.6,steady:1})}
    }
    // baza
    if(M.cluster){for(const c of M.cluster){const t=T('o_'+c[0]);if(!t)continue;const w=c[3],h=w*t.height/t.width,x=CX+c[1],y=CY+c[2];
      const sp=new PIXI.Sprite(t);sp.anchor.set(.5,1);sp.position.set(x,y);sp.width=w;sp.height=h;const fs=footShadow('o_'+c[0],t,x,y,w,h);sp.zIndex=fs.by;ents.addChild(sp);
      const sh=fs.sh;baseSp.push({sp,sh})}}
    else for(const b of S.bases){const t=T(b.k);if(!t){baseSp.push(null);continue}const w=b.bw,h=w*t.height/t.width,top=b.y+b.fy-Assets.foot(b.k).b*h;const sp=new PIXI.Sprite(t);sp.anchor.set(.5,0);sp.position.set(b.x,top);sp.width=w;sp.height=h;sp.zIndex=b.y+b.fy;ents.addChild(sp);
      const sh=footShadow(b.k,t,b.x,top+h,w,h).sh;baseSp.push({sp,sh})}
    // ekran: pogoda, winieta
    veil=new PIXI.Graphics().rect(0,0,cw||960,ch||600).fill(0xffffff);veil.alpha=0;
    rainC=new PIXI.Container();dustC=new PIXI.Container();fogC=new PIXI.Container();
    for(let i=0;i<260;i++){const s=new PIXI.Sprite(TX.rain);s.anchor.set(.5,0);s.rotation=.22;rainC.addChild(s)}
    for(let i=0;i<200;i++){const s=new PIXI.Sprite(TX.dust);s.anchor.set(.5);s.scale.set(.6+(i%3)*.5);dustC.addChild(s)}
    for(let i=0;i<2;i++){const s=new PIXI.Sprite(TX.fog);s.anchor.set(.5);s.scale.set(4.4);fogC.addChild(s)}
    flashS=new PIXI.Graphics().rect(0,0,cw||960,ch||600).fill(0xffffff);flashS.alpha=0;
    vig=new PIXI.Sprite(TX.vig);vig.width=cw;vig.height=ch;
    screen.addChild(veil,fogC,dustC,rainC,flashS,vig);
    L.apply();L.resize(cw||960,ch||600,devicePixelRatio||1);
  };

  L.stats=()=>({ents:ents?ents.children.length:0,shadow:shadowL?shadowL.children.length:0,tex:subCache.size,pu:pool.u.size,pe:pool.e.size,pd:pool.d.size,pw:pool.w.size});
  L.apply=function(){
    if(!L.ready||!L.settings)return;const st=L.settings;
    shadowL.visible=st.shadows!=='off';shadowL.filters=st.shadows==='soft'&&blur?[blur]:null;
    lightL.visible=!!st.glow;if(vig)vig.visible=!!st.vignette;
    if(app)app.renderer.resolution=app.renderer.resolution;
  };

  function sub(name,idx,fr){const k=name+idx;let t=subCache.get(k);if(!t){const b=T(name);if(!b)return null;t=new PIXI.Texture({source:b.source,frame:new PIXI.Rectangle(fr[0],fr[1],fr[2],fr[3])});subCache.set(k,t)}return t}
  const RECK=[4,2,10,8,3,0];

  function guardSheet(u,now,ctx){
    const f=GuardAnim.pick(u,now,P.posAt),C=GuardAnim.CELL,b=T(f.sheet),sz=u.fixed?66:84,S=sz*1.06,k=S/C,feet=u.y+(u.fixed?sz*.45:5);
    const tx=sub(f.sheet,f.row*8+f.col,[f.col*C,f.row*C,C,C]);
    let o=pool.u.get(u);
    if(!o){o={c:new PIXI.Container(),s:new PIXI.Sprite(tx),sh:new PIXI.Sprite(tx),sheet:1};o.s.anchor.set(.5,GuardAnim.FEET);ents.addChild(o.s);o.sh.anchor.set(.5,GuardAnim.FEET);o.sh.tint=0;o.sh.alpha=.34;shadowL.addChild(o.sh);pool.u.set(u,o)}
    o.seen=ctx.fr;o.s.texture=tx;o.sh.texture=tx;
    o.s.position.set(u.x,feet);o.s.scale.set(k);o.s.zIndex=u.fixed?u.site.y+1:u.y;
    if(u.fixed)o.sh.visible=false;else{o.sh.visible=true;setM(o.sh,k,0,-.75*k,-.38*k,u.x,feet)}
  }
  function guard(u,now,ctx){
    if(GuardAnim.ok(u.type))return guardSheet(u,now,ctx);
    let o=pool.u.get(u);const t=T('unit_'+u.type);if(!t)return;
    const sz=u.fixed?66:84,sp=t.width,split=Math.round(sp*.56),k=sz/sp,top=-sz/2,cut=split*k;
    if(!o){o={c:new PIXI.Container(),l:new PIXI.Sprite(sub('unit_'+u.type,'L',[0,split-3,sp,sp-split+3])),t:new PIXI.Sprite(sub('unit_'+u.type,'T',[0,0,sp,split+2])),sh:new PIXI.Sprite(t)};
      o.l.anchor.set(.5,0);o.t.anchor.set(.5,0);o.c.addChild(o.l,o.t);ents.addChild(o.c);o.sh.anchor.set(.5,1);o.sh.tint=0;o.sh.alpha=.34;shadowL.addChild(o.sh);pool.u.set(u,o)}
    o.seen=ctx.fr;
    const bob=Math.sin(now*8+(u.d||0)*.08)*2.2,mv=u.mv||1,aimF=Math.cos(u.aim||0)<0?-1:1,tf=(u.aimT>0)?aimF:mv,lf=mv,walk=!u.fixed,ph=now*8+(u.d||0)*.08;
    o.c.position.set(u.x,u.y);o.c.zIndex=u.fixed?u.site.y+1:u.y;
    setM(o.l,lf*k,0,lf*(walk?Math.sin(ph)*.14:0)*k,k,0,top+cut-4);
    const rc=(u.rec||0)*RECK[u.type],ax=Math.cos(u.aim||0),ay=Math.sin(u.aim||0),shk=u.type===5&&u.flash>0?(Math.random()-.5)*3:0;
    o.t.position.set(-ax*rc+shk,top+bob*.6-ay*rc*.4-(u.type===3?rc*.5:0));o.t.scale.set(tf*k,k);o.t.rotation=(tf!==lf&&u.aimT>0?.05:0)*tf;
    if(u.fixed){o.sh.visible=false}else{o.sh.visible=true;setM(o.sh,lf*k,0,-.42*sz/t.height*lf,-.22*sz/t.height,u.x,u.y+sz*.32)}
  }
  function enemy(e,now,ctx,M,CX,CY){
    const d=ctx.ENEMIES[e.k],t=T('enemy_'+e.k);if(!t)return;const sz=d.sz||d.r*5.4;
    if(EnemyAnim.ok(e.k)){ // wróg z arkuszy (8 kierunków, chód/bieg/czołganie i atak), kotwica = stała linia stóp, płaski cień-plama
      const tb=e.tb||{x:CX,y:CY,reach:M.reach},nd=Math.hypot(tb.x-e.x,tb.y-e.y),att=nd<tb.reach+46,f=EnemyAnim.pick(e,now,tb.x,tb.y,att),C=EnemyAnim.CELL,S=sz*f.t.K,gy=e.y+sz*.38,w=EnemyAnim.sw(f.t,f.row,S);
      const tx=sub(f.sheet,f.row*8+f.col,[f.col*C,f.row*C,C,C]);
      let o=pool.e.get(e);if(!o||!o.cr){if(o){o.s.destroy();o.bl.destroy()}o={cr:1,s:new PIXI.Sprite(tx),bl:new PIXI.Sprite(TX.blob)};o.s.anchor.set(.5,EnemyAnim.FEET);o.bl.anchor.set(.5);o.bl.tint=0;o.bl.alpha=.5;ents.addChild(o.s);shadowL.addChild(o.bl);pool.e.set(e,o)}
      o.seen=ctx.fr;o.s.texture=tx;o.s.position.set(e.x,gy);o.s.scale.set(S/C);o.s.zIndex=e.y;o.s.tint=e.flash>0?0xff9c8c:0xffffff;
      o.bl.width=w*1.05;o.bl.height=w*.26;o.bl.position.set(e.x,gy-1);return}
    if(d.crawl){ // pełzak: kotwica przy dolnej krawędzi ciała, płaski cień-plama pod ciałem, falowanie bez podskoków
      const ft=Assets.foot('enemy_'+e.k),gy=e.y+sz*.38,f=e.face||1,w=ft.w*sz,ph=now*5+e.x*.04,tb=e.tb||{x:CX,y:CY,reach:M.reach},nd=Math.hypot(tb.x-e.x,tb.y-e.y),att=nd<tb.reach+46,lx=att?(tb.x-e.x)/nd*Math.sin(now*14+e.x)*3:0;
      let o=pool.e.get(e);if(!o){o={s:new PIXI.Sprite(t),bl:new PIXI.Sprite(TX.blob)};o.s.anchor.set(.5,ft.b);o.bl.anchor.set(.5);o.bl.tint=0;o.bl.alpha=.5;ents.addChild(o.s);shadowL.addChild(o.bl);pool.e.set(e,o)}
      o.seen=ctx.fr;o.s.position.set(e.x+lx+Math.sin(ph)*1.6,gy);o.s.rotation=Math.sin(ph)*.035;o.s.scale.set(f*sz/t.width*(1+Math.sin(ph*1.3)*.025),sz/t.height);o.s.zIndex=e.y;o.s.tint=e.flash>0?0xff9c8c:0xffffff;
      o.bl.width=w*1.05;o.bl.height=w*.26;o.bl.position.set(e.x+lx,gy-1);return}
    let o=pool.e.get(e);if(!o){o={s:new PIXI.Sprite(t),sh:new PIXI.Sprite(t)};o.s.anchor.set(.5,.8);ents.addChild(o.s);o.sh.anchor.set(.5,1);o.sh.tint=0;o.sh.alpha=.34;shadowL.addChild(o.sh);pool.e.set(e,o)}
    o.seen=ctx.fr;const bob=Math.sin(now*9+e.x*.05)*2,tb=e.tb||{x:CX,y:CY,reach:M.reach},nd=Math.hypot(tb.x-e.x,tb.y-e.y),att=nd<tb.reach+46,lg=att?Math.sin(now*16+e.x)*6:0;
    const ex=att?(tb.x-e.x)/nd*lg:0,ey=att?(tb.y-e.y)/nd*lg*.5:0,f=e.face||1;
    o.s.position.set(e.x+ex,e.y+sz*.3+ey+bob);o.s.rotation=Math.sin(now*7+e.x*.07)*.07+(att?Math.sin(now*16+e.x)*.12*f:0);
    o.s.scale.set(f*sz/t.width,sz/t.height);o.s.zIndex=e.y;o.s.tint=e.flash>0?0xff9c8c:0xffffff;
    setM(o.sh,f*sz/t.width,0,-.42*sz/t.height*f,-.22*sz/t.height,e.x,e.y+sz*.32);
  }
  function dying(q,ctx){
    const d=ctx.ENEMIES[q.k],t=T('enemy_'+q.k);if(!t)return;const sz=d.sz||d.r*5.4;
    if(q.af&&EnemyAnim.ok(q.k)){ // martwy wróg z arkusza: ostatnia klatka, upadek (legged) lub spłaszczenie (pełzak)
      const a=q.af,df=EnemyAnim.dframe(q),C=EnemyAnim.CELL,S=sz*a.t.K,tx=df?sub(df.sheet,df.row*8+df.col,[df.col*C,df.row*C,C,C]):sub(a.sheet,a.row*8+a.col,[a.col*C,a.row*C,C,C]),e1=Math.min(1,q.t/.35),ez=1-Math.pow(1-e1,3);
      let o=pool.d.get(q);if(!o){o={s:new PIXI.Sprite(tx)};o.s.anchor.set(.5,EnemyAnim.FEET);ents.addChild(o.s);pool.d.set(q,o)}
      o.seen=ctx.fr;o.s.texture=tx;o.s.position.set(q.x,q.y+sz*.38);o.s.alpha=df?df.alpha:Math.max(0,1-Math.max(0,q.t-.45)/.35);o.s.zIndex=q.y-1;
      if(df){o.s.rotation=0;o.s.scale.set(S/C)}else if(a.t.crawl){o.s.rotation=0;o.s.scale.set(q.face*S/C*(1+ez*.08),S/C*(1-ez*.35))}else{o.s.rotation=q.face*ez*Math.PI/2*.92;o.s.scale.set(S/C)}
      return}
    let o=pool.d.get(q);if(!o){o={s:new PIXI.Sprite(t)};o.s.anchor.set(.5,d.crawl?Assets.foot('enemy_'+q.k).b:.8);ents.addChild(o.s);pool.d.set(q,o)}
    o.seen=ctx.fr;const e1=Math.min(1,q.t/.35),ez=1-Math.pow(1-e1,3);
    if(d.crawl){o.s.position.set(q.x,q.y+sz*.38);o.s.rotation=0;o.s.scale.set(q.face*sz/t.width*(1+ez*.08),sz/t.height*(1-ez*.35));o.s.alpha=Math.max(0,1-Math.max(0,q.t-.45)/.35);o.s.zIndex=q.y-1;return}
    o.s.position.set(q.x,q.y+sz*.3);o.s.rotation=q.face*ez*Math.PI/2*.92;o.s.scale.set(q.face*sz/t.width,sz/t.height);o.s.alpha=Math.max(0,1-Math.max(0,q.t-.45)/.35);o.s.zIndex=q.y-1;
  }
  function wall(w,ctx){
    const ws=window.wallSprite(w),nm=ws.nm,flip=ws.flip;
    const t=T(nm);if(!t)return;const ww=ws.ww,wh=ww*t.height/t.width;
    let o=pool.w.get(w);if(o&&o.nm!==nm){o.s.destroy();o.sh.destroy();o.bl.destroy();pool.w.delete(w);o=null}if(!o){o={s:new PIXI.Sprite(t),sh:new PIXI.Sprite(t),bl:new PIXI.Sprite(TX.blob)};o.s.anchor.set(.5,1);o.sh.anchor.set(.5,Assets.foot(nm).b);o.sh.tint=0;o.sh.alpha=.38;o.bl.anchor.set(.5);o.bl.tint=0;o.bl.alpha=.5;ents.addChild(o.s);shadowL.addChild(o.sh,o.bl);o.nm=nm;pool.w.set(w,o)}
    o.seen=ctx.fr;o.s.position.set(w.x,w.y+14);o.s.scale.set(flip*ww/t.width,wh/t.height);o.s.zIndex=w.y;o.s.tint=w.hp/w.max<.5?0xb9a58f:0xffffff;
    {const f=Assets.foot(nm),by=w.y+14-(1-f.b)*wh,fw=f.w*ww;setM(o.sh,flip*ww/t.width,0,-.5*wh/t.height*flip,-.07*wh/t.height,w.x,by);o.bl.width=fw*1.1;o.bl.height=fw*.34;o.bl.position.set(w.x+(f.cx-.5)*ww*flip,by-fw*.05)}
  }
  function tower(site,ctx){
    const t=T('o_watch_'+site.v);if(!t)return;
    let o=pool.t.get(site);if(!o){o={s:new PIXI.Sprite(t),sh:new PIXI.Sprite(t),bl:new PIXI.Sprite(TX.blob)};o.s.anchor.set(Tower.gx,Tower.gy);o.sh.anchor.set(Tower.gx,Tower.gy);o.sh.tint=0;o.sh.alpha=.38;o.bl.anchor.set(.5);o.bl.tint=0;o.bl.alpha=.5;ents.addChild(o.s);shadowL.addChild(o.sh,o.bl);pool.t.set(site,o)}
    o.seen=ctx.fr;const ww=Tower.W,k=ww/t.width,gy0=site.y+Tower.GY0;o.s.position.set(site.x,gy0);o.s.scale.set(k);o.s.zIndex=site.y;
    {const fw=Tower.FP*ww*.8;setM(o.sh,k,0,-.5*k,-.16*k,site.x,gy0);o.bl.width=fw;o.bl.height=fw*.34;o.bl.position.set(site.x,gy0)}
  }
  function sweep(m,fr){for(const [k,o] of m){if(o.seen!==fr){for(const part of Object.values(o))if(part&&part.destroy)part.destroy();m.delete(k)}}}

  let fr=0;
  L.frame=function(S,cam,now,ctx){
    if(!L.ready||!P)return;fr++;ctx.fr=fr;const {M,CX,CY,posAt,LEN}=P,st=L.settings;
    world.scale.set(cam.sc);world.position.set(cam.ox,cam.oy);
    // strzałki toru
    const off=(now*45*S.m.belt)%48;for(let i=0;i<arrowSp.length;i++){const d=off+i*48,a=posAt(d-5),b=posAt(d+5),c=posAt(d);const s=arrowSp[i];s.position.set(c[0],c[1]);s.rotation=Math.atan2(b[1]-a[1],b[0]-a[0])}
    for(const u of S.units)guard(u,now,ctx);
    for(const e of S.enemies)enemy(e,now,ctx,M,CX,CY);
    for(const q of S.dying)dying(q,ctx);
    for(const w of S.walls)wall(w,ctx);
    for(const t of S.sites)if(t.u)tower(t,ctx);
    for(const k in pool)sweep(pool[k],fr);
    for(const g of glows){g.gl.alpha=g.steady?.7:.65+Math.sin(now*9+g.ph)*.2+Math.sin(now*23+g.ph)*.1}
    // pogoda
    const wz=S.weather,on=st.weather&&wz.type;let k=0;if(on)k=Math.max(0,Math.min(1,wz.t/3,(wz.dur-wz.t)/3));
    const mult=st.particles==='high'?1:st.particles==='med'?.5:.2,W=cw,H=ch;
    rainC.visible=on&&wz.type==='rain';dustC.visible=on&&wz.type==='dust';fogC.visible=on&&wz.type==='fog';
    veil.alpha=0;
    if(on){
      if(wz.type==='rain'){veil.tint=0x7d8aa0;veil.blendMode='multiply';veil.alpha=.55*k;
        const n=Math.floor(rainC.children.length*mult);for(let i=0;i<rainC.children.length;i++){const s=rainC.children[i];s.visible=i<n;if(i<n){s.alpha=k;s.position.set(((i*137.5)+now*300)%(W+80)-40,((i*91.7)+now*1000+i*13)%(H+80)-40)}}
        lightning.next-=1/60;if(lightning.next<=0&&st.glow){lightning.t=.35;lightning.next=7+Math.random()*12}}
      else if(wz.type==='dust'){veil.tint=0xd8b27c;veil.blendMode='multiply';veil.alpha=.6*k;
        const n=Math.floor(dustC.children.length*mult);for(let i=0;i<dustC.children.length;i++){const s=dustC.children[i];s.visible=i<n;if(i<n){s.alpha=k;s.position.set(((i*173.3)+now*520)%(W+120)-60,((i*67.1)+Math.sin(now*1.3+i)*40+i*5)%H)}}}
      else{veil.tint=0xcfd4d9;veil.blendMode='normal';veil.alpha=.2*k;
        const nf=mult<.6?1:2;for(let i=0;i<fogC.children.length;i++){const s=fogC.children[i];s.visible=i<nf;if(i<nf){s.alpha=k*.9;s.position.set(((i*700)+now*18)%(W+900)-450,H*(.3+.4*i)+Math.sin(now*.3+i)*20)}}}
    }
    if(lightning.t>0){lightning.t-=1/60;flashS.alpha=Math.max(0,lightning.t/.35)*.45*(lightning.t>.2?1:Math.random())}else flashS.alpha=0;
    app.renderer.render({container:app.stage});
  };
  L.destroyCache=()=>{};
  return L;
})();
