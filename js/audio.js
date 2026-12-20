/* Dźwięk: domyślnie krótkie brzmienia syntezowane (WebAudio).
   Jeśli istnieje assets/sfx/<nazwa>.mp3, gra użyje pliku. Nazwy: shoot, hit, boom, buy, merge, wave, lose, win */
window.Sfx=(()=>{
  let ac=null,muted=false;const files={};
  const names=['shoot','hit','boom','buy','merge','wave','lose','win'];
  const last={};
  function ctx(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}return ac}
  function tone(f0,f1,dur,type,vol){
    const a=ctx();if(!a||muted)return;
    const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;
    o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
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
    if(now-(last[n]||0)<45)return;last[n]=now;      // limit, żeby hordy nie zagłuszały
    if(files[n]){const a=files[n].cloneNode();a.volume=.5;a.play().catch(()=>{});return}
    synth[n]&&synth[n]();
  }
  function load(){names.forEach(n=>{const a=new Audio();a.oncanplaythrough=()=>{files[n]=a};a.src='assets/sfx/'+n+'.mp3';a.load()})}
  return {play,load,toggle:()=>(muted=!muted),get muted(){return muted}};
})();
