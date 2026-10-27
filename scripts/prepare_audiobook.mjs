// Authoring only: prepare bounded phoneme blocks and paragraph alignment metadata.
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import C from '../dist/narration-core.js';
const root=path.resolve(fileURLToPath(new URL('..',import.meta.url)));
const runtime=path.resolve(process.argv[2]||'work/narration');
const library=path.join(runtime,'node_modules/kokoro-js/dist/kokoro.js');
// Kokoro.js 1.2.1 keeps its normalizer private. A build-only copy exposes the
// exact upstream phonemizer; the shipped library is not changed.
await fs.writeFile(library+'.audiobook.mjs',(await fs.readFile(library,'utf8'))+'\nexport {m as audiobookPhonemize};\n');
const {audiobookPhonemize}=await import(pathToFileURL(library+'.audiobook.mjs'));
const context={window:{}};vm.runInNewContext(await fs.readFile(path.join(root,'dist/content.js'),'utf8'),context);
const book=context.window.GATSBY,vocab=JSON.parse(await fs.readFile(path.join(root,'work/audiobook-model/config.json'),'utf8')).vocab;
const tokenCount=phones=>[...phones].filter(c=>Object.hasOwn(vocab,c)).length;
const hash=text=>createHash('sha256').update(text).digest('hex');
async function parts(text,max=360){
 const result=[];
 for(const chunk of C.split(text,max)){
  const phonemes=await audiobookPhonemize(chunk,'a'),tokens=tokenCount(phonemes);
  if(tokens>340){result.push(...await parts(chunk,Math.floor(max*.7)));continue;}
  if(!tokens)throw new Error('Empty spoken input: '+chunk);
  result.push({text:chunk,phonemes,tokens});
 }
 if(result.map(p=>p.text).join(' ')!==C.normalize(text))throw new Error('Incomplete spoken input');
 return result;
}
const tracks=[];
for(const chapter of book.chapters)for(const kind of ['original','modern']){
 const segments=[];
 for(const p of book.paragraphs.filter(p=>p.chapter===chapter.number)){
  const text=C.normalize(p[kind]);segments.push({key:`${p.id}`,id:p.id,localId:p.localId,table:false,textHash:hash(text),text,parts:await parts(text)});
  for(const b of chapter.blocks.filter(b=>b.after===p.localId)){
   const text=C.normalize(C.scheduleText(b.rows,kind==='modern'));segments.push({key:`${p.id}-table`,id:p.id,localId:p.localId,table:true,textHash:hash(text),text,parts:await parts(text)});
  }
 }
 const blocks=[];let current={phonemes:'',tokens:0,parts:[]};
 for(const segment of segments)for(const part of segment.parts){
  if(current.tokens+part.tokens+(current.tokens?1:0)>340){blocks.push(current);current={phonemes:'',tokens:0,parts:[]};}
  const start=current.tokens+(current.tokens?1:0);
  current.phonemes+=(current.phonemes?' ':'')+part.phonemes;current.tokens=start+part.tokens;
  current.parts.push({key:segment.key,startToken:start,endToken:current.tokens});
 }
 if(current.tokens)blocks.push(current);
 for(const b of blocks){if(tokenCount(b.phonemes)!==b.tokens||b.tokens>340)throw new Error('Invalid token boundary');b.hash=hash(b.phonemes);}
 tracks.push({chapter:chapter.number,kind,segments:segments.map(({parts,...s})=>s),blocks});
 console.log('Prepared',chapter.number,kind,segments.length,'passages',blocks.length,'blocks');
}
const spec={version:'1.5.0',voice:'am_michael',speed:.95,model:'mlx-community/Kokoro-82M-bf16',sampleRate:24000,tracks};
await fs.writeFile(path.join(root,'work/audiobook-input.json'),JSON.stringify(spec));
console.log('Complete:',tracks.reduce((n,t)=>n+t.segments.length,0),'paragraph and schedule entries');
