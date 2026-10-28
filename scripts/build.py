#!/usr/bin/env python3
"""Deterministically package full-novel data for a dependency-free static reader."""
import hashlib
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
def read(name):
    return json.loads((ROOT / 'data' / name).read_text())

paragraphs = read('chapter-one.json')
meta = read('source.json')
sections = read('sections.json')
study = read('study.json')
practice = read('practice.json')
book = read('book-source.json')
assert [p['id'] for p in paragraphs] == list(range(1, 153)), 'Missing or reordered source paragraphs'
digest = hashlib.sha256('\n'.join(p['original'] for p in paragraphs).encode()).hexdigest()
assert digest == meta['originalSha256'], 'Original source wording changed'
for p in paragraphs:
    assert p['modern'].strip(), f"Empty adaptation: {p['id']}"
    assert all(t in ('<i>', '</i>') for t in re.findall(r'<[^>]+>', p['originalHtml'])), 'Unexpected source HTML'
    assert html.unescape(re.sub(r'<[^>]+>', '', p['originalHtml'])) == p['original']
    for word in p['vocab']:
        assert word['term'] in p['original'], f"Vocabulary not in source: {p['id']} {word['term']}"
    for note in p['notes']:
        assert note['kind'] in ('language','reading','context')
assert [i for s in sections for i in range(s['start'],s['end']+1)] == list(range(1,153))
for group in ('characters','clues','shortAnswers','quiz'):
    for item in study[group]:
        assert item['evidence'] and all(1 <= n <= 152 for n in item['evidence'])
for q in study['quiz']:
    assert len(q['options']) == 4 and 0 <= q['answer'] < 4
assert len({q['id'] for q in study['quiz']}) == len(study['quiz']) == 18
chapter_one = paragraphs
paragraphs = []
chapters = []
sections = read('reading-sections.json')
world = read('relationships.json')
guide = read('reading-guide.json')
for c in book['chapters']:
    number = c['number']
    adapted = chapter_one if number == 1 else read(f'reader-adaptations/chapter-{number}.json')
    assert len(adapted) == len(c['paragraphs'])
    first = len(paragraphs) + 1
    for original, aid in zip(c['paragraphs'], adapted):
        assert aid['id'] == original['id']
        assert aid['modern'].strip()
        assert number == 1 or aid['adaptation'] in ('simplified', 'already-clear')
        assert number == 1 or len(original['text']) <= 220 or aid['adaptation'] == 'simplified'
        for w in aid['vocab']:
            assert w['term'] in original['text']
        markup = aid['originalHtml'] if number == 1 else original['originalHtml']
        assert all(t in ('<i>','</i>','<em>','</em>','<b>','</b>','<strong>','</strong>','<br>') for t in re.findall(r'<[^>]+>', markup))
        assert re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', markup))).strip() == re.sub(r'\s+', ' ', original['text']).strip() or re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', markup))).strip() == re.sub(r'\s+', ' ', original['text']).strip(), 'Source markup changed its wording'
        assert aid.get('adaptation') != 'already-clear' or aid['modern'] == original['text']
        paragraphs.append(dict(aid, id=len(paragraphs)+1, chapter=number, localId=original['id'], original=original['text'], originalHtml=markup, adaptation=aid.get('adaptation','simplified')))
    chapter_sections = [i for i, scene in enumerate(sections) if scene['chapter'] == number]
    chapters.append(dict(practice['chapters'][number-1], start=first, end=len(paragraphs), firstSection=chapter_sections[0], lastSection=chapter_sections[-1], blocks=c.get('blocks',[])))
assert len(paragraphs) == 1609
assert [i for scene in sections for i in range(scene['start'],scene['end']+1)] == list(range(1,1610))
assert all(paragraphs[scene['start']-1]['chapter'] == paragraphs[scene['end']-1]['chapter'] == scene['chapter'] for scene in sections)
people = {person['id'] for person in world['people']}
assert len(people) == len(world['people'])
for edge in world['edges']:
    assert edge['a'] in people and edge['b'] in people and edge['a'] != edge['b']
    assert edge['type'] in {t['id'] for t in world['types']}
for item in world['people'] + world['edges']:
    assert item['evidence']
    for ref in item['evidence']:
        assert 1 <= ref['chapter'] <= 9 and 1 <= ref['paragraph'] <= len(book['chapters'][ref['chapter']-1]['paragraphs'])
assert [c['chapter'] for c in guide['chapters']] == list(range(1,10))
source_ids = {s['id'] for s in guide['sources']}
for c in guide['chapters']:
    assert len(c['questions']) == len(c['terms']) == 3
    for term in c['terms']:
        original = book['chapters'][c['chapter']-1]['paragraphs'][term['paragraph']-1]['text']
        assert term['match'].lower() in original.lower(), f"Guide term not in cited source: {term['term']}"
        assert not term.get('source') or term['source'] in source_ids
    for question in c['questions']:
        assert question['evidence'] and all(r['chapter'] == c['chapter'] for r in question['evidence'])
for question in [q for c in guide['chapters'] for q in c['questions']] + guide['wholeBook']:
    assert question['question'].strip() and question['note'].strip()
    for r in question['evidence']:
        assert 1 <= r['chapter'] <= 9 and 1 <= r['paragraph'] <= len(book['chapters'][r['chapter']-1]['paragraphs'])
assert not re.search(r'[\u3400-\u9fff]', json.dumps(guide,ensure_ascii=False))
data = dict(meta=meta, sections=sections, paragraphs=paragraphs, chapters=chapters, world=world, guide=guide, **study)
(ROOT/'dist/content.js').write_text('// Generated by scripts/build.py; edit data/*.json.\nwindow.GATSBY = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
assert [c['number'] for c in book['chapters']] == list(range(1, 10))
assert [p['text'] for p in book['chapters'][0]['paragraphs']] == [p['original'] for p in chapter_one]
joined = '\n'.join(p['text'] for c in book['chapters'] for p in c['paragraphs'])
assert hashlib.sha256(joined.encode()).hexdigest() == book['paragraphsSha256'], 'Book evidence source changed'
assert len(practice['chapterOneSkills']) == len(study['quiz'])
skills = {s['id']: s['title'] for s in practice['skills']}
questions = [dict(q, chapter=1, skill=skill, category=skills[skill], evidence=[dict(chapter=1, paragraph=n) for n in q['evidence']]) for q, skill in zip(study['quiz'], practice['chapterOneSkills'])] + practice['questions']
assert len({q['id'] for q in questions}) == len(questions) == 126
cited = set()
for q in questions:
    assert q['chapter'] in range(10) and q['skill'] in skills
    assert len(q['options']) == len(set(q['options'])) == 4 and 0 <= q['answer'] < 4
    assert q['question'].strip() and q['explanation'].strip() and q['evidence']
    assert not re.search(r'[\u3400-\u9fff]', json.dumps(q, ensure_ascii=False)), 'Non-English practice content'
    for ref in q['evidence']:
        chapter, paragraph = ref['chapter'], ref['paragraph']
        assert 1 <= chapter <= 9 and 1 <= paragraph <= len(book['chapters'][chapter-1]['paragraphs'])
        assert q['chapter'] == 0 or chapter == q['chapter'], 'Single-chapter question contains later-chapter evidence'
        cited.add((chapter, paragraph))
    if q['chapter'] == 0:
        assert len({ref['chapter'] for ref in q['evidence']}) > 1, 'Synthesis question needs multiple chapters'
for chapter in range(1, 10):
    assert sum(q['chapter'] == chapter for q in questions) == (18 if chapter == 1 else 12)
with_context = {(chapter, paragraph+offset) for chapter, paragraph in cited for offset in (-1,0,1) if 1 <= paragraph+offset <= len(book['chapters'][chapter-1]['paragraphs'])}
bundle = dict(chapters=practice['chapters'], skills=practice['skills'], questions=questions, sourceUrl=book['sourceUrl'], sourceSha256=book['paragraphsSha256'], passages=[dict(chapter=c['number'], **p) for c in book['chapters'] for p in c['paragraphs'] if (c['number'], p['id']) in with_context])
(ROOT/'dist/practice-content.js').write_text('// Generated by scripts/build.py; edit data/practice.json and data/book-source.json.\nwindow.GATSBY.practice = '+json.dumps(bundle,ensure_ascii=False,separators=(',',':'))+';\n')
body = '\n'.join(f'<p id="p{p["id"]}"><small>§{p["id"]:03d}</small> {p["originalHtml"]}</p>' for p in chapter_one)
(ROOT/'dist/chapter-one-original.html').write_text('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Great Gatsby — Chapter I</title><style>body{max-width:760px;margin:40px auto;padding:0 24px;background:#f7f5ef;color:#292e29;font:18px/1.9 Georgia,serif}small{font:10px sans-serif;color:#777}a{color:#285342}h1{font-weight:400}</style><a href="./">← Back to the parallel reader</a><h1>The Great Gatsby</h1><h2>I</h2><p>F. Scott Fitzgerald · 1925</p>'+body+'<hr><p>Source: <a href="https://www.gutenberg.org/ebooks/64317">Project Gutenberg #64317</a>. Original text is public domain in the USA. <a href="./source-license.txt">Source license</a>.</p></html>\n')
print(f"Built {len(paragraphs)} paired paragraphs, {len(questions)} practice questions across 9 chapters, {sum(len(p['vocab']) for p in paragraphs)} vocabulary entries.")

# Complete original text, including the childhood schedule that sits outside paragraph tags.
book_body = []
for c in book['chapters']:
    book_body.append(f'<section id="chapter-{c["number"]}"><h2>Chapter {chapters[c["number"]-1]["roman"]}</h2>')
    for p in c['paragraphs']:
        book_body.append(f'<p id="c{c["number"]}-p{p["id"]}"><small>§{p["id"]:03d}</small> {p["originalHtml"]}</p>')
        for block in c.get('blocks',[]):
            if block['after'] == p['id']:
                book_body.append('<table aria-label="Gatsby’s childhood schedule">'+''.join('<tr>'+''.join('<td>'+html.escape(cell)+'</td>' for cell in row)+'</tr>' for row in block['rows'])+'</table>')
    book_body.append('</section>')
(ROOT/'dist/book-original.html').write_text('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Great Gatsby — Complete original</title><style>body{max-width:760px;margin:40px auto;padding:0 24px;background:#f7f5ef;color:#292e29;font:18px/1.9 Georgia,serif}small{font:10px sans-serif;color:#777}a{color:#285342}h1{font-weight:400}td{padding:5px 12px;border-bottom:1px solid #ddd}table{font-size:16px}nav{display:flex;gap:16px;flex-wrap:wrap}section{margin:70px 0}</style><a href="./">← Back to the parallel reader</a><h1>The Great Gatsby</h1><p>F. Scott Fitzgerald · 1925 · Complete original text</p><nav>'+''.join(f'<a href="#chapter-{c["number"]}">{c["roman"]}</a>' for c in chapters)+'</nav>'+''.join(book_body)+'<hr><p>Source: <a href="https://www.gutenberg.org/ebooks/64317">Project Gutenberg #64317</a>. <a href="./source-license.txt">Source license</a>.</p></html>\n')

# The visitor receives finished audio. Never publish a partially generated book.
audio_manifest = json.loads((ROOT/'dist/audiobook-manifest.json').read_text())
assert audio_manifest['version'] == meta['version']
assert audio_manifest['sourceSha256'] == book['paragraphsSha256']
assert {(t['chapter'], t['kind']) for t in audio_manifest['tracks']} == {(c,k) for c in range(1,10) for k in ('original','modern')}
assert len(audio_manifest['tracks']) == 18
for track in audio_manifest['tracks']:
    filename = f"chapter-{track['chapter']}-{track['kind']}.mp3"
    assert track['url'] == './audio/books/' + filename
    raw = (ROOT/'dist/audio/books'/filename).read_bytes()
    assert len(raw) == track['bytes'] and hashlib.sha256(raw).hexdigest() == track['sha256'], 'Audiobook checksum changed'
    assert track['segments'][0]['start'] == 0 and track['segments'][-1]['end'] == track['duration']
    assert all(s['end'] > s['start'] for s in track['segments'])
assert not list((ROOT/'dist/audio/books').glob('*.partial.mp3')), 'Unfinished audio must not be published'
print('Verified all 18 complete chapter MP3s and their source manifest.')
