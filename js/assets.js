/* Warstwa zasobów: każdy obrazek jest opcjonalny.
   Wrzuć plik do assets/ (nazwy niżej) i gra go użyje; brak pliku = rysunek proceduralny. */
/* Animacja strażnika (Karabin, type 1) z arkuszy: wybór arkusza/wiersza/kolumny */
window.GuardAnim={
  CELL:192,TYPE:1,FEET:180/192,STRIDE:44,
  ok:()=>!!(Assets.img('guard_walk')&&Assets.img('guard_shoot')),
  // kąt (ekran, y w dół) -> wiersz arkusza: S,SW,W,NW,N,NE,E,SE
  row:a=>(((Math.round(a/(Math.PI/4))%8)+8)%8+6)%8,
  pick(u,now,posAt){
    let sheet,ang,col;
    if(u.aimT>0){sheet='guard_shoot';ang=u.aim||0;col=Math.floor(now*20+(u.d||0)*.1)%8}
    else if(u.fixed){sheet='guard_shoot';ang=u.aim==null?Math.PI/2:u.aim;col=0}
    else{const d=u.d||0,a=posAt(d-6),b=posAt(d+6);sheet='guard_walk';ang=Math.atan2(b[1]-a[1],b[0]-a[0]);col=Math.floor(d/GuardAnim.STRIDE*8)%8}
    return {sheet,row:GuardAnim.row(ang),col:((col%8)+8)%8};
  }
};
window.Assets=(()=>{
  const names=['bg','core','belt','base_0','base_1','base_2'];
  for(let i=0;i<6;i++)names.push('unit_'+i);   // Strzelec, Karabin, Snajper, Moździerz, Mróz, Piła
  for(let i=0;i<10;i++)names.push('enemy_'+i); // Pełzak ... Boss
  for(const n of ['sedan','sedan2','pickup','pickup2','trailer','crates','crates2','sandbag','fence','tent','bunker','hut','hut2','hangar','genny','tank','barrier','busstop','tarp','fence2','fire','tree','tree2','dish','tower','bush'])names.push('o_'+n);
  names.push('path_a','path_b','w_bagA','w_bagB','w_horiz','w_jersey','w_vert','w_fenceA','w_sand_h','w_sand_v','w_fence_h','w_fence_v','w_jersey_h','w_jersey_v','o_watch');
  names.push('guard_walk','guard_shoot');      // arkusze animacji strażnika-karabinu: 8x8 klatek po 192 px (wiersze: S,SW,W,NW,N,NE,E,SE)
  const imgs={};
  function load(){
    return Promise.all(names.map(n=>new Promise(res=>{
      const im=new Image();
      im.onload=()=>{imgs[n]=im;res()};
      im.onerror=()=>res();           // brak pliku to nie błąd
      im.src=(n.startsWith('w_')?'assets/wall/'+n.slice(2)+'.png':n.startsWith('o_')?'assets/obj/'+n.slice(2)+'.png':'assets/'+n+((n==='bg'||n.startsWith('path_'))?'.jpg':'.png'))+'?v='+(window.VERSION||'');
    })));
  }
  // Podstawa (kontakt z ziemią) wyliczona z alfa-maski: b = dolna krawędź bryły (ułamek wysokości, bez luźnych chwastów/gruzu),
  // cx = środek podstawy (ułamek szerokości), w = szerokość podstawy (ułamek szerokości)
  const footC={};
  function foot(n){
    if(footC[n])return footC[n];
    const im=imgs[n];if(!im)return{b:.96,cx:.5,w:.7};
    const sc=Math.min(1,120/im.width),W=Math.max(8,Math.round(im.width*sc)),H=Math.max(8,Math.round(im.height*sc));
    const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,0,0,W,H);
    let a;try{a=x.getImageData(0,0,W,H).data}catch(e){return footC[n]={b:.96,cx:.5,w:.7}}
    const wd=new Array(H).fill(0),x0=new Array(H).fill(W),x1=new Array(H).fill(-1);let mx=1;
    for(let j=0;j<H;j++){for(let i=0;i<W;i++)if(a[(j*W+i)*4+3]>110){wd[j]++;if(i<x0[j])x0[j]=i;if(i>x1[j])x1[j]=i}if(wd[j]>mx)mx=wd[j]}
    // dolna krawędź bryły: najniższy wiersz o szerokości >= 45% najszerszego (pomija cienkie źdźbła i odłamki)
    let bot=H-1;while(bot>0&&wd[bot]<mx*.45)bot--;
    let lo=W,hi=-1;for(let j=Math.max(0,bot-Math.round(H*.07));j<=bot;j++){if(x1[j]>=0){if(x0[j]<lo)lo=x0[j];if(x1[j]>hi)hi=x1[j]}}
    if(hi<0){lo=0;hi=W-1}
    return footC[n]={b:(bot+1)/H,cx:(lo+hi+1)/2/W,w:Math.max(.2,(hi-lo+1)/W)};
  }
  return {load,foot,img:n=>imgs[n]||null,names};
})();
