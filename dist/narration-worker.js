import './narration-core.js';
import {KokoroTTS,env} from './vendor/kokoro/kokoro-1.2.1.js';
const C=globalThis.GatsbyNarrationCore;
env.wasmPaths=new URL('./vendor/onnx/',import.meta.url).href;
let modelPromise=null,active=null,pending=null,busy=false;
function send(type,payload={},transfer=[]){if(active!==null)postMessage({type,id:active,...payload},transfer);}
function model(){
  if(!modelPromise){
    modelPromise=KokoroTTS.from_pretrained(C.MODEL,{dtype:'q8',device:'wasm',progress_callback:p=>{
      if(p.status==='progress'&&p.total>1000000)send('loading',{percent:Math.round(p.progress),file:p.file});
    }}).catch(error=>{modelPromise=null;throw error;});
  }
  return modelPromise;
}
async function drain(){
  if(busy)return;busy=true;
  try{
    while(pending){
      const job=pending;pending=null;active=job.id;
      try{
        send('loading',{percent:null});const tts=await model();
        if(active!==job.id)continue;
        const chunks=C.split(job.text);send('ready',{total:chunks.length});
        for(let index=0;index<chunks.length;index++){
          if(active!==job.id)break;
          const audio=await tts.generate(chunks[index],{voice:C.VOICE,speed:.95});
          if(active!==job.id)break;
          const wav=audio.toWav();send('chunk',{index,total:chunks.length,buffer:wav},[wav]);
        }
        if(active===job.id)send('complete');
      }catch(error){if(active===job.id)send('error',{message:String(error.message||error)});}
    }
  }finally{busy=false;}
}
self.onmessage=({data})=>{
  if(data.type==='stop'){active=null;pending=null;return;}
  if(data.type==='speak'&&typeof data.text==='string'&&data.text.length<=20000){active=data.id;pending=data;drain();}
};
