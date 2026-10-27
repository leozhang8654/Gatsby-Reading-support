"""Render complete, seekable chapter MP3s; keep resumable PCM blocks on NAS."""
import argparse,hashlib,json,time,subprocess,sys,shlex
from pathlib import Path
import numpy as np
import mlx.core as mx
from mlx_audio.tts.utils import load_model
ROOT=Path(__file__).resolve().parents[1]
P=argparse.ArgumentParser();P.add_argument('--kind',choices=['original','modern'],required=True);P.add_argument('--cache-root',required=True,help='Large resumable PCM cache directory');P.add_argument('--cache-host',help='Optional configured SSH alias for a remote cache');args=P.parse_args()
spec=json.loads((ROOT/'work/audiobook-input.json').read_text());rate=spec['sampleRate'];started=time.monotonic()
for item in json.loads((ROOT/'data/audiobook-source.json').read_text())['modelFiles']:
 raw=(ROOT/'work/audiobook-model'/item['path']).read_bytes();assert len(raw)==item['bytes'] and hashlib.sha256(raw).hexdigest()==item['sha256'],'Model source checksum changed'
mx.set_cache_limit(384*1024*1024)
model=load_model(ROOT/'work/audiobook-model',model_type='kokoro');model.set_dtype(mx.float16)
voice=mx.load(str(ROOT/'work/audiobook-model/voices/am_michael.safetensors'))['voice'].astype(mx.float16);mx.eval(model.parameters(),voice)
class Store:
 def __init__(self):
  if args.cache_host:
   command=['ssh','-o','BatchMode=yes',args.cache_host,'python3 -u '+shlex.quote(args.cache_root+'/store.py')+' '+shlex.quote(args.cache_root+'/blocks')]
  else:
   command=[sys.executable,'-u',str(ROOT/'scripts/nas_audiobook_store.py'),str(Path(args.cache_root)/'blocks')]
  self.p=subprocess.Popen(command,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
 def request(self,q,data=None):
  self.p.stdin.write((json.dumps(q)+'\n').encode())
  if data:self.p.stdin.write(data)
  self.p.stdin.flush();line=self.p.stdout.readline()
  if not line:raise RuntimeError('NAS block store disconnected')
  reply=json.loads(line)
  if reply.get('found'):
   left=reply['bytes'];parts=[]
   while left:
    b=self.p.stdout.read(min(left,1024*1024));assert b;parts.append(b);left-=len(b)
   return reply['meta'],b''.join(parts)
  return reply,None
 def get(self,key):
  m,data=self.request({'op':'get','key':key});return (m,data) if data else None
 def put(self,key,meta,data):self.request({'op':'put','key':key,'bytes':len(data),'meta':meta},data)
store=Store();outdir=ROOT/'dist/audio/books';outdir.mkdir(exist_ok=True);state=ROOT/'work/audiobook-tracks';state.mkdir(exist_ok=True)
for track in [t for t in spec['tracks'] if t['kind']==args.kind]:
 chapter=track['chapter'];dest=outdir/f'chapter-{chapter}-{args.kind}.mp3';record=state/f'chapter-{chapter}-{args.kind}.json';trackHash=hashlib.sha256(json.dumps(track,sort_keys=True).encode()).hexdigest()
 if dest.exists() and record.exists():
  old=json.loads(record.read_text())
  if old.get('inputHash')==trackHash and old['sha256']==hashlib.sha256(dest.read_bytes()).hexdigest():print('Already rendered',chapter,args.kind,flush=True);continue
 temporary=dest.with_suffix('.partial.mp3');log=(ROOT/f'work/ffmpeg-{args.kind}.log').open('w')
 encoder=subprocess.Popen(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(rate),'-ac','1','-i','pipe:0','-codec:a','libmp3lame','-b:a','64k','-write_xing','1',str(temporary)],stdin=subprocess.PIPE,stderr=log)
 cursor=0;locations={};previous=None
 for index,block in enumerate(track['blocks']):
  key=hashlib.sha256(('michael-fp16-.95-v2:'+block['hash']).encode()).hexdigest();cached=store.get(key)
  if cached:metadata,pcm=cached
  else:
   t=time.monotonic();mx.random.seed(int(key[:8],16));o=model(block['phonemes'],voice[block['tokens']],speed=spec['speed'],return_output=True);mx.eval(o.audio,o.pred_dur)
   audio=np.asarray(o.audio,dtype=np.float32).reshape(-1);dur=np.asarray(o.pred_dur,dtype=np.float32).reshape(-1)
   assert np.isfinite(audio).all() and len(audio)>rate*.12 and np.max(np.abs(audio))>.005
   bins=len(audio)//240;rms=np.sqrt((audio[:bins*240].reshape(-1,240)**2).mean(axis=1));active=np.flatnonzero(rms>.0007);assert len(active)
   left=max(0,int(active[0])*240-720);right=min(len(audio),(int(active[-1])+1)*240+1200)
   pcm=(np.clip(audio[left:right],-1,1)*32767).astype('<i2').tobytes();metadata={'rawSamples':len(audio),'trimLeft':left,'samples':right-left,'durations':dur.tolist(),'secondsToGenerate':time.monotonic()-t};store.put(key,metadata,pcm)
  if previous is not None:
   gap=round(rate*(.06 if previous==block['parts'][0]['key'] else .16));encoder.stdin.write(b'\0\0'*gap);cursor+=gap
  assert len(pcm)==metadata['samples']*2 and np.isfinite(metadata['durations']).all(),'Incomplete PCM cache block'
  durations=np.array(metadata['durations']);cum=np.concatenate([[0],np.cumsum(durations)]);scale=metadata['rawSamples']/cum[-1]
  for part in block['parts']:
   start=(cursor+np.clip(cum[1+part['startToken']]*scale-metadata['trimLeft'],0,metadata['samples']))/rate
   end=(cursor+np.clip(cum[1+part['endToken']]*scale-metadata['trimLeft'],0,metadata['samples']))/rate
   entry=locations.setdefault(part['key'],{'start':float(start),'end':float(end)});entry['end']=float(end)
  encoder.stdin.write(pcm);cursor+=len(pcm)//2;previous=block['parts'][-1]['key']
  progress={'chapter':chapter,'kind':args.kind,'block':index+1,'totalBlocks':len(track['blocks']),'audioSeconds':round(cursor/rate,2),'elapsedSeconds':round(time.monotonic()-started,1),'cached':bool(cached)}
  (ROOT/f'work/audiobook-progress-{args.kind}.json').write_text(json.dumps(progress))
  if (index+1)%10==0:print(json.dumps(progress),flush=True)
 encoder.stdin.close();assert encoder.wait()==0;log.close();temporary.replace(dest)
 probe=subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(dest)],text=True);duration=float(probe)
 segments=[]
 for segment in track['segments']:
  pos=locations[segment['key']];segments.append({k:v for k,v in segment.items() if k!='text'}|{'start':max(0,round(pos['start']-.06,4))})
 segments[0]['start']=0
 for i,s in enumerate(segments):
  s['end']=segments[i+1]['start'] if i+1<len(segments) else duration;assert s['end']>s['start']
 result={'chapter':chapter,'kind':args.kind,'url':f'./audio/books/{dest.name}','bytes':dest.stat().st_size,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'duration':duration,'inputHash':trackHash,'segments':segments,'synthesis':{'model':spec['model'],'voice':spec['voice'],'speed':spec['speed'],'precision':'float16','sampleRate':rate}}
 record.write_text(json.dumps(result,indent=2)+'\n');print('COMPLETE',chapter,args.kind,round(duration/60,1),'minutes',dest.stat().st_size,'bytes',flush=True)
 print('Peak GPU MB',round(mx.get_peak_memory()/1024/1024),flush=True);mx.clear_cache()
store.p.stdin.close();store.p.wait()
