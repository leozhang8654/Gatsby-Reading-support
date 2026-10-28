(function(root){
  'use strict';
  const RELEASE='1.6.0',CACHE='gatsby-audiobook-audio-v1';
  function trackFor(manifest,chapter,kind='original'){return manifest.tracks.find(t=>t.chapter===Number(chapter)&&t.kind===kind)||null;}
  function nextTrack(manifest,track){return trackFor(manifest,track.chapter+1,track.kind);}
  function segmentAt(track,time){
    if(!track?.segments.length)return null;
    let low=0,high=track.segments.length-1;
    while(low<high){const mid=Math.ceil((low+high)/2);if(track.segments[mid].start<=time)low=mid;else high=mid-1;}
    return track.segments[low];
  }
  function segmentFor(track,id,table=false){return track.segments.find(s=>s.id===Number(id)&&s.table===table)||null;}
  function sourceURL(track,base){const url=new URL(track.url,base);url.searchParams.set('audio',track.sha256.slice(0,16));return url.href;}
  function clean(raw){
    const s=raw&&typeof raw==='object'?raw:{};
    const speed=[.75,.9,1,1.1,1.25,1.5].includes(Number(s.speed))?Number(s.speed):1;
    const last=s.last&&Number.isInteger(s.last.chapter)&&s.last.chapter>=1&&s.last.chapter<=9&&['original','modern'].includes(s.last.kind)&&Number.isFinite(s.last.time)&&s.last.time>=0?{chapter:s.last.chapter,kind:s.last.kind,time:s.last.time}:null;
    return {speed,muted:s.muted===true,continuous:s.continuous!==false,follow:s.follow!==false,last};
  }
  function time(value){const n=Math.max(0,Math.floor(Number(value)||0)),h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=String(n%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${s}`:`${m}:${s}`;}
  function range(header,size){
    const m=/^bytes=(\d*)-(\d*)$/.exec(header||'');if(!m||(!m[1]&&!m[2])||!Number.isSafeInteger(size)||size<=0)return null;
    let start,end;
    if(!m[1]){const count=Number(m[2]);if(count<=0)return null;start=Math.max(0,size-count);end=size-1;}
    else{start=Number(m[1]);end=m[2]?Math.min(size-1,Number(m[2])):size-1;}
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return null;
    return {start,end,length:end-start+1};
  }
  const api={RELEASE,CACHE,trackFor,nextTrack,segmentAt,segmentFor,sourceURL,clean,time,range};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GatsbyAudiobookCore=api;
})(typeof window!=='undefined'?window:globalThis);
