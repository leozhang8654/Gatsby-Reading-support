(function (root) {
  'use strict';
  const unique = values => [...new Set(values)];
  const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  function locateSection(id, sections) {
    return sections.findIndex(section => id >= section.start && id <= section.end);
  }
  function groupParagraphs(paragraphs,breakAfter=[]) {
    const boundaries=new Set(breakAfter),groups=[];
    const verse=p=>/<br\s*\/?\s*>/i.test(p.originalHtml||'');
    const dialogue=p=>/^[“"‘]/u.test(p.original.trim())&&!verse(p);
    const length=p=>Math.max(p.original.length,p.modern.length);
    for(let i=0;i<paragraphs.length;i++){
      const p=paragraphs[i],group=groups.at(-1),last=group?.at(-1),next=paragraphs[i+1];
      const bridge=group?.some(dialogue)&&p.original.length<=180&&next&&dialogue(next);
      if(group&&group.length<8&&last.chapter===p.chapter&&last.id+1===p.id&&!boundaries.has(last.id)&&!verse(last)&&!verse(p)&&(dialogue(p)||bridge)&&group.reduce((n,p)=>n+length(p),0)+length(p)<=1800)group.push(p);
      else groups.push([p]);
    }
    // Keep short replies from becoming lone blocks at a scene or group edge.
    const adjoining=(a,b)=>a&&b&&a.chapter===b.chapter&&a.id+1===b.id&&!boundaries.has(a.id);
    for(let i=0;i<groups.length;i++){
      const group=groups[i];if(group.length!==1||!dialogue(group[0])||group[0].original.length>300)continue;
      const previous=groups[i-1],next=groups[i+1];
      if(previous&&adjoining(previous.at(-1),group[0])){
        if(previous.length<8){previous.push(group[0]);groups.splice(i,1);i--;}
        else group.unshift(previous.pop());
      }else if(next&&adjoining(group[0],next[0])){
        group.push(next.shift());if(!next.length)groups.splice(i+1,1);
      }
    }
    return groups;
  }
  function search(paragraphs, query) {
    const q = normalize(query);
    if (!q) return [];
    return paragraphs.filter(p => normalize([p.original, p.modern, ...p.notes.map(n => n.text), ...p.vocab.map(v => `${v.term} ${v.meaning}`)].join(' ')).includes(q));
  }
  function score(quiz, answers, queue = quiz.map(q => q.id)) {
    const questions = quiz.filter(q => queue.includes(q.id));
    const answered = questions.filter(q => Object.hasOwn(answers, q.id));
    return { total: questions.length, answered: answered.length, correct: answered.filter(q => answers[q.id] === q.answer).length, wrong: answered.filter(q => answers[q.id] !== q.answer).map(q => q.id) };
  }
  function cleanState(raw, data) {
    const s = raw && typeof raw === 'object' ? raw : {};
    const ids = new Set(data.paragraphs.map(p => p.id));
    const allWords = new Set(data.paragraphs.flatMap(p => p.vocab.map(v => `${p.id}|${v.term}`)));
    const questionIds = data.quiz.map(q => q.id);
    const safeArray = (input, valid) => unique(Array.isArray(input) ? input.filter(valid) : []);
    let queue = safeArray(s.quiz?.queue, x => questionIds.includes(x));
    if (!queue.length) queue = questionIds;
    const answers = {};
    for (const id of queue) {
      const answer = s.quiz?.answers?.[id];
      if (Number.isInteger(answer) && answer >= 0 && answer < data.quiz.find(q => q.id === id).options.length) answers[id] = answer;
    }
    let index = Number.isInteger(s.quiz?.index) ? Math.max(0, Math.min(s.quiz.index, queue.length)) : 0;
    const firstUnanswered = queue.findIndex(id => !Object.hasOwn(answers, id));
    if (firstUnanswered >= 0 && index > firstUnanswered) index = firstUnanswered;
    return {
      view: ['read','guide','review','quiz','vocab'].includes(s.view) ? s.view : 'read',
      section: Number.isInteger(s.section) && s.section >= 0 && s.section < data.sections.length ? s.section : 0,
      lastParagraph: ids.has(s.lastParagraph) ? s.lastParagraph : null,
      completed: safeArray(s.completed, x => Number.isInteger(x) && x >= 0 && x < data.sections.length),
      bookmarks: safeArray(s.bookmarks, x => ids.has(x)),
      words: safeArray(s.words, x => allWords.has(x)),
      mode: ['parallel','original','modern'].includes(s.mode) ? s.mode : 'parallel',
      notes: s.notes !== false,
      font: [18,20,22].includes(s.font) ? s.font : 18,
      theme: s.theme === 'dark' ? 'dark' : 'light',
      quiz: {queue, answers, index}
    };
  }
  function completedParagraphs(completed, sections) {
    return unique(completed).reduce((total, index) => total + (sections[index] ? sections[index].end - sections[index].start + 1 : 0), 0);
  }
  const api = {normalize, groupParagraphs, locateSection, search, score, cleanState, completedParagraphs};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GatsbyCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
