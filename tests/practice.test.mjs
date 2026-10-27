import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import practice from '../dist/practice.js';
const context={window:{}};
for(const file of ['content.js','practice-content.js'])vm.runInNewContext(readFileSync(new URL(`../dist/${file}`,import.meta.url),'utf8'),context);
const original=JSON.parse(JSON.stringify(context.window.GATSBY));
const data=original.practice;
const bank=data.questions,sets=practice.catalog(data);
const source=JSON.parse(readFileSync(new URL('../data/book-source.json',import.meta.url),'utf8'));

test('all nine chapter sets contain real questions from only the chosen chapter',()=>{
  assert.equal(bank.length,126);
  assert.equal(new Set(bank.map(q=>q.id)).size,126);
  assert.deepEqual(data.chapters.map(c=>c.number),[1,2,3,4,5,6,7,8,9]);
  for(const chapter of data.chapters){
    const set=sets.find(s=>s.id===`chapter-${chapter.number}`);
    assert.equal(set.ids.length,chapter.number===1?18:12);
    for(const id of set.ids){const q=bank.find(q=>q.id===id);assert.equal(q.chapter,chapter.number);assert.ok(q.evidence.every(e=>e.chapter===chapter.number));}
  }
});
test('every question has a valid answer and exact original-text evidence',()=>{
  for(const q of bank){
    assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
    assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4);
    assert.ok(q.explanation.trim()&&q.hint.trim()&&q.evidence.length);
    for(const ref of q.evidence){
      const shipped=data.passages.find(p=>p.chapter===ref.chapter&&p.id===ref.paragraph);
      assert.ok(shipped,`Missing passage for question ${q.id}`);
      assert.equal(shipped.text,source.chapters[ref.chapter-1].paragraphs[ref.paragraph-1].text);
    }
    if(q.chapter===0)assert.ok(new Set(q.evidence.map(e=>e.chapter)).size>1);
  }
  const digest=createHash('sha256').update(source.chapters.flatMap(c=>c.paragraphs.map(p=>p.text)).join('\n')).digest('hex');
  assert.equal(digest,source.paragraphsSha256);assert.equal(data.sourceSha256,digest);
});
test('Chapter I keeps all existing question IDs, options and answer keys',()=>{
  for(const q of original.quiz){const current=bank.find(x=>x.id===q.id);assert.equal(current.chapter,1);assert.equal(current.question,q.question);assert.deepEqual(current.options,q.options);assert.equal(current.answer,q.answer);assert.deepEqual(current.evidence,q.evidence.map(paragraph=>({chapter:1,paragraph})));}
});
test('comprehensive and skill sets have complete, correctly scoped coverage',()=>{
  assert.deepEqual(sets.find(s=>s.id==='all').ids,bank.map(q=>q.id));
  const synthesis=sets.find(s=>s.id==='synthesis');assert.equal(synthesis.ids.length,12);assert.ok(synthesis.ids.every(id=>bank.find(q=>q.id===id).chapter===0));
  assert.equal(data.skills.length,6);
  const grouped=new Set();
  for(const skill of data.skills){const set=sets.find(s=>s.id===`skill-${skill.id}`);assert.ok(set.ids.length>0);for(const id of set.ids){assert.equal(bank.find(q=>q.id===id).skill,skill.id);grouped.add(id);}}
  assert.equal(grouped.size,bank.length);
});
test('mixed review samples every chapter and synthesis without repeated questions',()=>{
  const set=sets.find(s=>s.id==='quick');
  for(const seed of [0,0.23,0.71,0.999]){
    const session=practice.makeSession(set,data,()=>seed);
    assert.equal(session.queue.length,20);assert.equal(new Set(session.queue).size,20);
    for(let chapter=0;chapter<=9;chapter++)assert.equal(session.queue.filter(id=>bank.find(q=>q.id===id).chapter===chapter).length,2);
  }
});
test('scoring counts only the selected set and missed questions clear after correction',()=>{
  const set=sets.find(s=>s.id==='chapter-2'),session=practice.makeSession(set,data);
  const q=bank.find(q=>q.id===session.queue[0]);
  session.answers[q.id]=(q.answer+1)%4;
  session.answers[1]=original.quiz[0].answer;
  assert.deepEqual(practice.score(bank,session),{total:12,answered:1,correct:0,wrong:[q.id]});
  const state={latest:{[q.id]:(q.answer+1)%4}};
  assert.deepEqual(practice.missedIds(state,bank),[q.id]);
  state.latest[q.id]=q.answer;assert.deepEqual(practice.missedIds(state,bank),[]);
  const missedSet=sets.find(s=>s.id==='missed');
  assert.equal(practice.makeSession(missedSet,data,Math.random,[]),null);
  assert.deepEqual(practice.makeSession(missedSet,data,Math.random,[q.id,q.id,999]).queue,[q.id]);
});
test('each practice set resumes independently and cannot borrow another chapter’s answers',()=>{
  const first=practice.makeSession(sets.find(s=>s.id==='chapter-1'),data);
  const second=practice.makeSession(sets.find(s=>s.id==='chapter-2'),data);
  first.answers[1]=original.quiz[0].answer;first.index=1;
  const raw={active:'chapter-2',sessions:{'chapter-1':first,'chapter-2':second},latest:{1:first.answers[1]}};
  const state=practice.clean(JSON.parse(JSON.stringify(raw)),data);
  assert.deepEqual(state.sessions['chapter-1'],first);assert.deepEqual(state.sessions['chapter-2'],second);
  state.sessions['chapter-2'].answers[19]=bank.find(q=>q.id===19).answer;
  assert.deepEqual(state.sessions['chapter-1'],first);
});
test('malformed practice state cannot introduce out-of-scope questions or skip unanswered work',()=>{
  const dirty={active:'unknown',latest:{1:99,999:0},sessions:{'chapter-2':{queue:[1,19,19,20,999],answers:{1:1,19:99,20:0},index:999},'skill-language':{queue:[1],answers:{1:1},index:1},quick:{queue:[19],answers:{},index:0}}};
  const clean=practice.clean(dirty,data);
  assert.equal(clean.active,null);assert.deepEqual(clean.latest,{});
  assert.deepEqual(clean.sessions['chapter-2'].queue,[19,20]);assert.deepEqual(clean.sessions['chapter-2'].answers,{20:0});assert.equal(clean.sessions['chapter-2'].index,0);
  assert.equal(clean.sessions['skill-language'],undefined);assert.equal(clean.sessions.quick,undefined);
});
test('previous edition quiz records migrate once without changing saved answers',()=>{
  const legacy={queue:original.quiz.map(q=>q.id),answers:{1:1,2:0},index:1};
  const state=practice.clean(null,data,legacy);
  assert.deepEqual(state.sessions['chapter-1'],legacy);assert.equal(state.active,'chapter-1');assert.deepEqual(state.latest,legacy.answers);
  const newer={version:1,active:null,sessions:{},latest:{}};
  assert.deepEqual(practice.clean(newer,data,legacy),newer);
});
test('all practice content and interfaces remain English',()=>{
  assert.doesNotMatch(JSON.stringify(data),/[\u3400-\u9fff]/u);
  for(const file of ['practice.js','practice-ui.js'])assert.doesNotMatch(readFileSync(new URL(`../dist/${file}`,import.meta.url),'utf8'),/[\u3400-\u9fff]/u);
});

test('full review scores every question, while a new round preserves other saved sets',()=>{
  const all=sets.find(s=>s.id==='all');
  const full=practice.makeSession(all,data);
  full.answers=Object.fromEntries(bank.map(q=>[q.id,q.answer]));full.index=full.queue.length;
  assert.deepEqual(practice.score(bank,full),{total:126,answered:126,correct:126,wrong:[]});
  const saved={active:'all',sessions:{all:full},latest:{...full.answers}};
  const clean=practice.clean(JSON.parse(JSON.stringify(saved)),data);
  const fresh=practice.makeSession(sets.find(s=>s.id==='chapter-9'),data);
  assert.deepEqual(fresh.answers,{});assert.equal(fresh.index,0);assert.equal(fresh.queue.length,12);
  assert.equal(practice.score(bank,clean.sessions.all).correct,126);
});
