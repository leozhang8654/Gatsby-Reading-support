"""Small stdlib-only binary cache service, run locally or over a user-supplied SSH alias."""
import sys,json,pathlib,re,os
root=pathlib.Path(sys.argv[1]);root.mkdir(parents=True,exist_ok=True)
source=sys.stdin.buffer;out=sys.stdout.buffer
while True:
 line=source.readline()
 if not line:break
 q=json.loads(line);key=q['key'];assert re.fullmatch('[0-9a-f]{64}',key)
 wav=root/(key+'.pcm');meta=root/(key+'.json')
 if q['op']=='get':
  if wav.exists() and meta.exists():
   data=wav.read_bytes();m=json.loads(meta.read_text());out.write((json.dumps({'found':True,'bytes':len(data),'meta':m})+'\n').encode());out.write(data)
  else:out.write(b'{"found":false}\n')
 else:
  size=q['bytes'];assert 0<size<20_000_000
  chunks=[];left=size
  while left:
   block=source.read(min(left,1024*1024));assert block;chunks.append(block);left-=len(block)
  temporary=wav.with_suffix('.'+str(os.getpid())+'.tmp');temporary.write_bytes(b''.join(chunks));temporary.replace(wav)
  temporary=meta.with_suffix('.'+str(os.getpid())+'.tmp');temporary.write_text(json.dumps(q['meta']));temporary.replace(meta);out.write(b'{"ok":true}\n')
 out.flush()
