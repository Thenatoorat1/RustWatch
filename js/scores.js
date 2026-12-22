/* Lista wyników. Lokalnie zawsze (localStorage).
   Globalnie: Firebase Firestore (kolekcja "scores"), SDK ładowane z CDN jako moduł ES
   przez dynamic import(). Gdy sieć/Firestore nie działa -> lista lokalna. */
window.Scores=(()=>{
  const CFG={apiKey:"AIzaSyCu9qwAZpWSRXF6MXfRkBbSqjtEWLHCZjA",authDomain:"rustwatch-c7ad5.firebaseapp.com",projectId:"rustwatch-c7ad5",storageBucket:"rustwatch-c7ad5.firebasestorage.app",messagingSenderId:"584290684058",appId:"1:584290684058:web:1394141f564728e3cbe323"};
  const V='11.0.2',CDN='https://www.gstatic.com/firebasejs/'+V+'/';
  const KEY='belt-survivors-scores';
  const local=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return[]}};
  const save=l=>{try{localStorage.setItem(KEY,JSON.stringify(l))}catch(e){}};
  const timeout=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))]);
  let fbP=null,ok=false;
  function fb(){
    if(!fbP)fbP=(async()=>{
      const [a,f]=await Promise.all([import(CDN+'firebase-app.js'),import(CDN+'firebase-firestore.js')]);
      return{f,db:f.getFirestore(a.initializeApp(CFG))};
    })();
    fbP.catch(()=>{fbP=null});
    return fbP;
  }
  async function submit(name,score,wave){
    name=String(name).slice(0,16);score=Math.max(0,Math.min(1000000,Math.round(score)));wave=Math.round(wave);
    const l=local();l.push({name,score,wave});l.sort((a,b)=>b.score-a.score);save(l.slice(0,10));
    try{const {f,db}=await timeout(fb(),8000);
      await timeout(f.addDoc(f.collection(db,'scores'),{name,score,wave,ts:Date.now()}),8000);
    }catch(e){console.warn('Scores: zapis globalny nieudany',e)}
  }
  async function top(){
    try{const {f,db}=await timeout(fb(),8000);
      const s=await timeout(f.getDocs(f.query(f.collection(db,'scores'),f.orderBy('score','desc'),f.limit(10))),8000);
      ok=true;return{global:true,list:s.docs.map(d=>d.data())};
    }catch(e){console.warn('Scores: odczyt globalny nieudany',e)}
    return{global:false,list:local()};
  }
  return {submit,top,get hasGlobal(){return ok}};
})();
