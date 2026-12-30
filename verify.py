"""Audit the static dataset against the supplied master, independent of extract.py.

Run python verify.py. This checks transcription and internal consistency, not
whether the master faithfully transcribed unavailable scans or the correctness
of a medical interpretation.
"""
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
SYSTEMS = ('General', 'MSK', 'Neuro')
BOARD = ('2082', '2081', '2080', '2079', '2078', '2076', '2075', '2074')
# The source register at the end of the master names the original page ranges.
PAGES = {year: (2*i+1, 2*i+2) for i, year in enumerate(BOARD)}
PAGES.update({f'{batch} {system}': (2*i+1, 2*i+2)
              for batch in (44, 45) for i, system in enumerate(SYSTEMS)})
PAGES['46 MSK'] = (1, 2)


def check(actual, expected, label):
    if actual != expected:
        raise ValueError(f'{label}: expected {expected!r}, found {actual!r}')


def unique(rows, key):
    index = {row[key]: row for row in rows}
    check(len(index), len(rows), f'unique {key} values')
    return index


def cells(line):
    return [cell.strip() for cell in line.strip('|').split('|')]


def check_statements(source, topics, line):
    # Seven bullets were partitioned across multiple historical chapters.
    if len(topics) == 1:
        check(' '.join(topics[0]['objectives']), source, line)
        return

    def words(text):
        return Counter(w for w in re.findall(r'\w+', text.lower()) if w != 'and')

    expected = words(source)
    if source.startswith('Poliovirus,'):
        # Each virus inherits the same objectives listed after the dash.
        common = words(source.split(' — ')[1])
        expected += common + common
    actual = words(' '.join(s for t in topics for s in t['objectives']))
    check(actual, expected, line)


def verify():
    master = (ROOT / 'sources/IBMS_Master_Import.md').read_text(encoding='utf8')
    script = (ROOT / 'data.js').read_text(encoding='utf8')
    data = json.loads(script[script.index('{'):script.rindex('}')+1])
    files = unique(data['files'], 'sha256')
    hashes = {sha256(f.read_bytes()).hexdigest() for f in (ROOT / 'sources').iterdir()
              if f.suffix.lower() in ('.md', '.pdf')}
    check(set(files), hashes, 'source file coverage')
    for digest, record in files.items():
        check(sha256((ROOT / 'sources' / record['name']).read_bytes()).hexdigest(),
              digest, record['name'])
    chapters = unique(data['chapters'], 'id')
    questions = unique(data['questions'], 'id')
    topics = [t for c in chapters.values() for t in c['topics']]
    unique(topics, 'id')
    check(len(topics), 260, 'theory topics')
    check(sum(len(t['objectives']) for t in topics), 551, 'study statements')
    practicals = unique(data['practicals'], 'line')
    unique(data['practicals'], 'id')
    topic_lines = defaultdict(list)
    for t in topics:
        topic_lines[t['line']].append(t)
    check(len(topic_lines), 252, 'distinct syllabus bullets')
    owner = {t['id']: c for c in chapters.values() for t in c['topics']}
    by_chapter = defaultdict(list)
    paper_marks, distribution, shared = Counter(), Counter(), Counter()
    for q in questions.values():
        by_chapter[q['chapterId']].append(q)
        if q['marks'] is None:
            if not shared[q['shared']]:
                paper_marks[q['paper']] += q['sharedMarks']
            shared[q['shared']] += 1
        else:
            paper_marks[q['paper']] += q['marks']
        if q['kind'] == 'BOARD':
            distribution[q['subject'], q['paper'], q['system']] += q['marks']
        if q['topicId'] is None:
            check(bool(q['flag']), True, f"review flag for {q['id']}")
        else:
            check(owner[q['topicId']]['id'], q['chapterId'], q['id'])
    check(shared, {'45 Neuro Q4': 2, '45 Neuro Q9': 2}, 'shared mark pairs')
    check(set(paper_marks), set(PAGES), 'paper roster')
    for paper in PAGES:
        expected = 120 if paper in BOARD else 110 if paper == '46 MSK' else 60
        check(paper_marks[paper], expected, paper)
    check(sum(paper_marks.values()), 960+470, 'board and internal marks')
    check(Counter(q['kind'] for q in questions.values()),
          {'BOARD': 260, 'INTERNAL': 151}, 'record counts')
    check(set(questions), {f'Q{i:03}' for i in range(1,412)}, 'historical IDs')

    mode = None
    source_ids, source_chapters, matrices = set(), set(), set()
    for n, line in enumerate(master.splitlines(), 1):
        if line.startswith('### '):
            mode = None
        if line.startswith('### PRACTICAL · '):
            mode, subject = 'practical', line.split(' · ')[1]
        elif line.startswith('### Board marks by year · '):
            mode, subject = 'matrix', line.split(' · ')[1]
        elif line.startswith('#### SYLLABUS · '):
            mode = 'theory'
            _, subject, block = line.split(' · ')
            system = {'Musculoskeletal':'MSK', 'Neurosensory':'Neuro'}.get(block, block)
        elif line.startswith('#### ') and ' / ' in line:
            mode = 'history'
            subject, system, title = line[5:].split(' / ', 2)
            chapter, = [c for c in chapters.values() if c['line'] == n and c['title'] == title]
            check((chapter['subject'], chapter['system']), (subject, system), n)
            source_chapters.add(chapter['id'])
        elif line.startswith('- ') and mode == 'theory':
            group = topic_lines.pop(n)
            check_statements(line[2:], group, n)
            for topic in group:
                c = owner[topic['id']]
                check((c['subject'], c['system']), (subject, system), n)
                check(topic['source'], line[2:], n)
                check(bool(topic['objectives']) and all(topic['objectives']), True, n)
        elif line.startswith('- ') and mode == 'practical':
            obj = practicals.pop(n)
            check((obj['subject'], obj['title']), (subject, line[2:]), n)
        elif mode == 'matrix' and line.startswith('| 20'):
            year, *marks = cells(line)
            matrices.add((subject, year))
            calculated = [distribution[subject, year, s] for s in SYSTEMS]
            check(calculated + [sum(calculated)], list(map(float, marks)), n)
        elif re.match(r'^\| [A-F] \| ', line):
            _, name, *marks = cells(line)
            totals = [sum(distribution[name, yr, s] for yr in BOARD) for s in SYSTEMS]
            check(totals + [sum(totals)], list(map(float, marks)), n)
        elif mode == 'history' and line.startswith('**') and '— Board ' in line:
            rows = by_chapter.get(chapter['id'], [])
            years = {q['year'] for q in rows if q['kind'] == 'BOARD'}
            batches = {q['paper'][:2] for q in rows if q['kind'] == 'INTERNAL'}
            points = 2*len(years) + sum(y >= 2080 for y in years) + len(batches)
            priority = 'First' if points >= 10 else 'Next' if points >= 6 else 'Reserve'
            check((chapter['points'], chapter['priority']), (points, priority), n)
            check(line.startswith(f'**{priority} · {points} point'), True, n)
            check(set(re.findall(r'20\d\d', line)), set(map(str, years)), n)
            marks = sum(q['marks'] for q in rows if q['kind'] == 'BOARD')
            check(float(re.search(r'([\d.]+) marks', line)[1]), marks, n)
        elif line.startswith('##### ') and mode == 'history':
            kind = line[6:].split(' · ')[0]
        elif re.match(r'^\| Q\d', line):
            check(mode, 'history', n)
            ident, paper, page, number, marks, topic, prompt = cells(line)
            q = questions[ident]
            check(ident in source_ids, False, f'duplicate source ID {ident}')
            source_ids.add(ident)
            expected = dict(id=ident, paper=paper, page=int(page), number=number,
                            year=int(paper) if paper in BOARD else None,
                            marks=None if 'shared' in marks else float(marks), topic=topic, prompt=prompt, line=n,
                            kind=kind, subject=subject, system=system, chapterId=chapter['id'])
            if 'shared' in marks:
                expected.update(shared=f'{paper} Q{number[:-1]}', sharedMarks=float(marks.split()[0]))
            for key, value in expected.items():
                check(q[key], value, f'{ident} {key} at line {n}')
            check(q['page'] in PAGES[paper], True, f'{ident} page range')

    # Crosswalk order follows the master rows, including repeated prompts.
    mapped = set()
    for entry in (ROOT / 'mappings.txt').read_text().splitlines():
        if not entry.strip() or entry.startswith('#'):
            continue
        index, _, *refs = entry.split()
        chapter_id = 'C' + index.zfill(3)
        if chapter_id not in source_chapters:
            continue
        rows = sorted(by_chapter[chapter_id], key=lambda q: q['line'])
        check(len(rows), len(refs), chapter_id)
        for q, ref in zip(rows, refs):
            if ref == '-':
                check(q['topicId'], None, q['id'])
            else:
                number, suffix = re.fullmatch(r'(\d+)([a-z]?)\??', ref).groups()
                check(q['topicId'], 'T' + number.zfill(3) + suffix, q['id'])
            if ref.endswith('?'):
                check(bool(q['flag']), True, q['id'])
            mapped.add(q['id'])
    check(mapped, source_ids, 'crosswalk coverage')
    check(set(by_chapter), source_chapters, 'all historical chapters accounted for')
    check(set(questions), source_ids, 'source coverage')
    check(len(matrices), 6 * len(BOARD), 'subject/year matrices')
    check(len(source_chapters), 87, 'historical chapters')
    check(len(topic_lines), 0, 'extra theory topics')
    check(len(practicals), 0, 'extra practical objectives')
    print(f"Verified {len(chapters)} chapters, {len(topics)} syllabus topics and "
          f"{len(data['practicals'])} practical objectives.")
    print('Verified 260 board records (960 marks) and 151 internal records (470 marks).')
    print('Verified source page ranges, chapter priorities and all 144 annual system cells.')
    print('Flagged for review:', sum(bool(q['flag']) for q in questions.values()))


if __name__ == '__main__':
    verify()
