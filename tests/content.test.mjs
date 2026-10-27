import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import core from '../dist/core.js';

const context = {window:{}};
vm.runInNewContext(readFileSync(new URL('../dist/content.js',import.meta.url),'utf8'),context);
const data = JSON.parse(JSON.stringify(context.window.GATSBY));

test('complete novel keeps all 1609 paragraphs and every original chapter boundary',()=>{
  assert.deepEqual(data.paragraphs.map(p=>p.id),Array.from({length:1609},(_,i)=>i+1));
  const first=data.paragraphs.filter(p=>p.chapter===1);
  assert.equal(createHash('sha256').update(first.map(p=>p.original).join('\n')).digest('hex'),data.meta.originalSha256);
  assert.equal(createHash('sha256').update(data.paragraphs.map(p=>p.original).join('\n')).digest('hex'),data.meta.bookSha256);
  assert.deepEqual(data.chapters.map(c=>c.end-c.start+1),[152,137,171,170,153,135,415,113,163]);
  assert.match(data.paragraphs.at(-1).original,/borne back ceaselessly into the past/);
  assert.deepEqual(data.sections.flatMap(s=>Array.from({length:s.end-s.start+1},(_,i)=>s.start+i)),data.paragraphs.map(p=>p.id));
  for(const c of data.chapters){
    const ps=data.paragraphs.filter(p=>p.chapter===c.number);
    assert.deepEqual(ps.map(p=>p.localId),Array.from({length:ps.length},(_,i)=>i+1));
    assert.equal(data.sections[c.firstSection].start,c.start);
    assert.equal(data.sections[c.lastSection].end,c.end);
    for(const p of ps)if(p.chapter>1&&p.original.length>220)assert.equal(p.adaptation,'simplified');
  }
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
  const raw={view:'bad',section:999,font:100,bookmarks:[1,1,99999],completed:[0,0,99],words:['bad'],quiz:{queue:[1,1,'nonsense'],answers:{1:99},index:900}};
  const clean=core.cleanState(raw,data);
  assert.equal(clean.view,'read');assert.equal(clean.section,0);assert.equal(clean.font,18);
  assert.deepEqual(clean.bookmarks,[1]);assert.deepEqual(clean.completed,[0]);assert.deepEqual(clean.words,[]);
  assert.equal(clean.quiz.index,0);assert.deepEqual(clean.quiz.answers,{});
  assert.equal(core.completedParagraphs([0,0,999],data.sections),12);
  assert.equal(core.completedParagraphs(data.sections.map((_,i)=>i),data.sections),1609);
});
test('search spans the whole novel, both English versions, and English annotations',()=>{
  assert.ok(core.search(data.paragraphs,'  GREEN LIGHT  ').some(p=>p.id===152));
  assert.equal(core.locateSection(152,data.sections),7);
  assert.equal(core.locateSection(1,data.sections),0);
  assert.equal(core.search(data.paragraphs,'unquiet darkness')[0].id,152);
  assert.equal(core.search(data.paragraphs,'').length,0);
  assert.ok(core.search(data.paragraphs,'borne back ceaselessly').some(p=>p.chapter===9&&p.localId===163));
  assert.ok(core.search(data.paragraphs,data.paragraphs[0].modern.slice(0,25)).some(p=>p.id===1));
  const noted=data.paragraphs.find(p=>p.notes.length>0);
  assert.ok(core.search(data.paragraphs,noted.notes[0].text.slice(0,8)).some(p=>p.id===noted.id));
});

test('all shipped study content and interface text stay in English',()=>{
  // Check every nested field, including definitions, hints and feedback.
  assert.doesNotMatch(JSON.stringify(data), /[\u3400-\u9fff]/u);
  for (const file of ['index.html','app.js','relationships.js','chapter-one-original.html','book-original.html']) {
    const source=readFileSync(new URL(`../dist/${file}`,import.meta.url),'utf8');
    assert.doesNotMatch(source, /[\u3400-\u9fff]/u, file);
  }
  assert.match(readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'), /<html lang="en">/);
});
test('English edition preserves existing saved progress, bookmarks and vocabulary',()=>{
  const word=`${data.paragraphs[0].id}|${data.paragraphs[0].vocab[0].term}`;
  const prior={view:'vocab',section:3,lastParagraph:60,completed:[0,1],bookmarks:[3,152],words:[word],mode:'original',notes:false,font:20,theme:'dark',quiz:{queue:[1,2],answers:{1:1},index:1}};
  assert.deepEqual(core.cleanState(prior,data),prior);
  assert.equal(data.paragraphs.filter(p=>p.chapter===1).reduce((n,p)=>n+p.vocab.length,0),284);
});

test('new chapters have distinct saved passages while legacy state keeps the same IDs',()=>{
  const p=data.paragraphs.find(p=>p.chapter===9&&p.localId===1);
  assert.notEqual(p.id,1);
  const state=core.cleanState({section:data.chapters[8].firstSection,bookmarks:[1,p.id],lastParagraph:p.id,completed:[0,data.chapters[8].firstSection]},data);
  assert.deepEqual(state.bookmarks,[1,p.id]);assert.equal(state.lastParagraph,p.id);
  assert.equal(core.locateSection(p.id,data.sections),data.chapters[8].firstSection);
});
test('whole-book connections have known people, categories and valid chapter-local evidence',()=>{
  const w=data.world,ids=new Set(w.people.map(p=>p.id)),types=new Set(w.types.map(t=>t.id));
  assert.equal(w.people.length,16);assert.equal(ids.size,16);assert.equal(w.edges.length,23);assert.equal(types.size,5);
  assert.equal(new Set(w.edges.map(e=>e.id)).size,w.edges.length);
  for(const e of w.edges){assert.ok(ids.has(e.a)&&ids.has(e.b));assert.ok(types.has(e.type));}
  for(const item of [...w.people,...w.edges]){
    assert.ok(item.evidence.length);
    for(const r of item.evidence)assert.ok(data.paragraphs.some(p=>p.chapter===r.chapter&&p.localId===r.paragraph));
  }
  assert.ok(w.edges.some(e=>e.a==='daisy'&&e.b==='myrtle'&&e.evidence.some(r=>r.chapter===7&&r.paragraph===397)));
  assert.ok(w.edges.some(e=>e.a==='gatsby'&&e.b==='henry'&&e.type==='family'));
});
test('the complete original preserves the schedule, verse breaks and letters',()=>{
  const blocks=data.chapters[8].blocks;
  assert.equal(blocks.length,1);assert.equal(blocks[0].after,110);assert.equal(blocks[0].rows.length,7);
  assert.equal(blocks[0].rows[0][0],'Rise from bed');
  const original=readFileSync(new URL('../dist/book-original.html',import.meta.url),'utf8');
  for(let chapter=1;chapter<=9;chapter++)assert.ok(original.includes(`id="chapter-${chapter}"`));
  assert.equal((original.match(/<tr>/g)||[]).length,7);
  assert.ok(data.paragraphs.some(p=>p.originalHtml.includes('<br>')));
  assert.ok(data.paragraphs.some(p=>p.chapter===9&&p.original.includes('Dear Mr. Carraway')));
});

test('the short conversation in Chapter I shares its surrounding prose block',()=>{
  const groups=core.groupParagraphs(data.paragraphs.filter(p=>p.chapter===1));
  const conversation=groups.find(g=>g.some(p=>p.localId===38));
  assert.deepEqual(conversation.map(p=>p.localId),[34,35,36,37,38,39,40,41]);
  assert.ok(conversation.some(p=>p.original==='“Never.”'));
});
test('reading groups preserve every source paragraph in order across all scenes',()=>{
  for(const scene of data.sections){
    const selected=data.paragraphs.filter(p=>p.id>=scene.start&&p.id<=scene.end),chapter=data.chapters[scene.chapter-1];
    const groups=core.groupParagraphs(selected,chapter.blocks.map(b=>chapter.start+b.after-1));
    assert.deepEqual(groups.flat().map(p=>p.id),selected.map(p=>p.id));
    for(const group of groups){
      assert.ok(group.length>=1&&group.length<=8);
      assert.ok(group.every(p=>p.chapter===scene.chapter));
      for(const p of group)assert.equal(p,selected.find(source=>source.id===p.id));
    }
  }
});
test('the childhood schedule retains its boundary outside dialogue groups',()=>{
  for(const scene of data.sections){
    const chapter=data.chapters[scene.chapter-1],breaks=chapter.blocks.map(b=>chapter.start+b.after-1);
    const groups=core.groupParagraphs(data.paragraphs.filter(p=>p.id>=scene.start&&p.id<=scene.end),breaks);
    for(const group of groups){
      for(const id of breaks)if(group.some(p=>p.id===id))assert.equal(group.at(-1).id,id);
    }
  }
});
test('short replies at scene and size-limit edges join adjacent paragraphs',()=>{
  for(const [chapter,paragraph] of [[3,152],[4,150],[7,70]]){
    const target=data.paragraphs.find(p=>p.chapter===chapter&&p.localId===paragraph),scene=data.sections[core.locateSection(target.id,data.sections)];
    const groups=core.groupParagraphs(data.paragraphs.filter(p=>p.id>=scene.start&&p.id<=scene.end));
    assert.ok(groups.find(g=>g.some(p=>p.id===target.id)).length>1,`Chapter ${chapter} paragraph ${paragraph}`);
  }
});
