#!/usr/bin/env python3
"""Import chapter-local source paragraphs from the established Gutenberg edition."""
import argparse
import hashlib
import json
import re
import html
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE_URL = 'https://www.gutenberg.org/cache/epub/64317/pg64317-images.html'

class Chapters(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.chapters = {i: [] for i in range(1, 10)}
        self.chapter = None
        self.depth = 0
        self.parts = None
        self.html_parts = None
        self.markup = {i: [] for i in range(1, 10)}
        self.blocks = {i: [] for i in range(1, 10)}
        self.table = None
        self.row = None
        self.cell = None
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'div':
            if self.chapter is not None:
                self.depth += 1
            elif re.fullmatch(r'chapter-[1-9]', attrs.get('id', '')):
                self.chapter = int(attrs['id'].split('-')[1])
                self.depth = 1
        if tag == 'p' and self.chapter is not None:
            self.parts = []
            self.html_parts = []
        if self.parts is not None and tag in ('i', 'em', 'b', 'strong'):
            self.html_parts.append('<'+tag+'>')
        if tag == 'br' and self.parts is not None:
            self.parts.append(' ')
            self.html_parts.append('<br> ')
        if tag == 'table' and self.chapter is not None:
            self.table = []
        if tag == 'tr' and self.table is not None:
            self.row = []
        if tag in ('td', 'th') and self.row is not None:
            self.cell = []
    def handle_data(self, data):
        if self.parts is not None:
            self.parts.append(data)
            self.html_parts.append(html.escape(data, quote=False))
        if self.cell is not None:
            self.cell.append(data)
    def handle_endtag(self, tag):
        if self.parts is not None and tag in ('i', 'em', 'b', 'strong'):
            self.html_parts.append('</'+tag+'>')
        if tag == 'p' and self.parts is not None:
            text = re.sub(r'\s+', ' ', ''.join(self.parts)).strip()
            if text and not re.fullmatch(r'[\s*]+', text):
                self.chapters[self.chapter].append(text)
                self.markup[self.chapter].append(re.sub(r'\s+', ' ', ''.join(self.html_parts)).strip())
            self.parts = None
            self.html_parts = None
        if tag in ('td', 'th') and self.cell is not None:
            self.row.append(re.sub(r'\s+', ' ', ''.join(self.cell)).strip())
            self.cell = None
        if tag == 'tr' and self.row is not None:
            self.table.append(self.row)
            self.row = None
        if tag == 'table' and self.table is not None:
            self.blocks[self.chapter].append({'after':len(self.chapters[self.chapter]), 'kind':'table', 'rows':self.table})
            self.table = None
        if tag == 'div' and self.chapter is not None:
            self.depth -= 1
            if self.depth == 0:
                self.chapter = None

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path, help='Local HTML downloaded from the source URL')
    parser.add_argument('--retrieved', required=True, help='Retrieval date, YYYY-MM-DD')
    args = parser.parse_args()
    raw = args.source.read_bytes()
    source = Chapters()
    source.feed(raw.decode('utf-8-sig'))
    first = json.loads((ROOT/'data/chapter-one.json').read_text())
    assert source.chapters[1] == [p['original'] for p in first], 'Source edition no longer matches Chapter I'
    assert all(source.chapters.values())
    chapters = [{'number': n, 'paragraphs': [{'id': i, 'text': text, 'originalHtml': source.markup[n][i-1]} for i, text in enumerate(texts, 1)], 'blocks':source.blocks[n]} for n, texts in source.chapters.items()]
    joined = '\n'.join(p['text'] for c in chapters for p in c['paragraphs'])
    result = {'sourceUrl': SOURCE_URL, 'edition': 'Project Gutenberg eBook #64317', 'retrieved': args.retrieved, 'sourceHtmlSha256': hashlib.sha256(raw).hexdigest(), 'paragraphsSha256': hashlib.sha256(joined.encode()).hexdigest(), 'chapters': chapters}
    (ROOT/'data/book-source.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')
    print('Imported chapter paragraph counts:', {c['number']: len(c['paragraphs']) for c in chapters})
