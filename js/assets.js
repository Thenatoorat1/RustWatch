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
  return {load,img:n=>imgs[n]||null,names};
})();
