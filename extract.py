"""Regenerate the browser dataset from sources/. Requires PyMuPDF."""
from pathlib import Path
from hashlib import sha256
import json
import re

import pymupdf

ROOT = Path(__file__).resolve().parent
SOURCES = ROOT / "sources"
master = SOURCES / "IBMS_Master_Import.md"
# The reviewed crosswalk indexes records by their order in this specific edition.
if sha256(master.read_bytes().replace(b'\r\n', b'\n')).hexdigest() != 'b29836049ca1cbe3332d63a0879048955714e9f7cc0c1c8de69b127c31ee2166':
    raise ValueError('Review mappings.txt against the revised master before extracting.')

files = []
digests = set()
for path in sorted(SOURCES.iterdir()):
    if path.suffix.lower() not in ('.pdf', '.md'):
        continue
    digest = sha256(path.read_bytes()).hexdigest()
    if digest in digests:
        continue
    digests.add(digest)
    item = dict(name=path.name, sha256=digest)
    if path.suffix.lower() == '.pdf':
        with pymupdf.open(path) as doc:
            pages = [page.get_text() for page in doc]
            assert all(s.strip() for s in pages), f'OCR required for {path}'
            item['pages'] = len(pages)
            item['heading'] = pages[0].splitlines()[2]
    else:
        item['heading'] = path.read_text().splitlines()[0].strip('# ')
    files.append(item)

chapters, questions, practicals = [], [], []
bullets = {}
mode = None
for line, row in enumerate(master.read_text().splitlines(), 1):
    if row.startswith('#### SYLLABUS · '):
        _, subject, system = row.split(' · ')
        system = {'Musculoskeletal':'MSK', 'Neurosensory':'Neuro'}.get(system, system)
        mode = 'syllabus'
    elif row.startswith('#### ') and ' / ' in row:
        s, b, title = row[5:].split(' / ')
        assert (s,b) == (subject,system)
        mode = 'chapter'
        chapter = dict(id=f'C{len(chapters)+1:03}',subject=s,system=b,title=title,line=line,topics=[])
        chapters.append(chapter)
    elif row.startswith('### '):
        mode = 'practical' if row.startswith('### PRACTICAL') else None
    elif mode == 'syllabus' and row.startswith('##### '):
        section = row[6:]
    elif mode == 'syllabus' and row.startswith('- '):
        bullets[len(bullets)+1] = dict(source=row[2:],section=section,line=line,subject=subject,system=system)
    elif mode == 'practical' and row.startswith('- '):
        practicals.append(dict(id=f'P{len(practicals)+1:03}',subject=subject,title=row[2:],line=line))
    elif mode == 'chapter' and row.startswith('**'):
        priority, value = row.split('**')[1].split(' · ')
        chapter.update(priority=priority,points=int(value.split()[0]))
    elif mode == 'chapter' and row.startswith('##### '):
        kind = row.split()[1]
    elif re.match(r'^\| Q\d+',row):
        assert mode == 'chapter'
        qid,paper,page,number,marks,topic,prompt = [x.strip() for x in row.split('|')[1:-1]]
        shared = 'shared' in marks
        q = dict(id=qid,chapterId=chapter['id'],subject=subject,system=system,
                 kind=kind,paper=paper,year=int(paper) if kind=='BOARD' else None,
                 page=int(page),number=number,marks=None if shared else float(marks),
                 topic=topic,prompt=prompt,line=line)
        if shared:
            q.update(shared=f'{paper} Q{number[:-1]}',sharedMarks=int(marks.split()[0]))
        questions.append(q)

# Split mixed bullets at named concepts spanning distinct analysis chapters.
# Keep the unmodified source bullet on each topic.
def sentences(s):
    return re.split(r'(?<=\.) (?=[A-Z])', s)

def split_topics(i, source):
    units = sentences(source)
    if i == 84:
        return [' '.join(units[:3]),units[3]]
    if i == 170:
        return [source.split(' and genetic disorders')[0]+'.','Genetic disorders.']
    if i == 182:
        return units
    if i == 209:
        return [source.replace('pentose-phosphate pathway ',''),'Pentose-phosphate pathway.']
    if i == 231:
        return [units[0]+' '+units[2],units[1]]
    if i == 233:
        return [' '.join(units[j] for j in indexes) for indexes in ((0,2,5),(1,3,4))]
    if i == 251:
        return [virus+' — '+source.split(' — ')[1] for virus in ('Poliovirus','Rabies virus','Japanese encephalitis virus')]
    return [source]

topics = {}
for i, meta in bullets.items():
    parts = split_topics(i,meta['source'])
    for j, part in enumerate(parts):
        key = str(i)+(chr(97+j) if len(parts)>1 else '')
        objectives = sentences(part)
        title = objectives[0].split(' — ')[0].rstrip('.')
        topics[key] = dict(id=f'T{int(i):03}'+key[len(str(i)):],title=title,objectives=objectives,**meta)

def expand(refs):
    if refs != '-':
        for ref in refs.split(','):
            if '-' in ref:
                a,b = map(int,ref.split('-'))
                yield from map(str, range(a,b+1))
            else:
                yield ref

assigned = set()
for entry in (ROOT / 'mappings.txt').read_text().splitlines():
    if entry.startswith('#') or not entry:
        continue
    index, refs, rest = entry.split(' ',2)
    index = int(index)
    keys = list(expand(refs))
    if index > len(chapters):
        t = topics[keys[0]]
        chapters.append(dict(id=f'C{index:03}',subject=t['subject'],system=t['system'],
                             title=rest,topics=[],line=t['line'],priority='Reserve',points=0,supplemental=True))
    c = chapters[index-1]
    for key in keys:
        t = topics[key]
        assert key not in assigned and all(t[k]==c[k] for k in ('subject','system')), (c['title'],key)
        assigned.add(key)
        c['topics'].append(t)
    if c.get('supplemental'):
        continue
    qs = [q for q in questions if q['chapterId']==c['id']]
    for q, ref in zip(qs,rest.split(),strict=True):
        key = ref.rstrip('?')
        assert key in keys or key=='-', (index,ref)
        q['topicId'] = None if key=='-' else topics[key]['id']
        q['flag'] = ('No unambiguous topic in this chapter’s syllabus.' if key=='-' else
                     'Mixed or partial match. Review the primary topic.' if ref.endswith('?') else '')
assert assigned==topics.keys(),topics.keys()-assigned
assert len({q['id'] for q in questions})==len(questions)==411
assert len(bullets)==252 and len(practicals)==19 and len(chapters)==97
data = dict(chapters=chapters,questions=questions,practicals=practicals,files=files)
(ROOT / 'data.js').write_text('window.DATA='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(topics),'topics',sum(len(t['objectives']) for t in topics.values()),'study statements')
print(sum(bool(q['flag']) for q in questions),'flagged',sum(q['topicId'] is None for q in questions),'without topic')
