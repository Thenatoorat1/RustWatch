/* Postęp między grami (localStorage 'rw-prof'): odblokowania map i strażników, cele dnia, osiągnięcia.
   API: Meta.mapOpen(i), Meta.unitOpen(i), Meta.cond(kind,i), Meta.run() (start gry), Meta.ev(typ,wartość), Meta.end(win,wave,baseFull,mapIdx), Meta.bonusGold(), Meta.render(el). ?unlock=1 w adresie odblokowuje wszystko. */
window.Meta=(()=>{
  const KEY='rw-prof',MAPN=['Bunkier','Przyczepa','Osada','Wieża ciśnień','Garnizon'],UNN=['Strzelec','Karabin','Snajper','Moździerz','Mróz','Piła'];
  // warunki: best = najdalsza fala, kills = zabici łącznie, wins = wygrane gry
  const MAPU=[null,{f:'best',n:3},{f:'best',n:5},{f:'best',n:7},{f:'wins',n:1}];
  const UNU=[null,null,{f:'kills',n:60},{f:'best',n:4},{f:'kills',n:250},{f:'best',n:6}];
  const LBL={best:n=>'dotrzyj do fali '+n,kills:n=>'pokonaj łącznie '+n+' wrogów',wins:n=>n===1?'wygraj grę':'wygraj '+n+' gry'};
  const ACH=[
    ['first','Pierwsza krew','Pokonaj pierwszego wroga.',p=>p.kills>=1],
    ['k100','Stuknęło sto','Pokonaj łącznie 100 wrogów.',p=>p.kills>=100],
    ['k1000','Rzeźnik pustkowi','Pokonaj łącznie 1000 wrogów.',p=>p.kills>=1000],
    ['w5','Połowa drogi','Dotrzyj do fali 5.',p=>p.best>=5],
    ['win','Przetrwali','Wygraj grę (10 fal).',p=>p.wins>=1],
    ['win3','Weteran','Wygraj 3 gry.',p=>p.wins>=3],
    ['nodmg','Nietykalni','Wygraj, nie tracąc ani punktu życia bazy.',p=>!!p.flags.nodmg],
    ['mini','Łowca mutantów','Pokonaj mini-bossa Mutanta.',p=>!!p.flags.mini],
    ['boss','Zabójca bossa','Pokonaj bossa.',p=>!!p.flags.boss],
    ['air5','Naloty na zamówienie','Użyj nalotu 5 razy.',p=>p.air>=5],
    ['wall50','Budowniczy','Postaw łącznie 50 barykad.',p=>p.walls>=50],
    ['star','Pełna gwiazdka','Scal strażnika do poziomu 4.',p=>!!p.flags.lvl4],
    ['day','Sumienny','Wykonaj wszystkie cele dnia.',p=>!!p.flags.daily]
  ];
  const TPL=[
    ['kills',s=>30+s%4*15,n=>'Pokonaj '+n+' wrogów w jednej grze'],
    ['wave',s=>4+s%4,n=>'Dotrzyj do fali '+n+' w jednej grze'],
    ['air',s=>1+s%2,n=>'Użyj nalotu '+n+(n===1?' raz':' razy')+' w jednej grze'],
    ['walls',s=>4+s%4*2,n=>'Postaw '+n+' barykad w jednej grze'],
    ['towers',s=>1+s%2,n=>'Postaw '+n+(n>1?' wieże':' wieżę')+' w jednej grze'],
    ['merges',s=>2+s%3,n=>'Scal strażników '+n+' razy w jednej grze']
  ];
  let P=null,R=null,dirty=0,timer=0;
  const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
  function fresh(){
    let best=0;try{for(const r of JSON.parse(localStorage.getItem('belt-survivors-scores'))||[])best=Math.max(best,r.wave|0)}catch(e){}
    return{v:1,best,kills:0,wins:0,runs:0,air:0,walls:0,towers:0,merges:0,flags:{},ach:{},day:'',goals:[]};
  }
  function newDay(){
    P.day=today();const h=hash(P.day),idx=[0,1,2,3,4,5];const pick=[];
    for(let i=0;i<3;i++){const j=(h>>>(i*5))%idx.length;pick.push(idx.splice(j,1)[0])}
    P.goals=pick.map((t,i)=>{const T=TPL[t],n=T[1]((h>>>(i*3+1))%97);return{t:T[0],n,text:T[2](n),p:0,done:0}});
    P.flags.daily=P.flags.daily&&false;
  }
  function load(){
    try{P=JSON.parse(localStorage.getItem(KEY))}catch(e){P=null}
    if(!P||P.v!==1)P=fresh();
    P.flags=P.flags||{};P.ach=P.ach||{};
    if(P.day!==today())newDay();
    save();
  }
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}dirty=0};
  const later=()=>{dirty=1;if(!timer)timer=setTimeout(()=>{timer=0;if(dirty)save()},2000)};
  const all=()=>/[?&]unlock=1/.test(location.search);
  const ok=(c)=>!c||all()||(c.f==='best'?P.best>=c.n:c.f==='kills'?P.kills>=c.n:P.wins>=c.n);
  function notify(t){if(Meta.onToast)Meta.onToast(t)}
  function checkAch(){
    for(const a of ACH){if(!P.ach[a[0]]&&a[3](P)){P.ach[a[0]]=Date.now();notify('🏆 Osiągnięcie: '+a[1])}}
  }
  function goals(){
    let done=0;
    for(const g of P.goals){
      if(!R)break;const v=R[g.t]||0;g.p=Math.max(g.p,Math.min(g.n,v));
      if(!g.done&&v>=g.n){g.done=1;notify('✔ Cel dnia: '+g.text)}
      done+=g.done?1:0;
    }
    if(done===3&&!P.flags.daily){P.flags.daily=1}
  }
  // zdarzenia gry
  const API={
    onToast:null,
    load,
    mapOpen:i=>ok(MAPU[i]),unitOpen:i=>ok(UNU[i]),
    cond:(kind,i)=>{const c=(kind==='map'?MAPU:UNU)[i];return c&&!ok(c)?LBL[c.f](c.n):''},
    run(){R={kills:0,wave:0,air:0,walls:0,towers:0,merges:0};P.runs++;later()},
    bonusGold(){return Math.min(45,P.goals.filter(g=>g.done).length*15)},
    ev(t,v){
      if(!R)return;
      if(t==='kill'){P.kills++;R.kills++;if(v===10)P.flags.mini=1;if(v===9)P.flags.boss=1}
      else if(t==='air'){P.air++;R.air++}
      else if(t==='wall'){P.walls++;R.walls++}
      else if(t==='tower'){P.towers++;R.towers++}
      else if(t==='merge'){P.merges++;R.merges++;if(v>=4)P.flags.lvl4=1}
      else if(t==='wave'){R.wave=Math.max(R.wave,v);P.best=Math.max(P.best,v)}
      goals();checkAch();later();
    },
    end(win,wave,baseFull){
      if(!R)return;R.wave=Math.max(R.wave,wave);P.best=Math.max(P.best,wave);
      if(win){P.wins++;if(baseFull)P.flags.nodmg=1}
      goals();checkAch();save();R=null;
    },
    render(el){
      const li=(a,b,c,d)=>'<li'+(d?' class="ok"':'')+'><b>'+a+'</b> <span>'+b+'</span>'+(c?' <em>'+c+'</em>':'')+'</li>';
      let h='<h2>Postępy</h2><p class="sub">Rekord: fala '+P.best+' · wygrane: '+P.wins+' · pokonani wrogowie: '+P.kills+'</p>';
      h+='<h3>Cele dnia</h3><ul>'+P.goals.map(g=>li(g.text,Math.min(g.n,g.p)+'/'+g.n,g.done?'wykonane':'',g.done)).join('')+'</ul><p class="sub">Za każdy wykonany cel dostajesz +15 ZŁ na start gry (do +45). Cele zmieniają się codziennie.</p>';
      h+='<h3>Odblokowania</h3><ul>'+MAPN.map((n,i)=>li('Mapa: '+n,ok(MAPU[i])?'odblokowana':'',ok(MAPU[i])?'':API.cond('map',i),ok(MAPU[i]))).join('')+UNN.map((n,i)=>li('Strażnik: '+n,ok(UNU[i])?'odblokowany':'',ok(UNU[i])?'':API.cond('unit',i),ok(UNU[i]))).join('')+'</ul>';
      h+='<h3>Osiągnięcia ('+Object.keys(P.ach).length+'/'+ACH.length+')</h3><ul>'+ACH.map(a=>li(a[1],a[2],P.ach[a[0]]?'zdobyte':'',P.ach[a[0]])).join('')+'</ul>';
      el.innerHTML=h;
    }
  };
  load();
  return API;
})();
