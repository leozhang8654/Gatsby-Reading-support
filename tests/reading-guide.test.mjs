import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import guideUI from '../dist/reading-guide.js';
import core from '../dist/core.js';
const ctx={window:{}};
vm.runInNewContext(readFileSync(new URL('../dist/content.js',import.meta.url),'utf8'),ctx);
const book=JSON.parse(JSON.stringify(ctx.window.GATSBY)),guide=book.guide;
const byRef=r=>book.paragraphs.find(p=>p.chapter===r.chapter&&p.localId===r.paragraph);

test('each of the nine guides cites its own chapter and keeps all 27 context terms attached to real wording',()=>{
  assert.deepEqual(guide.chapters.map(c=>c.chapter),[1,2,3,4,5,6,7,8,9]);
  for(const c of guide.chapters){
    assert.equal(c.questions.length,3);assert.equal(c.terms.length,3);
    for(const q of c.questions){
      assert.ok(q.question&&q.note&&q.evidence.length);
      for(const r of q.evidence){assert.equal(r.chapter,c.chapter);assert.ok(byRef(r));}
    }
    for(const t of c.terms){
      assert.ok(byRef({chapter:c.chapter,paragraph:t.paragraph}).original.toLowerCase().includes(t.match.toLowerCase()));
      if(t.source)assert.ok(guide.sources.some(s=>s.id===t.source&&s.url.startsWith('https://')));
    }
  }
  assert.equal(guide.wholeBook.length,4);
  for(const q of guide.wholeBook){
    assert.ok(new Set(q.evidence.map(r=>r.chapter)).size>=2);
    for(const r of q.evidence)assert.ok(byRef(r));
  }
});
test('guide routes distinguish whole-book review from chapter numbers without corrupting saved reading state',()=>{
  assert.equal(guideUI.chapterNumber('book'),0);assert.equal(guideUI.chapterNumber(0),0);
  for(let n=1;n<=9;n++)assert.equal(guideUI.chapterNumber(String(n)),n);
  for(const bad of [undefined,'',null,-1,10,'1/9','<script>'])assert.equal(guideUI.chapterNumber(bad,5),5);
  const state=core.cleanState({view:'guide',section:6,lastParagraph:120,bookmarks:[38],notes:false},book);
  assert.equal(state.view,'guide');assert.equal(state.section,6);assert.equal(state.lastParagraph,120);
  assert.deepEqual(state.bookmarks,[38]);assert.equal(state.notes,false);
});
test('guide pages expose all chapter links and leave discussion notes closed until opened',()=>{
  for(const chapter of [0,1,7,9]){
    const element={innerHTML:''};
    guideUI.render({element,data:guide,chapters:book.chapters,chapter,escape:s=>String(s),evidence:refs=>{
      for(const r of refs)assert.ok(byRef(r));return refs.map(r=>`<span>Chapter ${r.chapter} paragraph ${r.paragraph}</span>`).join('');
    }});
    const html=element.innerHTML;
    for(let n=1;n<=9;n++)assert.match(html,new RegExp(`data-guide-chapter="${n}"`));
    assert.match(html,/data-guide-chapter="book"/);
    assert.doesNotMatch(html,/<details\b[^>]*\bopen(?:\s|>|=)/);
    assert.equal((html.match(/class="guide-note"/g)||[]).length,chapter?3:4);
    if(chapter){assert.match(html,new RegExp(`data-chapter="${chapter}"`));assert.equal((html.match(/class="guide-term"/g)||[]).length,3);}
    else {assert.match(html,/Contains events from the whole book/);assert.match(html,/data-guide-practice="synthesis"/);}
  }
});
test('new reading support stays English and contains no private classroom links or assignment instructions',()=>{
  const text=JSON.stringify(guide);
  assert.doesNotMatch(text,/[\u3400-\u9fff]/u);
  assert.doesNotMatch(text,/classroom\.google|docs\.google|drive\.google|authuser=|due date|turn in|gradebook|assignment reminder/i);
  assert.match(guide.chapters[0].terms[0].meaning,/1914 to 1918/);
  assert.match(guide.chapters[6].terms[0].meaning,/freedman/);
  assert.match(guide.chapters[3].terms[1].meaning,/Black Sox/);
});
