(() => {
  'use strict';
  const C=window.GatsbyNarrationCore,$=s=>document.querySelector(s),KEY='gatsby-narration-v1';
  const audio=$('#narration-audio'),panel=$('#narration-player'),status=$('#narration-status');
  let session=null,worker=null,serial=0,url=null,unlocked=false,previewPromise=null,speed=1;
  try{speed=C.validSpeed(JSON.parse(localStorage.getItem(KEY)||'null')?.speed);}catch{}
  const dbPromise=new Promise(resolve=>{
    if(!window.indexedDB){resolve(null);return;}
    try{const request=indexedDB.open('gatsby-narration-cache',1);request.onupgradeneeded=()=>request.result.createObjectStore('clips',{keyPath:'key'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>resolve(null);request.onblocked=()=>resolve(null);}catch{resolve(null);}
  });
  async function cached(key){
    const db=await dbPromise;if(!db)return null;
    return new Promise(resolve=>{try{const request=db.transaction('clips').objectStore('clips').get(key);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>resolve(null);}catch{resolve(null);}});
  }
  async function store(key,chunks){
    const bytes=chunks.reduce((n,b)=>n+b.size,0);if(bytes>24*1024*1024)return;
    const db=await dbPromise;if(!db)return;
    try{
      const tx=db.transaction('clips','readwrite'),clips=tx.objectStore('clips'),request=clips.getAll();
      request.onsuccess=()=>{
        const previous=request.result.filter(c=>c.key!==key).sort((a,b)=>a.used-b.used);
        let used=previous.reduce((n,c)=>n+c.bytes,bytes);
        while(previous.length&&(used>48*1024*1024||previous.length>=64)){const old=previous.shift();used-=old.bytes;clips.delete(old.key);}
        clips.put({key,chunks,bytes,used:Date.now()});
      };
    }catch{} // Storage is optional; playback always works without a cache.
  }
  async function fingerprint(text){const data=new TextEncoder().encode(C.normalize(text));return [...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(n=>n.toString(16).padStart(2,'0')).join('');}
  async function preview(hash){
    if(!previewPromise)previewPromise=fetch('./audio/previews.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
    const all=await previewPromise,file=all[hash];if(!file)return null;
    try{const response=await fetch(`./audio/${file}`);return response.ok?await response.blob():null;}catch{return null;}
  }
  function setStatus(message){status.textContent=message;}
  function release(){if(url){URL.revokeObjectURL(url);url=null;}}
  function applySpeed(){audio.playbackRate=speed;audio.defaultPlaybackRate=speed;audio.preservesPitch=true;$('#narration-speed').value=String(speed);}
  function sync(){
    const active=session;document.body.classList.toggle('narration-open',Boolean(active));
    document.querySelectorAll('[data-narrate]').forEach(button=>{
      const selected=active&&button.dataset.narrate===String(active.paragraph)&&button.dataset.narrationKind===active.kind;
      button.setAttribute('aria-label',selected?`${active.error?'Retry':active.finished?'Replay':active.paused?'Resume':'Pause'} narration: ${active.label}`:`Listen to ${button.dataset.listenLabel||'the male voice sample'}`);
      button.classList.toggle('is-reading',Boolean(selected));button.setAttribute('aria-pressed',String(Boolean(selected&&!active.paused&&!active.finished&&!active.error)));
      const label=button.querySelector('.listen-label');if(label)label.textContent=selected?(active.error?'Try again':active.finished?'Replay':active.paused?'Resume':'Pause'):(button.hasAttribute('data-narration-demo')?'Try the male voice':(button.dataset.narrationKind.endsWith('original')?'Listen to original':'Listen to plain English')+(button.dataset.narrationKind.startsWith('table-')?' schedule':''));
    });
    document.querySelectorAll('.paragraph-pair.is-speaking').forEach(el=>el.classList.remove('is-speaking'));
    if(active){
      document.querySelector(active.kind.startsWith('table-')?`[data-schedule="${active.paragraph}"]`:`[data-pair="${active.paragraph}"]`)?.classList.add('is-speaking');
      $('#narration-toggle').textContent=active.error?'Try again':active.finished?'↻ Replay':active.paused?'▶ Resume':'Ⅱ Pause';
      $('#narration-toggle').setAttribute('aria-pressed',String(!active.paused&&!active.finished&&!active.error));
      $('#narration-label').textContent=active.label;
      $('#narration-buffered').textContent=active.total?`${active.chunks.filter(Boolean).length} of ${active.total} parts ready`:'';
      $('#narration-progress').max=active.total||1;$('#narration-progress').value=active.finished?active.total:active.index;
    }
  }
  function stop(hide=true){
    ++serial;worker?.postMessage({type:'stop'});audio.pause();audio.removeAttribute('src');audio.load();release();session=null;
    if(hide)panel.hidden=true;sync();
  }
  function fail(message){if(!session)return;audio.pause();session.playing=false;session.error=true;setStatus(message);sync();}
  function ensureWorker(){
    if(worker)return worker;
    worker=new Worker('./narration-worker.js',{type:'module'});
    worker.onmessage=({data})=>{
      if(!C.accepts(session,data.id))return;
      if(data.type==='loading'){setStatus(`${session.paused?'Paused · ':''}Loading the male voice${data.percent===null?'…':` · ${data.percent}% of voice model`}. First use may take a minute.`);}
      else if(data.type==='ready'){session.total=data.total;setStatus(session.paused?'Paused · Preparing your paragraph…':'Preparing your paragraph…');sync();}
      else if(data.type==='chunk'){
        session.chunks[data.index]=new Blob([data.buffer],{type:'audio/wav'});session.total=data.total;sync();
        if(!session.playing&&!session.paused)playNext();
      }else if(data.type==='complete'){
        session.complete=true;store(session.key,session.chunks);
        if(!session.playing&&!session.paused)playNext();
      }else if(data.type==='error'){console.error('Narration model error:',data.message);fail('The male voice could not load or generate this passage. Check your connection, then select Try again.');}
    };
    worker.onerror=()=>{worker.terminate();worker=null;fail('Narration could not start in this browser. Try again in a current version of Safari, Chrome, Edge, or Firefox.');};
    return worker;
  }
  async function unlock(){
    if(unlocked)return;
    // Activate this media element during the user's tap, including on iOS Safari.
    const wav=new ArrayBuffer(2444),view=new DataView(wav),write=(offset,text)=>[...text].forEach((c,i)=>view.setUint8(offset+i,c.charCodeAt(0)));
    write(0,'RIFF');view.setUint32(4,2436,true);write(8,'WAVEfmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,24000,true);view.setUint32(28,48000,true);view.setUint16(32,2,true);view.setUint16(34,16,true);write(36,'data');view.setUint32(40,2400,true);
    const silent=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));audio.src=silent;
    try{await audio.play();if(audio.src===silent)audio.pause();unlocked=true;}catch{}finally{URL.revokeObjectURL(silent);}
  }
  async function start(paragraph,kind,text,label){
    stop(false);const id=serial;
    session=Object.assign(C.createSession(id,''),{paragraph,kind,text,label});panel.hidden=false;setStatus('Preparing male narration…');sync();
    await unlock();if(!C.accepts(session,id))return;
    try{
      const hash=await fingerprint(text);if(!C.accepts(session,id))return;session.key=`${C.VERSION}:${hash}`;
      const saved=await cached(session.key);if(!C.accepts(session,id))return;
      const sample=saved?null:await preview(hash);if(!C.accepts(session,id))return;
      if(saved||sample){session.chunks=saved?saved.chunks:[sample];session.total=session.chunks.length;session.complete=true;if(saved)store(session.key,session.chunks);if(!session.paused)playNext();}
      else ensureWorker().postMessage({type:'speak',id,text});
    }catch{if(C.accepts(session,id))fail('Narration is temporarily unavailable. Check your connection and select Try again.');}
  }
  async function playNext(){
    const current=session;if(!current||current.paused||current.playing||current.error)return;
    const chunk=current.chunks[current.index];
    if(!chunk){
      if(current.complete&&current.index>=current.total){current.finished=true;setStatus('Paragraph complete. Select Replay to listen again.');sync();}
      else setStatus('Preparing the next part…');return;
    }
    release();url=URL.createObjectURL(chunk);audio.src=url;applySpeed();current.playing=true;
    const playback=current.playback=(current.playback||0)+1;
    setStatus(`Playing · Part ${current.index+1} of ${current.total} · Michael, male voice`);sync();
    try{await audio.play();}catch(error){
      if(!C.accepts(session,current.id)||current.playback!==playback||current.paused)return;
      current.playing=false;current.paused=true;setStatus(error.name==='NotAllowedError'?'Audio is ready. Select Resume to allow playback.':'Playback paused. Select Resume to try again.');sync();
    }
  }
  function toggle(){
    if(!session)return;
    if(session.error){start(session.paragraph,session.kind,session.text,session.label);return;}
    if(session.finished){replay();return;}
    session.paused=!session.paused;
    if(session.paused){audio.pause();setStatus('Paused. Select Resume when you are ready.');}
    else if(session.playing){const current=session,playback=current.playback=(current.playback||0)+1;applySpeed();audio.play().catch(()=>{if(C.accepts(session,current.id)&&current.playback===playback){session.paused=true;setStatus('Select Resume to allow audio playback.');sync();}});setStatus(`Playing · Part ${session.index+1} of ${session.total} · Michael, male voice`);}
    else playNext();sync();
  }
  function replay(){if(!session)return;if(session.error){start(session.paragraph,session.kind,session.text,session.label);return;}audio.pause();release();session.index=0;session.playing=false;session.paused=false;session.finished=false;session.error=false;playNext();}
  audio.addEventListener('ended',()=>{if(!audio.ended||!session||!session.playing)return;session.playing=false;session.index++;sync();if(!session.paused)playNext();});
  audio.addEventListener('error',()=>{if(audio.error&&session&&session.playing)fail('This audio could not be played. Select Try again.');});
  $('#narration-toggle').addEventListener('click',toggle);$('#narration-replay').addEventListener('click',replay);$('#narration-stop').addEventListener('click',()=>stop());
  $('#narration-speed').addEventListener('change',e=>{speed=C.validSpeed(e.target.value);applySpeed();try{localStorage.setItem(KEY,JSON.stringify({speed}));}catch{}});
  applySpeed();
  window.addEventListener('pagehide',()=>stop());
  window.GatsbyNarration={
    stop,
    sync,
    button(p,kind){return `<div class="paragraph-audio-tools"><button class="listen-button" data-narrate="${p.id}" data-narration-kind="${kind}" data-listen-label="${C.label(p,kind)}" aria-pressed="false" aria-label="Listen to ${C.label(p,kind)}"><span aria-hidden="true">▶</span><span class="listen-label">Listen to ${kind.endsWith('original')?'original':'plain English'}${kind.startsWith('table-')?' schedule':''}</span></button></div>`;},
    onClick(el){
      if(!el.matches('[data-narrate]'))return false;
      const p=window.GATSBY.paragraphs.find(p=>p.id===Number(el.dataset.narrate));if(!p)return true;
      const kind=el.dataset.narrationKind;
      const block=kind.startsWith('table-')?window.GATSBY.chapters[p.chapter-1].blocks.find(b=>b.after===p.localId):null;
      const text=block?C.scheduleText(block.rows,kind==='table-modern'):p[kind==='original'?'original':'modern'];
      if(session&&session.paragraph===p.id&&session.kind===kind)toggle();else start(p.id,kind,text,C.label(p,kind));return true;
    }
  };
})();
