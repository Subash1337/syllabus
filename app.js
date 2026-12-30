'use strict'
const $ = (s) => document.querySelector(s)
const { chapters: C, questions: Q, practicals: P } = DATA
const board = Q.filter((q) => q.kind === 'BOARD')
const topics = (cs) => cs.flatMap((c) => c.topics)
const T = topics(C)
const subjects = [...new Set(C.map((c) => c.subject))]
const systems = ['General', 'MSK', 'Neuro'],
  names = ['General', 'Musculoskeletal', 'Neurosensory']
const colors = ['#85e4c7', '#b19afa', '#f7b77c']
const subjectIcons = [
  'bone',
  'activity',
  'pill',
  'microscope',
  'flask-conical',
  'bug',
]
const subjectColors = [
  '#86d8ff',
  '#f59baf',
  '#b5a2ff',
  '#ffbb83',
  '#86e4c6',
  '#f2d378',
]
const years = [...new Set(board.map((q) => q.year))].sort().reverse()
const pages = [
  'Overview',
  'Chapters',
  'Question bank',
  'OSPE / OSKEY',
  'Progress',
]
const navIcons = [
  'layout-dashboard',
  'book-open',
  'files',
  'scan-line',
  'chart-no-axes-combined',
]
const states = ['Not Started', 'Studied', 'Needs Revision', 'Exam Ready']
const types = [
  'Image spotter',
  'Viva',
  'Clinical case',
  'Specimen identification',
  'Practical station',
]
const files = [
  'Master_Import.md',
  'High_Yield_Chapters.pdf',
  'Last_Day.pdf',
  'Predicted_Questions.md',
  'Predicted_Questions.pdf',
  'Six_Mock_Papers.pdf',
]
const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const icon = (name, s = 18) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.book}</svg>`
const byId = (id) => C.find((c) => c.id === id)
function read(k, f) {
  try {
    return JSON.parse(localStorage.getItem('medscope-' + k) || 'null') ?? f
  } catch {
    return f
  }
}
let records = read('progress', {})
window.ospe = read('ospe', [])
const progress = (ts) =>
  Math.round(
    (1000 * ts.filter((t) => [1, 3].includes(records[t.id])).length) /
      (ts.length || 1),
  ) / 10
const sum = (qs) => qs.reduce((n, q) => n + q.marks, 0)
function marksText(qs) {
  let total = sum(qs),
    partial = false
  for (let key of new Set(qs.map((q) => q.shared).filter(Boolean))) {
    let group = qs.filter((q) => q.shared === key)
    if (group.length === Q.filter((q) => q.shared === key).length)
      total += group[0].sharedMarks
    else partial = true
  }
  return total + ' marks' + (partial ? ' + shared' : '')
}
const join = (a) => a.join('')
const match = (s, term) =>
  s.toLowerCase().includes((term || '').toLowerCase().trim())
const subjIcon = (s) =>
  `<span class="si" style="color:${subjectColors[subjects.indexOf(s)]}">${icon(subjectIcons[subjects.indexOf(s)], 17)}</span>`
const line = (n) =>
  `<a class="source" target="_blank" href="https://github.com/Subash1337/syllabus/blob/main/sources/IBMS_Master_Import.md?plain=1#L${n}">Master L${n}</a>`
const meter = (p) => `<div class="meter"><i style="width:${p}%"></i></div>`
const nothing =
  '<div class="empty">No matches. Try a different search or clear your filters.</div>'
const waiting =
  '<div class="empty">' +
  icon('scan-line', 24) +
  'Awaiting OSPE resources.</div>'
const modal = $('dialog')
function show(title, html) {
  modal.innerHTML = `<div class="modalhead"><h2>${esc(title)}</h2><button class="bare" aria-label="Close" onclick="modal.close()">${icon('x')}</button></div><div class="modalbody">${html}</div>`
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
modal.onclick = (e) => {
  if (e.target === modal) modal.close()
}
function sources() {
  show(
    'Sources & methods',
    `<div class="notes"><h3>IBMS I · TU / IOM</h3>
 <p>The master reference is a study compilation. It restates questions from scans and supplies page numbers. The original syllabus and exam scans were not included. Line references point to the master file.</p>
 <p>Board papers cover ${years.join(', ')} BS. 2076 and 2082 represent 2076/8 and 2082/08. No 2077 paper was supplied. Internal batches 44–46 are separate. Shared marks count once per complete pair. Forecasts and mocks are excluded.</p>
 <h3>Syllabus volume</h3><p>Chapters combine the master’s analysis groups with supplementary groupings for unmatched syllabus content. Topics follow syllabus bullets, split where they span chapters. Objectives are study statements separated from those bullets, not an official objective count. Practical objectives are listed separately.</p>
 <h3>Priority & coverage</h3><p>Each distinct board year earns 2 points, plus 1 for each year from 2080 to 2082 and 1 per distinct internal batch. First ≥10, Next 6–9, Reserve ≤5. Priority always uses all papers. Coverage counts topics with a linked question in the selection. Review flags indicate uncertain or incomplete matches.</p>
 <h3>Uploaded files</h3>${join(files.map((f) => `<a class="file" href="sources/IBMS_${f}" target="_blank">${icon('file-text')}IBMS_${f}${icon('arrow-up-right', 15)}</a>`))}</div>`,
  )
}
function questionHTML(q) {
  let t = T.find((t) => t.id === q.topicId)
  return `<div class="question"><div class="row"><strong>${q.kind === 'BOARD' ? q.paper + ' BS' : 'Batch ' + q.paper} · Q${q.number}</strong><b>${q.marks ?? q.sharedMarks} marks${q.shared ? ' shared' : ''}</b></div><p>${esc(q.prompt)}</p><small>${esc(q.topic)} · ${q.id} · PDF p. ${q.page} · ${line(q.line)}</small>
 <div class="fine">${q.subject} / ${q.system} / ${esc(byId(q.chapterId).title)}</div>
 ${q.flag ? `<div class="warn">Review · ${esc(q.flag)}</div>` : ''}
 ${t ? `<details data-linked="${t.id}"><summary>Linked topic</summary><div></div></details>` : ''}</div>`
}
function stateSelect(id) {
  return `<select class="state s${records[id] || 0}" aria-label="Study status" data-state="${esc(id)}">${join(states.map((s, i) => `<option value="${i}" ${records[id] === i ? 'selected' : ''}>${s}</option>`))}</select>`
}
function topicHTML(t) {
  return `<div class="topic"><strong>${esc(t.title)}</strong><ul>${join(t.objectives.map((o) => '<li>' + esc(o) + '</li>'))}</ul><div class="row">${stateSelect(t.id)}${line(t.line)}</div></div>`
}
function practicalHTML(q) {
  return `<div class="question"><strong>${esc(q.type)} · ${q.year} BS</strong>${q.image ? `<img loading="lazy" src="${esc(q.image)}" alt="Station image">` : ''}<p>${esc(q.prompt)}</p><small>${esc(q.source)} · p. ${q.page} · ${esc(byId(q.chapterId).title)} ${q.number != null ? ' · Q' + esc(q.number) : ''} ${q.marks != null ? ' · ' + q.marks + ' marks' : ''}</small> ${stateSelect('ospe:' + q.id)}</div>`
}
function openQuestions(ids, title) {
  const qs = [...Q, ...ospe].filter((q) => ids.includes(q.id))
  show(
    title,
    join(qs.map((q) => (q.kind ? questionHTML(q) : practicalHTML(q)))) ||
      nothing,
  )
}
const route = () =>
  Object.fromEntries(new URLSearchParams(location.hash.slice(1)))
let f = route()
history.scrollRestoration = 'manual'
const positions = new Map()
let current = location.hash
function navigate(p, params = {}) {
  modal.close()
  document.body.classList.remove('drawer')
  const hash = '#' + new URLSearchParams({ p, ...params })
  if (hash === location.hash) {
    scrollTo(0, 0)
    return
  }
  location.hash = hash
}
function goChapter(id) {
  navigate(1, { chapter: id })
}
function update(key, value) {
  f[key] = value
  if (!value) delete f[key]
  if (key === 'kind' || (key === 'mode' && value === 'OSPE')) delete f.year
  if (key === 'subject') delete f.chapter
  current = '#' + new URLSearchParams(f)
  history.replaceState(null, '', current)
  render(key === 'q')
}
window.onhashchange = () => {
  positions.set(current, scrollY)
  current = location.hash
  f = route()
  modal.close()
  render()
  scrollTo(0, positions.get(current) || 0)
}
function toggleNav() {
  document.body.classList.toggle(innerWidth <= 900 ? 'drawer' : 'collapsed')
}
function sidebar() {
  const prev = $('aside').scrollTop
  const chosen = byId(f.chapter)?.subject || f.subject
  const opened = [...document.querySelectorAll('aside details[open]')].map(
    (d) => d.dataset.s,
  )
  $('aside').innerHTML =
    `<div class="brand"><svg viewBox="0 0 40 40" width="35" height="35" fill="none"><rect width="40" height="40" rx="12" fill="#8cead0"/><path stroke="#122b27" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" d="M6 21h7l4-11 6 20 4-11h7"/></svg>MedScope<button class="bare mobile" aria-label="Close" onclick="toggleNav()">${icon('x')}</button></div>
 <nav>${join(pages.map((p, i) => `<button onclick="navigate(${i})" class="nav ${(+f.p || 0) === i ? 'active' : ''}">${icon(navIcons[i], 18)}${p}</button>`))}
 <div class="divider"></div><div class="eyebrow">Subjects</div>
 ${join(
   subjects.map(
     (
       s,
     ) => `<details data-s="${s}" ${opened.includes(s) || chosen === s ? 'open' : ''}><summary class="nav ${chosen === s ? 'chosen' : ''}">${subjIcon(s)}${s}${icon('chevron-right', 14)}</summary>
 <button class="sub" onclick="navigate(1,{subject:'${s}'})">All ${s} chapters</button>${join(C.filter((c) => c.subject === s).map((c) => `<button class="sub ${f.chapter === c.id ? 'chosen' : ''}" onclick="goChapter('${c.id}')">${esc(c.title)}</button>`))}</details>`,
   ),
 )}
 </nav><footer><button class="nav" onclick="sources()">${icon('database', 17)}Sources & methods</button><button class="nav" onclick="backup()">${icon('download', 17)}Import & export</button></footer>`
  $('aside').scrollTop = prev
}
function searchAll() {
  show(
    'Search MedScope',
    '<input id="global" placeholder="Search subjects, chapters, topics and questions…"><div id="hits"></div>',
  )
  const box = $('#global')
  box.focus()
  box.oninput = () => {
    const term = box.value
    const cs = C.filter((c) => matchChapter(c, term))
    const qs = term
      ? Q.filter((q) => match(q.topic + ' ' + q.prompt + ' ' + q.id, term))
      : []
    $('#hits').innerHTML =
      (cs.length
        ? `<h4>Chapters · ${cs.length}</h4>` +
          join(cs.map((c) => chapterLink(c)))
        : '') +
        (qs.length
          ? `<h4>Questions · ${qs.length}</h4>` +
            join(
              qs.map(
                (q) =>
                  `<button class="file" onclick="openQuestions(['${q.id}'],'${q.id}')">${esc(q.prompt)}</button>`,
              ),
            )
          : '') || nothing
  }
  box.oninput()
}
function chapterLink(c) {
  return `<button class="file" onclick="goChapter('${c.id}')">${subjIcon(c.subject)}${esc(c.title)} <small>${c.system}</small>${icon('chevron-right', 14)}</button>`
}
document.onkeydown = (e) => {
  if (e.key === '/' && !modal.open && !/INPUT|SELECT/.test(e.target.tagName)) {
    e.preventDefault()
    searchAll()
  }
  if (e.key === 'Escape') document.body.classList.remove('drawer')
}
function select(key, label, options, ico = '') {
  const value = f[key] || ''
  return (
    `<label class="pick">${ico ? icon(ico, 16) : ''}<select aria-label="${label}" onchange="update('${key}',this.value)">` +
    join(
      [['', label], ...options.map((o) => (Array.isArray(o) ? o : [o, o]))].map(
        ([v, t]) =>
          `<option value="${esc(v)}" ${String(v) === value ? 'selected' : ''}>${esc(t)}</option>`,
      ),
    ) +
    `</select>${icon('chevron-down', 14)}</label>`
  )
}
const systemFilter = () =>
  select(
    'system',
    'All systems',
    systems.map((s, i) => [s, names[i]]),
    'layers',
  )
const yearFilter = () =>
  select(
    'year',
    'All years',
    years.map((y) => [y, y + ' BS']),
    'calendar-days',
  )
const subjectFilter = () => select('subject', 'All subjects', subjects)
const head = (title, controls = '') =>
  `<div class="pagehead"><h1>${esc(title)}</h1><div class="controls">${controls}</div></div>`
const seg = (key, opts) =>
  `<div class="seg">${join(opts.map((o) => `<button class="${(f[key] || opts[0]) === o ? 'on' : ''}" onclick="update('${key}','${o}')">${o}</button>`))}</div>`
const scope = (data, s, b) =>
  data.filter((r) => (!s || r.subject === s) && (!b || r.system === b))
const subset = (rows) =>
  scope(rows, f.subject, f.system).filter((r) => !f.year || +f.year === r.year)
const dot = (i) => `<i class="dot" style="background:${colors[i]}"></i>`
const measure = (rows, m) =>
  m === 'Marks'
    ? sum(rows)
    : m === 'Topics'
      ? topics(rows).length
      : m === 'Objectives'
        ? topics(rows).reduce((n, t) => n + t.objectives.length, 0)
        : rows.length
const titleOf = (s, b) =>
  [s, names[systems.indexOf(b)]].filter(Boolean).join(' · ')
function dataset(m) {
  if (m === 'OSPE') return subset(ospe)
  return ['Questions', 'Marks'].includes(m)
    ? subset(board)
    : scope(C, f.subject, f.system)
}
function drill(m, s = '', b = '') {
  const data = scope(dataset(m), s, b)
  const title = titleOf(s, b) || m
  if (['Questions', 'Marks', 'OSPE'].includes(m))
    return openQuestions(
      data.map((q) => q.id),
      title,
    )
  show(
    title,
    join(
      data.map(
        (c) =>
          chapterLink(c) +
          `<small>${c.topics.length} topics · ${measure([c], 'Objectives')} objectives</small>`,
      ),
    ),
  )
}
function metric(label, n, sub, ico, col, click) {
  return `<button class="panel kpi" onclick="${click}"><div class="row"><span>${label}</span><i style="color:${col}">${icon(ico, 19)}</i></div><strong>${n}</strong><small>${sub}</small></button>`
}
function overview() {
  const cs = scope(C, null, f.system),
    qs = subset(board),
    ts = topics(cs)
  const m = f.metric || 'Questions',
    data = dataset(m)
  const bars = subjects.map((s) => measure(scope(data, s), m))
  const max = Math.max(...bars, 1)
  const count = sum(qs)
  const distribution = systems.map((b) => sum(scope(qs, null, b)))
  let offset = 0
  const ring = join(
    distribution.map((v, i) => {
      const part = (v / count) * 100,
        start = offset
      offset += part
      return v
        ? `<circle class="slice" tabindex="0" role="button" aria-label="${names[i]} · ${v} marks" onclick="drill('Marks','','${systems[i]}')" onkeydown="if(event.key==='Enter')this.onclick()" cx="60" cy="60" r="51" stroke="${colors[i]}" pathLength="100" stroke-dasharray="${part === 100 ? 100 : part - 0.55} 100" stroke-dashoffset="-${start}"><title>${names[i]} · ${v} marks</title></circle>`
        : ''
    }),
  )
  const metricFilter = select('metric', 'Questions', [
    'Marks',
    'Chapters',
    'Topics',
    'Objectives',
    'OSPE',
  ])
  const breakDown = `<section class="panel chart"><div class="row"><h2>Subject comparison</h2>${metricFilter}</div>
 ${
   m === 'OSPE' && !ospe.length
     ? waiting
     : `<div class="legend">${join(names.map((n, i) => `<button onclick="drill('${m}','','${systems[i]}')">${dot(i)}${n}</button>`))}</div>
 <div class="bars">${join(
   subjects.map(
     (s, j) =>
       `<div class="barrow"><button class="subject" onclick="drill('${m}','${s}')">${s}</button><div class="track">${join(
         systems.map((b, i) => {
           const v = measure(scope(data, s, b), m)
           return v
             ? `<button style="width:${(v / max) * 100}%;background:${colors[i]}" onclick="drill('${m}','${s}','${b}')" aria-label="${s} ${b} ${v} ${m}"><span>${titleOf(s, b)} · ${v} ${m.toLowerCase()}</span></button>`
             : ''
         }),
       )}</div><b>${bars[j]}</b></div>`,
   ),
 )}</div>`
 }</section>`
  const highlights = cs
    .filter((c) => qs.some((q) => q.chapterId === c.id))
    .sort((a, b) => b.points - a.points || chapterMarks(b) - chapterMarks(a))
    .slice(0, 3)
  return (
    head('Syllabus overview', systemFilter() + yearFilter()) +
    `<section class="metrics">
 ${metric('Chapters', cs.length, ts.length + ' syllabus topics', 'book-open', colors[0], "drill('Chapters')")}
 ${metric('Board questions', qs.length, 'Across ' + new Set(qs.map((q) => q.year)).size + ' board paper' + (f.year ? '' : 's'), 'files', colors[1], "drill('Questions')")}
 ${metric('Total marks', count, 'Board exams only', 'chart-column', '#8fcaff', "drill('Marks')")}
 ${metric('Study progress', progress(ts) + '%', meter(progress(ts)), 'target', colors[2], "navigate(4,{system:'" + (f.system || '') + "'})")}
 </section>
 <div class="charts">${breakDown}
 <section class="panel chart"><div class="row"><h2>Marks by system</h2><button class="bare" aria-label="View marks heatmap" onclick="document.getElementById('heat').scrollIntoView({behavior:'smooth'})">${icon('table-2', 17)}</button></div>
 <div class="ringarea"><div class="ring"><svg viewBox="0 0 120 120">${ring}</svg><button onclick="drill('Marks')"><strong>${count}</strong><small>Marks</small></button></div>
 <div class="key">${join(distribution.map((v, i) => `<button onclick="drill('Marks','','${systems[i]}')" ${!v ? 'disabled' : ''}>${dot(i)}${names[i]}<b>${v}</b><small>${Math.round((100 * v) / count)}%</small></button>`))}</div></div></section></div>
 <div class="sectionhead"><h2>${highlights.every((c) => c.priority === 'First') ? 'High-priority chapters' : 'Top chapters'}</h2><button class="link" onclick="navigate(1,{system:'${f.system || ''}',year:'${f.year || ''}'})">All chapters ${icon('arrow-right', 16)}</button></div>
 <div class="grid">${join(highlights.map((c) => card(c, qsFor(c), 'Marks', f.year)))}</div>
 ${heatmap()}
 <button class="panel practicalBanner" onclick="navigate(3)">${icon('scan-line')} OSPE / OSKEY <small>${ospe.length ? ospe.length + ' practical questions' : 'Awaiting OSPE resources.'}</small>${icon('chevron-right')}</button>`
  )
}
function heatmap() {
  const m = f.heat || 'Marks',
    data = dataset(m)
  const max = Math.max(
    1,
    ...subjects.flatMap((s) =>
      systems.map((b) => measure(scope(data, s, b), m)),
    ),
  )
  return `<section class="panel chart heat" id="heat"><div class="row"><h2>Subject × system</h2>${select('heat', 'Marks', ['Questions', 'Chapters', 'Topics', 'Objectives'])}</div>
 <div class="matrix"><small>Subject</small>${join(systems.map((b) => '<small>' + b + '</small>'))}${join(
   subjects.map(
     (s) =>
       `<span>${s}</span>` +
       join(
         systems.map((b) => {
           const n = measure(scope(data, s, b), m)
           return `<button style="background:rgba(111,225,192,${(n / max) * 0.64 + 0.05})" title="${titleOf(s, b)} · ${n} ${m}" onclick="drill('${m}','${s}','${b}')" ${!n ? 'disabled' : ''}>${n}</button>`
         }),
       ),
   ),
 )}</div></section>`
}
const qsFor = (c) =>
  Q.filter((q) => q.chapterId === c.id && (!f.year || q.year === +f.year))
const chapterMarks = (c) => sum(qsFor(c).filter((q) => q.kind === 'BOARD'))
const matchChapter = (c, v) =>
  !v ||
  match(
    [
      c.subject,
      c.title,
      c.system,
      ...c.topics.map((t) => t.source),
      ...Q.filter((q) => q.chapterId === c.id).map((q) => q.topic),
    ].join(' '),
    v,
  )
const searchBox = (label) =>
  `<label class="field">${icon('search', 16)}<input id="query" placeholder="${label}" value="${esc(f.q)}" oninput="update('q',this.value)"></label>`
const clear = () =>
  `<button class="link" onclick="navigate(${+f.p || 0})">Reset</button>`
function chaptersPage() {
  let chosen = byId(f.chapter)
  let cs = scope(C, f.subject, f.system).filter(
    (c) =>
      (!chosen || chosen === c) &&
      (!f.priority ||
        (c.supplemental ? 'Unranked' : c.priority) === f.priority) &&
      matchChapter(c, f.q) &&
      (!f.year || qsFor(c).length) &&
      (!f.min || chapterMarks(c) >= +f.min),
  )
  cs.sort((a, b) =>
    f.sort === 'Title'
      ? a.title.localeCompare(b.title)
      : f.sort === 'Most marks'
        ? chapterMarks(b) - chapterMarks(a)
        : f.sort === 'Most topics'
          ? b.topics.length - a.topics.length
          : f.sort === 'Syllabus order'
            ? 0
            : b.points - a.points || chapterMarks(b) - chapterMarks(a),
  )
  return (
    head(
      chosen ? chosen.subject : 'Chapters',
      seg('mode', ['Marks', 'Frequency', 'OSPE']),
    ) +
    `<div class="controls filters">${
      chosen
        ? `<button class="link" onclick="navigate(1,{subject:'${chosen.subject}'})">${icon('arrow-left', 15)} All ${chosen.subject}</button>`
        : searchBox('Search topics or chapters') +
          subjectFilter() +
          systemFilter() +
          select('priority', 'All priorities', [
            'First',
            'Next',
            'Reserve',
            'Unranked',
          ]) +
          select(
            'min',
            'Board marks',
            [1, 5, 10, 15, 20].map((n) => [n, n + '+ marks']),
          )
    }${f.mode === 'OSPE' ? '' : yearFilter()}${clear()}</div>
 <div class="sectionhead"><small>${cs.length} chapter${cs.length === 1 ? '' : 's'} · ${topics(cs).length} topics · ${measure(cs, 'Objectives')} objectives</small>${chosen ? '' : select('sort', 'Priority', ['Most marks', 'Most topics', 'Title', 'Syllabus order'])}</div>
 <div class="grid ${chosen ? 'single' : ''}">${join(cs.map((c) => card(c, qsFor(c), f.mode || 'Marks', f.year))) || nothing}</div>
 ${
   chosen
     ? `<div class="sectionhead">${join(
         [-1, 1].map((d) => {
           let c = C[C.indexOf(chosen) + d]
           return c
             ? `<button class="link" onclick="goChapter('${c.id}')">${d < 0 ? '← Previous' : 'Next →'} · ${esc(c.title)}</button>`
             : '<span></span>'
         }),
       )}</div>`
     : ''
 }`
  )
}
function bank() {
  const rows = subset(Q).filter(
    (q) =>
      (!f.kind || q.kind === f.kind) &&
      (!f.flag || (f.flag === 'Review' ? q.flag : !q.topicId)) &&
      match(
        [q.id, q.topic, q.prompt, q.paper, byId(q.chapterId).title].join(' '),
        f.q,
      ),
  )
  return (
    head(
      'Question bank',
      select('kind', 'All papers', [
        ['BOARD', 'Board'],
        ['INTERNAL', 'Internal'],
      ]),
    ) +
    `<div class="controls filters">${
      searchBox('Search questions, IDs, batches') +
      subjectFilter() +
      systemFilter() +
      (f.kind === 'INTERNAL' ? '' : yearFilter()) +
      select('flag', 'All mappings', [
        ['Review', 'Needs review'],
        ['None', 'Unclassified topic'],
      ]) +
      clear()
    }</div>
 <div class="sectionhead"><h2>${rows.length} questions</h2><small>${marksText(rows)} · ${rows.filter((q) => q.flag).length} for review</small></div>
 <p class="helper">Prompts restated in the master reference. Page numbers refer to the original exam PDFs.</p>
 <div class="panel list">${join(rows.map(questionHTML)) || nothing}</div>`
  )
}
function practicals() {
  let rows = scope(ospe, f.subject, f.system).filter(
    (q) => (!f.type || q.type === f.type) && match(q.prompt, f.q),
  )
  return (
    head(
      'OSPE / OSKEY',
      `<button class="btn" onclick="backup()">${icon('upload', 16)} Import resources</button>`,
    ) +
    `<div class="controls filters">${searchBox('Search practicals') + subjectFilter() + systemFilter() + select('type', 'All types', types) + clear()}</div>
 <div class="panel list">${ospe.length ? join(rows.map(practicalHTML)) || nothing : waiting}</div>
 <div class="sectionhead"><h2>Practical objectives</h2><small>${progress(P)}% progress</small></div>
 <div class="panel list">${join(P.filter((t) => !f.subject || t.subject === f.subject).map((t) => `<div class="question"><strong>${t.subject}</strong><p>${esc(t.title)}</p><div class="row">${stateSelect(t.id)}${line(t.line)}</div></div>`))}</div>`
  )
}
function tracker() {
  const cs = scope(C, f.subject, f.system)
  return (
    head(
      'Study progress',
      `<button class="btn" onclick="backup()">${icon('download', 16)} Import & export</button>`,
    ) +
    `<p class="helper">Studied and Exam Ready count toward theory progress. Saved on this browser. Practical progress is separate.</p>
 <section class="panel chart"><div class="row"><h2>Overall progress</h2><strong>${progress(T)}%</strong></div>${meter(progress(T))}
 <div class="controls">${join(states.map((s, i) => `<button onclick="update('status','${i}')" class="btn s${i}">${s} · ${T.filter((t) => (records[t.id] || 0) === i).length}</button>`))}</div>
 <div class="subjectprogress">${join(
   subjects.map((s) => {
     const ts = topics(scope(C, s))
     return `<button onclick="update('subject','${s}')"><div class="row">${subjIcon(s)}${s}<small>${progress(ts)}%</small></div>${meter(progress(ts))}</button>`
   }),
 )}</div></section>
 <div class="controls filters">${
   searchBox('Search syllabus') +
   subjectFilter() +
   systemFilter() +
   select(
     'status',
     'All statuses',
     states.map((s, i) => [i, s]),
   ) +
   clear()
 }</div>
 <div class="panel list">${
   join(
     cs.map((c) => {
       const ts = c.topics.filter(
         (t) =>
           (!f.status || (records[t.id] || 0) === +f.status) &&
           match(c.title + ' ' + t.source, f.q),
       )
       return ts.length
         ? `<details data-tracker="${c.id}"><summary>${subjIcon(c.subject)}<span>${esc(c.title)} <small>· ${c.system}</small></span><small>${progress(c.topics)}%</small>${icon('chevron-down', 16)}</summary>${join(ts.map(topicHTML))}</details>`
         : ''
     }),
   ) || nothing
 }</div>`
  )
}
function render(typing = false) {
  if (
    ![
      'Questions',
      'Marks',
      'Topics',
      'Chapters',
      'Objectives',
      'OSPE',
    ].includes(f.metric)
  )
    delete f.metric
  if (
    !['Questions', 'Marks', 'Topics', 'Chapters', 'Objectives'].includes(f.heat)
  )
    delete f.heat
  if (!systems.includes(f.system)) delete f.system
  if (!years.includes(+f.year)) delete f.year
  const pos = typing ? $('#query')?.selectionStart : null
  const open = [
    ...document.querySelectorAll('details[data-tracker][open]'),
  ].map((d) => d.dataset.tracker)
  if (!typing) sidebar()
  $('main').innerHTML = (
    [overview, chaptersPage, bank, practicals, tracker][+f.p] || overview
  )()
  for (let id of open) {
    let d = $('[data-tracker="' + id + '"]')
    if (d) d.open = true
  }
  if (typing && $('#query')) {
    $('#query').focus({ preventScroll: true })
    $('#query').setSelectionRange(pos, pos)
  }
}
document.addEventListener(
  'toggle',
  (e) => {
    const id = e.target.dataset?.linked
    if (id && e.target.open)
      e.target.lastElementChild.innerHTML = topicHTML(
        T.find((t) => t.id === id),
      )
  },
  true,
)
document.addEventListener('change', (e) => {
  const key = e.target.dataset.state
  if (!key) return
  const next = { ...records, [key]: +e.target.value }
  try {
    localStorage.setItem('medscope-progress', JSON.stringify(next))
  } catch {
    e.target.value = records[key] || 0
    alert('Browser storage unavailable. Progress was not saved.')
    return
  }
  records = next
  modal.querySelectorAll('[data-state]').forEach((s) => {
    if (s.dataset.state === key) {
      s.value = records[key]
      s.className = 'state s' + records[key]
    }
  })
  if (+f.p === 2) {
    document.querySelectorAll('main [data-state]').forEach((s) => {
      if (s.dataset.state === key) {
        s.value = records[key]
        s.className = 'state s' + records[key]
      }
    })
  } else render()
})
$('#toggle').innerHTML = icon('panel-left', 19)
$('#info').innerHTML = icon('circle-help', 20)
$('.search').innerHTML =
  icon('search', 16) + '<span>Search anything...</span><kbd>/</kbd>'
render()
