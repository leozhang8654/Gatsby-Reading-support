(() => {
  'use strict';
  const D = window.GATSBY;
  const C = window.GatsbyCore;
  const narration = window.GatsbyNarration;
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pad = n => String(n).padStart(3, '0');
  const KEY = 'gatsby-clearer-v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
  const state = C.cleanState(saved, D);
  let guideChapter = D.sections[state.section].chapter;
  let currentWord = null, observer = null, toastTimer = null, saveTimer = null, vocabHidden = false;
  let storageWarning = false;
  const revealed = new Set();
  let vocabTab = 'saved', glossaryQuery = '';
  const glossary = D.paragraphs.flatMap(p => p.vocab.map(w => ({p, w})));
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { if (!storageWarning) { storageWarning = true; toast('Your browser could not save your progress. You can keep reading.'); } }
  }
  function toast(message) {
    const el = $('#toast'); el.textContent = message; el.classList.add('visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 2600);
  }
  function evidence(ids) {
    return ids.map(id => typeof id === 'number' ? `<button class="evidence-link" data-evidence="${id}">${refLabel(D.paragraphs[id-1])} ↗</button>` : `<button class="evidence-link" data-source-chapter="${id.chapter}" data-source-paragraph="${id.paragraph}">Chapter ${D.practice.chapters.find(c=>c.number===id.chapter).roman} · §${pad(id.paragraph)} ↗</button>`).join('');
  }
  function intro(eyebrow, title, subtitle) {
    return `<div class="view-intro"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="view-subtitle">${subtitle}</p></div>`;
  }
  function bookmarkIcon() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4Z"/></svg>'; }
  function chapterOf(p) { return D.chapters[p.chapter-1]; }
  function refLabel(p) { return `Chapter ${chapterOf(p).roman} · §${pad(p.localId)}`; }
  function renderChapters(current=D.sections[state.section].chapter) {
    $('#chapter-grid').innerHTML=D.chapters.map(c=>`<button class="chapter-card" data-chapter="${c.number}" aria-current="${c.number===current}"><b>${c.roman}</b><span>Chapter ${c.number}<small>${escape(c.title)}</small><small>${c.end-c.start+1} paragraphs · ${c.lastSection-c.firstSection+1} scenes →</small></span></button>`).join('');
    $('#sidebar-chapter-nav').innerHTML=D.chapters.map(c=>`<button class="sidebar-chapter-button" data-chapter="${c.number}" aria-current="${c.number===current?'page':'false'}" aria-label="Read Chapter ${c.number}: ${escape(c.title)}">Chapter ${c.number}</button>`).join('');
    $('#reader-chapter-name').textContent=`Chapter ${current} · ${D.chapters[current-1].title}`;
    const c=D.chapters[current-1],read=C.completedParagraphs(state.completed.filter(i=>D.sections[i].chapter===current),D.sections);
    narration.refreshLibrary?.();
    $('#current-chapter-progress').textContent=`${read} / ${c.end-c.start+1} paragraphs marked read in Chapter ${c.roman}`;
  }
  function renderSidebar() {
    const chapter=state.view==='guide'&&guideChapter?guideChapter:D.sections[state.section].chapter, chapterSections=D.sections.map((scene,i)=>({scene,i})).filter(({scene})=>scene.chapter===chapter);
    $('#scene-nav').innerHTML = chapterSections.map(({scene:s,i}) => `<button class="scene-button ${state.view === 'read' && state.section === i ? 'active' : ''}" data-section="${i}" ${state.view === 'read' && state.section === i ? 'aria-current="location"' : ''}><span class="scene-number">${String(s.scene).padStart(2,'0')}</span><span class="scene-name">${escape(s.title)}</span><span class="scene-status" aria-label="${state.completed.includes(i) ? 'Read' : 'Not marked as read'}">${state.completed.includes(i) ? '✓' : '·'}</span></button>`).join('');
    $('#scene-nav').setAttribute('aria-label',`Chapter ${D.chapters[chapter-1].roman} scenes`);
    renderChapters(chapter);
    const isPractice=state.view==='quiz';
    $('#scene-nav').hidden=isPractice;
    $('#practice-nav').hidden=!isPractice;
    $('#sidebar-scope').textContent=isPractice?'PRACTICE · ALL CHAPTERS':`CHAPTER ${D.chapters[chapter-1].roman}`;
    $('#sidebar-reading-chapters').hidden=isPractice;
    $('#sidebar-scope-count').textContent=isPractice?'126 questions':`${chapterSections.length} scenes`;
    if(isPractice){
      const current=practice.activeSetId();
      $('#practice-nav').innerHTML=D.practice.chapters.map(c=>`<button class="scene-button ${current===`chapter-${c.number}`?'active':''}" data-practice-open="chapter-${c.number}" ${current===`chapter-${c.number}`?'aria-current="location"':''}><span class="scene-number">${String(c.number).padStart(2,'0')}</span><span class="scene-name">Chapter ${c.roman}</span><span class="scene-status">${D.practice.questions.filter(q=>q.chapter===c.number).length}</span></button>`).join('');
    }
    const read=isPractice?practice.answeredCount():C.completedParagraphs(state.completed,D.sections);
    const total=isPractice?D.practice.questions.length:D.paragraphs.length;
    $('#reading-progress').max=total;
    $('#reading-progress').value=read;
    $('#reading-progress').setAttribute('aria-label',isPractice?'Unique practice questions answered':'Paragraphs marked as read');
    $('#progress-heading').textContent=isPractice?'Practice coverage':'Whole-book progress';
    $('#progress-label').textContent=`${Math.round(read/total*100)}%`;
    $('#progress-detail').textContent=isPractice?`${read} of ${total} unique questions answered · Saved in this browser`:read?`${read} of ${total} paragraphs marked read · Saved in this browser`:'Finish a scene, then select “Mark read & continue.”';
    $('#bookmark-count').textContent = state.bookmarks.length;
    $('#reader-bookmark-count').textContent = state.bookmarks.length;
    $('#vocab-count').textContent = state.words.length;
    $('#resume-reading').textContent = state.lastParagraph || state.completed.length ? 'Continue reading →' : 'Start reading →';
  }
  function fontName() { return state.font === 18 ? 'standard' : state.font === 20 ? 'large' : 'extra large'; }
  function syncSettings() {
    document.body.classList.toggle('dark', state.theme === 'dark');
    document.documentElement.style.setProperty('--reader-size', `${state.font}px`);
    const reader = $('.reader');
    reader.classList.toggle('notes-hidden', !state.notes);
    for (const mode of ['original','modern']) reader.classList.toggle(`mode-${mode}`, state.mode === mode);
    $$('[data-mode]').forEach(b => {b.classList.toggle('active', b.dataset.mode === state.mode); b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode));});
    $('#notes-toggle').setAttribute('aria-pressed', String(state.notes));
    $('#notes-toggle').setAttribute('aria-label',state.notes?'Hide notes and vocabulary highlights':'Show notes and vocabulary highlights');
    $('#font-button').setAttribute('aria-label', `Change text size, currently ${fontName()}`);
    $('#font-label').textContent = `Text size: ${fontName()}`;
    $('#notes-label').textContent = state.notes ? 'Notes on' : 'Notes off';
    $('#theme-label').textContent = state.theme === 'dark' ? 'Light mode' : 'Dark mode';
    $('#theme-button').setAttribute('aria-label', `Switch to ${state.theme === 'dark' ? 'light' : 'dark'} mode`);
  }
  function originalMarkup(p) {
    if(!state.notes)return p.originalHtml;
    const template = document.createElement('template');
    template.innerHTML = p.originalHtml;
    const nodes = []; const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const terms = p.vocab.map(v => v.term).sort((a,b) => b.length-a.length);
    if (!terms.length) return template.innerHTML;
    const regex = new RegExp(terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'), 'g');
    for (const node of nodes) {
      const text = node.textContent; let match, last = 0; const frag = document.createDocumentFragment(); regex.lastIndex = 0;
      while ((match = regex.exec(text))) {
        frag.append(document.createTextNode(text.slice(last, match.index)));
        const button = document.createElement('button'); button.className = 'word-button'; button.textContent = match[0];
        button.dataset.word = match[0]; button.dataset.paragraph = p.id;
        button.setAttribute('aria-label', `Define: ${match[0]}`); frag.append(button); last = match.index + match[0].length;
      }
      if (last) { frag.append(document.createTextNode(text.slice(last))); node.replaceWith(frag); }
    }
    return template.innerHTML;
  }
  function syncBookmarks() {
    $$('[data-bookmark]').forEach(b=>{
      const id=Number(b.dataset.bookmark), saved=state.bookmarks.includes(id);
      b.setAttribute('aria-pressed',String(saved));
      b.setAttribute('aria-label',`${saved?'Remove bookmark for':'Bookmark'} ${refLabel(D.paragraphs[id-1])}`);
      $('.bookmark-label',b).textContent=saved?'Saved':'Save paragraph';
    });
  }
  function paragraphBookmark(p,kind,compact=false) {
    const saved=state.bookmarks.includes(p.id);
    return `<button class="bookmark-button${kind==='original'&&!compact?' original-bookmark':''}" data-bookmark="${p.id}" aria-pressed="${saved}" aria-label="${saved?'Remove bookmark for':'Bookmark'} ${refLabel(p)}">${bookmarkIcon()}<span class="bookmark-label">${saved?'Saved':'Save paragraph'}</span></button>`;
  }
  function renderColumn(group,kind) {
    const names={language:'Language',reading:'Reading',context:'Context'};
    return group.map((p,index)=>{
      const reference=`§ ${pad(p.localId)}`;
      const tools=index?`<details class="turn-tools"><summary aria-label="${refLabel(p)} · ${kind==='original'?'Original':'Plain English'} tools">${reference}<span aria-hidden="true">⌄</span></summary><div class="turn-tools-panel">${narration.button(p,kind)}${paragraphBookmark(p,kind,true)}</div></details>`:`<div class="passage-heading"><span class="para-ref">${reference}${group.length>1?`–${pad(group.at(-1).localId)}`:''}</span>${kind==='original'?'<span class="mobile-column-label">ORIGINAL</span>':''}${paragraphBookmark(p,kind)}</div>${narration.button(p,kind)}`;
      const notes=p.notes.length?`<div class="note-list${kind==='original'?' original-notes':''}">${p.notes.map(n=>`<div class="reading-note"><span class="note-kind">${names[n.kind]}</span>${escape(n.text)}</div>`).join('')}</div>`:'';
      return `<div class="reading-fragment${index?' dialogue-continuation':''}" ${kind==='original'?`id="p${p.id}" data-pair="${p.id}"`:`data-modern-pair="${p.id}"`} data-fragment="${p.id}" data-text-kind="${kind}">${tools}<p class="text" lang="en">${kind==='original'?originalMarkup(p):escape(p.modern)}</p>${kind==='modern'&&p.adaptation==='already-clear'?'<p class="clear-wording">Original wording is already clear.</p>':''}${notes}</div>`;
    }).join('');
  }
  function renderReader() {
    const s = D.sections[state.section], chapter=D.chapters[s.chapter-1];
    $('#section-eyebrow').textContent = `CHAPTER ${chapter.roman} · SCENE ${s.scene} / ${chapter.lastSection-chapter.firstSection+1} · §${pad(s.start-chapter.start+1)}—${pad(s.end-chapter.start+1)}`;
    $('#section-title').textContent = s.title;
    $('#section-description').textContent = s.description;
    $('#section-folio').textContent = String(s.scene).padStart(2,'0');
    const selected=D.paragraphs.filter(p=>p.id>=s.start&&p.id<=s.end);
    const groups=C.groupParagraphs(selected,chapter.blocks.map(b=>chapter.start+b.after-1));
    $('#paragraphs').innerHTML=groups.map(group=>`<article class="paragraph-pair paragraph-group" style="--fragment-count:${group.length}" data-group-start="${group[0].id}" data-group-end="${group.at(-1).id}" aria-label="${refLabel(group[0])}${group.length>1?` through §${pad(group.at(-1).localId)}`:''}, original and plain English"><div class="passage passage-original">${renderColumn(group,'original')}</div><div class="passage passage-modern">${renderColumn(group,'modern')}</div></article>${scheduleAfter(group.at(-1))}`).join('');
    const done = state.completed.includes(state.section);
    $('#section-end-copy').textContent = done ? 'Scene complete. Revisit it any time.' : `${s.end-s.start+1} paragraphs in this scene. Finished reading? Save your progress below.`;
    $('#prev-section').disabled = state.section === 0;
    $('#complete-section').textContent = state.section === D.sections.length-1 ? 'Mark read & take the quiz →' : `${done ? 'Continue to next scene' : 'Mark read & continue'} →`;
    $('#chapter-practice').dataset.chapterPractice=chapter.number;
    $('#chapter-practice').textContent=`Practice Chapter ${chapter.roman} →`;
    $('#reader-guide').dataset.guideChapter=chapter.number;
    syncSettings();
    observer?.disconnect();
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        const entry = entries.filter(e => e.isIntersecting).sort((a,b) => a.boundingClientRect.top-b.boundingClientRect.top)[0];
        if (entry && state.view === 'read') { state.lastParagraph = Number(entry.target.dataset.fragment); clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }
      }, {rootMargin:'-100px 0px -55% 0px',threshold:0});
      $$('.reading-fragment[data-fragment]').forEach(el => observer.observe(el));
    }
  }
  function scheduleAfter(p) {
    const block=chapterOf(p).blocks.find(b=>b.after===p.localId);
    if(!block)return '';
    const modern=[['Get out of bed','6:00','a.m.'],['Exercise with dumbbells; practise climbing walls','6:15–6:30','a.m.'],['Study electricity and other subjects','7:15–8:15','a.m.'],['Work','8:30 a.m.–4:30 p.m.',''],['Play baseball and other sports','4:30–5:00','p.m.'],['Practise speaking clearly and carrying myself confidently','5:00–6:00','p.m.'],['Study inventions that people need','7:00–9:00','p.m.']];
    const table=(rows,title)=>`<table class="source-table"><caption>${title}</caption><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    return `<article class="paragraph-pair schedule-pair" data-schedule="${p.id}" aria-label="Gatsby's childhood schedule"><div class="passage passage-original">${narration.button(p,'table-original')}${table(block.rows,'Original schedule · after §110')}</div><div class="passage passage-modern">${narration.button(p,'table-modern')}${table(modern,'The schedule in plain English')}</div></article>`;
  }
  function renderReview() {
    world.render();
    $('#review-view').insertAdjacentHTML('beforeend',`<section class="study-section"><h2>More close-reading practice · Chapter I</h2><p class="muted world-method">Revisit the opening chapter’s clues and try a short response in your own words.</p><details class="short-answer"><summary>Five clues from Chapter I</summary><div class="clue-list">${D.clues.map((c,i)=>`<article class="clue-card"><span class="clue-number">0${i+1}</span><div><h3>${escape(c.title)}</h3><p>${escape(c.text)}</p>${evidence(c.evidence)}</div></article>`).join('')}</div></details>${D.shortAnswers.map(s=>`<details class="short-answer"><summary>${escape(s.question)}</summary><p class="sample">${escape(s.sample)}</p><p>${escape(s.explanation)}</p>${evidence(s.evidence)}</details>`).join('')}</section>`);
  }
  function renderQuiz() { practice.render(); }
  function renderGuide() {
    window.GatsbyGuide.render({element:$('#guide-view'),data:D.guide,chapters:D.chapters,chapter:guideChapter,escape,
      evidence:refs=>evidence(refs.map(r=>D.chapters[r.chapter-1].start+r.paragraph-1))});
  }
  function wordFromKey(key) {
    const divider = key.indexOf('|'), id = Number(key.slice(0,divider)), term = key.slice(divider+1);
    const paragraph = D.paragraphs.find(p=>p.id===id);
    return {paragraph, word:paragraph?.vocab.find(w=>w.term===term)};
  }
  function sentenceFor(p, term) {
    const sentences = p.original.match(/[^.!?]+[.!?]+[”’]?|[^.!?]+$/g) || [p.original];
    return (sentences.find(s=>s.includes(term)) || p.original).trim();
  }
  function renderVocab() {
    const head = intro('YOUR POCKET GLOSSARY','Words worth keeping.',`Explore ${glossary.length} definitions across all nine chapters, save useful words, and practice recalling their meanings in context.`);
    const tabs = `<div class="vocab-tabs" role="group" aria-label="Vocabulary collection"><button class="secondary-button" data-vocab-tab="saved" aria-pressed="${vocabTab==='saved'}">My saved words (${state.words.length})</button><button class="secondary-button" data-vocab-tab="all" aria-pressed="${vocabTab==='all'}">Explore all ${glossary.length} words</button></div>`;
    if (vocabTab === 'all') {
      $('#vocab-view').innerHTML = head + tabs + `<label class="glossary-search"><span>Find a word or definition</span><input id="glossary-search" type="search" placeholder="Try “vulnerable” or “hope”…" value="${escape(glossaryQuery)}"></label><p class="muted glossary-count" id="glossary-count" role="status"></p><div class="glossary-grid" id="glossary-results"></div>`;
      renderGlossaryResults();
      return;
    }
    if (!state.words.length) {
      $('#vocab-view').innerHTML = head+tabs+'<div class="empty-state"><span class="empty-symbol">Aa</span><h2>Your next new word is waiting.</h2><p>Tap a highlighted word while reading, or explore the full word list. Save a word to practice it here.</p><div class="empty-actions"><button class="primary-button" data-vocab-tab="all">Explore the word list →</button><button class="secondary-button" data-go="read">Back to reading →</button></div></div>'; return;
    }
    $('#vocab-view').innerHTML = head+tabs+`<div class="vocab-toolbar"><p class="muted">${state.words.length} saved word${state.words.length===1?'':'s'} · Stored in this browser</p><button class="secondary-button" id="hide-meanings" aria-pressed="${vocabHidden}">${vocabHidden?'Show all meanings':'Hide meanings & practice'}</button></div><div class="vocab-grid">${state.words.map(key=>{
      const {paragraph:p,word:w} = wordFromKey(key); const hidden = vocabHidden && !revealed.has(key);
      return `<article class="vocab-card"><button class="icon-button remove-word" data-remove-word="${escape(key)}" aria-label="Remove ${escape(w.term)}">×</button><h2 lang="en">${escape(w.term)}</h2><p class="${hidden?'meaning-hidden':''}">${escape(w.meaning)}</p>${hidden?`<button class="reveal-word" data-reveal-word="${escape(key)}">Reveal meaning</button>`:''}<p class="word-source" lang="en">${escape(sentenceFor(p,w.term))}</p>${evidence([p.id])}</article>`;
    }).join('')}</div>`;
  }
  function renderGlossaryResults() {
    const query = C.normalize(glossaryQuery);
    const words = glossary.filter(({w}) => C.normalize(`${w.term} ${w.meaning}`).includes(query));
    $('#glossary-count').textContent = `${words.length} word ${words.length===1?'entry':'entries'}${query ? ' found' : ' · Select a word for its context and save it to practice'}`;
    $('#glossary-results').innerHTML = words.length ? words.map(({p,w})=>`<button class="glossary-word" data-word="${escape(w.term)}" data-paragraph="${p.id}"><strong>${escape(w.term)} <span aria-hidden="true">${state.words.includes(`${p.id}|${w.term}`)?'✓':'＋'}</span></strong><span>${escape(w.meaning)}</span><small>${refLabel(p)} · View context & save →</small></button>`).join('') : '<p class="muted">No matching words. Try a shorter word or a different definition.</p>';
  }
  function renderView() {
    document.documentElement.classList.toggle('reading-active',state.view==='read');
    observer?.disconnect();
    $$('.view').forEach(el=>el.hidden=el.id!==`${state.view}-view`);
    $$('.main-tabs [data-view]').forEach(b=>{const active=b.dataset.view===state.view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
    if(state.view==='read')renderReader();else if(state.view==='guide')renderGuide();else if(state.view==='review')renderReview();else if(state.view==='quiz')renderQuiz();else renderVocab();
    renderSidebar();syncSettings();narration.sync();
    document.title = `${{read:'Read',guide:'Reading guide',review:'Character relationships',quiz:'Practice library',vocab:'Vocabulary'}[state.view]} · Gatsby, clearer.`;
  }
  const practice = window.GatsbyPracticeUI.create({data:D.practice,legacy:saved?.quiz,escape,evidence,toast,onChange:renderSidebar});
  const world = window.GatsbyRelationships.create({data:D.world,escape,evidence});
  function closeMenu() { $('.sidebar').classList.remove('open');$('#menu-button').setAttribute('aria-expanded','false'); }
  function go(view, section = state.section, paragraph = null, overview = false, quiet = false, readingKind = 'original') {
    state.view=view;state.section=section;
    if(view==='quiz')practice.showHub();
    if(paragraph)state.lastParagraph=paragraph;
    clearTimeout(saveTimer);save();
    history.replaceState(null,'',view==='read'?`#read/${section+1}${paragraph?'/'+paragraph:''}`:view==='guide'?`#guide/${guideChapter||'book'}`:`#${view}`);
    closeMenu();renderView();
    requestAnimationFrame(()=>{
      if(overview)window.scrollTo({top:0,behavior:'instant'});
      else if(paragraph&&view==='read')focusParagraph(paragraph,quiet,readingKind);
      else if(view==='read')$('.section-heading').scrollIntoView({block:'start'});
      else window.scrollTo({top:0,behavior:'instant'});
      if(!paragraph&&!quiet)$('#main').focus({preventScroll:true});
    });
  }
  function focusParagraph(id,quiet=false,kind='original') {
    $$('.reading-fragment.is-focused').forEach(el=>el.classList.remove('is-focused'));
    const modern=state.mode==='modern'||(state.mode==='parallel'&&kind==='modern');
    const el=$(modern?`[data-modern-pair="${id}"]`:`#p${id}`);
    if(el){
      $$(`[data-fragment="${id}"]`).forEach(p=>p.classList.add('is-focused'));
      el.scrollIntoView({block:'start'});if(!quiet){el.setAttribute('tabindex','-1');el.focus({preventScroll:true});}
    }
  }
  function openWord(id, term) {
    const p=D.paragraphs.find(p=>p.id===id), w=p?.vocab.find(w=>w.term===term);if(!w)return;
    currentWord={key:`${id}|${term}`,p,w};
    $('#word-term').textContent=w.term;$('#word-meaning').textContent=w.meaning;$('#word-context').textContent=sentenceFor(p,term);
    syncWordButton();$('#word-dialog').showModal();
  }
  function syncWordButton(){const has=state.words.includes(currentWord.key);$('#save-word').textContent=has?'✓ Saved · Remove word':'＋ Save to my vocabulary';$('#save-word').setAttribute('aria-pressed',String(has));}
  function searchResults(){
    const query=$('#search-input').value.trim();const matches=C.search(D.paragraphs,query);
    $('#search-results').innerHTML=!query?'<p class="search-status">Try “Gatsby,” “green light,” or “irony.” Search covers the entire book, notes, and definitions.</p>':!matches.length?'<p class="search-status">No matches in the book. Try another word or a shorter phrase.</p>':`<p class="search-status">${matches.length} matching paragraph${matches.length===1?'':'s'}${matches.length>30?' · Showing the first 30. Refine your search for more specific results.':''}</p>${matches.slice(0,30).map(p=>{
      const fields=[p.original,p.modern,...p.notes.map(n=>n.text),...p.vocab.map(v=>`${v.term} — ${v.meaning}`)];
      const field=fields.find(x=>C.normalize(x).includes(C.normalize(query)))||p.original;
      const at=C.normalize(field).indexOf(C.normalize(query));const start=Math.max(0,at-50);const snippet=(start?'…':'')+field.slice(start,start+190)+(field.length>start+190?'…':'');
      return `<button class="search-result" data-evidence="${p.id}"><span>${refLabel(p)} · ${escape(D.sections[C.locateSection(p.id,D.sections)].title)}</span><p>${escape(snippet)}</p></button>`;
    }).join('')}`;
  }
  function openSearch() {$('#search-dialog').showModal();searchResults();$('#search-input').focus();}
  function renderBookmarks(){
    $('#bookmark-list').innerHTML=state.bookmarks.length?state.bookmarks.slice().sort((a,b)=>a-b).map(id=>{const p=D.paragraphs.find(p=>p.id===id);return `<div class="bookmark-row"><button class="bookmark-item" data-evidence="${id}"><span>${refLabel(p)} · ${escape(D.sections[C.locateSection(id,D.sections)].title)}</span><p>${escape(p.original.slice(0,140))}${p.original.length>140?'…':''}</p></button><button class="icon-button" data-remove-bookmark="${id}" aria-label="Remove bookmark for ${refLabel(p)}">×</button></div>`;}).join(''):'<p class="muted">No saved passages yet. Select “Save paragraph” beside any paragraph to find it here later.</p>';
  }
  function openBookmarks(){ renderBookmarks(); $('#bookmarks-dialog').showModal(); }
  function applyHash(){
    const hash=location.hash.slice(1);const match=hash.match(/^read(?:\/(\d+))?(?:\/(\d+))?$/);
    const chapterLink=hash.match(/^chapter\/(\d+)(?:\/(\d+))?$/);
    const guideLink=hash.match(/^guide(?:\/(book|[1-9]))?$/);
    if(guideLink){state.view='guide';guideChapter=window.GatsbyGuide.chapterNumber(guideLink[1],D.sections[state.section].chapter);return null;}
    if(chapterLink){const p=D.paragraphs.find(p=>p.chapter===Number(chapterLink[1])&&p.localId===Number(chapterLink[2]||1));if(p){state.view='read';state.section=C.locateSection(p.id,D.sections);return p.id;}}
    if(match){const section=Number(match[1]||1)-1;if(section>=0&&section<D.sections.length)state.section=section;state.view='read';const id=Number(match[2]);if(D.paragraphs.some(p=>p.id===id)){state.section=C.locateSection(id,D.sections);return id;}}
    else if(hash.startsWith('quiz/')){state.view='quiz';practice.openLink(hash.slice(5));}
    else if(['review','quiz','vocab'].includes(hash)){state.view=hash;if(hash==='quiz')practice.showHub();}
    return null;
  }
  document.addEventListener('click',event=>{
    const el=event.target.closest('button,a');if(!el)return;
    if(narration.onClick(el)){el.closest('.turn-tools')?.removeAttribute('open');return;}
    if(world.onClick(el)){event.preventDefault();renderReview();return;}
    if(el.matches('[data-guide-chapter]')){guideChapter=window.GatsbyGuide.chapterNumber(el.dataset.guideChapter);go('guide');return;}
    if(el.matches('[data-guide-practice]')){go('quiz');practice.openLink(el.dataset.guidePractice);return;}
    if(el.matches('[data-view="guide"],[data-go="guide"]')){guideChapter=D.sections[state.section].chapter;go('guide');return;}
    if(el.matches('[data-chapter]')){const c=D.chapters[Number(el.dataset.chapter)-1];go('read',c.firstSection,c.start);narration.chapterChanged(c.number);return;}
    if(el.matches('[data-chapter-practice]')){go('quiz');practice.openLink(`chapter-${el.dataset.chapterPractice}`);return;}
    if(practice.onClick(el)){closeMenu();return;}
    if(el.matches('[data-source-chapter]')){practice.openEvidence(Number(el.dataset.sourceChapter),Number(el.dataset.sourceParagraph));return;}
    if(el.matches('[data-vocab-tab]')){vocabTab=el.dataset.vocabTab;renderVocab();return;}
    if(el.matches('[data-glossary]')){vocabTab='all';go('vocab');return;}
    if(el.matches('[data-open-bookmarks]')){openBookmarks();return;}
    if(el.matches('[data-view]')){go(el.dataset.view,state.section,null,el.dataset.view==='read');return;}
    if(el.matches('[data-go]')){go(el.dataset.go);return;}
    if(el.matches('[data-section]')){const section=Number(el.dataset.section);go('read',section);narration.sceneChanged(D.sections[section].start);return;}
    if(el.matches('[data-evidence]')){const id=Number(el.dataset.evidence);$$('dialog[open]').forEach(d=>d.close());go('read',C.locateSection(id,D.sections),id);return;}
    if(el.matches('[data-mode]')){state.mode=el.dataset.mode;syncSettings();save();return;}
    if(el.matches('[data-word]')){openWord(Number(el.dataset.paragraph),el.dataset.word);return;}
    if(el.matches('[data-bookmark]')){el.closest('.turn-tools')?.removeAttribute('open');const id=Number(el.dataset.bookmark),has=state.bookmarks.includes(id);state.bookmarks=has?state.bookmarks.filter(x=>x!==id):[...state.bookmarks,id];syncBookmarks();renderSidebar();save();toast(has?'Bookmark removed':'Paragraph saved. Find it in My bookmarks.');return;}
    if(el.matches('[data-remove-bookmark]')){state.bookmarks=state.bookmarks.filter(id=>id!==Number(el.dataset.removeBookmark));renderBookmarks();renderSidebar();syncBookmarks();save();return;}
    if(el.matches('[data-remove-word]')){state.words=state.words.filter(key=>key!==el.dataset.removeWord);renderVocab();renderSidebar();save();toast('Word removed from your vocabulary');return;}
    if(el.matches('[data-reveal-word]')){revealed.add(el.dataset.revealWord);renderVocab();return;}
    if(el.matches('.close-dialog')){el.closest('dialog').close();return;}
    if(el.id==='hide-meanings'){vocabHidden=!vocabHidden;revealed.clear();renderVocab();return;}
    if(el.id==='source-button'||el.id==='about-footer'){event.preventDefault();$('#about-dialog').showModal();return;}
    if(el.closest('.brand')){event.preventDefault();go('read',0,null,true);}
  });
  $('#notes-toggle').addEventListener('click',()=>{state.notes=!state.notes;
    $$('#paragraphs [data-pair]').forEach(pair=>{const p=D.paragraphs[Number(pair.dataset.pair)-1];$('.text',pair).innerHTML=originalMarkup(p);});
    syncSettings();save();});
  $('#font-button').addEventListener('click',()=>{state.font=state.font===22?18:state.font+2;syncSettings();save();toast(`Text size: ${fontName()}`);});
  $('#theme-button').addEventListener('click',()=>{state.theme=state.theme==='light'?'dark':'light';syncSettings();save();});
  $('#menu-button').addEventListener('click',()=>{const open=$('.sidebar').classList.toggle('open');$('#menu-button').setAttribute('aria-expanded',String(open));});
  document.addEventListener('click',e=>{if($('.sidebar').classList.contains('open')&&!e.target.closest('.sidebar')&&!e.target.closest('#menu-button'))closeMenu();});
  $('#prev-section').addEventListener('click',()=>{if(state.section>0){go('read',state.section-1);narration.sceneChanged(D.sections[state.section].start);}});
  $('#complete-section').addEventListener('click',()=>{if(!state.completed.includes(state.section))state.completed.push(state.section);if(state.section<D.sections.length-1){go('read',state.section+1);narration.sceneChanged(D.sections[state.section].start);}else{go('quiz');toast('Book complete. See what you remember.');}});
  $('#search-button').addEventListener('click',openSearch);$('#search-input').addEventListener('input',searchResults);
  $('#bookmarks-button').addEventListener('click',openBookmarks);
  $('#resume-reading').addEventListener('click',()=>go('read',state.section,state.lastParagraph && C.locateSection(state.lastParagraph,D.sections)===state.section ? state.lastParagraph : D.sections[state.section].start));
  $('#view-saved-words').addEventListener('click',()=>{$('#word-dialog').close();vocabTab='saved';go('vocab');});
  $('#save-word').addEventListener('click',()=>{if(!currentWord)return;const has=state.words.includes(currentWord.key);state.words=has?state.words.filter(k=>k!==currentWord.key):[...state.words,currentWord.key];syncWordButton();renderSidebar();if(state.view==='vocab')renderVocab();save();toast(has?'Word removed from your vocabulary':'Word saved to your vocabulary');});
  document.addEventListener('input',e=>{if(e.target.id==='glossary-search'){glossaryQuery=e.target.value;renderGlossaryResults();}});
  document.addEventListener('change',e=>{if(e.target.id==='world-person'){world.selectPerson(e.target.value);renderReview();}if(e.target.matches('input[name=practice-answer]'))practice.selectAnswer(Number(e.target.value));});
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.matches('input,textarea,[contenteditable]')&&!$('dialog[open]')){e.preventDefault();openSearch();}if(e.key==='Escape')closeMenu();});
  $$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}));
  window.addEventListener('hashchange',()=>{const id=applyHash();renderView();if(id)requestAnimationFrame(()=>focusParagraph(id));});
  window.addEventListener('pagehide',()=>{clearTimeout(saveTimer);save();practice.save();});
  narration.attachReader({getChapter:()=>D.sections[state.section].chapter,onPosition:(id,table,kind)=>{if(state.view!=='read')return;const section=C.locateSection(id,D.sections);if(state.section!==section)go('read',section,id,false,true,kind);else focusParagraph(id,true,kind);if(table)requestAnimationFrame(()=>document.querySelector(`[data-schedule="${id}"]`)?.scrollIntoView({block:'start'}));}});
  const initialId=applyHash();renderView();
  if(initialId)requestAnimationFrame(()=>focusParagraph(initialId));
  else if(!location.hash&&state.view==='read'&&state.lastParagraph&&C.locateSection(state.lastParagraph,D.sections)===state.section&&state.lastParagraph>D.sections[state.section].start)requestAnimationFrame(()=>focusParagraph(state.lastParagraph));
})();
