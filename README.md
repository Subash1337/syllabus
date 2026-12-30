# MedScope · TU/IOM MBBS first year

[Open the dashboard](https://subash1337.github.io/syllabus/)

A static IBMS I syllabus and historical paper explorer for General, Musculoskeletal and Neurosensory systems. Select a chart segment to inspect its source records. Use the sidebar to open a chapter, expand its questions and mark individual topics. Press / to search.

The overview uses board exams. Internal assessments are separate in chapter cards and available alongside boards in the question bank. Use **Needs review** to inspect uncertain topic assignments. The source compilation restates questions. Original exam scans were unavailable.

Progress stays in the current browser. Export it from **Import & export** before clearing site data or switching devices.

- [Sources and mapping rules](DATA.md)
- [Add OSPE and OSKEY questions](PRACTICALS.md)

## Development

Serve the repository root with `python -m http.server 8080`. The site uses relative URLs and requires no build, API, credentials or CDN. GitHub Pages can serve the root of main directly.

Run `python verify.py` to audit data.js against the supplied source records. To regenerate the dataset, see DATA.md. For browser checks, install Python Playwright and Chromium, start the local server, then run `python smoke.py`. Pass a site URL as the first argument to test a deployment.

The local font is Inter. Icons are a subset of Lucide. Licenses are in assets/.
