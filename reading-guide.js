(function (root) {
  'use strict';
  function chapterNumber(value, fallback=1) {
    if(value==='book'||value===0)return 0;
    const n=Number(value);
    return Number.isInteger(n)&&n>=1&&n<=9?n:fallback;
  }
  function render({element,data,chapters,chapter,escape:e,evidence}) {
    const selected=chapterNumber(chapter),whole=selected===0;
    const current=data.chapters.find(c=>c.chapter===selected),book=chapters[selected-1];
    const question=(q,i)=>`<article class="guide-question"><span class="eyebrow">${String(i+1).padStart(2,'0')} · ${e(q.title)}</span><h3>${e(q.question)}</h3><div class="guide-evidence">${evidence(q.evidence)}</div><details class="guide-note"><summary>Show discussion notes</summary><div><p class="eyebrow">A READING TO CONSIDER</p><p>${e(q.note)}</p></div></details></article>`;
    const sources=whole?data.sources:data.sources.filter(s=>current.terms.some(t=>t.source===s.id));
    element.innerHTML=`<div class="view-intro"><p class="eyebrow">READ · NOTICE · THINK IT THROUGH</p><h1>Reading guide</h1><p class="view-subtitle">A starting point for your own reading. Explore a chapter, follow its references, or connect the whole book.</p></div>
      <nav class="guide-chapters" aria-label="Reading guides by chapter">${chapters.map(c=>`<button class="secondary-button" data-guide-chapter="${c.number}" ${selected===c.number?'aria-current="page"':''}>Chapter ${c.number}</button>`).join('')}<button class="secondary-button guide-book-link" data-guide-chapter="book" ${whole?'aria-current="page"':''}>Whole-book review <small>All-chapter spoilers</small></button></nav>
      <section class="guide-overview" aria-labelledby="guide-heading"><p class="eyebrow">${whole?'AFTER THE FINAL CHAPTER':`CHAPTER ${e(book.roman)}`}</p><h2 id="guide-heading">${whole?'Connect the whole story.':e(book.title)}</h2><p>${whole?'These questions draw on the ending and events across all nine chapters. Compare passages before opening the discussion notes.':e(current.focus)}</p><div class="guide-actions">${whole?'<button class="primary-button" data-guide-practice="synthesis">Practice whole-book connections →</button>':`<button class="primary-button" data-chapter="${selected}">Read Chapter ${e(book.roman)} →</button><button class="secondary-button" data-chapter-practice="${selected}">Practice Chapter ${e(book.roman)} →</button>`}</div></section>
      <section class="guide-discussion" aria-labelledby="guide-questions-title"><h2 id="guide-questions-title">${whole?'Questions across the novel':'After reading this chapter'}</h2><p class="muted">${whole?'Contains events from the whole book.':'Contains events from this chapter.'} Discussion notes stay hidden until you open them. Use the paragraph links to check the original.</p>${(whole?data.wholeBook:current.questions).map(question).join('')}</section>
      ${whole?'':`<section class="guide-context" aria-labelledby="guide-context-title"><h2 id="guide-context-title">Words & allusions in context</h2><p class="muted">The meaning first, then why the detail may matter in this scene.</p><div class="guide-term-grid">${current.terms.map(t=>`<article class="guide-term"><h3>${e(t.term)}</h3><p>${e(t.meaning)}</p><p class="muted">${e(t.context)}</p>${evidence([{chapter:selected,paragraph:t.paragraph}])}${t.source?`<a class="guide-background-link" href="${e(data.sources.find(s=>s.id===t.source).url)}" target="_blank" rel="noopener noreferrer">Background source ↗</a>`:''}</article>`).join('')}</div></section>`}
      <details class="guide-sources"><summary>Sources & how to use this guide</summary><p>The discussion prompts and notes are original reading aids. Interpretations are suggestions to test against the novel. Paragraph links use this site’s complete text, so they work independently of printed page numbers.</p><p>Background references are checked separately from literary interpretations.</p><ul><li><a href="https://www.gutenberg.org/ebooks/64317" target="_blank" rel="noopener noreferrer">F. Scott Fitzgerald · The Great Gatsby, Project Gutenberg</a></li>${sources.map(s=>`<li><a href="${e(s.url)}" target="_blank" rel="noopener noreferrer">${e(s.title)} ↗</a></li>`).join('')}</ul></details>`;
  }
  const api={chapterNumber,render};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.GatsbyGuide=api;
})(typeof window!=='undefined'?window:globalThis);
