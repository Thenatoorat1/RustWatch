/* Dźwięk: domyślnie krótkie brzmienia syntezowane (WebAudio).
   Jeśli istnieje assets/sfx/<nazwa>.mp3, gra użyje pliku. Nazwy: shoot, hit, boom, buy, merge, wave, lose, win */
window.Sfx=(()=>{
  let ac=null,muted=false,vM=.7,vS=.7;const files={},bufs={};let act=0;
  const names=['shoot','hit','boom','buy','merge','wave','lose','win','click','wallbuild','wallbreak'];
  try{muted=localStorage.getItem('rw-mute')==='1';const a=localStorage.getItem('rw-vm'),b=localStorage.getItem('rw-vs');if(a!==null)vM=+a;if(b!==null)vS=+b}catch(e){}
  const mus={};let curName=null,cur=null,gi=0;const GT=['game1','game2'];
  const last={};
  function ctx(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}return ac}
  function tone(f0,f1,dur,type,vol){
    const a=ctx();if(!a||muted)return;
    const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;
    o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    g.gain.setValueAtTime(Math.max(.0002,vol*vS/.7),t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur);
  }
  const synth={
    shoot:()=>tone(520,260,.07,'square',.025),hit:()=>tone(200,90,.06,'triangle',.04),
    boom:()=>tone(140,40,.25,'sawtooth',.06),buy:()=>tone(440,880,.12,'square',.05),
    merge:()=>{tone(500,1000,.15,'triangle',.07);setTimeout(()=>tone(750,1500,.15,'triangle',.07),90)},
    wave:()=>tone(220,440,.4,'sawtooth',.05),lose:()=>tone(300,50,.9,'sawtooth',.08),win:()=>tone(400,1200,.8,'triangle',.08)
  };
  function play(n){
    if(muted)return;const now=performance.now();
    if(now-(last[n]||0)<(n==='shoot'||n==='hit'?80:45))return;last[n]=now;      // limit, żeby hordy nie zagłuszały
    if(bufs[n]){const a=ctx();if(a&&a.state==='running'&&act<12){const src=a.createBufferSource(),g=a.createGain();src.buffer=bufs[n];g.gain.value=Math.min(1,.5*vS/.7);src.connect(g).connect(a.destination);act++;src.onended=()=>{act--;try{src.disconnect();g.disconnect()}catch(e){}};src.start();return}if(a&&a.state==='suspended')a.resume();if(act>=12)return}
    synth[n]&&synth[n]();
  }
  function load(){names.forEach(n=>{fetch('assets/sfx/'+n+'.mp3'+(window.VERSION?'?v='+window.VERSION:'')).then(r=>r.ok?r.arrayBuffer():null).then(ab=>{if(!ab)return;const a=ctx();if(!a)return;const done=b=>{bufs[n]=b};const pr=a.decodeAudioData(ab,done,()=>{});if(pr&&pr.catch)pr.catch(()=>{})}).catch(()=>{})})}
  function track(n){return mus[n]||(mus[n]=Object.assign(new Audio('assets/music/'+n+'.mp3'),{preload:'auto',volume:.35*vM/.7}))}
  function startMusic(){
    if(!curName||muted)return;
    const n=curName==='game'?GT[gi%GT.length]:'menu';
    if(cur&&cur!==track(n))cur.pause();
    cur=track(n);cur.loop=curName==='menu';
    cur.onended=()=>{if(curName==='game'){gi++;startMusic()}};
    const p=cur.play();if(p&&p.catch)p.catch(()=>{});
  }
  function music(name){if(curName===name)return;curName=name;if(cur){cur.pause();cur=null}if(name)startMusic()}
  function toggle(){muted=!muted;try{localStorage.setItem('rw-mute',muted?'1':'0')}catch(e){}
    if(muted){if(cur)cur.pause()}else startMusic();return muted}
  function setVol(k,v){v=Math.max(0,Math.min(1,v));if(k==='m'){vM=v;for(const n in mus)mus[n].volume=.35*vM/.7;try{localStorage.setItem('rw-vm',v)}catch(e){}}else{vS=v;try{localStorage.setItem('rw-vs',v)}catch(e){}}}
  addEventListener('pointerdown',()=>{if(ac&&ac.state==='suspended')ac.resume();if(!muted&&curName&&(!cur||cur.paused))startMusic()});
  return {play,load,music,toggle,setVol,get vol(){return{m:vM,s:vS}},get muted(){return muted}};
})();
