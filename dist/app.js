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
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { if (!storageWarning) { storageWarning = true; toast('浏览器暂时无法保存进度；仍然可以继续阅读。'); } }
  }
  function toast(message) {
    const el = $('#toast'); el.textContent = message; el.classList.add('visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 2600);
  }
  function evidence(ids) {
    return ids.map(id => `<button class="evidence-link" data-evidence="${id}">回到原文 §${pad(id)} ↗</button>`).join('');
  }
  function intro(eyebrow, title, subtitle) {
    return `<div class="view-intro"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="view-subtitle">${subtitle}</p></div>`;
  }
  function bookmarkIcon() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4Z"/></svg>'; }
  function renderSidebar() {
    $('#scene-nav').innerHTML = D.sections.map((s, i) => `<button class="scene-button ${state.view === 'read' && state.section === i ? 'active' : ''}" data-section="${i}" ${state.view === 'read' && state.section === i ? 'aria-current="location"' : ''}><span class="scene-number">${String(i+1).padStart(2,'0')}</span><span class="scene-name">${escape(s.title)}</span><span class="scene-status" aria-label="${state.completed.includes(i) ? '已读完' : '未标记读完'}">${state.completed.includes(i) ? '✓' : '·'}</span></button>`).join('');
    const read = C.completedParagraphs(state.completed, D.sections);
    $('#reading-progress').value = read;
    $('#progress-label').textContent = `${Math.round(read/D.paragraphs.length*100)}%`;
    $('#progress-detail').textContent = read ? `已标记 ${read} / ${D.paragraphs.length} 段 · 进度自动保存` : '每读完一节，点一下「标记读完」。';
    $('#bookmark-count').textContent = state.bookmarks.length;
    $('#vocab-count').textContent = state.words.length;
  }
  function syncSettings() {
    document.body.classList.toggle('dark', state.theme === 'dark');
    document.documentElement.style.setProperty('--reader-size', `${state.font}px`);
    const reader = $('.reader');
    reader.classList.toggle('notes-hidden', !state.notes);
    for (const mode of ['original','modern']) reader.classList.toggle(`mode-${mode}`, state.mode === mode);
    $$('[data-mode]').forEach(b => {b.classList.toggle('active', b.dataset.mode === state.mode); b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode));});
    $('#notes-toggle').setAttribute('aria-pressed', String(state.notes));
    $('#font-button').setAttribute('aria-label', `调整字号，目前${state.font === 18 ? '标准' : state.font === 20 ? '大' : '特大'}`);
    $('#theme-button').setAttribute('aria-label', `切换${state.theme === 'dark' ? '浅色' : '深色'}模式`);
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
        button.setAttribute('aria-label', `查看词义：${match[0]}`); frag.append(button); last = match.index + match[0].length;
      }
      if (last) { frag.append(document.createTextNode(text.slice(last))); node.replaceWith(frag); }
    }
    return template.innerHTML;
  }
  function renderReader() {
    const s = D.sections[state.section];
    $('#section-eyebrow').textContent = `SCENE ${String(state.section+1).padStart(2,'0')} / ${String(D.sections.length).padStart(2,'0')} · §${pad(s.start)}—${pad(s.end)}`;
    $('#section-title').textContent = s.title;
    $('#section-description').textContent = s.description;
    $('#section-folio').textContent = String(state.section+1).padStart(2,'0');
    const names = {language:'词句',reading:'读法',context:'背景'};
    $('#paragraphs').innerHTML = D.paragraphs.filter(p => p.id >= s.start && p.id <= s.end).map(p => `<article class="paragraph-pair" id="p${p.id}" data-pair="${p.id}" aria-label="第 ${p.id} 段对照"><div class="passage passage-original"><div class="passage-heading"><span class="para-ref">§ ${pad(p.id)}</span><span class="mobile-column-label">ORIGINAL</span><button class="bookmark-button original-bookmark" data-bookmark="${p.id}" aria-pressed="${state.bookmarks.includes(p.id)}" aria-label="${state.bookmarks.includes(p.id) ? '移除' : '添加'}第 ${p.id} 段书签">${bookmarkIcon()}</button></div><p class="text" lang="en">${originalMarkup(p)}</p>${p.notes.length ? `<div class="note-list original-notes">${p.notes.map(n => `<div class="reading-note"><span class="note-kind">${names[n.kind]}</span>${escape(n.text)}</div>`).join('')}</div>` : ''}</div><div class="passage passage-modern"><div class="passage-heading"><span class="para-ref">§ ${pad(p.id)}</span><button class="bookmark-button" data-bookmark="${p.id}" aria-pressed="${state.bookmarks.includes(p.id)}" aria-label="${state.bookmarks.includes(p.id) ? '移除' : '添加'}第 ${p.id} 段书签">${bookmarkIcon()}</button></div><p class="text" lang="en">${escape(p.modern)}</p>${p.notes.length ? `<div class="note-list">${p.notes.map(n => `<div class="reading-note"><span class="note-kind">${names[n.kind]}</span>${escape(n.text)}</div>`).join('')}</div>` : ''}</div></article>`).join('');
    const done = state.completed.includes(state.section);
    $('#section-end-copy').textContent = done ? '这一节已读完。回头再读，也会有新发现。' : `这一节共 ${s.end-s.start+1} 段。读到这里，给自己一个小小的 ✓`;
    $('#prev-section').disabled = state.section === 0;
    $('#complete-section').textContent = state.section === D.sections.length-1 ? '标记读完，去自测 →' : `${done ? '继续下一节' : '标记读完，继续'} →`;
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
    $('#review-view').innerHTML = intro('THE CAST & THE CLUES · CHAPTER 01','Keep the story straight.','先理清谁是谁，再留意话里没说完的意思。所有线索都能回到第一章核对。')+
      `<div class="intro-banner"><span>读前可以看人物关系；具体情节和线索建议读完第一章再看。</span><span class="tiny-pill">不涉及后续章节</span></div><div class="card-grid">${D.characters.map((c,i) => `<article class="study-card"><span class="character-number">0${i+1} / THE CHARACTERS</span><h2 lang="en">${escape(c.name)}</h2><div class="character-role">${escape(c.role)}</div><p>${escape(c.description)}</p>${evidence(c.evidence)}</article>`).join('')}</div><section class="study-section"><h2>五条值得带进课堂的线索</h2><div class="clue-list">${D.clues.map((c,i)=>`<article class="clue-card"><span class="clue-number">0${i+1}</span><div><h3>${escape(c.title)}</h3><p>${escape(c.text)}</p>${evidence(c.evidence)}</div></article>`).join('')}</div></section><section class="study-section"><h2>如果 quiz 要写几句话</h2><p class="muted" style="margin-bottom:16px">先自己想一想，再展开参考回答。答案可以有不同措辞，记得给出文本依据。</p>${D.shortAnswers.map(s=>`<details class="short-answer"><summary lang="en">${escape(s.question)}</summary><p class="sample" lang="en">${escape(s.sample)}</p><p>${escape(s.explanation)}</p>${evidence(s.evidence)}</details>`).join('')}</section>`;
  }
  function renderQuiz() {
    const qstate = state.quiz;
    const result = C.score(D.quiz, qstate.answers, qstate.queue);
    const head = intro('A LITTLE PRACTICE · CHAPTER 01','Read it. Recall it.','先凭记忆作答，再读解析、回原文找证据。自编练习，帮助你准备课堂 reading quiz。');
    if (qstate.index >= qstate.queue.length) {
      const review = result.wrong.map(id=>D.quiz.find(q=>q.id===id));
      $('#quiz-view').innerHTML = head + `<div class="quiz-shell"><section class="quiz-result"><p class="eyebrow">YOUR READING CHECK</p><div class="score-number">${result.correct}<small> / ${result.total}</small></div><h2>${result.correct===result.total ? '这一轮，你都找对了。' : '读懂一点，再往前一点。'}</h2><p>${result.wrong.length ? `还有 ${result.wrong.length} 道题值得回到原文看一眼。` : '接下来试着用自己的英语，讲一讲这一章。'}</p><div class="result-actions">${result.wrong.length ? '<button class="primary-button" data-quiz-action="retry">只练错题 →</button>' : '<button class="primary-button" data-go="review">看看简答练习 →</button>'}<button class="secondary-button" data-quiz-action="restart">重新做全部 ${D.quiz.length} 题</button></div>${review.length ? `<div class="result-recap"><p class="eyebrow">BACK TO THE TEXT</p>${review.map(q=>`<div class="result-item"><p lang="en">${escape(q.question)}</p><p class="muted">正确答案：${escape(q.options[q.answer])}</p><p class="muted">${escape(q.explanation)}</p>${evidence(q.evidence)}</div>`).join('')}</div>` : ''}</section></div>`;
      return;
    }
    const id = qstate.queue[qstate.index], q = D.quiz.find(q=>q.id===id), checked = Object.hasOwn(qstate.answers,id), selected = checked ? qstate.answers[id] : draft;
    const right = checked && selected===q.answer;
    $('#quiz-view').innerHTML = head+`<div class="quiz-shell"><div class="quiz-meta"><span>QUESTION ${String(qstate.index+1).padStart(2,'0')} / ${String(qstate.queue.length).padStart(2,'0')}</span><span>已答对 ${result.correct} 题</span></div><div class="quiz-progress" aria-label="第 ${qstate.index+1} 题，共 ${qstate.queue.length} 题">${qstate.queue.map((qid,i)=>`<span class="${Object.hasOwn(qstate.answers,qid) ? (qstate.answers[qid]===D.quiz.find(x=>x.id===qid).answer ? 'correct' : 'incorrect') : i===qstate.index ? 'current' : ''}"></span>`).join('')}</div><section class="question-card"><p class="question-category">${escape(q.category)}</p><h2 id="quiz-question" lang="en">${escape(q.question)}</h2><p class="question-hint">${escape(q.hint)}</p><fieldset class="quiz-options" aria-labelledby="quiz-question" ${checked?'disabled':''}>${q.options.map((option,i)=>`<label class="quiz-option ${checked&&i===q.answer?'correct-answer':''} ${checked&&i===selected&&!right?'wrong-answer':''}"><input type="radio" name="quiz-answer" value="${i}" ${selected===i?'checked':''}><span class="option-letter">${'ABCD'[i]}</span><span lang="en">${escape(option)}</span></label>`).join('')}</fieldset>${checked?`<div class="quiz-feedback ${right?'':'is-wrong'}" role="status"><strong>${right?'✓ 答对了。':'再看一眼：正确答案是 '+ 'ABCD'[q.answer]+'。'}</strong><p>${escape(q.explanation)}</p>${evidence(q.evidence)}</div>`:''}<div class="quiz-controls"><p>${checked?'点「回到原文」核对后，随时可从自测页继续。':'先选一个答案。提交后会显示中文解析。'}</p><button class="primary-button" data-quiz-action="${checked?'next':'check'}" ${!checked&&selected===null?'disabled':''}>${checked?(qstate.index===qstate.queue.length-1?'查看本轮结果 →':'下一题 →'):'检查答案 →'}</button></div></section><button class="text-button" data-quiz-action="restart" style="margin-top:20px">从第 1 题重新开始</button></div>`;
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
    const head = intro('YOUR POCKET GLOSSARY','Words worth keeping.','把读到的难词留下来。每个词都带着它在第一章中的意思和原句。');
    if (!state.words.length) {
      $('#vocab-view').innerHTML = head+'<div class="empty-state"><span class="empty-symbol">Aa</span><h2>从第一个划线词开始。</h2><p>回到对照阅读，点击原文中的划线词，再点「收进生词本」。</p><button class="primary-button" data-go="read">回去读一读 →</button></div>'; return;
    }
    $('#vocab-view').innerHTML = head+`<div class="vocab-toolbar"><p class="muted">${state.words.length} 个词语 · 保存在这台设备</p><button class="secondary-button" id="hide-meanings">${vocabHidden?'显示全部词义':'遮住词义，考考自己'}</button></div><div class="vocab-grid">${state.words.map(key=>{
      const {paragraph:p,word:w} = wordFromKey(key); const hidden = vocabHidden && !revealed.has(key);
      return `<article class="vocab-card"><button class="icon-button remove-word" data-remove-word="${escape(key)}" aria-label="移除 ${escape(w.term)}">×</button><h2 lang="en">${escape(w.term)}</h2><p class="${hidden?'meaning-hidden':''}">${escape(w.meaning)}</p>${hidden?`<button class="reveal-word" data-reveal-word="${escape(key)}">想好了吗？显示词义</button>`:''}<p class="word-source" lang="en">${escape(sentenceFor(p,w.term))}</p>${evidence([p.id])}</article>`;
    }).join('')}</div>`;
  }
  function renderView() {
    observer?.disconnect();
    $$('.view').forEach(el=>el.hidden=el.id!==`${state.view}-view`);
    $$('.main-tabs [data-view]').forEach(b=>{const active=b.dataset.view===state.view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
    if(state.view==='read')renderReader();else if(state.view==='review')renderReview();else if(state.view==='quiz')renderQuiz();else renderVocab();
    renderSidebar();syncSettings();
    document.title = `${{read:'对照阅读',review:'人物与线索',quiz:'自测练习',vocab:'生词本'}[state.view]} · Gatsby, clearer.`;
  }
  function closeMenu() { $('.sidebar').classList.remove('open');$('#menu-button').setAttribute('aria-expanded','false'); }
  function go(view, section = state.section, paragraph = null) {
    state.view=view;state.section=section;
    if(paragraph)state.lastParagraph=paragraph;
    clearTimeout(saveTimer);save();
    history.replaceState(null,'',view==='read'?`#read/${section+1}${paragraph?'/'+paragraph:''}`:`#${view}`);
    closeMenu();renderView();
    requestAnimationFrame(()=>{
      if(paragraph&&view==='read')focusParagraph(paragraph);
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
  function syncWordButton(){const has=state.words.includes(currentWord.key);$('#save-word').textContent=has?'✓ 已收进生词本 · 点击移除':'＋ 收进生词本';$('#save-word').setAttribute('aria-pressed',String(has));}
  function searchResults(){
    const query=$('#search-input').value.trim();const matches=C.search(D.paragraphs,query);
    $('#search-results').innerHTML=!query?'<p class="search-status">试试 “Gatsby”、 “green light” 或 “讽刺”。搜索范围是完整第一章。</p>':!matches.length?'<p class="search-status">这一章里没有找到。试着换一个词，或缩短搜索内容。</p>':`<p class="search-status">找到 ${matches.length} 段${matches.length>30?' · 显示前 30 段，请细化搜索':''}</p>${matches.slice(0,30).map(p=>{
      const fields=[p.original,p.modern,...p.notes.map(n=>n.text),...p.vocab.map(v=>`${v.term} — ${v.meaning}`)];
      const field=fields.find(x=>C.normalize(x).includes(C.normalize(query)))||p.original;
      const at=C.normalize(field).indexOf(C.normalize(query));const start=Math.max(0,at-50);const snippet=(start?'…':'')+field.slice(start,start+190)+(field.length>start+190?'…':'');
      return `<button class="search-result" data-evidence="${p.id}"><span>§${pad(p.id)} · ${escape(D.sections[C.locateSection(p.id,D.sections)].title)}</span><p>${escape(snippet)}</p></button>`;
    }).join('')}`;
  }
  function openSearch() {$('#search-dialog').showModal();searchResults();$('#search-input').focus();}
  function renderBookmarks(){
    $('#bookmark-list').innerHTML=state.bookmarks.length?state.bookmarks.slice().sort((a,b)=>a-b).map(id=>{const p=D.paragraphs.find(p=>p.id===id);return `<div class="bookmark-row"><button class="bookmark-item" data-evidence="${id}"><span>§${pad(id)} · ${escape(D.sections[C.locateSection(id,D.sections)].title)}</span><p>${escape(p.original.slice(0,140))}${p.original.length>140?'…':''}</p></button><button class="icon-button" data-remove-bookmark="${id}" aria-label="移除第 ${id} 段书签">×</button></div>`;}).join(''):'<p class="muted">还没有书签。点击对照段落右上角的书签图标，就能把它留在这里。</p>';
  }
  function applyHash(){
    const hash=location.hash.slice(1);const match=hash.match(/^read(?:\/(\d+))?(?:\/(\d+))?$/);
    if(match){const section=Number(match[1]||1)-1;if(section>=0&&section<D.sections.length)state.section=section;state.view='read';const id=Number(match[2]);if(D.paragraphs.some(p=>p.id===id)){state.section=C.locateSection(id,D.sections);return id;}}
    else if(['review','quiz','vocab'].includes(hash))state.view=hash;
    return null;
  }
  document.addEventListener('click',event=>{
    const el=event.target.closest('button,a');if(!el)return;
    if(el.matches('[data-view]')){go(el.dataset.view);return;}
    if(el.matches('[data-go]')){go(el.dataset.go);return;}
    if(el.matches('[data-section]')){go('read',Number(el.dataset.section));return;}
    if(el.matches('[data-evidence]')){const id=Number(el.dataset.evidence);$$('dialog[open]').forEach(d=>d.close());go('read',C.locateSection(id,D.sections),id);return;}
    if(el.matches('[data-mode]')){state.mode=el.dataset.mode;syncSettings();save();return;}
    if(el.matches('[data-word]')){openWord(Number(el.dataset.paragraph),el.dataset.word);return;}
    if(el.matches('[data-bookmark]')){const id=Number(el.dataset.bookmark),has=state.bookmarks.includes(id);state.bookmarks=has?state.bookmarks.filter(x=>x!==id):[...state.bookmarks,id];$$(`[data-bookmark="${id}"]`).forEach(b=>{b.setAttribute('aria-pressed',String(!has));b.setAttribute('aria-label',`${has?'添加':'移除'}第 ${id} 段书签`);});renderSidebar();save();toast(has?'书签已移除':'已保存书签，下次从这里读');return;}
    if(el.matches('[data-remove-bookmark]')){state.bookmarks=state.bookmarks.filter(id=>id!==Number(el.dataset.removeBookmark));renderBookmarks();renderSidebar();$$('[data-bookmark]').forEach(b=>b.setAttribute('aria-pressed',String(state.bookmarks.includes(Number(b.dataset.bookmark)))));save();return;}
    if(el.matches('[data-remove-word]')){state.words=state.words.filter(key=>key!==el.dataset.removeWord);renderVocab();renderSidebar();save();toast('已移出生词本');return;}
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
    if(el.closest('.brand')){event.preventDefault();go('read',0);window.scrollTo({top:0});}
  });
  $('#notes-toggle').addEventListener('click',()=>{state.notes=!state.notes;syncSettings();save();});
  $('#font-button').addEventListener('click',()=>{state.font=state.font===22?18:state.font+2;syncSettings();save();toast(`字号：${state.font===18?'标准':state.font===20?'大':'特大'}`);});
  $('#theme-button').addEventListener('click',()=>{state.theme=state.theme==='light'?'dark':'light';syncSettings();save();});
  $('#menu-button').addEventListener('click',()=>{const open=$('.sidebar').classList.toggle('open');$('#menu-button').setAttribute('aria-expanded',String(open));});
  document.addEventListener('click',e=>{if($('.sidebar').classList.contains('open')&&!e.target.closest('.sidebar')&&!e.target.closest('#menu-button'))closeMenu();});
  $('#prev-section').addEventListener('click',()=>{if(state.section>0)go('read',state.section-1);});
  $('#complete-section').addEventListener('click',()=>{if(!state.completed.includes(state.section))state.completed.push(state.section);if(state.section<D.sections.length-1)go('read',state.section+1);else{go('quiz');toast('第一章读完了，来检验一下记住了多少。');}});
  $('#search-button').addEventListener('click',openSearch);$('#search-input').addEventListener('input',searchResults);
  $('#bookmarks-button').addEventListener('click',()=>{renderBookmarks();$('#bookmarks-dialog').showModal();});
  $('#save-word').addEventListener('click',()=>{if(!currentWord)return;const has=state.words.includes(currentWord.key);state.words=has?state.words.filter(k=>k!==currentWord.key):[...state.words,currentWord.key];syncWordButton();renderSidebar();save();toast(has?'已移出生词本':'已收进生词本');});
  document.addEventListener('change',e=>{if(e.target.matches('input[name=quiz-answer]')){draft=Number(e.target.value);const button=$('[data-quiz-action=check]');if(button)button.disabled=false;}});
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.matches('input,textarea,[contenteditable]')&&!$('dialog[open]')){e.preventDefault();openSearch();}if(e.key==='Escape')closeMenu();});
  $$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}));
  window.addEventListener('hashchange',()=>{const id=applyHash();renderView();if(id)requestAnimationFrame(()=>focusParagraph(id));});
  window.addEventListener('pagehide',()=>{clearTimeout(saveTimer);save();});
  const initialId=applyHash();renderView();
  if(initialId)requestAnimationFrame(()=>focusParagraph(initialId));
  else if(!location.hash&&state.view==='read'&&state.lastParagraph&&C.locateSection(state.lastParagraph,D.sections)===state.section&&state.lastParagraph>D.sections[state.section].start)requestAnimationFrame(()=>focusParagraph(state.lastParagraph));
})();
