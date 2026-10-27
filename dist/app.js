(() => {
  'use strict';
  const D = window.GATSBY;
  const C = window.GatsbyCore;
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pad = n => String(n).padStart(3, '0');
  const KEY = 'gatsby-clearer-v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
  const state = C.cleanState(saved, D);
  let currentWord = null, observer = null, toastTimer = null, saveTimer = null, draft = null, vocabHidden = false;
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
    return ids.map(id => `<button class="evidence-link" data-evidence="${id}">View passage §${pad(id)} ↗</button>`).join('');
  }
  function intro(eyebrow, title, subtitle) {
    return `<div class="view-intro"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="view-subtitle">${subtitle}</p></div>`;
  }
  function bookmarkIcon() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4Z"/></svg>'; }
  function renderSidebar() {
    $('#scene-nav').innerHTML = D.sections.map((s, i) => `<button class="scene-button ${state.view === 'read' && state.section === i ? 'active' : ''}" data-section="${i}" ${state.view === 'read' && state.section === i ? 'aria-current="location"' : ''}><span class="scene-number">${String(i+1).padStart(2,'0')}</span><span class="scene-name">${escape(s.title)}</span><span class="scene-status" aria-label="${state.completed.includes(i) ? 'Read' : 'Not marked as read'}">${state.completed.includes(i) ? '✓' : '·'}</span></button>`).join('');
    const read = C.completedParagraphs(state.completed, D.sections);
    $('#reading-progress').value = read;
    $('#progress-label').textContent = `${Math.round(read/D.paragraphs.length*100)}%`;
    $('#progress-detail').textContent = read ? `${read} of ${D.paragraphs.length} paragraphs marked read · Saved in this browser` : 'Finish a scene, then select “Mark read & continue.”';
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
    $('#font-button').setAttribute('aria-label', `Change text size, currently ${fontName()}`);
    $('#font-label').textContent = `Text size: ${fontName()}`;
    $('#notes-label').textContent = state.notes ? 'Notes on' : 'Notes off';
    $('#theme-label').textContent = state.theme === 'dark' ? 'Light mode' : 'Dark mode';
    $('#theme-button').setAttribute('aria-label', `Switch to ${state.theme === 'dark' ? 'light' : 'dark'} mode`);
  }
  function originalMarkup(p) {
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
      b.setAttribute('aria-label',`${saved?'Remove bookmark for':'Bookmark'} paragraph ${id}`);
      $('.bookmark-label',b).textContent=saved?'Saved':'Save paragraph';
    });
  }
  function renderReader() {
    const s = D.sections[state.section];
    $('#section-eyebrow').textContent = `SCENE ${String(state.section+1).padStart(2,'0')} / ${String(D.sections.length).padStart(2,'0')} · §${pad(s.start)}—${pad(s.end)}`;
    $('#section-title').textContent = s.title;
    $('#section-description').textContent = s.description;
    $('#section-folio').textContent = String(state.section+1).padStart(2,'0');
    const names = {language:'Language',reading:'Reading',context:'Context'};
    $('#paragraphs').innerHTML = D.paragraphs.filter(p => p.id >= s.start && p.id <= s.end).map(p => `<article class="paragraph-pair" id="p${p.id}" data-pair="${p.id}" aria-label="Paragraph ${p.id}, original and plain English"><div class="passage passage-original"><div class="passage-heading"><span class="para-ref">§ ${pad(p.id)}</span><span class="mobile-column-label">ORIGINAL</span><button class="bookmark-button original-bookmark" data-bookmark="${p.id}" aria-pressed="${state.bookmarks.includes(p.id)}" aria-label="${state.bookmarks.includes(p.id) ? 'Remove bookmark for' : 'Bookmark'} paragraph ${p.id}">${bookmarkIcon()}<span class="bookmark-label">${state.bookmarks.includes(p.id)?'Saved':'Save paragraph'}</span></button></div><p class="text" lang="en">${originalMarkup(p)}</p>${p.notes.length ? `<div class="note-list original-notes">${p.notes.map(n => `<div class="reading-note"><span class="note-kind">${names[n.kind]}</span>${escape(n.text)}</div>`).join('')}</div>` : ''}</div><div class="passage passage-modern"><div class="passage-heading"><span class="para-ref">§ ${pad(p.id)}</span><button class="bookmark-button" data-bookmark="${p.id}" aria-pressed="${state.bookmarks.includes(p.id)}" aria-label="${state.bookmarks.includes(p.id) ? 'Remove bookmark for' : 'Bookmark'} paragraph ${p.id}">${bookmarkIcon()}<span class="bookmark-label">${state.bookmarks.includes(p.id)?'Saved':'Save paragraph'}</span></button></div><p class="text" lang="en">${escape(p.modern)}</p>${p.notes.length ? `<div class="note-list">${p.notes.map(n => `<div class="reading-note"><span class="note-kind">${names[n.kind]}</span>${escape(n.text)}</div>`).join('')}</div>` : ''}</div></article>`).join('');
    const done = state.completed.includes(state.section);
    $('#section-end-copy').textContent = done ? 'Scene complete. Revisit it any time.' : `${s.end-s.start+1} paragraphs in this scene. Finished reading? Save your progress below.`;
    $('#prev-section').disabled = state.section === 0;
    $('#complete-section').textContent = state.section === D.sections.length-1 ? 'Mark read & take the quiz →' : `${done ? 'Continue to next scene' : 'Mark read & continue'} →`;
    syncSettings();
    observer?.disconnect();
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        const entry = entries.filter(e => e.isIntersecting).sort((a,b) => a.boundingClientRect.top-b.boundingClientRect.top)[0];
        if (entry && state.view === 'read') { state.lastParagraph = Number(entry.target.dataset.pair); clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }
      }, {rootMargin:'-100px 0px -55% 0px',threshold:0});
      $$('.paragraph-pair').forEach(el => observer.observe(el));
    }
  }
  function renderReview() {
    $('#review-view').innerHTML = intro('THE CAST & THE CLUES · CHAPTER 01','Keep the story straight.','Meet the people, follow the clues, and check every observation against the original text.')+
      `<div class="intro-banner"><span>Meet the characters before reading. Save the plot clues for after Chapter I.</span><span class="tiny-pill">Chapter I only</span></div><div class="card-grid">${D.characters.map((c,i) => `<article class="study-card"><span class="character-number">0${i+1} / THE CHARACTERS</span><h2 lang="en">${escape(c.name)}</h2><div class="character-role">${escape(c.role)}</div><p>${escape(c.description)}</p>${evidence(c.evidence)}</article>`).join('')}</div><section class="study-section"><h2>Five clues to bring to class</h2><div class="clue-list">${D.clues.map((c,i)=>`<article class="clue-card"><span class="clue-number">0${i+1}</span><div><h3>${escape(c.title)}</h3><p>${escape(c.text)}</p>${evidence(c.evidence)}</div></article>`).join('')}</div></section><section class="study-section"><h2>Practice a short written answer</h2><p class="muted" style="margin-bottom:16px">Think first, then expand a question for a sample answer. Your wording can differ; support it with evidence.</p>${D.shortAnswers.map(s=>`<details class="short-answer"><summary lang="en">${escape(s.question)}</summary><p class="sample" lang="en">${escape(s.sample)}</p><p>${escape(s.explanation)}</p>${evidence(s.evidence)}</details>`).join('')}</section>`;
  }
  function renderQuiz() {
    const qstate = state.quiz;
    const result = C.score(D.quiz, qstate.answers, qstate.queue);
    const head = intro('A LITTLE PRACTICE · CHAPTER 01','Read it. Recall it.','18 questions, clear explanations, and links to the evidence. Answer from memory, then check the text.');
    if (qstate.index >= qstate.queue.length) {
      const review = result.wrong.map(id=>D.quiz.find(q=>q.id===id));
      $('#quiz-view').innerHTML = head + `<div class="quiz-shell"><section class="quiz-result"><p class="eyebrow">YOUR READING CHECK</p><div class="score-number">${result.correct}<small> / ${result.total}</small></div><h2>${result.correct===result.total ? 'You found every answer.' : 'Every answer is a chance to understand more.'}</h2><p>${result.wrong.length ? `Revisit ${result.wrong.length} missed question${result.wrong.length===1?'':'s'} with the original text.` : 'Try explaining this chapter in your own words next.'}</p><div class="result-actions">${result.wrong.length ? '<button class="primary-button" data-quiz-action="retry">Retry missed questions →</button>' : '<button class="primary-button" data-go="review">Try the written answers →</button>'}<button class="secondary-button" data-quiz-action="restart">Restart all ${D.quiz.length} questions</button></div>${review.length ? `<div class="result-recap"><p class="eyebrow">BACK TO THE TEXT</p>${review.map(q=>`<div class="result-item"><p lang="en">${escape(q.question)}</p><p class="muted">Correct answer: ${escape(q.options[q.answer])}</p><p class="muted">${escape(q.explanation)}</p>${evidence(q.evidence)}</div>`).join('')}</div>` : ''}</section></div>`;
      return;
    }
    const id = qstate.queue[qstate.index], q = D.quiz.find(q=>q.id===id), checked = Object.hasOwn(qstate.answers,id), selected = checked ? qstate.answers[id] : draft;
    const right = checked && selected===q.answer;
    $('#quiz-view').innerHTML = head+`<div class="quiz-shell"><div class="quiz-meta"><span>QUESTION ${String(qstate.index+1).padStart(2,'0')} / ${String(qstate.queue.length).padStart(2,'0')}</span><span>${result.correct} correct so far</span></div><div class="quiz-progress" aria-label="Question ${qstate.index+1} of ${qstate.queue.length}">${qstate.queue.map((qid,i)=>`<span class="${Object.hasOwn(qstate.answers,qid) ? (qstate.answers[qid]===D.quiz.find(x=>x.id===qid).answer ? 'correct' : 'incorrect') : i===qstate.index ? 'current' : ''}"></span>`).join('')}</div><section class="question-card"><p class="question-category">${escape(q.category)}</p><h2 id="quiz-question" lang="en">${escape(q.question)}</h2><p class="question-hint">${escape(q.hint)}</p><fieldset class="quiz-options" aria-labelledby="quiz-question" ${checked?'disabled':''}>${q.options.map((option,i)=>`<label class="quiz-option ${checked&&i===q.answer?'correct-answer':''} ${checked&&i===selected&&!right?'wrong-answer':''}"><input type="radio" name="quiz-answer" value="${i}" ${selected===i?'checked':''}><span class="option-letter">${'ABCD'[i]}</span><span lang="en">${escape(option)}</span></label>`).join('')}</fieldset>${checked?`<div class="quiz-feedback ${right?'':'is-wrong'}" role="status"><strong>${right?'✓ Correct.':'Take another look. The correct answer is '+ 'ABCD'[q.answer]+'.'}</strong><p>${escape(q.explanation)}</p>${evidence(q.evidence)}</div>`:''}<div class="quiz-controls"><p>${checked?'Use “View passage” to check the evidence. Your quiz is saved.':'Choose an answer, then check it for an English explanation.'}</p><button class="primary-button" data-quiz-action="${checked?'next':'check'}" ${!checked&&selected===null?'disabled':''}>${checked?(qstate.index===qstate.queue.length-1?'See your results →':'Next question →'):'Check answer →'}</button></div></section><button class="text-button" data-quiz-action="restart" style="margin-top:20px">Restart from question 1</button></div>`;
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
    const head = intro('YOUR POCKET GLOSSARY','Words worth keeping.','Explore 284 definitions, save useful words, and practice recalling their meanings in context.');
    const tabs = `<div class="vocab-tabs" role="group" aria-label="Vocabulary collection"><button class="secondary-button" data-vocab-tab="saved" aria-pressed="${vocabTab==='saved'}">My saved words (${state.words.length})</button><button class="secondary-button" data-vocab-tab="all" aria-pressed="${vocabTab==='all'}">Explore all ${glossary.length} words</button></div>`;
    if (vocabTab === 'all') {
      $('#vocab-view').innerHTML = head + tabs + `<label class="glossary-search"><span>Find a word or definition</span><input id="glossary-search" type="search" placeholder="Try “vulnerable” or “hope”…" value="${escape(glossaryQuery)}"></label><p class="muted glossary-count" id="glossary-count" role="status"></p><div class="glossary-grid" id="glossary-results"></div>`;
      renderGlossaryResults();
      return;
    }
    if (!state.words.length) {
      $('#vocab-view').innerHTML = head+tabs+'<div class="empty-state"><span class="empty-symbol">Aa</span><h2>Your next new word is waiting.</h2><p>Tap a highlighted word while reading, or explore all 284 definitions. Save a word to practice it here.</p><div class="empty-actions"><button class="primary-button" data-vocab-tab="all">Explore the word list →</button><button class="secondary-button" data-go="read">Back to reading →</button></div></div>'; return;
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
    $('#glossary-results').innerHTML = words.length ? words.map(({p,w})=>`<button class="glossary-word" data-word="${escape(w.term)}" data-paragraph="${p.id}"><strong>${escape(w.term)} <span aria-hidden="true">${state.words.includes(`${p.id}|${w.term}`)?'✓':'＋'}</span></strong><span>${escape(w.meaning)}</span><small>§${pad(p.id)} · View context & save →</small></button>`).join('') : '<p class="muted">No matching words. Try a shorter word or a different definition.</p>';
  }
  function renderView() {
    observer?.disconnect();
    $$('.view').forEach(el=>el.hidden=el.id!==`${state.view}-view`);
    $$('.main-tabs [data-view]').forEach(b=>{const active=b.dataset.view===state.view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
    if(state.view==='read')renderReader();else if(state.view==='review')renderReview();else if(state.view==='quiz')renderQuiz();else renderVocab();
    renderSidebar();syncSettings();
    document.title = `${{read:'Read',review:'Characters & clues',quiz:'Practice quiz',vocab:'Vocabulary'}[state.view]} · Gatsby, clearer.`;
  }
  function closeMenu() { $('.sidebar').classList.remove('open');$('#menu-button').setAttribute('aria-expanded','false'); }
  function go(view, section = state.section, paragraph = null, overview = false) {
    state.view=view;state.section=section;
    if(paragraph)state.lastParagraph=paragraph;
    clearTimeout(saveTimer);save();
    history.replaceState(null,'',view==='read'?`#read/${section+1}${paragraph?'/'+paragraph:''}`:`#${view}`);
    closeMenu();renderView();
    requestAnimationFrame(()=>{
      if(overview)window.scrollTo({top:0,behavior:'instant'});
      else if(paragraph&&view==='read')focusParagraph(paragraph);
      else if(view==='read')$('.section-heading').scrollIntoView({block:'start'});
      else window.scrollTo({top:0,behavior:'instant'});
      if(!paragraph)$('#main').focus({preventScroll:true});
    });
  }
  function focusParagraph(id) {
    $$('.paragraph-pair.is-focused').forEach(el=>el.classList.remove('is-focused'));
    const el=$(`#p${id}`);if(el){el.classList.add('is-focused');el.scrollIntoView({block:'start'});el.setAttribute('tabindex','-1');el.focus({preventScroll:true});}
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
    $('#search-results').innerHTML=!query?'<p class="search-status">Try “Gatsby,” “green light,” or “irony.” Search covers the entire chapter, notes, and definitions.</p>':!matches.length?'<p class="search-status">No matches in this chapter. Try another word or a shorter phrase.</p>':`<p class="search-status">${matches.length} matching paragraph${matches.length===1?'':'s'}${matches.length>30?' · Showing the first 30. Refine your search for more specific results.':''}</p>${matches.slice(0,30).map(p=>{
      const fields=[p.original,p.modern,...p.notes.map(n=>n.text),...p.vocab.map(v=>`${v.term} — ${v.meaning}`)];
      const field=fields.find(x=>C.normalize(x).includes(C.normalize(query)))||p.original;
      const at=C.normalize(field).indexOf(C.normalize(query));const start=Math.max(0,at-50);const snippet=(start?'…':'')+field.slice(start,start+190)+(field.length>start+190?'…':'');
      return `<button class="search-result" data-evidence="${p.id}"><span>§${pad(p.id)} · ${escape(D.sections[C.locateSection(p.id,D.sections)].title)}</span><p>${escape(snippet)}</p></button>`;
    }).join('')}`;
  }
  function openSearch() {$('#search-dialog').showModal();searchResults();$('#search-input').focus();}
  function renderBookmarks(){
    $('#bookmark-list').innerHTML=state.bookmarks.length?state.bookmarks.slice().sort((a,b)=>a-b).map(id=>{const p=D.paragraphs.find(p=>p.id===id);return `<div class="bookmark-row"><button class="bookmark-item" data-evidence="${id}"><span>§${pad(id)} · ${escape(D.sections[C.locateSection(id,D.sections)].title)}</span><p>${escape(p.original.slice(0,140))}${p.original.length>140?'…':''}</p></button><button class="icon-button" data-remove-bookmark="${id}" aria-label="Remove bookmark for paragraph ${id}">×</button></div>`;}).join(''):'<p class="muted">No saved passages yet. Select “Save paragraph” beside any paragraph to find it here later.</p>';
  }
  function openBookmarks(){ renderBookmarks(); $('#bookmarks-dialog').showModal(); }
  function applyHash(){
    const hash=location.hash.slice(1);const match=hash.match(/^read(?:\/(\d+))?(?:\/(\d+))?$/);
    if(match){const section=Number(match[1]||1)-1;if(section>=0&&section<D.sections.length)state.section=section;state.view='read';const id=Number(match[2]);if(D.paragraphs.some(p=>p.id===id)){state.section=C.locateSection(id,D.sections);return id;}}
    else if(['review','quiz','vocab'].includes(hash))state.view=hash;
    return null;
  }
  document.addEventListener('click',event=>{
    const el=event.target.closest('button,a');if(!el)return;
    if(el.matches('[data-vocab-tab]')){vocabTab=el.dataset.vocabTab;renderVocab();return;}
    if(el.matches('[data-glossary]')){vocabTab='all';go('vocab');return;}
    if(el.matches('[data-open-bookmarks]')){openBookmarks();return;}
    if(el.matches('[data-view]')){go(el.dataset.view,state.section,null,el.dataset.view==='read');return;}
    if(el.matches('[data-go]')){go(el.dataset.go);return;}
    if(el.matches('[data-section]')){go('read',Number(el.dataset.section));return;}
    if(el.matches('[data-evidence]')){const id=Number(el.dataset.evidence);$$('dialog[open]').forEach(d=>d.close());go('read',C.locateSection(id,D.sections),id);return;}
    if(el.matches('[data-mode]')){state.mode=el.dataset.mode;syncSettings();save();return;}
    if(el.matches('[data-word]')){openWord(Number(el.dataset.paragraph),el.dataset.word);return;}
    if(el.matches('[data-bookmark]')){const id=Number(el.dataset.bookmark),has=state.bookmarks.includes(id);state.bookmarks=has?state.bookmarks.filter(x=>x!==id):[...state.bookmarks,id];syncBookmarks();renderSidebar();save();toast(has?'Bookmark removed':'Paragraph saved. Find it in My bookmarks.');return;}
    if(el.matches('[data-remove-bookmark]')){state.bookmarks=state.bookmarks.filter(id=>id!==Number(el.dataset.removeBookmark));renderBookmarks();renderSidebar();syncBookmarks();save();return;}
    if(el.matches('[data-remove-word]')){state.words=state.words.filter(key=>key!==el.dataset.removeWord);renderVocab();renderSidebar();save();toast('Word removed from your vocabulary');return;}
    if(el.matches('[data-reveal-word]')){revealed.add(el.dataset.revealWord);renderVocab();return;}
    if(el.matches('.close-dialog')){el.closest('dialog').close();return;}
    if(el.matches('[data-quiz-action]')){
      const action=el.dataset.quizAction,q=state.quiz;
      if(action==='check'&&draft!==null){q.answers[q.queue[q.index]]=draft;draft=null;}
      else if(action==='next'){q.index++;draft=null;}
      else if(action==='restart'){state.quiz={queue:D.quiz.map(q=>q.id),answers:{},index:0};draft=null;}
      else if(action==='retry'){state.quiz={queue:C.score(D.quiz,q.answers,q.queue).wrong,answers:{},index:0};draft=null;}
      save();renderQuiz();if(action!=='check'){$('#quiz-view').scrollIntoView({block:'start'});$('#main').focus({preventScroll:true});}return;
    }
    if(el.id==='hide-meanings'){vocabHidden=!vocabHidden;revealed.clear();renderVocab();return;}
    if(el.id==='source-button'||el.id==='about-footer'){event.preventDefault();$('#about-dialog').showModal();return;}
    if(el.closest('.brand')){event.preventDefault();go('read',0,null,true);}
  });
  $('#notes-toggle').addEventListener('click',()=>{state.notes=!state.notes;syncSettings();save();});
  $('#font-button').addEventListener('click',()=>{state.font=state.font===22?18:state.font+2;syncSettings();save();toast(`Text size: ${fontName()}`);});
  $('#theme-button').addEventListener('click',()=>{state.theme=state.theme==='light'?'dark':'light';syncSettings();save();});
  $('#menu-button').addEventListener('click',()=>{const open=$('.sidebar').classList.toggle('open');$('#menu-button').setAttribute('aria-expanded',String(open));});
  document.addEventListener('click',e=>{if($('.sidebar').classList.contains('open')&&!e.target.closest('.sidebar')&&!e.target.closest('#menu-button'))closeMenu();});
  $('#prev-section').addEventListener('click',()=>{if(state.section>0)go('read',state.section-1);});
  $('#complete-section').addEventListener('click',()=>{if(!state.completed.includes(state.section))state.completed.push(state.section);if(state.section<D.sections.length-1)go('read',state.section+1);else{go('quiz');toast('Chapter complete. See what you remember.');}});
  $('#search-button').addEventListener('click',openSearch);$('#search-input').addEventListener('input',searchResults);
  $('#bookmarks-button').addEventListener('click',openBookmarks);
  $('#resume-reading').addEventListener('click',()=>go('read',state.section,state.lastParagraph && C.locateSection(state.lastParagraph,D.sections)===state.section ? state.lastParagraph : D.sections[state.section].start));
  $('#view-saved-words').addEventListener('click',()=>{$('#word-dialog').close();vocabTab='saved';go('vocab');});
  $('#save-word').addEventListener('click',()=>{if(!currentWord)return;const has=state.words.includes(currentWord.key);state.words=has?state.words.filter(k=>k!==currentWord.key):[...state.words,currentWord.key];syncWordButton();renderSidebar();if(state.view==='vocab')renderVocab();save();toast(has?'Word removed from your vocabulary':'Word saved to your vocabulary');});
  document.addEventListener('input',e=>{if(e.target.id==='glossary-search'){glossaryQuery=e.target.value;renderGlossaryResults();}});
  document.addEventListener('change',e=>{if(e.target.matches('input[name=quiz-answer]')){draft=Number(e.target.value);const button=$('[data-quiz-action=check]');if(button)button.disabled=false;}});
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.matches('input,textarea,[contenteditable]')&&!$('dialog[open]')){e.preventDefault();openSearch();}if(e.key==='Escape')closeMenu();});
  $$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}));
  window.addEventListener('hashchange',()=>{const id=applyHash();renderView();if(id)requestAnimationFrame(()=>focusParagraph(id));});
  window.addEventListener('pagehide',()=>{clearTimeout(saveTimer);save();});
  const initialId=applyHash();renderView();
  if(initialId)requestAnimationFrame(()=>focusParagraph(initialId));
  else if(!location.hash&&state.view==='read'&&state.lastParagraph&&C.locateSection(state.lastParagraph,D.sections)===state.section&&state.lastParagraph>D.sections[state.section].start)requestAnimationFrame(()=>focusParagraph(state.lastParagraph));
})();
