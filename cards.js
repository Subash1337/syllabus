// Bars share a common scale across chapters, including when the user filters.
;(() => {
  const expanded = new Set()
  const sum = (rows) => rows.reduce((n, q) => n + q.marks, 0)
  const years = (rows) =>
    [...new Set(rows.map((q) => q.year))].sort((a, b) => a - b)
  const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's')
  let theory, stations
  function scale(rows) {
    const groups = new Map()
    for (const q of rows) {
      const key = q.chapterId + ':' + q.year
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(q)
    }
    const values = Array.from(groups.values())
    return {
      years: years(rows),
      count: rows.length,
      source: rows,
      marks: Math.max(1, ...values.map(sum)),
      frequency: Math.max(1, ...values.map((g) => g.length)),
    }
  }

  function plot(rows, mode, selected) {
    const practical = mode === 'OSPE'
    const axis = practical ? stations : theory
    const marks = mode === 'Marks'
    const top = marks ? axis.marks : axis.frequency
    const unit = practical ? 'practical' : 'question'
    const cols = axis.years.map((year) => {
      const qs = rows.filter((q) => q.year === year)
      const inactive =
        !practical && axis.years.includes(+selected) && +selected !== year
      const value = marks ? sum(qs) : qs.length
      const label =
        year +
        ' · ' +
        (inactive
          ? 'Filtered out'
          : plural(qs.length, unit) +
            (practical ? '' : ' · ' + plural(sum(qs), 'mark')))
      return `<button type="button" class="cc-col" aria-label="${label}" data-cc-ids="${encodeURIComponent(JSON.stringify(qs.map((q) => q.id)))}"
        data-cc-year="${year}" ${qs.length ? '' : 'disabled'}>
        <span class="cc-bar${value / top < 0.3 ? ' cc-small' : ''}" style="height:${(value / top) * 100}%"><b>${inactive ? '–' : value || ''}</b></span>
        <span class="cc-year">${String(year).slice(-2)}</span><span aria-hidden="true" class="cc-tip">${label}</span>
      </button>`
    })
    const metric = marks
      ? 'Board marks'
      : practical
        ? 'Practical questions'
        : 'Board questions'
    return `<div class="cc-plot" role="group" aria-label="${metric} by year, BS">${cols.join('')}</div>`
  }

  // Keep collapsed questions and their topic controls out of the DOM.
  const sectionContent = new Map()
  function section(id, key, label, render, trailing = '') {
    const attr = esc(id + ':' + key)
    sectionContent.set(id + ':' + key, render)
    return `<details data-cc="${attr}" ${expanded.has(id + ':' + key) ? 'open' : ''}>
      <summary>${label}${trailing}${icon('chevron-down', 15)}</summary>
      <div class="cc-body">${expanded.has(id + ':' + key) ? render() : ''}</div>
    </details>`
  }

  window.card = function (c, questions, mode = 'Marks', selected = '') {
    const practical = mode === 'OSPE'
    if (!theory)
      theory = scale(DATA.questions.filter((q) => q.kind === 'BOARD'))
    const ospe = window.ospe || []
    if (
      practical &&
      (stations?.source !== ospe || stations.count !== ospe.length)
    )
      stations = scale(ospe)
    const rows = practical
      ? ospe.filter((q) => q.chapterId === c.id)
      : questions.filter((q) => q.kind === 'BOARD')
    const internals = questions.filter((q) => q.kind === 'INTERNAL')
    const topics = c.topics.length
    const objectives = c.topics.reduce(
      (total, t) => total + t.objectives.length,
      0,
    )
    const covered = c.topics.filter((t) =>
      rows.some((q) => q.topicId === t.id),
    ).length
    const coverage = topics ? Math.round((covered / topics) * 100) + '%' : '—'
    const assessment = practical ? 'Practical' : 'Board'
    const yearsTotal = practical ? stations.years.length : theory.years.length
    const priority = c.supplemental ? 'Unranked' : c.priority || 'Unranked'
    const reason =
      c.supplemental || c.points == null
        ? 'No source priority'
        : c.points +
          ' points across all papers. Two per distinct board year, one extra per 2080–2082 year and one per internal batch. First ≥10, Next 6–9, Reserve ≤5. Master reference, line ' +
          c.line
    const tip = topics
      ? covered +
        ' of ' +
        topics +
        ' syllabus topics linked to ' +
        assessment.toLowerCase() +
        ' questions'
      : ''
    const stats = `<div class="cc-stats" title="${esc(tip)}">
      <span>${topics ? plural(topics, 'topic') + ' · ' + plural(objectives, 'objective') : 'No directly mapped syllabus topics'}</span>
      ${topics ? '<span>' + coverage + ' covered</span>' : ''}
    </div>`
    const count = practical
      ? plural(rows.length, 'practical question')
      : plural(rows.length, 'board question')
    const records = rows.length
      ? section(
          c.id,
          practical ? 'ospe' : 'board',
          count,
          () =>
            rows
              .map((q) => (practical ? practicalHTML(q) : questionHTML(q)))
              .join(''),
          practical ? '' : `<span>${plural(sum(rows), 'mark')}</span>`,
        )
      : practical && !ospe.length
        ? ''
        : `<div class="cc-no-records">${count}${practical ? '' : '<span>0 marks</span>'}</div>`
    const internal =
      !practical && internals.length
        ? section(
            c.id,
            'internal',
            plural(internals.length, 'internal question'),
            () => internals.map((q) => questionHTML(q)).join(''),
            `<span>${marksText(internals)}</span>`,
          )
        : ''
    const syllabus = topics
      ? section(
          c.id,
          'topics',
          'Syllabus topics',
          () => c.topics.map((t) => topicHTML(t)).join(''),
          `<span class="cc-progress">${progress(c.topics)}% progress</span>`,
        )
      : ''
    const recurrence =
      practical && !ospe.length
        ? ''
        : ` · ${years(rows).length}/${yearsTotal} ${practical ? 'years' : 'board papers'}`
    return `<article id="chapter-${esc(c.id)}" data-chapter="${esc(c.id)}" class="cc-card">
      <div class="cc-main">
        <div class="cc-meta">
          <span><b class="cc-${esc(priority)}" title="${esc(reason)}">${esc(priority)}</b>${recurrence}</span>
          <span>${esc(c.subject)} · ${esc(c.system)}</span>
        </div>
        <h3>${esc(c.title)}</h3>
        ${
          practical && !ospe.length
            ? '<div class="cc-wait">Awaiting OSPE resources.</div>' +
              (topics
                ? plural(topics, 'topic') +
                  ' · ' +
                  plural(objectives, 'objective')
                : '')
            : plot(rows, mode, selected) + stats
        }
      </div>
      ${records}${internal}${syllabus}
    </article>`
  }

  document.addEventListener(
    'toggle',
    (e) => {
      const key = e.target.dataset?.cc
      if (key && e.target.isConnected) {
        if (e.target.open) {
          expanded.add(key)
          const body = e.target.querySelector('.cc-body')
          if (!body.hasChildNodes()) body.innerHTML = sectionContent.get(key)()
        } else expanded.delete(key)
      }
    },
    true,
  )

  document.addEventListener('click', (e) => {
    const col = e.target.closest('button.cc-col:not(:disabled)')
    if (!col) return
    const article = col.closest('.cc-card')
    openQuestions(
      JSON.parse(decodeURIComponent(col.dataset.ccIds)),
      article.querySelector('h3').textContent + ' · ' + col.dataset.ccYear,
    )
  })
})()
