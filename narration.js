(() => {
  'use strict';
  const C=window.GatsbyNarrationCore,A=window.GatsbyAudiobookCore,$=s=>document.querySelector(s),D=window.GATSBY;
  const audio=$('#narration-audio'),panel=$('#narration-player'),KEY='gatsby-audiobook-v1';
  let raw;try{raw=JSON.parse(localStorage.getItem(KEY)||'null');}catch{}
  const settings=A.clean(raw),jobs=new Map(),memory=new Map();
  let manifest=null,session=null,serial=0,objectURL=null,lastSaved=0,reader=null,batch=null,lastFollow=null,libraryTurn=0,playTurn=0,retry=null;
  let manifestPromise=null;
  function loadManifest(){
    if(!manifestPromise)manifestPromise=fetch(`./audiobook-manifest.json?v=${A.RELEASE}`).then(r=>{if(!r.ok)throw Error('Audio library unavailable');return r.json();}).then(m=>{manifest=m;renderLibrary();return m;}).catch(e=>{manifestPromise=null;throw e;});
    return manifestPromise;
  }
  loadManifest().catch(()=>{$('#book-library-status').textContent='The audio library could not load. Select Play to try again.';});
  const position=()=>session?(session.loaded?audio.currentTime:session.target):0;
  function save(){try{localStorage.setItem(KEY,JSON.stringify(settings));}catch{}}
  function remember(){if(session)settings.last={chapter:session.track.chapter,kind:session.track.kind,time:position()};save();}
  const kindName=kind=>kind==='original'?'Original':'Plain English';
  const urlFor=track=>A.sourceURL(track,location.href);
  async function cache(){try{return await caches.open(A.CACHE);}catch{return null;}}
  async function stored(track){const c=await cache();try{return c?await c.match(urlFor(track)):null;}catch{return null;}}
  async function cachedBlob(track){const r=await stored(track);return r?await r.blob():memory.get(track.sha256)||null;}
  function notify(message){$('#book-library-status').textContent=message;}
  function status(message){$('#narration-status').textContent=message;}
  async function storeTrack(track,blob,pinned){
    const c=await cache();if(!c){memory.set(track.sha256,blob);while(memory.size>2)memory.delete(memory.keys().next().value);if(pinned)throw Error('Offline storage unavailable');return;}
    const keys=await c.keys(),entries=[];let bytes=blob.size;
    for(const key of keys){if(key.url===urlFor(track))continue;const r=await c.match(key);const size=Number(r.headers.get('Content-Length')||0);bytes+=size;entries.push({key,size,pinned:r.headers.get('X-Gatsby-Offline')==='saved',when:Number(r.headers.get('X-Gatsby-Saved')||0)});}
    for(const e of entries.filter(e=>!e.pinned).sort((a,b)=>a.when-b.when)){if(bytes<=512*1024*1024)break;await c.delete(e.key);bytes-=e.size;}
    if(bytes>512*1024*1024)throw Error('Offline storage budget reached');
    const response=new Response(blob,{headers:{'Content-Type':'audio/mpeg','Content-Length':String(blob.size),'X-Gatsby-Offline':pinned?'saved':'prefetched','X-Gatsby-Saved':String(Date.now()),'X-Gatsby-Sha256':track.sha256}});
    try{await c.put(urlFor(track),response.clone());}catch(e){
      for(const entry of entries.filter(e=>!e.pinned))await c.delete(entry.key);
      await c.put(urlFor(track),response);
    }
  }
  async function ensure(track,pinned=false){
    const key=track.sha256,hit=await stored(track);
    if(hit){if(pinned&&hit.headers.get('X-Gatsby-Offline')!=='saved')await storeTrack(track,await hit.blob(),true);return;}
    if(jobs.has(key)){const job=jobs.get(key);job.pinned ||=pinned;return job.promise;}
    const job={pinned,percent:0,controller:new AbortController()};jobs.set(key,job);
    job.promise=(async()=>{
      const response=await fetch(urlFor(track),{signal:job.controller.signal});if(!response.ok)throw Error('Audio download failed');
      const stream=response.body.getReader(),parts=[];let loaded=0;
      for(;;){const {done,value}=await stream.read();if(done)break;parts.push(value);loaded+=value.byteLength;job.percent=Math.min(100,Math.round(loaded/track.bytes*100));renderDownloadProgress();}
      const blob=new Blob(parts,{type:'audio/mpeg'});if(blob.size!==track.bytes)throw Error('Incomplete audio file');
      const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());const hash=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==track.sha256)throw Error('Audio integrity check failed');
      await storeTrack(track,blob,job.pinned);
    })().finally(()=>{jobs.delete(key);renderDownloadProgress();renderLibrary();});
    renderDownloadProgress();return job.promise;
  }
  function renderDownloadProgress(){
    if(session){
      const current=jobs.get(session.track.sha256),next=manifest&&A.nextTrack(manifest,session.track),job=next&&jobs.get(next.sha256);
      $('#narration-save').disabled=Boolean(current);$('#narration-save').textContent=current?`Saving ${current.percent}%`:'Save offline';
      if(current)$('#narration-buffered').textContent=`Saving this complete chapter · ${current.percent}%`;
      else if(job)$('#narration-buffered').textContent=`Preparing Chapter ${next.chapter} ahead · ${job.percent}%`;
    }
    if(batch){const track=batch.tracks[batch.index],job=track&&jobs.get(track.sha256);notify(`Saving ${kindName(batch.kind)} for offline listening · ${batch.index} / ${batch.tracks.length} chapters ready${job?` · Chapter ${track.chapter}: ${job.percent}%`:''}`);}
  }
  async function prepareNext(){
    if(!session||!settings.continuous||!manifest)return;
    const id=session.id,next=A.nextTrack(manifest,session.track);if(!next){$('#narration-buffered').textContent='Final chapter of the book';return;}
    try{await ensure(next);if(session?.id===id)$('#narration-buffered').textContent=`Chapter ${next.chapter} is ready to play next`;}
    catch{if(session?.id===id)$('#narration-buffered').textContent='The next chapter will stream when needed.';}
  }
  function release(){if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}}
  function applySpeed(){audio.playbackRate=settings.speed;audio.preservesPitch=true;$('#narration-speed').value=String(settings.speed);}
  function applyMute(){audio.muted=settings.muted;$('#book-muted').checked=settings.muted;$('#narration-mute').textContent=settings.muted?'Unmute':'Mute';$('#narration-mute').setAttribute('aria-pressed',String(settings.muted));}
  function currentSegment(){return session?A.segmentAt(session.track,position()):null;}
  function sync(){
    document.body.classList.toggle('narration-open',!panel.hidden);
    const segment=currentSegment();
    document.querySelectorAll('[data-narrate]').forEach(button=>{
      const kind=button.dataset.narrationKind,selected=Boolean(session&&segment&&Number(button.dataset.narrate)===segment.id&&kind.endsWith(session.track.kind==='original'?'original':'modern')&&kind.startsWith('table-')===segment.table);
      button.classList.toggle('is-reading',selected);button.setAttribute('aria-pressed',String(selected&&session.wantsPlay));
      const text=button.querySelector('.listen-label');if(text)text.textContent=selected?(session.wantsPlay?'Pause':'Resume'):(button.hasAttribute('data-narration-demo')?'Start the audiobook':`Listen from here · ${kind.endsWith('original')?'Original':'Plain English'}`);
    });
    document.querySelectorAll('.is-speaking').forEach(el=>el.classList.remove('is-speaking'));
    if(!session)return;
    if(segment)document.querySelectorAll(segment.table?`[data-schedule="${segment.id}"]`:`[data-fragment="${segment.id}"]`).forEach(el=>el.classList.add('is-speaking'));
    $('#narration-label').textContent=`Chapter ${session.track.chapter} · ${kindName(session.track.kind)}${segment?` · §${String(segment.localId).padStart(3,'0')}`:''}`;
    $('#narration-toggle').textContent=session.wantsPlay?'Ⅱ Pause':'▶ Play';
    $('#narration-toggle').setAttribute('aria-pressed',String(session.wantsPlay));
    $('#narration-seek').max=String(session.track.duration);if(!$('#narration-seek').matches(':active'))$('#narration-seek').value=String(position());
    $('#narration-time').textContent=`${A.time(position())} / ${A.time(session.track.duration)}`;
    $('#narration-previous').disabled=session.track.chapter===1;$('#narration-next').disabled=session.track.chapter===9;
    const link=$('#narration-download');link.href=urlFor(session.track);link.download=`The Great Gatsby - Chapter ${session.track.chapter} - ${kindName(session.track.kind)} - Michael.mp3`;
    $('#narration-continuous').checked=settings.continuous;$('#narration-follow').checked=settings.follow;
    if('mediaSession' in navigator)try{navigator.mediaSession.playbackState=session.wantsPlay?'playing':'paused';navigator.mediaSession.setPositionState?.({duration:session.track.duration,playbackRate:settings.speed,position:Math.min(session.track.duration,Math.max(0,position()))});}catch{}
  }
  function follow(force=false){
    const segment=currentSegment();if(!session||!segment)return;
    const key=`${session.track.chapter}:${segment.key}`;
    if(key===lastFollow&&!force)return;lastFollow=key;
    if(settings.follow)reader?.onPosition(segment.id,segment.table,session.track.kind);
  }
  async function unlock(){
    if(audio.dataset.unlocked)return;
    const wav=new ArrayBuffer(2444),v=new DataView(wav),write=(n,s)=>[...s].forEach((c,i)=>v.setUint8(n+i,c.charCodeAt(0)));
    write(0,'RIFF');v.setUint32(4,2436,true);write(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,24000,true);v.setUint32(28,48000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);write(36,'data');v.setUint32(40,2400,true);
    const silent=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));audio.src=silent;try{await audio.play();if(audio.src===silent)audio.pause();audio.dataset.unlocked='yes';}catch{}finally{URL.revokeObjectURL(silent);}
  }
  async function play(){
    if(!session)return;const active=session,id=active.id,turn=++playTurn;active.wantsPlay=true;sync();
    if(active.failed){start(active.track.chapter,active.track.kind,position(),true);return;}
    if(!active.src)return;
    if(!settings.continuous&&position()>=active.limit-.02)active.limit=A.segmentAt(active.track,Math.min(active.track.duration,position()+.03))?.end||active.track.duration;
    try{await audio.play();if(session?.id===id&&turn===playTurn&&active.wantsPlay)status('Playing · Complete chapter audio');}
    catch(e){if(session?.id!==id||turn!==playTurn||!active.wantsPlay||e.name==='AbortError')return;active.wantsPlay=false;status('Audio is ready. Select Play to continue.');sync();}
  }
  async function start(chapter,kind='original',position=0,wantsPlay=true){
    remember();const id=++serial;++playTurn;audio.pause();audio.removeAttribute('src');audio.load();release();session=null;retry={chapter,kind,position,wantsPlay};panel.hidden=false;$('#narration-toggle').disabled=true;status('Loading chapter audio…');$('#narration-label').textContent=`Chapter ${chapter} · ${kindName(kind)}`;$('#narration-toggle').setAttribute('aria-pressed','false');sync();lastFollow=null;
    if(wantsPlay)await unlock();
    try{
      const m=await loadManifest();if(id!==serial)return;const track=A.trackFor(m,chapter,kind);if(!track)throw Error('Chapter audio unavailable');
      const segment=typeof position==='object'?A.segmentFor(track,position.id,Boolean(position.table)):null;
      const target=Math.max(0,Math.min(track.duration-.05,segment?segment.start:Number(position)||0));
      $('#book-version').value=kind;renderLibrary();
      session={id,track,target,wantsPlay,loaded:false,failed:false,limit:segment?.end||A.segmentAt(track,target)?.end||track.duration};
      $('#narration-toggle').disabled=false;sync();
      const blob=await cachedBlob(track);if(id!==serial)return;
      if(blob){objectURL=URL.createObjectURL(blob);audio.src=objectURL;$('#narration-buffered').textContent='Playing from the downloaded chapter';}else{audio.src=urlFor(track);$('#narration-buffered').textContent='Complete chapter · No live speech generation';}
      session.src=audio.src;audio.preload='auto';audio.load();applySpeed();sync();
      if(session.wantsPlay)play();else status('Paused. Select Play when you are ready.');
      prepareNext();updateMediaSession();
    }catch{if(id===serial){status('Chapter audio could not load. Check your connection and try again.');session=null;$('#narration-toggle').disabled=false;$('#narration-toggle').textContent='Retry';}}
  }
  function pause(){if(!session)return;session.wantsPlay=false;++playTurn;audio.pause();remember();status('Paused. Your listening position is saved.');sync();}
  function stop(){remember();++serial;++playTurn;retry=null;audio.pause();audio.removeAttribute('src');audio.load();release();session=null;panel.hidden=true;lastFollow=null;if('mediaSession' in navigator){navigator.mediaSession.playbackState='none';navigator.mediaSession.metadata=null;}sync();}
  function seek(value){if(!session)return;const target=Math.max(0,Math.min(session.track.duration-.05,Number(value)||0));session.target=target;if(session.loaded)audio.currentTime=target;session.limit=A.segmentAt(session.track,target)?.end||session.track.duration;sync();follow(true);remember();}
  function moveChapter(delta){if(session)start(Math.max(1,Math.min(9,session.track.chapter+delta)),session.track.kind,0,session.wantsPlay);}
  async function saveOffline(track){try{notify(`Saving Chapter ${track.chapter} for offline listening…`);await ensure(track,true);notify(`Chapter ${track.chapter} · ${kindName(track.kind)} is saved for offline listening.`);if(session?.track.sha256===track.sha256)$('#narration-buffered').textContent='This complete chapter is available offline';}catch(e){notify(e.name==='AbortError'?'Download cancelled.':'Offline save could not finish. You can use Download MP3 to keep a copy.');}}
  async function saveBook(){
    if(batch){batch.cancelled=true;const track=batch.tracks[batch.index];if(track)jobs.get(track.sha256)?.controller.abort();notify('Cancelling the download…');return;}
    const m=await loadManifest(),kind=$('#book-version').value;batch={kind,index:0,tracks:m.tracks.filter(t=>t.kind===kind).sort((a,b)=>a.chapter-b.chapter),cancelled:false};$('#book-save-all').textContent='Cancel download';
    try{for(;batch.index<batch.tracks.length;batch.index++){if(batch.cancelled)break;await ensure(batch.tracks[batch.index],true);}notify(batch.cancelled?'Download cancelled. Finished chapters remain available offline.':`All 9 ${kindName(kind).toLowerCase()} chapters are saved for offline listening.`);}catch{notify(batch.cancelled?'Download cancelled. Finished chapters remain available offline.':'Some chapters could not be saved. Completed downloads are kept; select Save all to retry.');}
    finally{batch=null;$('#book-save-all').textContent='Save all 9 chapters offline';renderLibrary();}
  }
  async function renderLibrary(){
    if(!manifest)return;const turn=++libraryTurn,chapter=reader?.getChapter()||1,kind=$('#book-version').value,track=A.trackFor(manifest,chapter,kind);if(!track)return;
    $('#book-play-chapter').textContent=`▶ Play Chapter ${chapter}`;
    $('#book-chapter-info').textContent=`Chapter ${chapter} · ${kindName(kind)} · ${A.time(track.duration)} · ${(track.bytes/1024/1024).toFixed(1)} MB`;
    const link=$('#book-download');link.href=urlFor(track);link.download=`The Great Gatsby - Chapter ${chapter} - ${kindName(kind)} - Michael.mp3`;
    const saved=await stored(track);if(turn!==libraryTurn)return;
    $('#book-save-chapter').textContent=saved?'✓ Chapter saved offline':'Save this chapter offline';
    $('#book-resume').hidden=!settings.last;
    $('#book-total-size').textContent=`All 9 ${kindName(kind).toLowerCase()} chapters: ${(manifest.tracks.filter(t=>t.kind===kind).reduce((n,t)=>n+t.bytes,0)/1024/1024).toFixed(0)} MB`;
  }
  function updateMediaSession(){
    if(!('mediaSession' in navigator)||!session)return;
    try{navigator.mediaSession.metadata=new MediaMetadata({title:`Chapter ${session.track.chapter} · ${kindName(session.track.kind)}`,artist:'Michael · AI narrator',album:'The Great Gatsby · F. Scott Fitzgerald'});
    for(const [action,fn] of Object.entries({play,pause,stop,previoustrack:()=>moveChapter(-1),nexttrack:()=>moveChapter(1),seekbackward:d=>seek(audio.currentTime-(d.seekOffset||15)),seekforward:d=>seek(audio.currentTime+(d.seekOffset||15)),seekto:d=>seek(d.seekTime)}))navigator.mediaSession.setActionHandler(action,fn);}catch{}
  }
  audio.addEventListener('loadedmetadata',()=>{if(!session||audio.currentSrc!==session.src)return;audio.currentTime=session.target;session.loaded=true;sync();follow(true);});
  audio.addEventListener('timeupdate',()=>{
    if(!session?.loaded||audio.currentSrc!==session.src)return;
    if(!settings.continuous&&session.wantsPlay&&audio.currentTime>=session.limit-.02){audio.currentTime=session.limit;pause();status('Passage complete. Turn on Auto-continue to keep listening.');}
    sync();follow();if(Date.now()-lastSaved>2000){lastSaved=Date.now();remember();}
  });
  audio.addEventListener('ended',()=>{if(!audio.ended||!session?.loaded||!session.wantsPlay)return;const next=manifest&&A.nextTrack(manifest,session.track);if(settings.continuous&&next)start(next.chapter,next.kind,0,true);else{pause();status(next?'Chapter complete. Select the next chapter to continue.':'You have reached the end of the book.');}});
  audio.addEventListener('waiting',()=>{if(session?.wantsPlay)status('Buffering chapter audio…');});
  audio.addEventListener('playing',()=>{if(session)status('Playing · Complete chapter audio');});
  audio.addEventListener('error',()=>{if(audio.error&&session&&audio.currentSrc===session.src){session.failed=true;session.wantsPlay=false;status('This chapter could not play. Check your connection, then select Play to retry.');sync();}});
  $('#narration-toggle').addEventListener('click',()=>session?(session.wantsPlay?pause():play()):retry&&start(retry.chapter,retry.kind,retry.position,retry.wantsPlay));$('#narration-stop').addEventListener('click',stop);$('#narration-replay').addEventListener('click',()=>seek(0));
  $('#narration-previous').addEventListener('click',()=>moveChapter(-1));$('#narration-next').addEventListener('click',()=>moveChapter(1));
  $('#narration-seek').addEventListener('input',e=>{if(session)$('#narration-time').textContent=`${A.time(e.target.value)} / ${A.time(session.track.duration)}`;});$('#narration-seek').addEventListener('change',e=>seek(e.target.value));
  $('#narration-speed').addEventListener('change',e=>{settings.speed=C.validSpeed(e.target.value);applySpeed();save();});
  $('#narration-continuous').addEventListener('change',e=>{settings.continuous=e.target.checked;if(session)session.limit=currentSegment()?.end||session.track.duration;save();prepareNext();});
  $('#narration-follow').addEventListener('change',e=>{settings.follow=e.target.checked;save();if(settings.follow)follow(true);});
  $('#book-muted').addEventListener('change',e=>{settings.muted=e.target.checked;applyMute();save();});
  $('#narration-mute').addEventListener('click',()=>{settings.muted=!settings.muted;applyMute();save();});
  $('#narration-save').addEventListener('click',()=>{if(session)saveOffline(session.track);});
  $('#book-version').addEventListener('change',renderLibrary);$('#book-play-chapter').addEventListener('click',()=>start(reader?.getChapter()||1,$('#book-version').value));
  $('#book-resume').addEventListener('click',()=>{const last=settings.last;if(last)start(last.chapter,last.kind,last.time);});
  $('#book-save-chapter').addEventListener('click',async()=>{try{const m=await loadManifest();const track=A.trackFor(m,reader?.getChapter()||1,$('#book-version').value);if(track)saveOffline(track);}catch{notify('The audio library could not load. Check your connection and try again.');}});
  $('#book-save-all').addEventListener('click',()=>saveBook().catch(()=>notify('The audio library could not load. Refresh and try again.')));
  window.addEventListener('pagehide',remember);applySpeed();applyMute();
  if('serviceWorker' in navigator)navigator.serviceWorker.register(`./sw.js?v=${A.RELEASE}`).catch(()=>{});
  window.GatsbyNarration={stop,sync,refreshLibrary:renderLibrary,attachReader(value){reader=value;renderLibrary();},chapterChanged(chapter){renderLibrary();if(session&&session.track.chapter!==chapter)start(chapter,session.track.kind,0,session.wantsPlay);},sceneChanged(id){if(session){const p=D.paragraphs.find(p=>p.id===id);if(p&&p.chapter!==session.track.chapter)start(p.chapter,session.track.kind,{id},session.wantsPlay);else{const s=A.segmentFor(session.track,id);if(s)seek(s.start);}}},
    button(p,kind){return `<div class="paragraph-audio-tools"><button class="listen-button" data-narrate="${p.id}" data-narration-kind="${kind}" aria-pressed="false" aria-label="Listen from ${C.label(p,kind)}"><span aria-hidden="true">▶</span><span class="listen-label">Listen from here · ${kind.endsWith('original')?'Original':'Plain English'}</span></button></div>`;},
    onClick(el){if(!el.matches('[data-narrate]'))return false;const id=Number(el.dataset.narrate),p=D.paragraphs.find(p=>p.id===id);if(!p)return true;const table=el.dataset.narrationKind.startsWith('table-'),kind=el.dataset.narrationKind.endsWith('original')?'original':'modern';
      if(session&&session.track.chapter===p.chapter&&session.track.kind===kind){const segment=A.segmentFor(session.track,id,table);if(segment){if(currentSegment()?.key===segment.key){session.wantsPlay?pause():play();}else{seek(segment.start);play();}}}
      else start(p.chapter,kind,{id,table},true);return true;}
  };
})();
