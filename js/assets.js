/* Warstwa zasobów: każdy obrazek jest opcjonalny.
   Wrzuć plik do assets/ (nazwy niżej) i gra go użyje; brak pliku = rysunek proceduralny. */
window.Assets=(()=>{
  const names=['bg','core','belt'];
  for(let i=0;i<6;i++)names.push('unit_'+i);   // Strzelec, Karabin, Snajper, Moździerz, Mróz, Piła
  for(let i=0;i<10;i++)names.push('enemy_'+i); // Pełzak ... Boss
  const imgs={};
  function load(){
    return Promise.all(names.map(n=>new Promise(res=>{
      const im=new Image();
      im.onload=()=>{imgs[n]=im;res()};
      im.onerror=()=>res();           // brak pliku to nie błąd
      im.src='assets/'+n+'.png';
    })));
  }
  return {load,img:n=>imgs[n]||null,names};
})();
