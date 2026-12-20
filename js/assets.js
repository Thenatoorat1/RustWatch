/* Warstwa zasobów: każdy obrazek jest opcjonalny.
   Wrzuć plik do assets/ (nazwy niżej) i gra go użyje; brak pliku = rysunek proceduralny. */
window.Assets=(()=>{
  const names=['bg','core','belt','base_0','base_1','base_2'];
  for(let i=0;i<6;i++)names.push('unit_'+i);   // Strzelec, Karabin, Snajper, Moździerz, Mróz, Piła
  for(let i=0;i<10;i++)names.push('enemy_'+i); // Pełzak ... Boss
  for(const n of ['sedan','sedan2','pickup','pickup2','trailer','crates','crates2','sandbag','fence','tent','bunker','hut','hut2','hangar','genny','tank','barrier','busstop','tarp','fence2','fire','tree','tree2','dish','tower','bush'])names.push('o_'+n);
  names.push('path_a','path_b','w_bagA','w_bagB','w_horiz','w_jersey','w_vert','w_fenceA','w_sand_h','w_sand_v','w_fence_h','w_fence_v','w_jersey_h','w_jersey_v','o_watch');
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
