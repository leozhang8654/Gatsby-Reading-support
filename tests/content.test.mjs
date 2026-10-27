import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import core from '../dist/core.js';

const context = {window:{}};
vm.runInNewContext(readFileSync(new URL('../dist/content.js',import.meta.url),'utf8'),context);
const data = JSON.parse(JSON.stringify(context.window.GATSBY));

test('complete chapter keeps all 152 source paragraphs in source order',()=>{
  assert.deepEqual(data.paragraphs.map(p=>p.id),Array.from({length:152},(_,i)=>i+1));
  const digest = createHash('sha256').update(data.paragraphs.map(p=>p.original).join('\n')).digest('hex');
  assert.equal(digest,data.meta.originalSha256);
  assert.match(data.paragraphs[0].original,/In my younger and more vulnerable years/);
  assert.match(data.paragraphs.at(-1).original,/alone again in the unquiet darkness\.$/);
  assert.deepEqual(data.sections.flatMap(s=>Array.from({length:s.end-s.start+1},(_,i)=>s.start+i)),data.paragraphs.map(p=>p.id));
});
test('every adaptation, annotation and question has usable source references',()=>{
  for(const p of data.paragraphs){
    assert.ok(p.modern.trim().length>0);
    for(const w of p.vocab){assert.ok(p.original.includes(w.term),`${p.id}: ${w.term}`);assert.ok(w.meaning.trim());}
    for(const n of p.notes)assert.ok(['language','reading','context'].includes(n.kind));
  }
  for(const group of ['characters','clues','shortAnswers','quiz'])for(const item of data[group]){
    assert.ok(item.evidence.length>0);for(const id of item.evidence)assert.ok(data.paragraphs.some(p=>p.id===id));
  }
  assert.equal(data.quiz.length,18);
  assert.equal(new Set(data.quiz.map(q=>q.id)).size,18);
  for(const q of data.quiz){assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4);}
});
test('quiz scores zero, partial, full and wrong-answer-only rounds correctly',()=>{
  const allCorrect=Object.fromEntries(data.quiz.map(q=>[q.id,q.answer]));
  assert.equal(core.score(data.quiz,{}).answered,0);
  assert.equal(core.score(data.quiz,allCorrect).correct,18);
  const q=data.quiz[0],wrong=(q.answer+1)%4;
  const answers={...allCorrect,[q.id]:wrong};
  assert.deepEqual(core.score(data.quiz,answers).wrong,[q.id]);
  assert.equal(core.score(data.quiz,answers,[q.id]).correct,0);
  assert.equal(core.score(data.quiz,answers,[q.id]).total,1);
});
test('corrupted saved state cannot invent progress, vocabulary, scores or content',()=>{
  const raw={view:'bad',section:999,font:100,bookmarks:[1,1,999],completed:[0,0,99],words:['bad'],quiz:{queue:[1,1,'nonsense'],answers:{1:99},index:900}};
  const clean=core.cleanState(raw,data);
  assert.equal(clean.view,'read');assert.equal(clean.section,0);assert.equal(clean.font,18);
  assert.deepEqual(clean.bookmarks,[1]);assert.deepEqual(clean.completed,[0]);assert.deepEqual(clean.words,[]);
  assert.equal(clean.quiz.index,0);assert.deepEqual(clean.quiz.answers,{});
  assert.equal(core.completedParagraphs([0,0,999],data.sections),12);
  assert.equal(core.completedParagraphs(data.sections.map((_,i)=>i),data.sections),152);
});
test('search spans the whole chapter, both English versions, and English annotations',()=>{
  assert.ok(core.search(data.paragraphs,'  GREEN LIGHT  ').some(p=>p.id===152));
  assert.equal(core.locateSection(152,data.sections),7);
  assert.equal(core.locateSection(1,data.sections),0);
  assert.equal(core.search(data.paragraphs,'unquiet darkness')[0].id,152);
  assert.equal(core.search(data.paragraphs,'').length,0);
  assert.ok(core.search(data.paragraphs,data.paragraphs[0].modern.slice(0,25)).some(p=>p.id===1));
  const noted=data.paragraphs.find(p=>p.notes.length>0);
  assert.ok(core.search(data.paragraphs,noted.notes[0].text.slice(0,8)).some(p=>p.id===noted.id));
});

test('all shipped study content and interface text stay in English',()=>{
  // Check every nested field, including definitions, hints and feedback.
  assert.doesNotMatch(JSON.stringify(data), /[\u3400-\u9fff]/u);
  for (const file of ['index.html','app.js','chapter-one-original.html']) {
    const source=readFileSync(new URL(`../dist/${file}`,import.meta.url),'utf8');
    assert.doesNotMatch(source, /[\u3400-\u9fff]/u, file);
  }
  assert.match(readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'), /<html lang="en">/);
});
test('English edition preserves existing saved progress, bookmarks and vocabulary',()=>{
  const word=`${data.paragraphs[0].id}|${data.paragraphs[0].vocab[0].term}`;
  const prior={view:'vocab',section:3,lastParagraph:60,completed:[0,1],bookmarks:[3,152],words:[word],mode:'original',notes:false,font:20,theme:'dark',quiz:{queue:[1,2],answers:{1:1},index:1}};
  assert.deepEqual(core.cleanState(prior,data),prior);
  assert.equal(data.paragraphs.reduce((n,p)=>n+p.vocab.length,0),284);
});
