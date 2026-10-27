(function(root) {
  'use strict';
  function catalog(data) {
    const bank=data.questions;
    return [
      ...data.chapters.map(c=>({id:`chapter-${c.number}`,group:'chapters',title:`Chapter ${c.roman}`,subtitle:c.title,description:c.description,chapter:c.number,ids:bank.filter(q=>q.chapter===c.number).map(q=>q.id)})),
      {id:'all',group:'comprehensive',title:'All questions',subtitle:'The complete question bank',description:'Work through all nine chapters and the cross-chapter questions at your own pace.',ids:bank.map(q=>q.id)},
      {id:'synthesis',group:'comprehensive',title:'Whole-book connections',subtitle:'Cross-chapter review',description:'Connect characters, recurring images, and ideas across the novel.',ids:bank.filter(q=>q.chapter===0).map(q=>q.id)},
      {id:'quick',group:'comprehensive',title:'20-question mixed review',subtitle:'A fresh selection every new round',description:'Two questions from every chapter, plus two cross-chapter questions.',ids:bank.map(q=>q.id),limit:20},
      ...data.skills.map(s=>({id:`skill-${s.id}`,group:'skills',title:s.title,subtitle:'Across all nine chapters',description:s.description,ids:bank.filter(q=>q.skill===s.id).map(q=>q.id)})),
      {id:'missed',group:'missed',title:'My missed questions',subtitle:'A focused second look',description:'Practice questions whose most recent answer was incorrect.',ids:bank.map(q=>q.id)}
    ];
  }
  function score(bank, session) {
    const queue=session.queue;
    const answered=queue.filter(id=>Object.hasOwn(session.answers,id));
    return {total:queue.length,answered:answered.length,correct:answered.filter(id=>session.answers[id]===bank.find(q=>q.id===id).answer).length,wrong:answered.filter(id=>session.answers[id]!==bank.find(q=>q.id===id).answer)};
  }
  function shuffle(values, random) {
    const result=[...values];
    for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
    return result;
  }
  function makeSession(set, data, random=Math.random, missed=[]) {
    let queue=[...set.ids];
    if(set.id==='quick'){
      queue=data.chapters.flatMap(c=>shuffle(data.questions.filter(q=>q.chapter===c.number).map(q=>q.id),random).slice(0,2));
      queue.push(...shuffle(data.questions.filter(q=>q.chapter===0).map(q=>q.id),random).slice(0,2));
      queue=shuffle(queue,random);
    }
    if(set.id==='missed')queue=[...new Set(missed)].filter(id=>set.ids.includes(id));
    if(!queue.length)return null;
    return {queue,answers:{},index:0};
  }
  function cleanSession(raw,allowed,bank) {
    if(!raw||typeof raw!=='object'||!Array.isArray(raw.queue))return null;
    const queue=[...new Set(raw.queue.filter(id=>allowed.includes(id)))];
    if(!queue.length)return null;
    const answers={};
    for(const id of queue){const answer=raw.answers?.[id];if(Number.isInteger(answer)&&answer>=0&&answer<bank.find(q=>q.id===id).options.length)answers[id]=answer;}
    let index=Number.isInteger(raw.index)?Math.max(0,Math.min(raw.index,queue.length)):0;
    const first=queue.findIndex(id=>!Object.hasOwn(answers,id));
    if(first>=0&&index>first)index=first;
    return {queue,answers,index};
  }
  function clean(raw,data,legacy) {
    const state={version:1,active:null,sessions:{},latest:{}};
    const sets=catalog(data);
    if(raw&&typeof raw==='object'){
      for(const set of sets){
        const session=cleanSession(raw.sessions?.[set.id],set.ids,data.questions);
        if(session&&(!(set.id==='quick')||session.queue.length===20))state.sessions[set.id]=session;
      }
      if(Object.hasOwn(state.sessions,raw.active))state.active=raw.active;
      for(const q of data.questions){const a=raw.latest?.[q.id];if(Number.isInteger(a)&&a>=0&&a<q.options.length)state.latest[q.id]=a;}
    }else if(legacy&&Object.keys(legacy.answers||{}).length){
      const session=cleanSession(legacy,sets.find(s=>s.id==='chapter-1').ids,data.questions);
      if(session){state.sessions['chapter-1']=session;state.latest={...session.answers};state.active='chapter-1';}
    }
    return state;
  }
  function missedIds(state,bank){return bank.filter(q=>Object.hasOwn(state.latest,q.id)&&state.latest[q.id]!==q.answer).map(q=>q.id);}
  const api={catalog,score,makeSession,clean,missedIds};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GatsbyPractice=api;
})(typeof window!=='undefined'?window:globalThis);
