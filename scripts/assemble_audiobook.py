"""Validate rendered chapters and publish one complete manifest, never a partial book."""
import json,hashlib
from pathlib import Path
R=Path(__file__).resolve().parents[1]
inputs=json.loads((R/'work/audiobook-input.json').read_text());tracks=[]
for spec in inputs['tracks']:
 p=R/f'work/audiobook-tracks/chapter-{spec["chapter"]}-{spec["kind"]}.json'
 track=json.loads(p.read_text());assert track['inputHash']==hashlib.sha256(json.dumps(spec,sort_keys=True).encode()).hexdigest()
 audio=R/'dist'/track['url'].removeprefix('./')
 assert audio.stat().st_size==track['bytes'] and hashlib.sha256(audio.read_bytes()).hexdigest()==track['sha256']
 assert [s['key'] for s in track['segments']]==[s['key'] for s in spec['segments']]
 assert [s['textHash'] for s in track['segments']]==[s['textHash'] for s in spec['segments']]
 assert track['segments'][0]['start']==0 and track['segments'][-1]['end']==track['duration']
 assert all(s['end']>s['start'] for s in track['segments'])
 assert all(a['end']==b['start'] for a,b in zip(track['segments'],track['segments'][1:]))
 tracks.append(track)
assert len(tracks)==18
manifest={'version':json.loads((R/'data/source.json').read_text())['version'],'voice':'Michael','voiceId':'am_michael','language':'en-US','model':'Kokoro-82M v1.0','sourceSha256':json.loads((R/'data/book-source.json').read_text())['paragraphsSha256'],'tracks':tracks}
(R/'dist/audiobook-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n')
print('Assembled',len(tracks),'tracks;',round(sum(t['duration'] for t in tracks)/3600,2),'hours;',round(sum(t['bytes'] for t in tracks)/1024**2,1),'MiB')
