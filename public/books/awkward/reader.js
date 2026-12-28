(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key,val) { try { localStorage.setItem(key,String(val)); } catch {} }
  };
  let size = Math.min(1.8, Math.max(1, Number(storage.get('awkward-size')) || 1.10));
  const applySize = () => { root.style.setProperty('--readsize',size.toFixed(2)+'rem'); storage.set('awkward-size',size); };
  $('less').onclick = () => { size=Math.max(1,size-.1); applySize(); };
  $('more').onclick = () => { size=Math.min(1.8,size+.1); applySize(); };
  applySize();
  const fonts = {
    sans:'Arial,Helvetica,sans-serif',
    wide:'Verdana,Geneva,sans-serif',
    system:'system-ui,-apple-system,BlinkMacSystemFont,sans-serif',
    serif:'Georgia,"Times New Roman",serif'
  };
  const applyFont = val => {
    if(!Object.hasOwn(fonts,val)) val='sans';
    $('font').value=val; root.style.setProperty('--readfont',fonts[val]); storage.set('awkward-font',val);
  };
  const spacings = {
    compact:['1.48','.66em'],
    balanced:['1.65','.88em'],
    relaxed:['1.82','1.2em']
  };
  const applySpacing = val => {
    if(!Object.hasOwn(spacings,val)) val='compact';
    $('spacing').value=val; root.style.setProperty('--leading',spacings[val][0]); root.style.setProperty('--paragraph',spacings[val][1]); storage.set('awkward-spacing',val);
  };
  $('font').onchange=e=>applyFont(e.target.value);
  $('spacing').onchange=e=>applySpacing(e.target.value);
  applyFont(storage.get('awkward-font')||'sans');
  applySpacing(storage.get('awkward-spacing')||'compact');
  const dark=on=>{root.classList.toggle('night',on);$('night').setAttribute('aria-pressed',String(on));$('night').textContent=on?'On':'Off';storage.set('awkward-night',on);};
  dark(storage.get('awkward-night')==='true');
  $('night').onclick=()=>dark(!root.classList.contains('night'));
  document.addEventListener('click',e=>{if($('settings').open && !$('settings').contains(e.target)) $('settings').open=false;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && $('settings').open) $('settings').open=false;});
  const progress=()=>{const max=root.scrollHeight-innerHeight;$('progress').style.width=(max>0?scrollY/max*100:0)+'%';};
  addEventListener('scroll',progress,{passive:true});addEventListener('resize',progress);progress();

  // Browser-native speech: no server, no network audio uploads.
  // Short utterances avoid long-form speech stalls common on mobile.
  const paragraphs=Array.from(document.querySelectorAll('.story section p'));
  const chunks=[];
  for(let i=0;i<paragraphs.length;i++){
    const text=paragraphs[i].textContent.trim().replace(/\s+/g,' ');
    if(!text) continue;
    let part='';
    const words=text.split(' ');
    for(const word of words){
      if(part && part.length+word.length+1>220){chunks.push({text:part,paragraph:i});part=word;}
      else part+=(part?' ':'')+word;
    }
    if(part)chunks.push({text:part,paragraph:i});
  }
  const synth=window.speechSynthesis;
  const supported=!!synth && typeof window.SpeechSynthesisUtterance==='function';
  let cursor=0, mode='stopped', serial=0, utterance=null, lastHighlight=null;
  const recording=$('recorded-audio');
  let recorded=false;
  const changeRate=()=>{const rate=Number($('audio-rate').value);return Number.isFinite(rate)&&rate>0?rate:1;};
  const display=()=>{
    const shown=mode!=='stopped'||recorded;$('audio-player').hidden=!shown;document.body.classList.toggle('audio-active',shown);
    $('audio-toggle').textContent=mode==='playing'?'Pause':mode==='ended'?'Listen again':'Resume';
    $('listen').setAttribute('aria-pressed',String(mode==='playing'));
    if(recorded){const pct=Number.isFinite(recording.duration)&&recording.duration>0?Math.round(recording.currentTime/recording.duration*100):0;$('audio-progress').style.width=pct+'%';$('audio-status').textContent=(recording.paused?'Recorded · ':'Listening · ')+pct+'%';return;}
    const pct=chunks.length?Math.min(100,Math.round(cursor/chunks.length*100)):0;
    $('audio-progress').style.width=pct+'%';
    $('audio-status').textContent=mode==='ended'?'Finished':mode==='paused'?'Paused · '+pct+'%':mode==='playing'?'Listening · '+pct+'%':'Ready';
  };
  const highlight=i=>{
    if(lastHighlight===i)return;
    if(lastHighlight!==null)paragraphs[lastHighlight]?.classList.remove('speaking');
    lastHighlight=i;
    if(i!==null && paragraphs[i]){
      const p=paragraphs[i];p.classList.add('speaking');
      if($('audio-follow').checked){const rect=p.getBoundingClientRect();if(rect.top<80||rect.bottom>window.innerHeight-135)p.scrollIntoView({block:'center',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
    }
  };
  const cancel=()=>{serial++;utterance=null;if(supported)synth.cancel();};
  const voices=()=>{
    if(!supported)return;
    let prev=$('audio-voice').value;
    $('audio-voice').replaceChildren(new Option('Device default',''));
    for(const voice of synth.getVoices().filter(v=>v.lang.toLowerCase().startsWith('en'))){
      $('audio-voice').append(new Option(voice.name+' ('+voice.lang+')',voice.voiceURI));
    }
    if([...$('audio-voice').options].some(o=>o.value===prev))$('audio-voice').value=prev;
  };
  const speak=()=>{
    if(!supported||mode!=='playing')return;
    if(cursor>=chunks.length){mode='ended';cursor=chunks.length;highlight(null);display();return;}
    const job=++serial;
    const chunk=chunks[cursor];
    highlight(chunk.paragraph);display();
    const u=new SpeechSynthesisUtterance(chunk.text);u.lang='en-CA';u.rate=changeRate();
    const selected=synth.getVoices().find(v=>v.voiceURI===$('audio-voice').value);
    if(selected){u.voice=selected;u.lang=selected.lang;}
    else {const en=synth.getVoices().find(v=>v.lang==='en-CA')||synth.getVoices().find(v=>v.lang.startsWith('en'));if(en){u.voice=en;u.lang=en.lang;}}
    utterance=u;
    u.onend=()=>{if(job!==serial||mode!=='playing')return;cursor++;speak();};
    u.onerror=e=>{if(job!==serial||mode!=='playing')return;mode='paused';display();$('speech-notice').textContent='The device voice was not available. A recorded narration is available instead.';openRecorded(true);};
    try{synth.speak(u);}catch{mode='paused';display();openRecorded(true);}
  };
  const start=()=>{
    if(recorded){if(recording.paused)recording.play().catch(()=>{});else recording.pause();return;}
    if(!supported){openRecorded(true);return;}
    if(mode==='playing'){pause();return;}
    if(mode==='ended'||mode==='stopped')cursor=0;
    cancel();mode='playing';display();speak();
  };
  const pause=()=>{if(mode==='playing'){mode='paused';cancel();display();}};
  const closeRecorded=()=>{recording.pause();recording.currentTime=0;recorded=false;$('recorded-player').hidden=true;document.querySelector('.audio-controls').hidden=false;display();};
  const stop=()=>{if(recorded)closeRecorded();cancel();mode='stopped';cursor=0;highlight(null);display();};
  function openRecorded(autoplay=false){
    cancel();mode='stopped';highlight(null);recorded=true;
    $('recorded-player').hidden=false;document.querySelector('.audio-controls').hidden=true;
    $('audio-options').hidden=true;$('audio-options-toggle').setAttribute('aria-expanded','false');
    display();if(autoplay)recording.play().catch(()=>{$('audio-status').textContent='Tap play to listen';});
  }
  $('use-recorded').onclick=()=>openRecorded(true);
  $('recorded-close').onclick=()=>{closeRecorded();stop();};
  $('try-device-voice').onclick=()=>{closeRecorded();start();};
  for(const event of ['timeupdate','play','pause','loadedmetadata','ended'])recording.addEventListener(event,display);
  recording.addEventListener('error',()=>{$('audio-status').textContent='Audio unavailable; try device voice';});
  const back=()=>{
    const wasPlaying=mode==='playing';cancel();
    const p=chunks[Math.min(cursor,chunks.length-1)]?.paragraph??0;
    cursor=Math.max(0,chunks.findIndex(c=>c.paragraph===Math.max(0,p-1)));
    if(wasPlaying){mode='playing';speak();}else{mode='paused';highlight(chunks[cursor]?.paragraph??null);display();}
  };
  $('listen').onclick=start;$('listen-hero').onclick=start;
  $('audio-toggle').onclick=()=>mode==='playing'?pause():start();
  $('audio-stop').onclick=stop;$('audio-back').onclick=back;
  const restartCurrent=()=>{if(mode==='playing'){cancel();speak();}};
  $('audio-rate').onchange=restartCurrent;
  $('audio-voice').onchange=restartCurrent;
  $('audio-options-toggle').onclick=()=>{const on=$('audio-options').hidden;$('audio-options').hidden=!on;$('audio-options-toggle').setAttribute('aria-expanded',String(on));};
  if(supported){voices();if(synth.addEventListener)synth.addEventListener('voiceschanged',voices);else synth.onvoiceschanged=voices;}
  addEventListener('pagehide',stop);
  display();
})();
