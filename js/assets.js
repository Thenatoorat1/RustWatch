/* Warstwa zasobów: każdy obrazek jest opcjonalny.
   Wrzuć plik do assets/ (nazwy niżej) i gra go użyje; brak pliku = rysunek proceduralny. */
/* Animacja strażnika (Karabin, type 1) z arkuszy: wybór arkusza/wiersza/kolumny */
window.GuardAnim={
  CELL:192,FEET:180/192,STRIDE:44,
  // typ strażnika -> arkusze (chodzenie / chodzenie ze strzelaniem); Karabin=1, Snajper=2
  SH:{0:{walk:'shooter_walk',shoot:'shooter_shoot'},1:{walk:'guard_walk',shoot:'guard_shoot'},2:{walk:'sniper_walk',shoot:'sniper_shoot'},3:{walk:'mortar_walk',shoot:'mortar_shoot'},4:{walk:'cryo_walk',shoot:'cryo_shoot'},5:{walk:'saw_walk',shoot:'saw_shoot'}},
  has:t=>!!GuardAnim.SH[t],
  ok:t=>{const h=GuardAnim.SH[t];return !!(h&&Assets.img(h.walk)&&Assets.img(h.shoot))},
  // kąt (ekran, y w dół) -> wiersz arkusza: S,SW,W,NW,N,NE,E,SE
  row:a=>(((Math.round(a/(Math.PI/4))%8)+8)%8+6)%8,
  pick(u,now,posAt){
    const h=GuardAnim.SH[u.type];let sheet,ang,col;
    if(u.fixed){ // wieża: stoi w miejscu, przy strzale klatka z błyskiem
      sheet=h.shoot;ang=u.aim==null?Math.PI/2:u.aim;col=u.aimT>.7?2:0}
    else{
      const d=u.d||0,a=posAt(d-6),b=posAt(d+6);ang=Math.atan2(b[1]-a[1],b[0]-a[0]);col=Math.floor(d/GuardAnim.STRIDE*8)%8; // nogi zgodnie z drogą po torze
      if(u.aimT>0){sheet=h.shoot;ang=u.aim||0}else sheet=h.walk}
    return {sheet,row:GuardAnim.row(ang),col:((col%8)+8)%8};
  }
};
/* Animacje wrogów z arkuszy (webp): assets/zom_<typ>_walk.webp (chód/bieg/czołganie) i zom_<typ>_att.webp (atak przy bazie/barykadzie), 8x8 klatek po 192 px, wiersze S,SW,W,NW,N,NE,E,SE.
   Typy: 0 Pełzak (zombie), 1 Biegacz (bieg), 2 Grubas, 3 Pancerny (policja), 4 Rój (czołganie), 5 Skoczek, 6 Szarżer, 7 Tarcza, 8 Guzik, 9 Boss. Stała linia stóp/ciała przy ziemi: w każdej klatce dół bryły stoi na y=180 (FEET), więc kotwica = FEET.
   K = skala względem sz wroga, ST = droga (px) na jeden cykl 8 klatek chodu, FPS = tempo ataku, SH = szerokość cienia (ułamek rozmiaru; tablica = zależnie od wiersza, dla pełzaka).
   Wrogowie bez arkuszy zostają przy statycznym sprite'cie z animacją proceduralną. */
window.EnemyAnim={CELL:192,FEET:180/192,
  T:{0:{walk:'zom_0_walk',att:'zom_0_att',K:.95,ST:46,FPS:9,SH:.34},
     1:{walk:'zom_1_walk',att:'zom_1_att',K:.87,ST:62,FPS:12,SH:.32},
     2:{walk:'zom_2_walk',att:'zom_2_att',K:.94,ST:44,FPS:8,SH:.46},
     3:{walk:'zom_3_walk',att:'zom_3_att',att2:'zom_3_att2',hit:'zom_3_hit',die:'zom_3_die',DT:1.15,K:.95,ST:38,FPS:8,SH:.4}, // Pancerny: zombie w pancerzu policji (atak na zmianę: cios pięścią i chwyt; zachwianie po trafieniu; animowana śmierć)
     4:{walk:'zom_4_walk',att:'zom_4_att',K:1.05,ST:34,FPS:9,SH:[.42,.56,.72,.56,.42,.56,.72,.56],crawl:1},
     5:{walk:'zom_5_walk',att:'zom_5_att',K:.95,ST:56,FPS:10,SH:.3},   // Skoczek: nożownik w masce
     6:{walk:'zom_6_walk',att:'zom_6_att',K:.92,ST:64,FPS:10,SH:.36},  // Szarżer: kolczasta pałka (cios w ataku)
     7:{walk:'zom_7_walk',att:'zom_7_att',K:.95,ST:40,FPS:9,SH:.44},   // Tarcza: szabrownik z drzwiami/tarczą
     8:{walk:'zom_8_walk',att:'zom_8_att',K:.95,ST:44,FPS:8,SH:.34},   // Guzik: koktajl Mołotowa (w ataku rzut)
     9:{walk:'zom_9_walk',att:'zom_9_att',K:1.02,ST:34,FPS:7,SH:.6},   // Boss: zombie-brutal z maczugą (cios w ataku)
    10:{walk:'zom_10_walk',att:'zom_10_att',K:1.2,ST:40,FPS:7,SH:.46}}, // Mini-boss: fioletowy mutant z młotem (uderzenie w ziemię w ataku)
  has:k=>!!EnemyAnim.T[k],
  HIT:.35,
  ok:k=>{const t=EnemyAnim.T[k];return !!(t&&[t.walk,t.att,t.att2,t.hit,t.die].every(n=>!n||Assets.img(n)))},
  // opcjonalne arkusze: att2 = drugi atak (na zmianę co cykl), hit = zachwianie po trafieniu (e.hitAt), die = klatki śmierci (czas DT)
  dframe(q){const a=q.af,t=a&&a.t;if(!t||!t.die)return null;return{sheet:t.die,row:a.row,col:Math.min(7,Math.floor(q.t/(t.DT*.55)*8)),alpha:Math.max(0,Math.min(1,(t.DT-q.t)/.4))}},
  onHit(e){const t=EnemyAnim.T[e.k];if(t&&t.hit){const n=performance.now()/1000;if(!(n-(e.hitAt||-9)<1))e.hitAt=n}},
  sw:(t,row,S)=>(Array.isArray(t.SH)?t.SH[row]:t.SH)*S,
  pick(e,now,CX,CY,att){
    const t=EnemyAnim.T[e.k],ang=att?Math.atan2(CY-e.y,CX-e.x):Math.atan2(e.uy===undefined?CY-e.y:e.uy,e.ux===undefined?CX-e.x:e.ux);
    const q=att?Math.floor(now*t.FPS+(e.x*.13)):Math.floor((e.tr||0)/t.ST*8);let col=q%8,sheet=att?(t.att2&&Math.floor(q/8)%2?t.att2:t.att):t.walk;
    if(t.hit&&e.hitAt!==undefined&&now-e.hitAt<EnemyAnim.HIT&&now>=e.hitAt){sheet=t.hit;col=Math.min(7,Math.floor((now-e.hitAt)/EnemyAnim.HIT*8))}
    return e.af={sheet,row:GuardAnim.row(ang),col:((col%8)+8)%8,t};
  }
};
/* Wieża (assets/obj/watch.png, 420x596): szerokość na ekranie W, kotwica = środek czterech stóp (gx,gy jako ułamki), GY0 = przesunięcie kotwicy względem pola, DECK = wysokość platformy nad ziemią. Na wieży zawsze stoi Snajper (typ 2). */
window.Tower={W:110,gx:240/480,gy:455/600,GY0:6,TYPE:2,EXTRA:5,FP:.9};
/* 4 widoki wieży (assets/obj/watch_<ul|ur|lr|ll>.png, 480x600, kotwica = środek czterech stóp, stopy na jednej linii, ta sama skala). Reguła: drabina zwrócona ku środkowi mapy, więc wieża w lewym-górnym rogu pokazuje widok "ul" (drabina po prawej-przodzie) itd. cx,cy = środek platformy w pikselach obrazu (tam staje strażnik). */
Tower.V={ul:{cx:238,cy:163},ur:{cx:240,cy:183},lr:{cx:240,cy:176},ll:{cx:236,cy:178}};
Tower.key=(x,y,CX,CY)=>(y<CY?'u':'l')+(x<CX?'l':'r');
Tower.dk=v=>(455-Tower.V[v].cy)/480*Tower.W;   // wysokość platformy nad ziemią (px ekranu)
Tower.dx=v=>(Tower.V[v].cx-240)/480*Tower.W;   // przesunięcie środka platformy względem kotwicy
Tower.cost=(s,cost)=>cost(s,Tower.TYPE)+Tower.EXTRA;
window.Assets=(()=>{
  const names=['bg','core','belt','base_0','base_1','base_2'];
  for(let i=0;i<6;i++)names.push('unit_'+i);   // Strzelec, Karabin, Snajper, Moździerz, Mróz, Piła
  for(let i=0;i<11;i++)names.push('enemy_'+i); // Pełzak ... Boss, Mutant
  for(const n of ['sedan','sedan2','pickup','pickup2','trailer','crates','crates2','sandbag','fence','tent','bunker','hut','hut2','hangar','genny','tank','barrier','busstop','tarp','fence2','fire','tree','tree2','dish','tower','bush'])names.push('o_'+n);
  // Roślinność lasu (webp, wycięta z magenty): tree_{oak,leaf,spruce,pine,dead,split}1-5, bush_{green,pink,thorn,dry}1-5
  for(const c of ['tree_oak','tree_leaf','tree_spruce','tree_pine','tree_dead','tree_split','bush_green','bush_pink','bush_thorn','bush_dry'])for(let i=1;i<=5;i++)names.push('o_'+c+i);
  for(const v of ['ul','ur','lr','ll'])names.push('o_watch_'+v);
  names.push('path_a','path_b','w_bagA','w_bagB','w_horiz','w_jersey','w_vert','w_fenceA','w_sand_h','w_sand_v','w_fence_h','w_fence_v','w_jersey_h','w_jersey_v','o_watch');
  for(const k of [0,1,2,3,4,5,6,7,8,9,10])names.push('zom_'+k+'_walk','zom_'+k+'_att');
  names.push('zom_3_att2','zom_3_hit','zom_3_die'); // Pancerny: drugi atak (chwyt), zachwianie, śmierć // arkusze animacji wrogów (webp)
  names.push('guard_walk','guard_shoot','sniper_walk','sniper_shoot','shooter_walk','shooter_shoot','mortar_walk','mortar_shoot','cryo_walk','cryo_shoot','saw_walk','saw_shoot'); // arkusze animacji strażników (Karabin, Snajper): 8x8 klatek po 192 px (wiersze: S,SW,W,NW,N,NE,E,SE); *_shoot = chodzenie ze strzelaniem
  for(const n of ['boom','muzzle','smoke','decal','splash','proj','acid','frost','fire','ruin_1','ruin_2'])names.push('fx_'+n); // efekty: assets/fx/fx_*.webp
  const imgs={};
  function load(){
    return Promise.all(names.map(n=>new Promise(res=>{
      const im=new Image();
      im.onload=()=>{imgs[n]=im;res()};
      im.onerror=()=>res();           // brak pliku to nie błąd
      im.src=(n.startsWith('fx_')?'assets/fx/'+n+'.webp':n.startsWith('w_')?'assets/wall/'+n.slice(2)+'.png':n.startsWith('o_')?'assets/obj/'+n.slice(2)+(/^o_(tree|bush)_[a-z]+\d$/.test(n)?'.webp':'.png'):'assets/'+n+((n==='bg'||n.startsWith('path_'))?'.jpg':n.startsWith('zom_')?'.webp':'.png'))+'?v='+(window.VERSION||'');
    })));
  }
  // Podstawa (kontakt z ziemią) wyliczona z alfa-maski: b = dolna krawędź bryły (ułamek wysokości, bez luźnych chwastów/gruzu),
  // cx = środek podstawy (ułamek szerokości), w = szerokość podstawy (ułamek szerokości)
  const footC={};
  function foot(n){
    if(n.startsWith('o_watch'))return {b:Tower.gy,cx:Tower.gx,w:Tower.FP};
    if(footC[n])return footC[n];
    const im=imgs[n];if(!im)return{b:.96,cx:.5,w:.7};
    const sc=Math.min(1,120/im.width),W=Math.max(8,Math.round(im.width*sc)),H=Math.max(8,Math.round(im.height*sc));
    const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,0,0,W,H);
    let a;try{a=x.getImageData(0,0,W,H).data}catch(e){return footC[n]={b:.96,cx:.5,w:.7}}
    const wd=new Array(H).fill(0),x0=new Array(H).fill(W),x1=new Array(H).fill(-1);let mx=1;
    for(let j=0;j<H;j++){for(let i=0;i<W;i++)if(a[(j*W+i)*4+3]>110){wd[j]++;if(i<x0[j])x0[j]=i;if(i>x1[j])x1[j]=i}if(wd[j]>mx)mx=wd[j]}
    // dolna krawędź bryły: najniższy wiersz o szerokości >= 45% najszerszego (pomija cienkie źdźbła i odłamki)
    const veg=/^o_(tree|bush)_[a-z]+\d$/.test(n);
    let bot=H-1;if(veg){while(bot>0&&wd[bot]<2)bot--}else while(bot>0&&wd[bot]<mx*.45)bot--;
    let lo=W,hi=-1;for(let j=Math.max(0,bot-Math.round(H*(veg?.05:.07)));j<=bot;j++){if(x1[j]>=0){if(x0[j]<lo)lo=x0[j];if(x1[j]>hi)hi=x1[j]}}
    if(hi<0){lo=0;hi=W-1}
    return footC[n]={b:(bot+1)/H,cx:(lo+hi+1)/2/W,w:Math.max(.2,(hi-lo+1)/W)};
  }
  return {load,foot,img:n=>imgs[n]||null,names};
})();
