import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import C from '../dist/narration-core.js';
import A from '../dist/audiobook-core.js';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const context={window:{}};
vm.runInNewContext(read('dist/content.js'),context);
const data=context.window.GATSBY,manifest=JSON.parse(read('dist/audiobook-manifest.json'));
const hash=text=>createHash('sha256').update(text).digest('hex');
test('the finished audiobook contains both versions of all nine chapters',()=>{
  assert.equal(manifest.version,data.meta.version);assert.equal(manifest.voiceId,'am_michael');assert.equal(manifest.tracks.length,18);
  for(let chapter=1;chapter<=9;chapter++)for(const kind of ['original','modern'])assert.ok(A.trackFor(manifest,chapter,kind));
  assert.equal(manifest.sourceSha256,JSON.parse(read('data/book-source.json')).paragraphsSha256);
  assert.equal(readdirSync(new URL('../dist/audio/books',import.meta.url)).filter(n=>n.endsWith('.mp3')).length,18);
  assert.ok(!readdirSync(new URL('../dist/audio/books',import.meta.url)).some(n=>n.includes('.partial')));
});
test('every chapter MP3 has its recorded length and SHA-256, and fits static hosting limits',()=>{
  let total=0;
  for(const t of manifest.tracks){
    assert.equal(t.url,`./audio/books/chapter-${t.chapter}-${t.kind}.mp3`);
    const bytes=readFileSync(new URL('../dist/'+t.url.slice(2),import.meta.url));
    assert.equal(bytes.length,t.bytes);assert.equal(hash(bytes),t.sha256);total+=bytes.length;
    assert.ok(bytes.length>1e6&&bytes.length<100*1024*1024);
    assert.ok(t.duration>300&&t.duration<7200);assert.equal(t.synthesis.voice,'am_michael');
  }
  assert.ok(total<512*1024*1024,'Both versions fit the bounded offline cache');
});
test('all 1,609 paragraphs and the childhood schedule have exact source-matched audio entries in both versions',()=>{
  for(const t of manifest.tracks){
    const expected=[];
    for(const p of data.paragraphs.filter(p=>p.chapter===t.chapter)){
      expected.push({key:String(p.id),id:p.id,table:false,localId:p.localId,textHash:hash(C.normalize(p[t.kind]))});
      for(const b of data.chapters[t.chapter-1].blocks.filter(b=>b.after===p.localId))expected.push({key:`${p.id}-table`,id:p.id,table:true,localId:p.localId,textHash:hash(C.normalize(C.scheduleText(b.rows,t.kind==='modern')))});
    }
    assert.deepEqual(t.segments.map(({start,end,...s})=>s),expected);
  }
  assert.equal(manifest.tracks.reduce((n,t)=>n+t.segments.length,0),3220);
});
test('paragraph seeks cover each continuous chapter timeline through its exact ending',()=>{
  for(const t of manifest.tracks){
    assert.equal(t.segments[0].start,0);assert.equal(t.segments.at(-1).end,t.duration);
    for(let i=0;i<t.segments.length;i++){
      const s=t.segments[i];assert.ok(Number.isFinite(s.start)&&s.end>s.start);
      if(i)assert.equal(t.segments[i-1].end,s.start);
      assert.equal(A.segmentAt(t,s.start),s);assert.equal(A.segmentAt(t,(s.start+s.end)/2),s);
      assert.equal(A.segmentFor(t,s.id,s.table),s);
    }
    assert.equal(A.segmentAt(t,t.duration),t.segments.at(-1));
  }
});
test('automatic chapter progression keeps the same text version and stops after Chapter IX',()=>{
  for(const kind of ['original','modern']){
    let t=A.trackFor(manifest,1,kind);for(let chapter=2;chapter<=9;chapter++){t=A.nextTrack(manifest,t);assert.equal(t.chapter,chapter);assert.equal(t.kind,kind);}
    assert.equal(A.nextTrack(manifest,t),null);
  }
  assert.equal(A.trackFor(manifest,10),null);
});
test('continuous listening and text following default on, with bounded saved preferences',()=>{
  assert.deepEqual(A.clean(null),{speed:1,muted:false,continuous:true,follow:true,last:null});
  assert.deepEqual(A.clean({speed:99,continuous:false,follow:false,last:{chapter:10,kind:'modern',time:4}}),{speed:1,muted:false,continuous:false,follow:false,last:null});
  assert.deepEqual(A.clean({speed:'1.25',last:{chapter:9,kind:'modern',time:230}}),{speed:1.25,muted:false,continuous:true,follow:true,last:{chapter:9,kind:'modern',time:230}});
  for(const bad of [NaN,Infinity,-1])assert.equal(A.clean({last:{chapter:1,kind:'original',time:bad}}).last,null);
  assert.equal(A.clean({muted:true}).muted,true);assert.equal(A.clean({muted:'true'}).muted,false);
  assert.equal(A.time(3661),'1:01:01');assert.equal(A.time(61.8),'1:01');
});
test('offline byte ranges support seeking, suffixes, and unsatisfiable requests',()=>{
  assert.deepEqual(A.range('bytes=3-8',10),{start:3,end:8,length:6});
  assert.deepEqual(A.range('bytes=3-',10),{start:3,end:9,length:7});
  assert.deepEqual(A.range('bytes=-3',10),{start:7,end:9,length:3});
  assert.deepEqual(A.range('bytes=0-99',10),{start:0,end:9,length:10});
  for(const bad of ['bytes=10-','bytes=3-2','bytes=-0','bytes=-','bytes=0-1,3-4','other'])assert.equal(A.range(bad,10),null);
  const url=A.sourceURL(A.trackFor(manifest,1),'https://example.org/book/index.html');
  assert.match(url,/^https:\/\/example.org\/book\/audio\/books\/chapter-1-original\.mp3\?audio=[0-9a-f]{16}$/);
});
test('service worker returns real offline MP3 ranges with the correct response headers',async()=>{
  const listeners={},whole=new Response(new Uint8Array([0,1,2,3,4,5,6,7,8,9]),{headers:{'Content-Type':'audio/mpeg'}});
  const scope={GatsbyAudiobookCore:A,importScripts(){},self:{GatsbyAudiobookCore:A,addEventListener:(name,fn)=>listeners[name]=fn},caches:{open:async()=>({match:async()=>whole.clone()})},location:{origin:'https://example.org'},URL,Response,fetch(){throw Error('Network is offline');}};
  vm.runInNewContext(read('dist/sw.js'),scope);
  let response;listeners.fetch({request:new Request('https://example.org/book/audio/books/chapter-1-original.mp3',{headers:{Range:'bytes=4-7'}}),respondWith:p=>response=p});
  const r=await response;assert.equal(r.status,206);assert.equal(r.headers.get('Content-Range'),'bytes 4-7/10');assert.equal(r.headers.get('Content-Length'),'4');assert.deepEqual([...new Uint8Array(await r.arrayBuffer())],[4,5,6,7]);
  listeners.fetch({request:new Request('https://example.org/book/audio/books/chapter-1-original.mp3',{headers:{Range:'bytes=10-'}}),respondWith:p=>response=p});assert.equal((await response).status,416);
});
test('playback uses complete chapter files and exposes English controls without runtime synthesis',()=>{
  const speech=read('dist/narration.js'),page=read('dist/index.html');
  assert.doesNotMatch(speech,/speechSynthesis|new Worker|KokoroTTS|onnx|generateSpeech/);
  for(const id of ['book-play-chapter','book-save-all','book-download','narration-seek','narration-continuous','narration-follow','narration-download'])assert.ok(page.includes(`id="${id}"`));
  for(const file of ['narration-core.js','audiobook-core.js','narration.js','sw.js'])assert.doesNotMatch(read('dist/'+file),/[\u3400-\u9fff]/u);
  assert.match(read('dist/app.js'),/renderColumn\(group,'original'\)/);assert.match(read('dist/app.js'),/renderColumn\(group,'modern'\)/);assert.match(read('dist/app.js'),/narration\.button\(p,kind\)/);
});
test('authoring inputs preserve endings, and the schedule states morning and afternoon times',()=>{
  for(const p of data.paragraphs)for(const field of ['original','modern'])assert.equal(C.split(p[field],360).join(' '),C.normalize(p[field]));
  for(const plain of [false,true]){const text=C.scheduleText(data.chapters[8].blocks[0].rows,plain);assert.match(text,/8:30 a\.m\. to 4:30 p\.m\./);assert.match(text,/7 to 9 p\.m\./);}
  assert.notEqual(C.label(data.paragraphs[0],'original'),C.label(data.paragraphs.at(-1),'original'));
});
