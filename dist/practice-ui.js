'use strict';
window.GatsbyPracticeUI = {create({data, legacy, escape, evidence, toast, onChange}) {
  const P=window.GatsbyPractice, KEY='gatsby-practice-v1', $=s=>document.querySelector(s);
  const sets=P.catalog(data), bank=data.questions;
  let raw;try{raw=JSON.parse(localStorage.getItem(KEY)||'null');}catch{raw=null;}
  const state=P.clean(raw,data,legacy);
  let screen='hub', filter='chapters', draft=null, warning=false;
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{if(!warning){warning=true;toast('This browser could not save practice progress. You can keep practicing.');}}}
  function missed(){return P.missedIds(state,bank);}
  function activeSet(){return sets.find(s=>s.id===state.active);}
  function progress(set){const s=state.sessions[set.id];if(!s)return 'Not started';const r=P.score(bank,s);return `${r.answered} / ${r.total} answered · ${r.correct} correct`;}
  function buttonCard(set){
    const count=set.id==='missed'?missed().length:set.limit||set.ids.length;
    const session=state.sessions[set.id],disabled=count===0;
    const label=set.id==='missed'?'Practice missed questions':session&&session.index<session.queue.length?'Continue':session?'View results':'Start practice';
    const r=session&&set.id!=='missed'?P.score(bank,session):null;
    return `<article class="practice-set"><div class="practice-card-top"><span class="practice-number">${set.chapter?String(set.chapter).padStart(2,'0'):set.id==='missed'?'↺':set.id==='quick'?'20':'↗'}</span><span class="tiny-pill">${count} questions</span></div><h3>${escape(set.title)}</h3><p class="practice-subtitle">${escape(set.subtitle)}</p><p class="practice-description">${escape(set.description)}</p><div class="practice-card-bottom"><p class="practice-progress-copy">${escape(set.id==='missed'?`${count} questions to revisit`:progress(set))}</p><progress max="${r?.total||count||1}" value="${r?.answered||0}" aria-label="${escape(set.title)} progress"></progress><button class="${set.id==='all'?'primary':'secondary'}-button" data-practice-open="${set.id}" ${disabled?'disabled':''} aria-label="${label}: ${escape(set.title)}">${label} →</button></div></article>`;
  }
  function renderHub(){
    const total=Object.keys(state.latest).length,correct=bank.filter(q=>state.latest[q.id]===q.answer).length;
    const active=activeSet(),session=active&&state.sessions[active.id];
    const group={chapters:{title:'Choose a chapter',copy:'Each set stays within its chapter. Read the chapter first, then check your understanding.'},comprehensive:{title:'Bring the whole novel together',copy:'These sets draw on all nine chapters and include later plot details.'},skills:{title:'Choose what you want to practice',copy:'Focus on one skill across the full novel. Later chapters may be discussed.'},missed:{title:'Turn mistakes into understanding',copy:'Your most recent answer determines whether a question belongs here. Correct it to clear it from this list.'}}[filter];
    $('#quiz-view').innerHTML=`<div class="view-intro practice-intro"><p class="eyebrow">YOUR PRACTICE LIBRARY · THE GREAT GATSBY</p><h1>Practice, your way.</h1><p class="view-subtitle">One chapter at a time, one skill at a time, or the whole novel together.</p><div class="practice-stats"><span><strong>${bank.length}</strong> questions</span><span><strong>9</strong> chapters</span><span><strong>${data.skills.length}</strong> skills</span><span><strong>${total}</strong> answered · ${correct} correct</span></div></div><nav class="practice-filters" aria-label="Practice categories">${[['chapters','By chapter'],['comprehensive','Comprehensive'],['skills','By skill'],['missed',`Missed questions (${missed().length})`]].map(([id,name])=>`<button data-practice-filter="${id}" aria-pressed="${filter===id}">${name}</button>`).join('')}</nav><section class="practice-featured"><div><p class="eyebrow">THE COMPLETE COLLECTION</p><h2>All questions. All nine chapters.</h2><p>Build a complete review at your own pace. Every answer comes with an explanation and original-text evidence.</p></div><button class="primary-button" data-practice-open="all">${state.sessions.all?'Continue full review':'Start full review'} <span>${bank.length} questions →</span></button></section>${session?`<div class="practice-resume"><div><strong>${escape(active.title)}</strong><span>${escape(progress(active))}</span></div><button class="secondary-button" data-practice-open="${active.id}" data-practice-resume>${session.index>=session.queue.length?'View saved results':'Resume saved practice'} →</button></div>`:''}<section class="practice-group" aria-labelledby="practice-group-title"><div class="practice-group-heading"><h2 id="practice-group-title">${group.title}</h2><p>${group.copy}</p></div>${filter==='missed'&&!missed().length?'<div class="empty-state"><span class="empty-symbol">✓</span><h2>No missed questions to revisit.</h2><p>Complete a chapter set or a full review. Any incorrect answers will appear here for focused practice.</p><button class="primary-button" data-practice-filter="chapters">Choose a chapter →</button></div>':`<div class="practice-grid">${sets.filter(s=>s.group===filter).map(buttonCard).join('')}</div>`}</section><p class="practice-scope">Reading, character relationships, and practice: all nine chapters. Comprehensive and skill sets contain whole-book spoilers. Progress stays in this browser.</p>`;
  }
  function renderSession(){
    const set=activeSet(),session=set&&state.sessions[set.id];
    if(!session){screen='hub';renderHub();return;}
    const result=P.score(bank,session);
    const head=`<div class="practice-session-heading"><button class="secondary-button" data-practice-hub>← Practice library</button><span>${escape(set.title)} · ${session.queue.length} questions</span><button class="text-button" data-practice-restart>Start a new round</button></div>`;
    if(session.index>=session.queue.length){
      $('#quiz-view').innerHTML=head+`<div class="quiz-shell"><section class="quiz-result"><p class="eyebrow">${escape(set.title.toUpperCase())} · RESULTS</p><div class="score-number">${result.correct}<small> / ${result.total}</small></div><h1 class="practice-result-title">${result.wrong.length?'A clearer next step.':'You found every answer.'}</h1><p>${result.wrong.length?`${result.wrong.length} missed question${result.wrong.length===1?'':'s'}. Check the evidence, then try them again.`:'Keep building connections with a different chapter or skill.'}</p><div class="result-actions">${result.wrong.length?'<button class="primary-button" data-practice-retry>Retry these missed questions →</button>':'<button class="primary-button" data-practice-hub>Choose another set →</button>'}<button class="secondary-button" data-practice-restart>Restart this set</button></div>${result.wrong.length?`<div class="result-recap"><p class="eyebrow">YOUR MISSED QUESTIONS</p>${result.wrong.map(id=>{const q=bank.find(q=>q.id===id);return `<div class="result-item"><p><strong>${escape(q.question)}</strong></p><p class="muted">Correct answer: ${escape(q.options[q.answer])}</p><p class="muted">${escape(q.explanation)}</p>${evidence(q.evidence)}</div>`;}).join('')}</div>`:''}</section></div>`;
      return;
    }
    const q=bank.find(q=>q.id===session.queue[session.index]);
    const checked=Object.hasOwn(session.answers,q.id),selected=checked?session.answers[q.id]:draft,right=checked&&selected===q.answer;
    const chapter=q.chapter?`Chapter ${data.chapters.find(c=>c.number===q.chapter).roman}`:'Across the novel';
    $('#quiz-view').innerHTML=head+`<div class="quiz-shell"><div class="practice-question-label"><span>${chapter}</span><span>${escape(q.category)}</span></div><div class="quiz-meta"><span>QUESTION ${String(session.index+1).padStart(2,'0')} / ${session.queue.length}</span><span>${result.correct} correct · ${result.answered} answered</span></div><progress class="practice-session-progress" value="${result.answered}" max="${result.total}" aria-label="Practice set progress"></progress><section class="question-card"><h1 id="quiz-question" class="practice-question-title">${escape(q.question)}</h1><p class="question-hint">${escape(q.hint)}</p><fieldset class="quiz-options" aria-labelledby="quiz-question" ${checked?'disabled':''}>${q.options.map((option,i)=>`<label class="quiz-option ${checked&&i===q.answer?'correct-answer':''} ${checked&&i===selected&&!right?'wrong-answer':''}"><input type="radio" name="practice-answer" value="${i}" ${selected===i?'checked':''}><span class="option-letter">${'ABCD'[i]}</span><span>${escape(option)}</span></label>`).join('')}</fieldset>${checked?`<div class="quiz-feedback ${right?'':'is-wrong'}" role="status"><strong>${right?'✓ Correct.':`The correct answer is ${'ABCD'[q.answer]}.`}</strong><p>${escape(q.explanation)}</p><div class="practice-evidence"><span>Check the original text</span>${evidence(q.evidence)}</div></div>`:''}<div class="quiz-controls"><p>${checked?'Your answer is saved. Evidence opens without losing your place.':'Choose an answer, then check it for an explanation.'}</p><button class="primary-button" data-practice-action="${checked?'next':'check'}" ${!checked&&selected===null?'disabled':''}>${checked?(session.index===session.queue.length-1?'See results →':'Next question →'):'Check answer →'}</button></div></section></div>`;
  }
  function render(){screen==='hub'?renderHub():renderSession();onChange();}
  function open(id,restart=false,queue=null){
    const set=sets.find(s=>s.id===id);if(!set)return false;
    if(!state.sessions[id]||restart){const next=P.makeSession(set,data,Math.random,queue||missed());if(!next){toast('There are no missed questions to practice.');return false;}state.sessions[id]=next;}
    state.active=id;screen='session';draft=null;save();history.replaceState(null,'',`#quiz/${id}`);render();window.scrollTo({top:0,behavior:'instant'});$('#main').focus({preventScroll:true});return true;
  }
  function onClick(el){
    if(el.matches('[data-practice-filter]')){filter=el.dataset.practiceFilter;screen='hub';render();return true;}
    if(el.matches('[data-practice-open]')){const id=el.dataset.practiceOpen;open(id,id==='missed'&&!el.hasAttribute('data-practice-resume'));return true;}
    if(el.matches('[data-practice-hub]')){showHub();history.replaceState(null,'','#quiz');render();window.scrollTo({top:0,behavior:'instant'});$('#main').focus({preventScroll:true});return true;}
    if(el.matches('[data-practice-restart]')){open(state.active,true,state.active==='missed'?state.sessions.missed.queue:null);return true;}
    if(el.matches('[data-practice-retry]')){open('missed',true,P.score(bank,state.sessions[state.active]).wrong);return true;}
    if(el.matches('[data-practice-action]')){
      const session=state.sessions[state.active];
      if(el.dataset.practiceAction==='check'&&draft!==null){const id=session.queue[session.index];session.answers[id]=draft;state.latest[id]=draft;draft=null;}
      else if(el.dataset.practiceAction==='next'){session.index++;draft=null;}
      save();render();if(el.dataset.practiceAction==='next'){window.scrollTo({top:0,behavior:'instant'});$('#main').focus({preventScroll:true});}return true;
    }
    return false;
  }
  function selectAnswer(answer){draft=answer;const button=$('[data-practice-action="check"]');if(button)button.disabled=false;}
  function showHub(){screen='hub';draft=null;}
  function openLink(id){return open(id);}
  function openEvidence(chapter,paragraph){
    const source=window.GATSBY.paragraphs.filter(p=>p.chapter===chapter);
    const p=source.find(p=>p.localId===paragraph);if(!p)return;
    $('#evidence-heading').textContent=`Chapter ${data.chapters.find(c=>c.number===chapter).roman} · §${String(paragraph).padStart(3,'0')}`;
    $('#evidence-passage').innerHTML=source.filter(p=>Math.abs(p.localId-paragraph)<=1).map(p=>`<p class="${p.localId===paragraph?'source-selected':'source-context'}"><small>§${String(p.localId).padStart(3,'0')}${p.localId===paragraph?' · CITED PASSAGE':''}</small>${escape(p.original)}</p>`).join('');
    $('#evidence-reader').dataset.evidence=p.id;
    $('#evidence-source').href=`${data.sourceUrl}#chapter-${chapter}`;
    $('#evidence-dialog').showModal();
  }
  return {render,onClick,selectAnswer,showHub,openLink,openEvidence,save,activeSetId:()=>screen==='session'?state.active:null,answeredCount:()=>Object.keys(state.latest).length};
}};
