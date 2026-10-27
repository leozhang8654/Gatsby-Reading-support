import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import C from '../dist/narration-core.js';
const context={window:{}};
vm.runInNewContext(readFileSync(new URL('../dist/content.js',import.meta.url),'utf8'),context);
const data=context.window.GATSBY;
test('every original and plain-English paragraph can be split without losing its ending',()=>{
  for(const p of data.paragraphs)for(const field of ['original','modern']){
    assert.ok(p[field].length<=20000);const chunks=C.split(p[field]);assert.ok(chunks.length>0,`${p.id} ${field}`);
    assert.equal(chunks.join(' '),C.normalize(p[field]),`${p.id} ${field}`);
    assert.ok(chunks.every(chunk=>chunk.length<=220),`${p.id} ${field}: oversized model input`);
  }
});
test('speech chunks keep quotations, numbers, short dialogue and punctuation intact',()=>{
  for(const text of ['“No.”','Mr. Gatsby spoke. “Really?” Jordan asked.','6:15–6:30 a.m. Then exercise.','A very long sentence with no full stop '.repeat(80), 'The final word is Gatsby.'])assert.equal(C.split(text).join(' '),C.normalize(text));
  assert.deepEqual(C.split('  '),[]);assert.throws(()=>C.split('text',2),RangeError);
});
test('narration always selects the requested male actor and safe playback speeds',()=>{
  assert.equal(C.VOICE,'am_michael');assert.match(C.MODEL,/Kokoro-82M-v1.0-ONNX/);
  for(const speed of [.75,.9,1,1.1,1.25,1.5])assert.equal(C.validSpeed(String(speed)),speed);
  for(const bad of [0,-1,99,'bad',null])assert.equal(C.validSpeed(bad),1);
});
test('chapter-local narration labels remain distinct across the book',()=>{
  const a=data.paragraphs.find(p=>p.chapter===1&&p.localId===1),b=data.paragraphs.find(p=>p.chapter===9&&p.localId===1);
  assert.notEqual(C.label(a,'original'),C.label(b,'original'));
  assert.match(C.label(b,'modern'),/Chapter IX · §001 · Plain English/);
});
test('stale worker results cannot attach to a new paragraph or a stopped player',()=>{
  const old=C.createSession(1,'old'),current=C.createSession(2,'new');
  assert.equal(C.accepts(current,old.id),false);assert.equal(C.accepts(null,old.id),false);assert.equal(C.accepts(current,2),true);
  assert.equal(current.index,0);assert.deepEqual(current.chunks,[]);assert.equal(current.finished,false);
});
test('prepared previews refer to exact source text and existing MP3 files',()=>{
  const previews=JSON.parse(readFileSync(new URL('../dist/audio/previews.json',import.meta.url),'utf8'));
  const hashes=new Set(data.paragraphs.flatMap(p=>['original','modern'].map(field=>createHash('sha256').update(C.normalize(p[field])).digest('hex'))));
  for(const [hash,file] of Object.entries(previews)){assert.ok(hashes.has(hash));assert.match(file,/^[a-z0-9-]+\.mp3$/);assert.ok(readFileSync(new URL(`../dist/audio/${file}`,import.meta.url)).length>1000);}
});
test('reading page exposes both voices of the text and stays English',()=>{
  const app=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
  assert.ok(app.includes("narration.button(p,'original')"));assert.ok(app.includes("narration.button(p,'modern')"));
  const speech=readFileSync(new URL('../dist/narration.js',import.meta.url),'utf8');
  assert.doesNotMatch(speech,/speechSynthesis/); // Never silently substitute a system/female voice.
  for(const file of ['narration-core.js','narration-worker.js','narration.js'])assert.doesNotMatch(readFileSync(new URL(`../dist/${file}`,import.meta.url),'utf8'),/[\u3400-\u9fff]/u);
});
test('the childhood schedule is narrated with explicit morning and afternoon times',()=>{
  const rows=data.chapters[8].blocks[0].rows;
  const original=C.scheduleText(rows),plain=C.scheduleText(rows,true);
  assert.match(original,/Dumbell exercise and wall-scaling/);assert.match(plain,/Exercise with dumbbells/);
  for(const text of [original,plain]){assert.match(text,/8:30 a\.m\. to 4:30 p\.m\./);assert.match(text,/7 to 9 p\.m\./);assert.equal(C.split(text).join(' '),C.normalize(text));}
});
