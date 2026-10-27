(function(root){
  'use strict';
  const VOICE='am_michael', MODEL='onnx-community/Kokoro-82M-v1.0-ONNX', VERSION='kokoro-1.0-q8-michael-0.95-v1';
  function normalize(text){return String(text).replace(/[\u2060\u200b]/g,'').replace(/\s+/g,' ').trim();}
  // Preserve every word, including long sentences. The model silently truncates
  // overlong phoneme sequences, so all requests stay comfortably below its limit.
  function split(text,max=220){
    if(!Number.isInteger(max)||max<40)throw new RangeError('Chunk size must be at least 40 characters.');
    const input=normalize(text);if(!input)return [];
    const chunks=[];let rest=input;
    while(rest.length>max){
      const candidate=rest.slice(0,max+1);
      let at=-1;const punctuation=/[.!?;:,—][”’"']?\s+/g;let match;
      while((match=punctuation.exec(candidate)))if(match.index>max*.45)at=match.index+match[0].trimEnd().length;
      if(at<0)at=candidate.lastIndexOf(' ');
      if(at<=0)at=max;
      chunks.push(rest.slice(0,at).trim());rest=rest.slice(at).trimStart();
    }
    if(rest)chunks.push(rest);return chunks;
  }
  function label(p,kind){return `Chapter ${['I','II','III','IV','V','VI','VII','VIII','IX'][p.chapter-1]} · §${String(p.localId).padStart(3,'0')} · ${kind.endsWith('original')?'Original':'Plain English'}${kind.startsWith('table-')?' · Childhood schedule':''}`;}
  function scheduleText(rows,plain=false){
    const activities=['Get out of bed','Exercise with dumbbells and practise climbing walls','Study electricity and other subjects','Work','Play baseball and other sports','Practise clear speech and a confident manner','Study inventions that people need'];
    const times=['6 a.m.','6:15 to 6:30 a.m.','7:15 to 8:15 a.m.','8:30 a.m. to 4:30 p.m.','4:30 to 5 p.m.','5 to 6 p.m.','7 to 9 p.m.'];
    return 'Schedule. '+rows.map((row,i)=>`${plain?activities[i]:row[0]}. ${times[i]}.`).join(' ');
  }
  function validSpeed(value){const n=Number(value);return [.75,.9,1,1.1,1.25,1.5].includes(n)?n:1;}
  function createSession(id,key,total=0){return {id,key,total,chunks:[],index:0,complete:false,paused:false,playing:false,finished:false};}
  function accepts(session,id){return Boolean(session&&session.id===id);}
  const api={VOICE,MODEL,VERSION,normalize,split,label,scheduleText,validSpeed,createSession,accepts};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GatsbyNarrationCore=api;
})(typeof window!=='undefined'?window:globalThis);
