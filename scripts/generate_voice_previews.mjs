// Optional authoring tool. Normal site builds need no installed TTS packages.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import vm from 'node:vm';
import C from '../dist/narration-core.js';
const root=path.resolve(fileURLToPath(new URL('..',import.meta.url)));
const runtime=path.resolve(process.argv[2]||'work/narration');
const {KokoroTTS}=await import(pathToFileURL(path.join(runtime,'node_modules/kokoro-js/dist/kokoro.js')));
const {env,RawAudio}=await import(pathToFileURL(path.join(runtime,'node_modules/@huggingface/transformers/dist/transformers.node.mjs')));
env.cacheDir=path.join(runtime,'models');
const context={window:{}};vm.runInNewContext(await fs.readFile(path.join(root,'dist/content.js'),'utf8'),context);
const data=context.window.GATSBY,folder=path.join(root,'dist/audio'),manifestPath=path.join(folder,'previews.json');
const manifest=JSON.parse(await fs.readFile(manifestPath,'utf8'));
const tts=await KokoroTTS.from_pretrained(C.MODEL,{dtype:'q8',device:'cpu'});
const temporary=await fs.mkdtemp(path.join(os.tmpdir(),'gatsby-narration-'));
try{
 for(let chapter=1;chapter<=9;chapter++)for(const kind of ['original','modern']){
  const p=data.paragraphs.find(p=>p.chapter===chapter&&p.localId===1),text=C.normalize(p[kind]);
  const hash=createHash('sha256').update(text).digest('hex');if(manifest[hash])continue;
  const parts=[];let length=0;
  for(const chunk of C.split(text)){const audio=await tts.generate(chunk,{voice:C.VOICE,speed:.95});parts.push(audio.audio);length+=audio.audio.length;}
  const samples=new Float32Array(length);let offset=0;for(const part of parts){samples.set(part,offset);offset+=part.length;}
  const wav=path.join(temporary,'opening.wav');await new RawAudio(samples,24000).save(wav);
  const name=`chapter-${chapter}-${kind}.mp3`;
  const result=spawnSync('ffmpeg',['-v','error','-y','-i',wav,'-codec:a','libmp3lame','-b:a','96k',path.join(folder,name)]);
  if(result.status!==0)throw new Error(result.stderr?.toString()||'ffmpeg failed');
  manifest[hash]=name;await fs.writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
  console.log(`Chapter ${chapter} ${kind}: ${Math.round(length/24000)} seconds`);
 }
}finally{await fs.rm(temporary,{recursive:true,force:true});}
