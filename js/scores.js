/* Lista wyników. Lokalnie zawsze (localStorage).
   Globalnie: ustaw API_URL (np. Cloudflare Worker), a gra będzie robić
   GET API_URL -> [{name,score,wave}] oraz POST API_URL {name,score,wave}. */
window.Scores=(()=>{
  const API_URL='';           // <- tu wklej adres backendu, gdy będzie gotowy
  const KEY='belt-survivors-scores';
  const local=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return[]}};
  const save=l=>{try{localStorage.setItem(KEY,JSON.stringify(l))}catch(e){}};
  async function submit(name,score,wave){
    const l=local();l.push({name,score,wave});l.sort((a,b)=>b.score-a.score);save(l.slice(0,10));
    if(API_URL){try{await fetch(API_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name,score,wave})})}catch(e){}}
  }
  async function top(){
    if(API_URL){try{const r=await fetch(API_URL);if(r.ok)return{global:true,list:await r.json()}}catch(e){}}
    return{global:false,list:local()};
  }
  return {submit,top,get hasGlobal(){return !!API_URL}};
})();
