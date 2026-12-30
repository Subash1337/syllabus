// Keep question and progress imports independent. Each operation writes one key.
;(() => {
  const key = (name) => 'medscope-' + name
  const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
  const require = (ok, message) => {
    if (!ok) throw new Error(message)
  }
  const isText = (v) => typeof v === 'string' && v.trim().length > 0

  function download(name, data) {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    )
    const link = document.createElement('a')
    link.download = key(name) + '.json'
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }

  function station(input, index) {
    const check = (ok, msg) =>
      require(ok, 'Question ' + (index + 1) + ' · ' + msg)
    check(object(input), 'Expected a JSON object.')
    const {
      id,
      chapterId,
      topicId,
      year,
      type,
      prompt,
      source,
      page,
      image,
      marks,
      number,
    } = input
    check(
      isText(id) &&
        /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(id) &&
        !Q.some((q) => q.id === id),
      'Use a unique station ID distinct from theory questions.',
    )
    const c = byId(chapterId)
    check(
      c && c.topics.some((t) => t.id === topicId),
      'Check the chapter and topic IDs against the downloaded topic list.',
    )
    check(
      (input.subject === undefined || input.subject === c.subject) &&
        (input.system === undefined || input.system === c.system),
      'Subject or system disagrees with chapter.',
    )
    check(types.includes(type), 'Unknown station type. See the format guide.')
    check(
      Number.isInteger(year) && year >= 2000 && year <= 2199,
      'Enter the four-digit BS year.',
    )
    check(
      isText(prompt) && isText(source),
      'Provide the question and source filename.',
    )
    check(
      Number.isSafeInteger(page) && page >= 1,
      'Enter a positive source page.',
    )
    check(
      marks == null || (Number.isFinite(marks) && marks >= 0),
      'Invalid marks.',
    )
    check(
      number == null || isText(number) || Number.isSafeInteger(number),
      'Invalid printed identifier.',
    )
    check(
      image == null ||
        (isText(image) &&
          /^sources\/(?:[\w-]+\/)*[\w -][\w .-]*\.(?:png|jpe?g|webp|gif)$/i.test(
            image,
          )),
      'Image must be a PNG, JPG, WebP or GIF under sources/.',
    )
    return {
      id,
      chapterId,
      topicId,
      subject: c.subject,
      system: c.system,
      year,
      type,
      prompt,
      source,
      page,
      image,
      marks,
      number,
    }
  }

  function importStations(data) {
    const list = Array.isArray(data) ? data : data?.ospe
    require(Array.isArray(list) &&
      list.length, 'Select a JSON list of practical questions.')
    const seen = new Map(window.ospe.map((q) => [q.id, q]))
    for (const row of list.map(station)) {
      const prev = seen.get(row.id)
      require(!prev ||
        JSON.stringify(prev) ===
          JSON.stringify(row), 'Different content for ID ' +
        row.id +
        '. Resolve the conflict before importing.')
      seen.set(row.id, row)
    }
    const next = [...seen.values()]
    const added = next.length - window.ospe.length
    localStorage.setItem(key('ospe'), JSON.stringify(next))
    window.ospe = next
    return (
      'Added ' +
      added +
      ' practical questions. Skipped ' +
      (list.length - added) +
      ' duplicates.'
    )
  }

  function importProgress(data) {
    require(object(data) &&
      object(data.progress), 'Select a MedScope progress export.')
    const ids = new Set(
      [...T, ...P]
        .map((t) => t.id)
        .concat(window.ospe.map((q) => 'ospe:' + q.id)),
    )
    const entries = Object.entries(data.progress)
    let conflicts = 0
    for (const [id, value] of entries) {
      require(ids.has(id), 'Unknown ID ' +
        id +
        '. Import the corresponding practical questions first.')
      require(Number.isInteger(value) &&
        value >= 0 &&
        value < states.length, 'Invalid state for ' + id)
      if (records[id] != null && records[id] !== value) conflicts++
    }
    if (
      conflicts &&
      !confirm(
        'Update ' +
          conflicts +
          ' existing study states with values from this backup?',
      )
    ) {
      return 'Import cancelled. Progress unchanged.'
    }
    const next = { ...records, ...data.progress }
    localStorage.setItem(key('progress'), JSON.stringify(next))
    records = next
    return 'Imported ' + entries.length + ' study states.'
  }

  window.backup = function () {
    show(
      'Import & export',
      `<div class="notes">
      <h3>Study progress</h3>
      <p>Save topic and practical progress as JSON. Import merges saved states and asks before replacing a different state.</p>
      <button class="btn" id="save-progress">Export progress</button>
      <button class="btn" id="load-progress">Import progress</button>
      <h3>OSPE / OSKEY</h3>
      <p>Import practical questions before restoring their progress. New IDs are added and identical records are skipped. Theory data and progress stay unchanged.</p>
      <button class="btn" id="load-ospe">Import questions</button>
      ${window.ospe.length ? '<button class="btn" id="save-ospe">Export questions</button>' : ''}
      <p><button class="btn" id="topic-list">Download topic IDs</button>
      <a class="source" href="PRACTICALS.md" target="_blank">JSON format guide</a></p>
      <input hidden type="file" accept=".json,application/json" id="medscope-file">
      <p role="status" id="import-result"></p></div>`,
    )
    $('#save-progress').onclick = () =>
      download('progress', { progress: records })
    if (window.ospe.length)
      $('#save-ospe').onclick = () => download('ospe', { ospe: window.ospe })
    $('#topic-list').onclick = () =>
      download(
        'topics',
        C.flatMap((c) =>
          c.topics.map((t) => ({
            subject: c.subject,
            system: c.system,
            chapterId: c.id,
            chapter: c.title,
            topicId: t.id,
            topic: t.title,
          })),
        ),
      )
    const input = $('#medscope-file')
    const result = $('#import-result')
    function choose(action) {
      input.value = ''
      input.onchange = async () => {
        const file = input.files[0]
        if (!file) return
        try {
          const data = JSON.parse(await file.text())
          if (!input.isConnected || !modal.open) return
          const message = action(data)
          render()
          window.backup()
          $('#import-result').textContent = message
        } catch (error) {
          result.textContent =
            error instanceof SyntaxError
              ? 'Invalid JSON file.'
              : error.name === 'QuotaExceededError'
                ? 'Browser storage is full. No changes saved.'
                : error.message
        }
      }
      input.click()
    }
    $('#load-progress').onclick = () => choose(importProgress)
    $('#load-ospe').onclick = () => choose(importStations)
  }
})()
