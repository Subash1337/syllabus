"""Run against a served MedScope site with Playwright and Chromium."""
import sys
from shutil import which
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8080/'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page()
    page.set_default_timeout(4500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.goto(url)
    loc=page.locator
    def pick(label,value):
        loc('select[aria-label="'+label+'"]').select_option(value)
    def goto(n):
        page.evaluate('n=>navigate(n)',n)
        page.wait_for_function('n=>+f.p===n',arg=n)
    assert loc('.kpi strong').all_text_contents()==['97','260','960','0%']
    loc('.track button').first.click()
    assert loc('dialog .question').count()==page.evaluate("scope(board,'Anatomy','General').length")
    page.keyboard.press('Escape')
    loc('.matrix button').first.click()
    assert loc('dialog .question').count()
    page.keyboard.press('Escape')
    for metric,total in [('Marks',960),('Chapters',97),('Topics',260),('Objectives',551),('',260)]:
        pick('Questions',metric)
        assert sum(map(float,loc('.barrow b').all_text_contents()))==total
    for y in ['2074','2075','2076','2078','2079','2080','2081','2082']:
        pick('All years',y)
        assert loc('.ring strong').inner_text()=='120'
        for system in ['MSK','Neuro','General','']:
            pick('All systems',system)
            assert float(loc('.ring strong').inner_text())==page.evaluate('sum(subset(board))')
    goto(1)
    assert loc('.cc-card').count()==97
    assert page.evaluate("Array.from(document.querySelectorAll('.cc-bar b')).reduce((n,e)=>n+Number(e.textContent),0)")==960
    loc('.seg button').nth(1).click()
    assert page.evaluate("Array.from(document.querySelectorAll('.cc-bar b')).reduce((n,e)=>n+Number(e.textContent),0)")==260
    loc('.cc-col:enabled').first.click()
    assert loc('dialog .question').count()
    page.keyboard.press('Escape')
    pick('All subjects','Anatomy')
    pick('All priorities','First')
    assert loc('.cc-card').count()==page.evaluate("C.filter(c=>c.subject==='Anatomy'&&c.priority==='First').length")
    goto(1)
    loc('#query').fill('skin')
    assert 0<loc('.cc-card').count()<97
    loc('[data-cc$=":topics"] summary').first.click()
    control=loc('.cc-body select').first
    tid=control.get_attribute('data-state')
    control.select_option('3')
    page.reload()
    assert page.evaluate('id=>records[id]',tid)==3
    goto(2)
    assert loc('.list>.question').count()==411
    pick('All papers','INTERNAL')
    assert '470 marks' in loc('.sectionhead').inner_text()
    pick('All papers','')
    pick('All mappings','Review')
    assert loc('.list>.question').count()==90
    goto(3)
    assert 'Awaiting OSPE resources.' in loc('main').inner_text()
    goto(4)
    assert loc('.list .topic').count()==260
    page.evaluate('backup()')
    with page.expect_download() as d:
        loc('#save-progress').click()
    import json
    assert json.loads(d.value.path().read_text())['progress'][tid]==3
    page.keyboard.press('Escape')
    page.keyboard.press('/')
    loc('#global').fill('skin')
    loc('#hits .file').first.click()
    loc('.grid.single').wait_for()
    for width in [320,390,768,912,1280,1536]:
        page.set_viewport_size({'width':width,'height':820})
        for n in range(5):
            goto(n)
            page.wait_for_timeout(100)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,n)
    assert not errors, errors
    print('PASS totals, drill-downs, year and system filters, chapter charts, progress, export, search, navigation, 6 responsive widths')
    browser.close()
