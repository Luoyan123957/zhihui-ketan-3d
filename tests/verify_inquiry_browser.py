from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect
from xml.etree import ElementTree
from zipfile import ZipFile, ZIP_STORED
from urllib.parse import parse_qs, urlparse
import base64, json, math, os, re, sys

BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3107/'
OFFLINE='--offline-local' in sys.argv[2:]
rows='#recordsTbody tr:not(.empty-row)'
def near(a,b,tol=1e-6):
    assert math.isclose(a,b,abs_tol=tol),(a,b)

def assert_prompt(prompt, url):
    assert prompt.type=='prompt' and prompt.default_value==url
    prompt.dismiss()

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':1366,'height':768}, ignore_https_errors=True)
    page.set_default_timeout(16000)
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
    requested=[]
    page.on('request', lambda r: requested.append(r.url))
    def instrument_app(r):
        raw=r.fetch()
        r.fulfill(response=raw, body=raw.text()+'\nwindow.qa = appState;')
    def instrument_solar(r):
        raw=r.fetch()
        r.fulfill(response=raw, body=raw.text().replace(
            'camera.position.set(0, 26, 42);', 'camera.position.set(0, 26, 42); window.qaSolar = { scene, camera };'))
    if OFFLINE:
        page.add_init_script("AbortSignal.timeout = AbortSignal.any = undefined")
        page.route('**/*',lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    page.route('**/app.js*',instrument_app)
    page.route('**/data/sandbox_presets.js*',instrument_solar)
    page.add_init_script('''(() => {
      window.viewTransitions = [];
      if (document.startViewTransition) {
        const start = document.startViewTransition.bind(document);
        document.startViewTransition = (update) => {
          const transition = start(update);
          transition.ready.then(() => viewTransitions.push(document.getAnimations()
            .map(animation => animation.animationName).filter(name => name?.startsWith('view-dissolve-'))), () => {});
          return transition;
        };
      }
      window.heardNotes = [];
      window.stoppedNotes = [];
      if (!window.AudioContext) return;
      const create = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function () {
        const oscillator = create.call(this);
        const schedule = oscillator.frequency.setValueAtTime.bind(oscillator.frequency);
        oscillator.frequency.setValueAtTime = (value, time) => {
          heardNotes.push(value);
          return schedule(value, time);
        };
        const stop = oscillator.stop.bind(oscillator);
        oscillator.stop = (time) => {
          stoppedNotes.push(oscillator.frequency.value);
          return stop(time);
        };
        return oscillator;
      };
    })()''')
    page.goto(BASE,wait_until='networkidle',timeout=60000)
    assert not any('/scenes/' in url or 'three@' in url or '/vendor/' in url for url in requested),requested
    assert '小科智教' in page.title(), page.title()
    manifest_resp=page.request.get(BASE+'manifest.webmanifest')
    assert manifest_resp.status==200 and manifest_resp.json()['name']=='小科智教', manifest_resp.status
    print('首屏延迟加载、品牌标题与 PWA manifest 通过',flush=True)
    templates={
        '5a-u3-l3':'pendulum','4b-u2-l2':'circuit','5a-u1-l3':'optics',
        '6a-u3-l2':'mechanics','5a-u1-l2':'optics','4b-u2-l4':'circuit',
        '4a-u3-l1':'mechanics','6a-u3-l3':'mechanics','5a-u2-l2':'earth','6b-u3-l1':'solar_sandbox',
        '3b-u3-l1':'optics','6b-u3-l3':'solar_sandbox',
        '6a-u4-l2':'circuit','6a-u2-l2':'earth','6a-u1-l1':'optics',
        '3a-u1-l2':'thermal_lab','5b-u4-l1':'thermal_lab','6b-u4-l2':'thermal_lab',
        '2b-u1-l2':'magnet_sound','4a-u1-l1':'magnet_sound','4a-u1-l3':'magnet_sound',
        '5b-u2-l2':'buoyancy_structure','6b-u1-l3':'buoyancy_structure','6a-u1-l2':'life_micro'
    }
    expect(page.locator('#galleryNavBtn')).to_have_attribute('aria-current','page')
    expect(page.locator('#textbookCatalog')).to_be_hidden()
    expect(page.locator('.topbar')).to_be_hidden()
    expect(page.locator('#stepView1 > #agentFloatingBar')).to_be_visible()
    expect(page.locator('.agent-demo-chip:visible')).to_have_count(5)
    assert page.locator('.template-card').evaluate_all('(cards) => cards.map(card => card.dataset.templateId)') == list(templates)
    reveal_delays = "(cards) => cards.map(card => card.style.getPropertyValue('--reveal-delay'))"
    assert page.locator('.template-card').evaluate_all(reveal_delays) == [f'{min(i, 5) * 35}ms' for i in range(len(templates))]
    expect(page.locator('#appLoader')).to_be_hidden()
    assert page.locator('#appLoader').evaluate("(e) => e.classList.contains('done') && e.style.display !== 'none'")
    expect(page.locator('.sliding-pill')).to_have_count(4)
    def pill_aligned(selector):
        page.wait_for_function('''selector => {
          const group = document.querySelector(selector);
          const pill = group.querySelector('.sliding-pill');
          const selected = group.querySelector('button:is([aria-current], [aria-selected=true], [aria-pressed=true])');
          const position = new DOMMatrix(getComputedStyle(pill).transform);
          return selected.offsetWidth > 0 && Math.abs(pill.offsetWidth - selected.offsetWidth) < 1
            && Math.abs(position.e - selected.offsetLeft) < 1 && Math.abs(position.f - selected.offsetTop) < 1;
        }''', arg=selector)
    pill_aligned('.home-tabs')
    for width,height in ((1280,720),(1366,768)):
        page.set_viewport_size({'width':width,'height':height})
        assert page.locator('#appSidebar').evaluate('(e) => e.offsetWidth') == 216
        assert page.locator('#templateGrid').evaluate("(e) => getComputedStyle(e).gridTemplateColumns.split(' ').length") == 3
        assert page.evaluate("""() => {
          const hero = document.querySelector('#agentFloatingBar');
          const composer = document.querySelector('.agent-input-bar').getBoundingClientRect();
          const tops = [...document.querySelectorAll('.template-card')].map(el => Math.round(el.getBoundingClientRect().top));
          const rows = [...new Set(tops)];
          return getComputedStyle(hero).position !== 'fixed'
            && rows.length === 8 && rows.every(y => tops.filter(t => t === y).length === 3)
            && Math.abs(composer.left + composer.width / 2 - (innerWidth + 216) / 2) < 1
            && document.documentElement.scrollHeight > innerHeight
            && document.documentElement.scrollWidth === innerWidth;
        }""")
    for cover in page.locator('.template-cover img').all():
        cover.scroll_into_view_if_needed()
        assert cover.evaluate('async (img) => { await img.decode(); return img.naturalWidth === 1280 && img.naturalHeight === 720; }')
    assert page.evaluate('window.scrollY > 0 && document.querySelector("#agentFloatingBar").getBoundingClientRect().bottom < 0')
    page.evaluate('scrollTo(0, 0)')
    for category,count in [('flagship',17),('forces',7),('light',4),('space',4),('thermal',3),('magnet-sound',3),('engineering-life',3),('all',24)]:
        page.locator(f'[data-template-filter="{category}"]').click()
        expect(page.locator('.template-card:visible')).to_have_count(count)
        assert page.locator('.template-card:visible').evaluate_all(reveal_delays) == [f'{min(i, 5) * 35}ms' for i in range(count)]
    assert page.evaluate("""() => {
      const card = document.querySelector('.template-card');
      const prior = card.getAnimations().find(animation => animation.animationName === 'apple-rise');
      document.querySelector('[data-template-filter=\"flagship\"]').click();
      const next = card.getAnimations().find(animation => animation.animationName === 'apple-rise');
      document.querySelector('[data-template-filter=\"all\"]').click();
      return Boolean(next && prior !== next);
    }""")
    page.locator('[data-template-filter="space"]').click()
    pill_aligned('#templateFilters')
    page.locator('#sidebarToggleBtn').click()
    expect(page.locator('#sidebarToggleBtn')).to_have_attribute('aria-expanded','false')
    assert page.locator('#appSidebar').evaluate('(e) => e.offsetWidth') == 64
    page.locator('#sidebarToggleBtn').click()
    page.set_viewport_size({'width':390,'height':844})
    pill_aligned('#templateFilters')
    assert page.locator('#appSidebar').evaluate('(e) => e.offsetWidth') == 60
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert page.locator('#templateFilters').evaluate('(e) => e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth')
    page.evaluate('scrollTo(0, 0)')
    for width in (320, 390, 640):
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('''() => {
          const hero = document.querySelector('.agent-hero');
          const title = document.querySelector('#agentHeroTitle');
          const chips = document.querySelector('.agent-demo-chips');
          const row = document.querySelector('.agent-submit-tools');
          const rect = (element) => element.getBoundingClientRect();
          const buttons = [...chips.children];
          const needsScroll = chips.scrollWidth > chips.clientWidth;
          chips.scrollLeft = chips.scrollWidth;
          const canScroll = !needsScroll || chips.scrollLeft > 0;
          chips.scrollLeft = 0;
          return parseFloat(getComputedStyle(hero).paddingTop) >= 24
            && rect(title).top >= 24 && rect(title.firstElementChild).top >= 24
            && getComputedStyle(chips).overflowX === 'auto' && canScroll
            && (innerWidth === 640 || needsScroll)
            && buttons.length === 5 && buttons.every(button => rect(button).top === rect(buttons[0]).top)
            && rect(row).top >= rect(chips).bottom
            && Math.abs(rect(row).right - rect(row.lastElementChild).right) < 1
            && document.documentElement.scrollWidth === innerWidth;
        }'''), width
    page.set_viewport_size({'width':390,'height':844})
    page.locator('#sidebarToggleBtn').click()
    assert page.locator('#appSidebar').evaluate('(e) => e.offsetWidth') == 216
    assert page.locator('#appSidebar').evaluate('(e) => getComputedStyle(e).animationName') == 'rail-slide-in'
    page.locator('#sidebarToggleBtn').click()
    page.set_viewport_size({'width':1366,'height':768})
    page.locator('[data-template-filter="all"]').click()
    cover = page.locator('.template-card').first
    cover.hover(position={'x':24,'y':24})
    page.wait_for_function('''() => {
      const {style} = document.querySelector('.template-card');
      const x = parseFloat(style.getPropertyValue('--rx'));
      const y = parseFloat(style.getPropertyValue('--ry'));
      return x > 0 && x <= 3.5 && y < 0 && y >= -3.5;
    }''')
    page.mouse.move(1, 1)
    assert cover.evaluate("(e) => !e.style.getPropertyValue('--rx')")
    page.locator('#newAgentPrepBtn').click()
    expect(page.locator('#agentGoalInput')).to_be_focused()
    expect(page.locator('#recentPrep')).to_be_hidden()
    for term in ['摆', '灯泡', '斜面', '日食', '反射']:
        page.locator('#agentGoalInput').fill(term)
        suggestions = page.locator('#lessonSuggestions button:visible')
        expect(suggestions.first).to_be_visible()
        assert 1 <= suggestions.count() <= 5
        assert all(term in value for value in suggestions.all_text_contents())
    page.locator('#agentGoalInput').fill('')
    expect(page.locator('#lessonSuggestions')).to_be_hidden()
    expect(page.locator('.agent-demo-chip:visible')).to_have_count(5)
    assert page.evaluate("""() => {
      const rules = [...document.styleSheets].flatMap(sheet => [...sheet.cssRules]);
      const keyframes = rules.filter(rule => rule.type === CSSRule.KEYFRAMES_RULE);
      return keyframes.length > 0 && keyframes.every(rule => [...rule.cssRules].every(frame =>
        [...frame.style].every(name => ['opacity', 'transform'].includes(name))));
    }""")
    page.locator('#openSettingsBtn').click()
    assert page.locator('#apiModal .modal-card').evaluate('(e) => getComputedStyle(e).animationName') == 'apple-dialog'
    assert page.evaluate("""() => {
      const modal = document.querySelector('#apiModal');
      modal.click();
      return modal.classList.contains('closing') &&
        getComputedStyle(modal.querySelector('.modal-card')).animationName === 'apple-dialog-out';
    }""")
    expect(page.locator('#apiModal')).to_be_hidden()
    page.emulate_media(reduced_motion='reduce')
    first_cover=page.locator('.template-card').first
    first_cover.hover()
    assert first_cover.evaluate("(e) => getComputedStyle(e).transform") == 'none'
    assert first_cover.locator('.cover-actions').evaluate("(e) => getComputedStyle(e).transitionProperty") == 'none'
    assert page.locator('.agent-demo-chip').first.evaluate('(e) => getComputedStyle(e).transitionProperty') == 'none'
    page.locator('.home-tabs [data-home-view="catalog"]').click()
    expect(page.locator('#catalogNavBtn')).to_have_attribute('aria-current','page')
    expect(page.locator('.cascade-panel')).to_be_visible()
    expect(page.locator('#agentFloatingBar')).to_be_visible()
    expect(page.locator('.agent-demo-chip:visible')).to_have_count(5)
    page.locator('#newAgentPrepBtn').click()
    expect(page.locator('#catalogNavBtn')).to_have_attribute('aria-current','page')
    expect(page.locator('#agentGoalInput')).to_be_focused()
    expect(page.locator('.agent-demo-chip:visible')).to_have_count(5)
    expect(page.locator('#generateDirectionsBtn')).to_have_text('📝 开始课前备课')
    page.locator('#lessonEmbedBtn').click()
    assert page.locator('#pptExportModal').evaluate(
        "(e) => getComputedStyle(e).animationName === 'none' && getComputedStyle(e,'::backdrop').animationName === 'none'")
    page.keyboard.press('Escape')
    expect(page.locator('#pptExportModal')).to_be_hidden()
    page.emulate_media(reduced_motion='no-preference')
    page.locator('#lessonEmbedBtn').click()
    assert page.locator('#pptExportModal').evaluate("""(modal) => {
      modal.querySelector('form[method=dialog]').requestSubmit();
      return modal.open && modal.classList.contains('closing') &&
        getComputedStyle(modal).animationName === 'apple-dialog-out';
    }""")
    expect(page.locator('#pptExportModal')).to_be_hidden()
    page.locator('#galleryNavBtn').click()
    page.wait_for_function("viewTransitions.some(names => names.includes('view-dissolve-out') && names.includes('view-dissolve-in'))")
    pill_aligned('.home-tabs')
    first_cover.hover()
    first_cover.locator('.cover-switch').click()
    assert page.locator('.step2-container').evaluate('(e) => getComputedStyle(e).animationName') == 'apple-rise'
    for width in (1280,1366):
        page.set_viewport_size({'width':width,'height':768})
        bar=page.locator('.topbar').evaluate("(e) => [e.clientWidth,e.scrollWidth,e.offsetHeight,e.querySelector('.topbar-actions').offsetHeight]")
        assert bar[0]>=bar[1] and 0<bar[2]<60 and bar[3]<40,bar
    direction = page.locator('.dir-card').first
    direction.hover(position={'x':70,'y':40})
    page.wait_for_function("Math.abs(parseFloat(document.querySelector('.dir-card').style.getPropertyValue('--mx')) - 70) < 4")
    page.locator('#backToStep1Btn').click()
    print('24 张 16:9 封面、三列布局、自然滚动、折叠侧栏、AI Hero与减弱动态效果通过',flush=True)
    page.locator('#catalogNavBtn').click()
    expect(page.locator('.lesson-flow')).to_have_count(0)
    expect(page.locator('.quick-demo-chips')).to_have_count(0)
    expect(page.locator('#inspectorPitfall')).to_contain_text('一个来回记一次')
    anchors=page.locator('.anchor-details')
    expect(anchors.locator('.anchor-box')).to_be_hidden()
    anchors.locator('summary').click()
    expect(anchors.locator('.anchor-item')).to_have_count(3)
    for item in anchors.locator('.anchor-item').all():
        expect(item).to_be_visible()
    anchors.locator('summary').click()
    assert page.locator('.lesson-card-desc').first.evaluate('(e) => getComputedStyle(e).webkitLineClamp')=='2'
    def instrument_scenes():
        page.evaluate("""async () => {
            const T=await import('./vendor/three-r160/three.module.min.js');
            globalThis.labScenes=[];
            const lookAt=T.PerspectiveCamera.prototype.lookAt;
            T.PerspectiveCamera.prototype.lookAt=function(...items) {
                globalThis.labCamera=this;
                globalThis.labTarget=items[0].clone();
                return lookAt.apply(this,items);
            };
            T.Scene.prototype.add=function(...items) {
                if(!labScenes.includes(this)) labScenes.push(this);
                return T.Object3D.prototype.add.call(this,...items);
            };
        }""")
    instrument_scenes()
    def waitstate(expr, timeout=16000):
        page.wait_for_function(f'() => {{const s=qa.activeScene?.getState?.(); return Boolean(s && ({expr}));}}', timeout=timeout)
    def state():
        return page.evaluate('qa.activeScene.getState()')
    def choose(id,engine):
        print('课例',id,flush=True)
        grade,unit,_=id.split('-')
        page.locator('#catalogNavBtn').click()
        page.locator(f'[data-vol-id="{grade}"]').click()
        page.locator(f'[data-unit-id="{grade}-{unit}"]').click()
        card=page.locator(f'[data-lesson-id="{id}"]')
        enabled=engine in ['circuit','pendulum','mechanics','optics'] and id not in ['3b-u1-l3','3b-u3-l1','4a-u3-l1','6a-u3-l3']
        expect(card.locator('.lesson-card-foot')).to_have_count(0)
        expect(card.locator('.lesson-tag')).to_have_text('🔍 可双向试错' if enabled else '✨ AI 实验' if engine=='ai_sandbox' else '⚡ 精雕 3D')
        card.click()
        assert page.locator('#directWhiteboardBtn').is_visible()==(engine!='ai_sandbox')
        page.locator('#generateDirectionsBtn').click()
        page.locator('#buildLabBtn').click()
        if engine in ['solar_sandbox','ai_sandbox']:
            page.wait_for_function("(engine) => qa.activeEngine === engine",arg=engine)
        else:
            waitstate(f's.engine==="{engine}"')
            expect(page.locator('#threeContainer canvas')).to_be_visible()
        for width in (1280,1366):
            page.set_viewport_size({'width':width,'height':768})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(id,width)
            expect(page.locator('#resetExperimentBtn')).to_be_in_viewport(ratio=1)
        assert page.locator('#inquiryModes').is_visible()==enabled
        if enabled:
            expect(page.locator('[data-inquiry-mode="standard"]')).to_have_attribute('aria-pressed','true')
    def mode(m):
        page.locator(f'[data-inquiry-mode="{m}"]').click()
        expect(page.locator(f'[data-inquiry-mode="{m}"]')).to_have_attribute('aria-pressed','true')
        if m=='mystery':
            expect(page.locator('#faultCameraBtn')).to_be_hidden()
            assert page.evaluate("!labScenes.at(-1).getObjectByName('fault-focus-ring').visible")
    def fault(id):
        page.locator(f'[data-inquiry-fault="{id}"]').click()
        waitstate(f's.faultType === "{id}"')
        expect(page.locator('#inquiryNotice')).to_contain_text('→')
    def action(id):
        page.locator(f'[data-inquiry-action="{id}"]').click()
    def chat(msg):
        page.locator('#copilotTab').click()
        page.locator('#chatInput').fill(msg)
        page.locator('#sendChatBtn').click()
    def last_ai():
        return page.locator('#chatHistory .assistant').last
    def wrong(index,covered):
        count=page.locator('#chatHistory .assistant').count()
        page.locator(f'[data-inquiry-guess="{index}"]').click()
        expect(page.locator('#chatHistory .assistant')).to_have_count(count+1)
        assert last_ai().inner_text().endswith('？') and covered not in last_ai().inner_text()
        expect(page.get_by_text('🎉 破案成功！')).to_have_count(0)
        expect(page.locator('#faultCameraBtn')).to_be_hidden()
        assert page.evaluate("!labScenes.at(-1).getObjectByName('fault-focus-ring').visible")
    def correct(index,via_chat=None):
        if via_chat:
            chat(via_chat)
        else:
            page.locator(f'[data-inquiry-guess="{index}"]').click()
        expect(page.get_by_text('🎉 破案成功！')).to_be_visible()
        assert state()['faultType']!='none'
        expect(page.locator('#faultCameraBtn')).to_be_visible()
        action('repair')
        waitstate('s.faultType!=="none" && qa.inquiry.repairing')
        page.wait_for_function("labScenes.at(-1).getObjectByName('fault-focus-ring').visible")
        waitstate('s.faultType==="none"')
        page.wait_for_function("labScenes.at(-1).getObjectByName('fault-focus-ring').children[0].material.color.getHex()===0x36f29a")
        expect(page.locator('#inquiryNotice')).to_contain_text('已修正')
        expect(page.locator('#faultCameraBtn')).to_be_hidden()

    def whiteboard(target=page, embed=False):
        expect(target.locator('#stepView3')).to_be_visible()
        for selector in ('.app-sidebar','#agentFloatingBar','.lab-copilot-col','.wizard-nav','#modeToggleBtn','#openSettingsBtn','#exportMdBtn',
                         '#stageEmbedBtn','#stageDirections','#resetCameraBtn'):
            expect(target.locator(selector)).to_be_hidden()
        if embed:
            expect(target.locator('#whiteboardBtn')).to_be_hidden()
        else:
            expect(target.locator('.stage-topbar #whiteboardBtn')).to_be_visible()
        expect(target.locator('.stage-topbar #boardResetBtn')).to_be_visible()
        target.wait_for_function("""() => {
          const stage = document.querySelector('.stage-viewport');
          const canvas = stage.querySelector('canvas');
          return stage.clientHeight === innerHeight && stage.clientWidth === innerWidth
            && document.documentElement.scrollHeight === innerHeight
            && document.documentElement.scrollWidth === innerWidth
            && canvas && Math.abs(canvas.width / canvas.height - stage.clientWidth / stage.clientHeight) < .01;
        }""")
        expect(target.locator('button[data-inquiry-mode="standard"]')).to_have_text('✅ 动手做')
        expect(target.locator('#whiteboardFullscreenBtn')).to_be_visible()

    def dock_fits(target=page):
        assert target.evaluate("""() => {
          const dock = document.querySelector('#whiteboardControls');
          const top = document.querySelector('#whiteboardTop').getBoundingClientRect();
          const panel = document.querySelector('#whiteboardDock').getBoundingClientRect();
          return dock.scrollHeight === dock.clientHeight && dock.scrollWidth === dock.clientWidth
            && panel.top >= top.bottom && panel.bottom <= innerHeight;
        }""")

    for lesson_id,engine in templates.items():
        page.locator('#galleryNavBtn').click()
        tile=page.locator(f'[data-template-id="{lesson_id}"]')
        tile.locator('.cover-open').click()
        page.wait_for_function("([id,engine]) => qa.labLesson?.id===id && qa.activeEngine===engine",arg=[lesson_id,engine])
        expect(page.locator('#lessonPlaybookSection')).to_be_visible()
        if engine=='solar_sandbox':
            expect(page.frame_locator('#sandboxFrame').locator('#stage canvas')).to_be_visible(timeout=25000)
        else:
            expect(page.locator('#threeContainer canvas')).to_be_visible()
    page.locator('#galleryNavBtn').click()
    featured=page.locator('[data-template-id="5a-u3-l3"]')
    featured.hover()
    featured.locator('[data-template-action="board"]').click()
    waitstate('s.engine==="pendulum"')
    whiteboard()
    page.locator('#whiteboardBtn').click()
    page.locator('#catalogNavBtn').click()
    print('24 张封面直达实景、默认剧本、一键备课与直进白板通过',flush=True)

    page.locator('#galleryNavBtn').click()
    flagship=page.locator('[data-template-id="5a-u3-l3"]')
    flagship.hover()
    with page.expect_download(timeout=35000) as saved_deck:
        flagship.locator('[data-template-action="ppt"]').click()
    assert saved_deck.value.suggested_filename.endswith('_整套互动课件.pptx')
    deck_links=[]
    with ZipFile(saved_deck.value.path()) as archive:
        assert archive.testzip() is None
        presentation=ElementTree.fromstring(archive.read('ppt/presentation.xml'))
        assert len([element for element in presentation.iter() if element.tag.endswith('}sldId')])==6
        assert archive.read('ppt/media/image1.png').startswith(b'\x89PNG\r\n\x1a\n')
        screenshots=[]
        for slide in range(2,6):
            rels=ElementTree.fromstring(archive.read(f'ppt/slides/_rels/slide{slide}.xml.rels'))
            url=next(el.get('Target') for el in rels if el.get('TargetMode')=='External')
            assert url.startswith(BASE)
            params=parse_qs(urlparse(url).query)
            assert params['lesson']==['5a-u3-l3'] and params['embed']==['1'] and params['mode']==['whiteboard']
            assert params['act']==[str(slide-1)]
            assert params['inquiry']==[['standard','trial','mystery','standard'][slide-2]]
            if slide in (3,4):
                assert params['fault'][0] in {'half_as_one','push_release','shortened_knot'}
            png=archive.read(f'ppt/media/image{slide}.png')
            assert png.startswith(b'\x89PNG\r\n\x1a\n') and len(png)>15000
            screenshots.append(png)
            deck_links.append(url)
        assert len(set(screenshots))==4
    page.locator('#catalogNavBtn').click()

    ppt_url=BASE+'?lesson=5a-u3-l3&mode=whiteboard&embed=1'
    modal=page.locator('#pptExportModal')
    link=modal.locator('#pptEmbedUrl')
    copy=modal.locator('#copyPptEmbedBtn')

    def download_pptx(title, url, label, size=None, exact_canvas=False, keep=False):
        modal.get_by_text('仅导出当前单页',exact=True).click()
        if exact_canvas:
            page.evaluate("""() => {
              const canvas = document.querySelector('#threeContainer canvas');
              canvas.toDataURL = (...args) => window.exportedStageImage = HTMLCanvasElement.prototype.toDataURL.apply(canvas,args);
            }""")
        with page.expect_download() as saved:
            modal.locator('#downloadPptxBtn').click()
        download=saved.value
        assert download.suggested_filename==f'小科智教_{title}_互动实验页.pptx'
        with ZipFile(download.path()) as archive:
            expected={'[Content_Types].xml', '_rels/.rels', 'ppt/presentation.xml',
                      'ppt/_rels/presentation.xml.rels', 'ppt/slideMasters/slideMaster1.xml',
                      'ppt/slideMasters/_rels/slideMaster1.xml.rels', 'ppt/slideLayouts/slideLayout1.xml',
                      'ppt/slideLayouts/_rels/slideLayout1.xml.rels', 'ppt/theme/theme1.xml',
                      'ppt/media/image1.png', 'ppt/slides/slide1.xml', 'ppt/slides/_rels/slide1.xml.rels'}
            assert set(archive.namelist())==expected and archive.testzip() is None
            assert all(file.compress_type==ZIP_STORED for file in archive.infolist())
            png=archive.read('ppt/media/image1.png')
            xml={path: ElementTree.fromstring(archive.read(path)) for path in expected if not path.endswith('.png')}
            rels='ppt/slides/_rels/slide1.xml.rels'
            target=next(rel for rel in xml[rels] if rel.attrib['Id']=='rId2')
            assert target.attrib['Target']==url and target.attrib['TargetMode']=='External',target.attrib
            assert url.replace('&','&amp;').encode() in archive.read(rels)
            slide=xml['ppt/slides/slide1.xml']
            sizes=xml['ppt/presentation.xml'].find('{*}sldSz').attrib
            assert (sizes['cx'],sizes['cy'])==('12192000','6858000')
            assert len(xml['ppt/presentation.xml'].find('{*}sldIdLst'))==1
            slide_texts=[item.text for item in slide.findall('.//{*}t')]
            assert label in slide_texts and '小科智教' in slide_texts, slide_texts
            picture=slide.find('.//{*}pic/{*}nvPicPr/{*}cNvPr/{*}hlinkClick')
            button=slide.find('.//{*}cNvPr[@name="打开互动白板"]/{*}hlinkClick')
            assert all(item is not None and list(item.attrib.values())==['rId2'] for item in (picture,button))
        data_url='data:image/png;base64,'+base64.b64encode(png).decode()
        if exact_canvas:
            assert data_url==page.evaluate('exportedStageImage')
        width,height,color_count=page.evaluate("""async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          const c = document.createElement('canvas');
          c.width = c.height = 48;
          const ctx = c.getContext('2d');
          ctx.drawImage(image,0,0,48,48);
          return [image.width, image.height, new Set(new Uint32Array(ctx.getImageData(0,0,48,48).data.buffer)).size];
        }""", data_url)
        assert color_count>30 and (size is None or [width,height]==size),(width,height,color_count)
        if keep and os.environ.get('ZHIHUI_VERIFY_PPTX'):
            download.save_as(os.environ['ZHIHUI_VERIFY_PPTX'])

    page.evaluate("""() => Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: { writeText: async (text) => { window.copiedLink = text; } }
    })""")
    page.locator('#lessonEmbedBtn').click()
    expect(modal).to_be_visible()
    expect(modal.locator('#pptStageCaptureTip')).to_be_visible()
    expect(modal.locator('[name="pptScope"][value="deck"]')).to_be_checked()
    expect(modal.locator('#pptQrCanvas')).to_be_visible()
    with page.expect_download() as student_page:
        modal.locator('#downloadWorksheetBtn').click()
    sheet=Path(student_page.value.path()).read_text(encoding='utf-8')
    assert student_page.value.suggested_filename.endswith('_学生实验单.html') and '@page { size: A4' in sheet
    assert '我改变的条件' in sheet and '观察现象或读数' in sheet
    expect(link).to_have_value(ppt_url+'&inquiry=standard')
    download_pptx('摆的快慢',ppt_url+'&inquiry=standard','动手做',[1280,720])
    modal.get_by_text('⚠️ 模拟做错',exact=True).click()
    expect(link).to_have_value(ppt_url+'&inquiry=trial')
    download_pptx('摆的快慢',ppt_url+'&inquiry=trial','模拟做错',[1280,720])
    modal.get_by_role('button',name='PowerPoint').click()
    expect(modal.locator('#pptGuide-powerpoint')).to_be_visible()
    expect(modal.locator('#pptGuide-seewo')).to_be_hidden()
    modal.get_by_role('button',name='WPS 演示').click()
    expect(modal.locator('#pptGuide-wps')).to_be_visible()
    copy.click()
    expect(copy).to_have_text('✅ 已复制')
    assert page.evaluate('copiedLink')==ppt_url+'&inquiry=trial'
    expect(copy).to_have_text('📋 一键复制',timeout=3500)
    page.keyboard.press('Escape')
    expect(modal).to_be_hidden()
    expect(page.locator('#lessonEmbedBtn')).to_be_focused()

    page.locator('#directWhiteboardBtn').click()
    waitstate('s.engine==="pendulum" && qa.labDirection.recommended && qa.step===3')
    whiteboard()
    for width,height in ((1366,768),(1280,720)):
        page.set_viewport_size({'width':width,'height':height})
        whiteboard()
        dock_fits()
        assert page.locator('.stage-topbar').evaluate("""(e) => {
          const [title, modes, buttons] = [...e.children].map(child => child.getBoundingClientRect());
          return e.scrollWidth <= e.clientWidth && Math.abs(title.y + title.height / 2 - modes.y - modes.height / 2) < 1
            && Math.abs(title.y + title.height / 2 - buttons.y - buttons.height / 2) < 1;
        }""")
    assert page.locator('#whiteboardDock').evaluate("(e) => getComputedStyle(e).backdropFilter") == 'saturate(1.8) blur(20px)'
    pill_aligned('#inquiryModes')
    assert page.locator('#inquiryModes .sliding-pill').evaluate("(e) => getComputedStyle(e).backgroundColor") == 'rgb(255, 255, 255)'
    assert page.locator('#pendLenSlider').evaluate('(e) => e.offsetHeight')>=42
    page.locator('#toggleDockBtn').click()
    expect(page.locator('#whiteboardControls')).to_be_hidden()
    expect(page.locator('#toggleDockBtn')).to_have_text('🎛️ 展开操控')
    expect(page.locator('#stageHud .hud-metric:visible').first).to_be_visible()
    assert page.evaluate("""() => {
      const area = [...document.querySelectorAll('.stage-topbar button, #stageLessonTitle, #toggleDockBtn')]
        .reduce((sum, el) => { const box = el.getBoundingClientRect(); return sum + box.width * box.height; }, 0);
      return area < innerWidth * innerHeight * .05;
    }""")
    page.locator('#toggleDockBtn').click()
    expect(page.locator('#whiteboardControls')).to_be_visible()
    page.locator('#whiteboardFullscreenBtn').click()
    page.wait_for_function('document.fullscreenElement === document.documentElement')
    whiteboard()
    page.locator('#whiteboardFullscreenBtn').click()
    page.wait_for_function('!document.fullscreenElement')
    mode('trial')
    dock_fits()
    fault('push_release')
    dock_fits()
    page.keyboard.press('Escape')
    expect(page.locator('#appShell')).to_have_class(re.compile('whiteboard-mode'))
    mode('mystery')
    dock_fits()
    page.locator('[data-inquiry-guess="0"]').click()
    expect(page.locator('#whiteboardHint')).to_be_visible()
    assert page.locator('#whiteboardHint').inner_text().endswith('？')
    expect(page.locator('#whiteboardHint')).not_to_contain_text('单程去一次')
    dock_fits()
    page.evaluate("""() => {
      navigator.clipboard.writeText = async () => { throw Error('Clipboard unavailable'); };
      document.execCommand = (cmd) => {
        window.fallbackLink = document.activeElement.value;
        return cmd === 'copy';
      };
    }""")
    expect(page.locator('#stageEmbedBtn')).to_be_hidden()
    page.locator('#whiteboardBtn').click()
    page.locator('#stageEmbedBtn').click()
    expect(modal.locator('#pptStageCaptureTip')).to_be_visible()
    expect(link).to_have_value(ppt_url+'&inquiry=mystery')
    download_pptx('摆的快慢',ppt_url+'&inquiry=mystery','大家来找错',exact_canvas=True,keep=True)
    copy.click()
    expect(copy).to_have_text('✅ 已复制')
    assert page.evaluate('fallbackLink')==ppt_url+'&inquiry=mystery'
    page.evaluate("document.execCommand = () => false")
    page.once('dialog',lambda prompt: assert_prompt(prompt,ppt_url+'&inquiry=mystery'))
    copy.click()
    page.mouse.click(5,5)
    expect(modal).to_be_hidden()
    page.locator('#stageWhiteboardBtn').click()
    page.set_viewport_size({'width':1920,'height':1080})
    whiteboard()
    dock_fits()
    page.set_viewport_size({'width':390,'height':844})
    whiteboard()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size({'width':1366,'height':768})
    page.locator('#whiteboardBtn').click()
    expect(page.locator('.lab-copilot-col')).to_be_visible()
    expect(page.locator('#whiteboardHint')).to_be_hidden()
    expect(page.locator('.lab-stage-col > #stageControls > #controlDeck')).to_have_count(1)
    expect(page.locator('.lab-stage-col > .stage-viewport > #stageHud')).to_have_count(1)
    page.locator('#stageEmbedBtn').click()
    modal.get_by_text('✅ 动手做',exact=True).click()
    expect(link).to_have_value(ppt_url+'&inquiry=standard')
    download_pptx('摆的快慢',ppt_url+'&inquiry=standard','动手做',exact_canvas=True)
    expect(page.locator('[data-inquiry-mode="mystery"]')).to_have_attribute('aria-pressed','true')
    modal.get_by_role('button',name='关闭').click()
    expect(modal).to_be_hidden()
    print('课件页下载、ZIP/CRC/XML/PNG、三种模式跳转、原场景截图和复制兜底通过',flush=True)
    print('首页减负、直选与白板回切、触控尺寸和无剧透提示通过',flush=True)

    embed_page=browser.new_page(viewport={'width':1280,'height':720},ignore_https_errors=True)
    embed_page.on('pageerror',lambda e: errors.append(str(e)))
    embed_page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    pendulum_url=BASE+'?lesson=5a-u3-l3&mode=whiteboard&embed=1'
    circuit_url=BASE+'?lesson=4b-u2-l2&mode=whiteboard&inquiry=mystery&embed=1'
    embed_page.goto(pendulum_url)
    embed_page.set_viewport_size({'width':1366,'height':768})
    whiteboard(embed_page,embed=True)
    dock_fits(embed_page)
    embed_page.set_viewport_size({'width':1280,'height':720})
    whiteboard(embed_page,embed=True)
    expect(embed_page.locator('#stageLessonTitle')).to_have_text('摆的快慢')
    expect(embed_page.locator('[data-inquiry-mode="standard"]')).to_have_attribute('aria-pressed','true')
    dock_fits(embed_page)
    comparison=embed_page.locator('#boardComparisonBtn')
    expect(comparison).to_have_text('📋 实验记录 (0)')
    expect(embed_page.locator('#boardComparison')).to_be_hidden()
    comparison.click()
    expect(embed_page.locator('#boardComparisonEmpty')).to_be_visible()
    embed_page.emulate_media(reduced_motion='reduce')
    assert embed_page.locator('#whiteboardTop').evaluate('(e) => getComputedStyle(e).animationName') == 'none'
    assert embed_page.locator('.whiteboard-dock-actions .btn').first.evaluate('(e) => getComputedStyle(e).transitionProperty') == 'none'
    embed_page.emulate_media(reduced_motion='no-preference')
    embed_page.locator('#pendSpeedBtn').click()
    embed_page.locator('#pendTimerBtn').click()
    expect(comparison).to_have_text('📋 实验记录 (1)',timeout=20000)
    expect(embed_page.locator('#boardComparisonRows tr')).to_have_count(1)
    expect(embed_page.locator('#boardComparisonRows')).to_contain_text('15 秒实测')
    whiteboard(embed_page,embed=True)
    dock_fits(embed_page)
    for _ in range(5):
        embed_page.locator('#pendRecordBtn').click()
    expect(comparison).to_have_text('📋 实验记录 (6)')
    expect(embed_page.locator('#boardComparisonRows tr')).to_have_count(5)
    embed_page.locator('#boardClearRecordsBtn').click()
    expect(comparison).to_have_text('📋 实验记录 (0)')
    expect(embed_page.locator('#boardComparisonEmpty')).to_be_visible()
    embed_page.locator('#boardCloseComparisonBtn').click()
    expect(comparison).to_be_focused()
    expect(embed_page.locator('#boardComparison')).to_be_hidden()

    for width,height in [(320,640),(390,844),(640,900)]:
        embed_page.set_viewport_size({'width':width,'height':height})
        embed_page.goto(circuit_url)
        expect(embed_page.locator('#threeContainer canvas')).to_be_visible(timeout=16000)
        expect(embed_page.locator('#toggleDockBtn')).to_have_attribute('aria-expanded','false')
        expect(embed_page.locator('#whiteboardControls')).to_be_hidden()
        assert embed_page.evaluate("""() => {
            const bounds = (selector) => document.querySelector(selector).getBoundingClientRect();
            return bounds('#threeContainer canvas').height >= innerHeight * .99 &&
                bounds('#whiteboardDock').top - bounds('#whiteboardTop').bottom >= innerHeight * .65 &&
                bounds('#whiteboardDock').right <= innerWidth &&
                bounds('.whiteboard-dock-actions').right <= innerWidth &&
                document.documentElement.scrollHeight === innerHeight;
        }"""), (width,height)
        embed_page.locator('#toggleDockBtn').click()
        expect(embed_page.locator('#whiteboardControls [data-inquiry-guess]').first).to_be_visible()
        assert embed_page.locator('#whiteboardControls').evaluate("e => getComputedStyle(e).overflowY === 'auto' && e.clientHeight <= Math.ceil(innerHeight * .4)")
        assert embed_page.evaluate('document.documentElement.scrollHeight === innerHeight')
    embed_page.set_viewport_size({'width':1280,'height':720})

    class SlidesPage(BaseHTTPRequestHandler):
        def do_GET(self):
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.end_headers()
            self.wfile.write((f'<html><body style="margin:0"><iframe name="classroom" width="960" height="540" '
                f'style="border:0" src="{circuit_url.replace("&", "&amp;")}"></iframe></body></html>').encode())

        def log_message(self, *args):
            pass

    with ThreadingHTTPServer(('127.0.0.1',0),SlidesPage) as slides:
        Thread(target=slides.serve_forever,daemon=True).start()
        try:
            embed_page.goto(f'http://127.0.0.1:{slides.server_port}/')
            classroom=embed_page.frame(name='classroom')
            whiteboard(classroom,embed=True)
            expect(classroom.locator('[data-inquiry-mode="mystery"]')).to_have_attribute('aria-pressed','true')
            expect(classroom.locator('#inquiryNotice')).to_contain_text('小灯泡')
            expect(classroom.locator('#faultCameraBtn')).to_be_hidden()
            dock_fits(classroom)
            classroom.locator('#whiteboardFullscreenBtn').click()
            expect(classroom.locator('#pageFeedback')).to_contain_text('课件控制全屏')
            classroom.locator('[data-inquiry-mode="standard"]').click()
            classroom.locator('[data-cbat="2"]').click()
            expect(classroom.locator('[data-cbat="2"]')).to_have_class(re.compile('active'))
            whiteboard(classroom,embed=True)
        finally:
            slides.shutdown()

    embed_page.set_viewport_size({'width':1280,'height':720})
    embed_page.goto(BASE+'?lesson=4b-u2-l2&mode=whiteboard&embed=1')
    whiteboard(embed_page,embed=True)
    dock_fits(embed_page)
    expect(embed_page.locator('#boardPlaybookNav')).to_be_visible()
    expect(embed_page.locator('#boardPlaybookCueBtn')).to_have_text('🎬 1/4 幕')
    expect(embed_page.locator('#boardPlaybookPrevBtn')).to_be_disabled()
    expect(embed_page.locator('#boardPlaybookNextBtn')).to_be_enabled()
    embed_page.locator('#boardPlaybookNextBtn').click()
    expect(embed_page.locator('#boardPlaybookCueBtn')).to_have_text('🎬 2/4 幕')
    dock_fits(embed_page)
    whiteboard(embed_page,embed=True)
    embed_page.locator('#boardPlaybookNextBtn').click()
    expect(embed_page.locator('#boardPlaybookCueBtn')).to_have_text('🎬 3/4 幕')
    expect(embed_page.locator('#faultCameraBtn')).to_be_hidden()
    dock_fits(embed_page)
    embed_page.locator('#boardPlaybookNextBtn').click()
    expect(embed_page.locator('#boardPlaybookCueBtn')).to_have_text('🎬 4/4 幕')
    expect(embed_page.locator('[data-inquiry-mode="standard"]')).to_have_attribute('aria-pressed','true')
    dock_fits(embed_page)
    embed_page.locator('#boardPlaybookPrevBtn').click()
    expect(embed_page.locator('#boardPlaybookCueBtn')).to_have_text('🎬 3/4 幕')
    print('PPT 嵌入白板默认 4 幕剧本与 1280x720 零溢出校验通过',flush=True)

    embed_page.goto(deck_links[2])
    whiteboard(embed_page,embed=True)
    expect(embed_page.locator('#boardPlaybookCueBtn')).to_have_text('🎬 3/4 幕')
    expect(embed_page.locator('[data-inquiry-mode="mystery"]')).to_have_attribute('aria-pressed','true')
    expect(embed_page.locator('#repairExperimentBtn')).to_be_disabled()
    embed_page.keyboard.press('PageDown')
    expect(embed_page.locator('#boardPlaybookCueBtn')).to_have_text('🎬 4/4 幕')
    expect(embed_page.locator('[data-inquiry-mode="standard"]')).to_have_attribute('aria-pressed','true')
    embed_page.keyboard.press('ArrowLeft')
    expect(embed_page.locator('#boardPlaybookCueBtn')).to_have_text('🎬 3/4 幕')
    embed_page.goto(BASE+'?lesson=4b-u3-l3&mode=whiteboard&embed=1')
    whiteboard(embed_page,embed=True)
    expect(embed_page.locator('#stageLessonTitle')).to_have_text('比较不同的土壤')
    expect(embed_page.locator('#blueprintCard')).to_be_hidden()
    embed_page.goto(BASE+'?lesson=6a-u3-l2')
    embed_page.locator('#customTopicDetails summary').click()
    embed_page.locator('#customTopicInput').fill('自定义降落伞实验')
    embed_page.locator('#applyCustomTopicBtn').click()
    expect(embed_page.locator('#stepView1')).to_be_visible()
    expect(embed_page.locator('#whiteboardBtn')).to_be_disabled()
    expect(embed_page.locator('#whiteboardBtn')).to_have_attribute('title','该课需先生成 3D 实验再进入白板')
    expect(embed_page.locator('#lessonEmbedBtn')).to_be_hidden()
    embed_page.goto(BASE+'?lesson=6a-u3-l2')
    expect(embed_page.locator('#inspectorLessonTitle')).to_have_text('斜面')
    expect(embed_page.locator('#stepView1')).to_be_visible()
    expect(embed_page.locator('#lessonEmbedBtn')).to_be_visible()
    embed_page.locator('#customTopicDetails summary').click()
    embed_page.locator('#customTopicInput').fill('自定义单摆实验')
    embed_page.locator('#applyCustomTopicBtn').click()
    expect(embed_page.locator('#lessonEmbedBtn')).to_be_hidden()
    embed_page.locator('#directWhiteboardBtn').click()
    whiteboard(embed_page,embed=False)
    embed_page.close()
    print('PPT 直达链接、复制与兜底、16:9 跨域嵌入、全屏和沙盒入口保护通过',flush=True)

    choose('4b-u2-l1','circuit')
    page.locator('[data-cmode="open"]').click()
    waitstate('!s.switchClosed')
    page.wait_for_function('heardNotes.includes(820)')
    page.locator('[data-cmode="closed"]').click()
    waitstate('s.switchClosed')
    assert page.evaluate("""() => {
        const s=labScenes.at(-1);
        const wire=name=>s.children.find(x=>x.name===name && x.visible).geometry.parameters.path;
        const feed=wire('wire-from-positive-cap'), spring=wire('negative-battery-spring'),
            returning=wire('wire-from-tin-to-negative-spring'), thread=wire('wire-to-bulb-thread');
        const jacket=s.getObjectByName('battery-jacket').parent;
        const cap=jacket.children[1], base=jacket.children[3];
        const center=part=>part.getWorldPosition(part.position.clone());
        return feed.points[0].distanceTo(center(cap))<=0.04001 &&
            spring.points[0].distanceTo(center(base))<=0.01201 &&
            returning.points.at(-1).distanceTo(spring.points.at(-1))<1e-8 &&
            returning.points[0].distanceTo(center(s.getObjectByName('bulb-bottom-tin-contact')))<1e-8 &&
            thread.points.at(-1).distanceTo(center(s.getObjectByName('bulb-thread-contact')))<1e-8;
    }""")
    expect(page.locator('#lessonPlanTab')).to_have_attribute('aria-selected','true')
    expect(page.locator('#lessonPlanPanel')).to_be_visible()
    expect(page.locator('#lessonPlanPanel [data-prep-rehearse]')).to_have_count(5)
    expect(page.locator('#copilotPanel')).to_be_hidden()
    with page.expect_download() as early_plan:
        page.click('#stageEmbedBtn')
        page.click('#exportMdBtn')
        page.keyboard.press('Escape')
    early_html=Path(early_plan.value.path()).read_text(encoding='utf-8')
    assert early_plan.value.suggested_filename.startswith('小科智教_') and early_plan.value.suggested_filename.endswith('_备课教案.html')
    assert '🎬 智能体课堂 3D 演练剧本' in early_html and '<table class="playbook-table">' in early_html and '本轮尚无试错或破案记录' in early_html and early_html.count('<article class="note">')==5
    page.locator('#stageEmbedBtn').click()
    expect(modal).to_be_visible()
    expect(modal.locator('#pptStageCaptureTip')).to_be_visible()
    modal.get_by_role('button',name='关闭').click()
    page.locator('[data-prep-rehearse="reverse_battery"]').click()
    waitstate('qa.inquiry.mode==="trial" && s.faultType==="reverse_battery"')
    page.wait_for_function('labCamera.position.distanceTo(labTarget) < 2.1')
    mode('standard')
    page.locator('#circuitRecordBtn').click()
    expect(page.locator('#recordsTabCount')).to_have_text('(1)')
    expect(page.locator('#stageDirections, [data-stage-direction]')).to_have_count(0)
    stage_run=page.evaluate('qa.labRun')
    page.locator('#stageWhiteboardBtn').click()
    whiteboard()
    page.locator('#whiteboardBtn').click()
    expect(page.locator('.lab-copilot-col')).to_be_visible()
    expect(page.locator(rows)).to_have_count(1)
    assert page.evaluate('qa.labRun')==stage_run
    page.locator('#recordsTab').click()
    expect(page.locator('#recordsPanel')).to_be_visible()
    expect(page.locator('#lessonPlanPanel')).to_be_hidden()
    page.locator('#clearRecordsBtn').click()
    chat('演示一下电池装反会怎样')
    waitstate('s.faultType==="reverse_battery" && s.effectiveVoltage===0 && !s.isLit && s.switchClosed')
    page.wait_for_function('labCamera.position.distanceTo(labTarget) < 2.1')
    page.wait_for_function("labScenes.at(-1).getObjectByName('⚡ + ⚔ + 正极相对，电压抵消！').visible")
    camera_control=page.locator('#faultCameraBtn')
    expect(camera_control).to_have_accessible_name('回到全景')
    expect(page.locator('.stage-viewport')).to_have_class(re.compile('fault-closeup'))
    camera_control.click()
    page.wait_for_function('labCamera.position.distanceTo(labTarget) > 6')
    camera_control.click()
    canvas=page.locator('#threeContainer canvas')
    canvas.hover()
    page.mouse.down()
    held=page.evaluate('labCamera.position.toArray()')
    expect(camera_control).to_have_accessible_name('聚焦错误特写')
    page.wait_for_timeout(800)
    stationary=page.evaluate('labCamera.position.toArray()')
    assert math.dist(stationary,held)<1e-4,(held,stationary)
    bounds=canvas.bounding_box()
    page.mouse.move(bounds['x']+bounds['width']/2+18,bounds['y']+bounds['height']/2)
    page.mouse.up()
    camera_control.click()
    canvas.hover()
    page.mouse.wheel(0,-50)
    expect(camera_control).to_have_accessible_name('聚焦错误特写')
    expect(page.locator('[data-inquiry-fault]')).to_have_count(3)
    def battery():
        return page.evaluate("""() => {
            const scene=labScenes.at(-1);
            const holder=scene.children.find(x=>x.children.filter(y=>y.isGroup && y.position.y===0.38).length===2);
            const [first,second]=holder.children.filter(x=>x.isGroup);
            const capX=cell=>{const cap=cell.children[1]; return cap.getWorldPosition(cap.position.clone()).x};
            const electrons=scene.getObjectByName('circuit-current-particles');
            return [second.rotation.y, capX(first), capX(second), electrons.visible, electrons.children[0].position.toArray()];
        }""")
    page.wait_for_timeout(150)
    r=battery()
    near(r[0], math.pi)
    near(r[2]-r[1], 0.08)
    assert r[3]
    page.wait_for_timeout(180)
    assert r[4]==battery()[4]
    action('record')
    expect(page.locator(rows).last).to_contain_text('[试错对照]')
    fault('short')
    waitstate('s.isShortAlarm && !s.isLit')
    page.wait_for_function("""() => {
        const s=labScenes.at(-1);
        const active=name=>s.children.find(x=>x.name===name && x.visible);
        const jumper=active('battery-short-jumper')?.geometry.parameters.path;
        const spring=active('negative-battery-spring')?.geometry.parameters.path;
        return jumper && spring && jumper.points.at(-1).distanceTo(spring.points.at(-1))<1e-8 &&
            !active('wire-from-positive-cap') && !active('wire-to-bulb-thread') &&
            !active('wire-from-tin-to-negative-spring') &&
            s.getObjectByName('circuit-current-particles').children.filter(x=>x.visible).length===52;
    }""")
    expect(page.locator('#stageHud')).to_contain_text('短路警报')
    assert page.evaluate("labScenes.at(-1).children.some(x=>x.isPointLight && x.color.getHex()===0xef4444)")
    waitstate('s.temperatureC>=42 && s.temperatureC<=68')
    page.wait_for_function('heardNotes.includes(175)')
    page.wait_for_function("""() => {
        const scene=labScenes.at(-1);
        return scene.getObjectByName('short-temperature-reading').visible &&
            scene.getObjectByName('short-heat-haze').children.some(wisp=>wisp.position.y>1 && wisp.material.opacity>0.05) &&
            scene.getObjectByName('battery-jacket').material.emissiveIntensity>.25;
    }""")
    action('record')
    expect(page.locator(rows).last).to_contain_text('电池模拟温度')
    fault('fault')
    waitstate('!s.isLit')
    page.wait_for_function("""() => {
        const scene=labScenes.at(-1);
        const blue=scene.getObjectByName('wire-to-bulb-tin-bypass').geometry.parameters.path;
        const green=scene.children.find(x=>x.name==='wire-from-tin-to-negative-spring' && x.visible).geometry.parameters.path;
        return blue.points.at(-1).distanceTo(green.points[0]) < 1e-8 &&
            labCamera.position.distanceTo(labTarget) < 2.5 && scene.getObjectByName('tin-point-bypass').visible &&
            scene.getObjectByName('bulb-metal-collar').material.opacity < 0.5 && !scene.getObjectByName('short-heat-haze').visible;
    }""")
    mode('mystery')
    page.wait_for_function('labCamera.position.distanceTo(labTarget)>6')
    expect(page.locator('#inquiryNotice')).not_to_contain_text('装反')
    expect(page.locator('#stageHud')).not_to_contain_text('相对')
    expect(page.locator('#controlDeck')).to_be_hidden()
    if not OFFLINE:
        diagnosis=[]
        def mock_diagnosis(route):
            payload=route.request.post_data_json
            data=json.loads(payload['messages'][0]['content'])
            diagnosis.append(data)
            assert '猜错时严禁透露答案' in payload['systemPrompt']
            text=data['approvedReply'] if data['correct'] else '直接公布答案：两节电池正负极装反了'
            route.fulfill(json={'content':json.dumps({'reply':text},ensure_ascii=False)})
        page.route('**/api/chat',mock_diagnosis)
        page.locator('#openSettingsBtn').click()
        page.locator('#apiKeyInput').fill('verify-local-mocked-key')
        page.locator('#saveApiBtn').click()
        wrong(0,'两节电池正负极装反了')
        correct(1,'我猜电池装反了')
        expect(last_ai()).to_contain_text('电动势互相抵消')
        assert len(diagnosis)==2 and not diagnosis[0]['correct'] and diagnosis[1]['correct']
        assert diagnosis[0]['trueFault']=='reverse_battery' and diagnosis[0]['studentGuess']=='开关坏了'
        assert {'lesson','casePhenomenon','trueFault','studentGuess'} <= diagnosis[0].keys()
        page.unroute('**/api/chat',mock_diagnosis)
        page.locator('#modeToggleBtn').click()
    else:
        wrong(0,'两节电池正负极装反了')
        correct(1,'我猜电池装反了')
    waitstate('s.isLit && s.effectiveVoltage===3')
    page.wait_for_function("labScenes.at(-1).children.find(x=>x.children.filter(y=>y.isGroup && y.position.y===0.38).length===2).children.filter(x=>x.isGroup)[1].rotation.y===0")
    page.wait_for_function('labCamera.position.distanceTo(labTarget)>6')
    action('next')
    waitstate('s.faultType==="fault" && !s.isLit && s.batteries===2 && s.switchClosed')
    assert page.evaluate("!labScenes.at(-1).getObjectByName('tin-point-bypass').visible")
    wrong(1,'导线未接通灯泡侧壁金属连接点')
    correct(0)
    waitstate('s.isLit')
    page.locator('#stageEmbedBtn').click()
    with page.expect_download() as dl:
        page.locator('#exportMdBtn').click()
    modal.get_by_role('button',name='关闭').click()
    doc=Path(dl.value.path()).read_text(encoding='utf-8')
    assert dl.value.suggested_filename.startswith('小科智教_') and dl.value.suggested_filename.endswith('_备课教案.html')
    assert '🎬 智能体课堂 3D 演练剧本' in doc and '<table class="playbook-table">' in doc and '双向错因探究与破案复盘' in doc and '[试错对照]' in doc and doc.count('已重演')==2, doc[:500]
    with TemporaryDirectory() as directory:
        report_path=Path(directory)/'lesson.html'
        dl.value.save_as(report_path)
        report=browser.new_page()
        report.goto(report_path.as_uri())
        expect(report.locator('header')).to_contain_text('2022 年版')
        expect(report.locator('.note')).to_have_count(5)
        expect(report.locator('.records tbody tr').first).to_be_visible()
        assert report.get_by_role('link',name='打开课中白板').get_attribute('href')==BASE+'?lesson=4b-u2-l1&mode=whiteboard'
        assert report.get_by_role('link',name='打开 PPT / 希沃白板嵌入版').get_attribute('href')==BASE+'?lesson=4b-u2-l1&mode=whiteboard&embed=1'
        expect(report.get_by_role('button',name='打印 / 存为 PDF')).to_be_visible()
        report.emulate_media(media='print')
        expect(report.locator('.toolbar')).to_be_hidden()
        report.close()
    action('next')
    waitstate('s.faultType==="broken_filament" && !s.isLit')
    assert page.evaluate("""() => {
        const scene=labScenes.at(-1), gap=scene.getObjectByName('broken-filament');
        return gap.visible && gap.children.length===2 &&
            gap.children[0].geometry.parameters.path.getPoint(1).distanceTo(gap.children[1].geometry.parameters.path.getPoint(0))>.1 &&
            !scene.getObjectByName('intact-filament').visible && !scene.getObjectByName('fault-focus-ring').visible;
    }""")
    wrong(2,'玻璃泡里的灯丝断了')
    correct(1)
    waitstate('s.isLit')
    assert page.evaluate("labScenes.at(-1).getObjectByName('intact-filament').visible")
    action('next')
    waitstate('s.faultType==="loose_switch" && s.switchClosed')
    page.wait_for_function("labScenes.at(-1).getObjectByName('switch-moving-contact').rotation.z > .10")
    page.wait_for_function("labScenes.at(-1).getObjectByName('switch-contact-flash').visible && qa.activeScene.getState().isLit")
    page.wait_for_function("!labScenes.at(-1).getObjectByName('switch-contact-flash').visible && !qa.activeScene.getState().isLit")
    assert page.evaluate("!labScenes.at(-1).getObjectByName('fault-focus-ring').visible")
    wrong(1,'开关闸刀没有压稳触点')
    correct(0)
    waitstate('s.isLit && s.faultType==="none"')
    print('备课标签页、特写演练、A4 本地教案、实测数据及可点击直达链接通过',flush=True)

    choose('5a-u3-l3','pendulum')
    for cm in (15, 30, 60):
        page.evaluate('(lengthCm) => qa.activeScene.applyControl({lengthCm, mass:"medium"})', cm)
        assert page.evaluate("""cm => {
            const scene=labScenes.at(-1), ruler=scene.getObjectByName('pendulum-ruler'),
                bob=scene.getObjectByName('pendulum-bob'), cord=scene.getObjectByName('pendulum-cord'),
                pointer=scene.getObjectByName('pendulum-length-pointer');
            const height=ruler.geometry.parameters.height;
            const y=ruler.position.y + height/2 - height*(36 + 952*cm/65)/1024;
            const close=(a,b)=>Math.abs(a-b)<1e-8;
            return close(bob.scale.x, 0.041*1.2) && close(cord.scale.y, cm*0.041-bob.scale.x) &&
                close(pointer.position.y, y) && close(pointer.position.y, cord.parent.position.y+bob.position.y) &&
                !!scene.getObjectByName('摆长 '+cm+' cm（悬点→球心）');
        }""", cm)
    page.evaluate('qa.activeScene.applyControl({lengthCm:30})')
    page.evaluate('qa.activeScene.applyControl({lengthCm:30,speed:2})')
    page.locator('#pendCompareBtn').click()
    waitstate('s.compareMode==="mass"')
    page.locator('#pendTimerBtn').click()
    waitstate('s.timerElapsed>0.6 && s.comparisonCounts[0]===s.comparisonCounts[1]')
    assert page.evaluate("""() => {
        const scene=labScenes.at(-1), left=scene.getObjectByName('left-comparison-pendulum'), right=scene.getObjectByName('right-comparison-pendulum');
        return left.rotation.z===right.rotation.z && left.children[0].scale.y===right.children[0].scale.y &&
            left.children[2].children.length===2 && right.children[2].children.length===4;
    }""")
    waitstate('s.canRecord && s.comparisonCounts.join() === "13.5,13.5"',timeout=20000)
    expect(page.locator(rows).last).to_contain_text('左摆 13.5 次 · 右摆 13.5 次')
    page.locator('[data-pend-compare="center"]').click()
    waitstate('s.compareMode==="center"')
    assert page.evaluate("""() => {
        const scene=labScenes.at(-1), left=scene.getObjectByName('left-comparison-pendulum'), right=scene.getObjectByName('right-comparison-pendulum');
        return left.children[1].visible && right.children[1].visible && left.children[1].scale.y===right.children[1].scale.y &&
            right.children[2].position.y === left.children[2].position.y / 2;
    }""")
    page.locator('#pendTimerBtn').click()
    waitstate('s.canRecord && s.comparisonCounts[1] > s.comparisonCounts[0]',timeout=20000)
    expect(page.locator(rows).last).to_contain_text('重心对照')
    mode('trial')
    expect(page.locator('[data-inquiry-fault]')).to_have_count(3)
    fault('mixed_variables')
    waitstate('s.effectiveLengthCm===18 && s.effectiveMass==="heavy" && s.compareMode==="none"')
    page.wait_for_function("labScenes.at(-1).getObjectByName('standard-pendulum-reference').visible")
    expect(page.locator('#inquiryNotice')).to_contain_text('标准参考摆')
    page.wait_for_function("labScenes.at(-1).getObjectByName('控制变量失效：同时改变两个条件，结论作废').visible")
    page.evaluate("""() => {
        window.impactSamples=[];
        function sample() {
            const state=qa.activeScene.getState();
            if(state.faultType==='push_release') {
                const scene=labScenes.at(-1);
                const bob=scene.getObjectByName('single-experiment-pendulum').children.at(-1);
                impactSamples.push([bob.getWorldPosition(labCamera.position.clone()).toArray(),state.collisionCount,
                    scene.getObjectByName('pendulum-stand-impact').visible]);
                if(state.stopped) return;
            }
            requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
    }""")
    fault('push_release')
    waitstate('s.collisionCount>0 && s.timerRunning')
    page.wait_for_function('heardNotes.includes(220)')
    page.wait_for_function("labScenes.at(-1).getObjectByName('swing-angle-sectors').visible")
    waitstate('s.stopped && s.collisionCount>0',timeout=16000)
    samples=page.evaluate('impactSamples')
    assert max(abs(position[2]) for position,_,_ in samples) > .06 and any(pulse for _,_,pulse in samples), samples
    bounce=next(i for i,(_,count,_) in enumerate(samples) if count)
    # Rendered frames can straddle the exact contact substep.
    assert min(position[0] for position,_,_ in samples[:bounce+2]) < -.45
    assert max(position[0] for position,_,_ in samples[bounce+1:bounce+8]) > samples[bounce][0][0]+.08
    waitstate('s.canRecord',timeout=20000)
    expect(page.locator(rows).last).to_contain_text('本轮计时无效')
    def pendulum_geometry():
        return page.evaluate("""() => {
            const pivot=labScenes.at(-1).children.find(x => x.isGroup && x.children.some(y=>y.geometry?.type==='TorusKnotGeometry'));
            return [pivot.rotation.z,pivot.children[0].scale.y,pivot.children[1].visible];
        }""")
    fault('half_as_one')
    page.wait_for_function("labScenes.at(-1).getObjectByName('wrong-left-count').visible")
    page.wait_for_function("labScenes.at(-1).getObjectByName('wrong-right-count').visible")
    page.wait_for_function("labScenes.at(-1).getObjectByName('return-half-count').visible")
    page.wait_for_function("labScenes.at(-1).getObjectByName('outbound-half-count').visible")
    waitstate('s.canRecord && s.swingCount===27',timeout=18000)
    expect(page.locator(rows).last).to_contain_text('15 秒实测 27 次')
    expect(page.locator(rows).last).to_contain_text('[试错对照]')
    expect(page.locator('#stageHud')).to_contain_text('标准 13.5 · 错数 27 次')
    length_before=pendulum_geometry()[1]
    page.locator('[data-prep-rehearse="shortened_knot"]').click()
    assert state()['effectiveLengthCm']==22 and state()['lengthCm']==30
    assert pendulum_geometry()[1]<length_before and pendulum_geometry()[2]
    mode('mystery')
    waitstate('s.faultType==="half_as_one" && s.timerRunning && s.speed===2 && s.timerElapsed>0')
    waitstate('s.swingCount>=3')
    assert page.evaluate("['wrong-left-count','wrong-right-count','return-half-count','outbound-half-count'].every(id=>!labScenes.at(-1).getObjectByName(id).visible)")
    expect(page.locator('#inquiryNotice')).to_contain_text('2x 自动开始')
    waitstate('!s.timerRunning && s.timerElapsed===15 && s.swingCount===27')
    action('replay')
    waitstate('s.timerRunning')
    wrong(0,'单程去一次')
    correct(1)
    waitstate('s.timerRunning && s.countPerHalfSwing===0.5')
    page.wait_for_function("labScenes.at(-1).getObjectByName('right-count').visible")
    action('next')
    waitstate('s.faultType==="shortened_knot" && s.lengthCm===30')
    wrong(2,'打结导致')
    correct(0)
    assert state()['effectiveLengthCm']==30
    page.wait_for_function("!labScenes.at(-1).children.find(x => x.isGroup && x.children.some(y=>y.geometry?.type==='TorusKnotGeometry')).children[1].visible")
    mode('standard')
    page.evaluate("qa.activeScene.applyControl({faultType:'push_release',revealVisuals:false})")
    page.wait_for_function("!labScenes.at(-1).getObjectByName('swing-angle-sectors').visible")

    choose('6a-u3-l2','mechanics')
    expect(page.locator('#stageHud .hud-metric:visible')).to_have_text('当前测力计实时读数 0.00 N')
    expect(page.locator('#stageHud')).to_contain_text('竖直物重 4.90 N（对比）')
    chat('模拟测力计没归零')
    waitstate('s.faultType==="unzeroed_gauge" && s.gaugeReading===0.8 && !s.running')
    page.wait_for_function("labScenes.at(-1).getObjectByName('gauge-zero-offset-band').visible && labCamera.position.distanceTo(labTarget)<1.7")
    expect(page.locator('#stageHud .hud-metric:visible')).to_have_text('当前测力计实时读数 0.80 N')
    action('record')
    expect(page.locator(rows).last).to_contain_text('空载读数 0.80 N')
    page.locator('#mechanicsStart').click()
    waitstate('s.canRecord')
    near(state()['gaugeReading']-state()['inclinedForce'],0.8)
    assert page.evaluate("""() => {
        const s=labScenes.at(-1), scale=s.getObjectByName('spring-dynamometer'), needle=s.getObjectByName('gauge-needle');
        const coil=s.getObjectByName('gauge-enclosed-spring'), sleeve=s.getObjectByName('gauge-transparent-sleeve');
        return scale.position.x+scale.scale.x*1.97 < 4.1 && scale.getObjectByName('gauge-hand-pull-ring').position.x > needle.position.x &&
            sleeve.material.transparent && needle.position.x<1.585 && Math.abs(coil.position.x+coil.scale.x-needle.position.x)<1e-8;
    }""")
    expect(page.locator(rows).last).to_contain_text('3.93 N')
    fault('jerky_pull')
    waitstate('s.running && s.pullAngle>20')
    expect(page.locator('#stageHud .hud-box')).to_have_attribute('style',re.compile('--unstable-reading'))
    waitstate('s.canRecord')
    assert state()['peakReading']-state()['inclinedForce']>1
    expect(page.locator(rows).last).to_contain_text('非匀速拉力峰值')
    fault('steep_rough')
    waitstate('s.angle===55 && s.surface==="towel" && s.canRecord && s.gaugeReading>s.directForce')
    mode('mystery')
    waitstate('s.gaugeReading===0.8 && !s.running')
    assert page.evaluate("!labScenes.at(-1).getObjectByName('gauge-zero-offset-band').visible")
    expect(page.locator('#stageHud .hud-metric:visible')).to_have_text('当前测力计实时读数 0.80 N')
    wrong(1,'未归零')
    page.evaluate("""() => {
        const needle=labScenes.at(-1).getObjectByName('gauge-needle');
        const spring=needle.parent.children.find(x=>x.geometry?.type==='TubeGeometry');
        window.gaugeRepairFrames=[];
        const sample=now=>{
            if(qa.activeScene.getState().faultType==='none') gaugeRepairFrames.push([needle.position.x,spring.scale.x]);
            if(gaugeRepairFrames.length<30) requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
    }""")
    correct(0)
    waitstate('s.canRecord && s.gaugeReading===s.inclinedForce')
    assert page.evaluate("""() => gaugeRepairFrames.some(([needle, spring], index) =>
        index > 0 && needle < gaugeRepairFrames[index-1][0] && spring < gaugeRepairFrames[index-1][1])""")
    action('next')
    waitstate('s.faultType==="jerky_pull"')
    wrong(2,'没有保持匀速直线运动')
    correct(0)
    waitstate('s.canRecord && s.peakReading===s.inclinedForce')
    mode('standard')
    mode('trial')
    expect(page.locator('[data-scene-mode]')).to_have_count(0)
    page.evaluate("qa.activeScene.applyControl({mode:'lever'})")
    expect(page.locator('#inquiryModes')).to_be_hidden()
    expect(page.locator('#inquiryPanel')).to_be_hidden()
    chat('模拟测力计没归零')
    expect(last_ai()).to_contain_text('当前实验未启用')
    waitstate('s.mode==="lever" && s.faultType==="none"')
    page.evaluate('qa.activeScene.applyControl({pivot:0,leftSlot:2,leftWeights:2,rightSlot:4,rightWeights:1})')
    expect(page.locator('#stageHud')).to_contain_text('左：2 格 × 2 个 = 4 · 右：4 格 × 1 个 = 4')
    expect(page.locator('#stageHud')).to_contain_text('杠杆平衡')
    page.locator('#newSceneRecord').click()
    expect(page.locator(rows).last).to_contain_text('左：2 格 × 2 个 = 4 · 右：4 格 × 1 个 = 4')
    expect(page.locator('[data-scene-mode]')).to_have_count(0)
    page.evaluate("qa.activeScene.applyControl({mode:'inclined_plane'})")
    expect(page.locator('[data-inquiry-mode="standard"]')).to_have_attribute('aria-pressed','true')
    expect(page.locator('#inquiryModes')).to_be_visible()
    page.locator('#recordsTab').click()
    page.locator('#clearRecordsBtn').click()
    page.locator('#stageWhiteboardBtn').click()
    page.locator('#mechanicsStart').click()
    expect(page.locator('#boardComparisonBtn')).to_have_text('📋 实验记录 (1)')
    page.locator('#boardComparisonBtn').click()
    expect(page.locator('#boardComparisonRows')).to_contain_text('斜面拉力')
    whiteboard()
    dock_fits()
    page.locator('#whiteboardBtn').click()
    expect(page.locator('#recordsTabCount')).to_have_text('(1)')
    page.locator('#sceneExtensionBtn').click()
    waitstate('s.mode==="slope_compare" && s.slopes.length===2')
    assert page.evaluate("labScenes.at(-1).getObjectByName('slope-comparison').visible")
    slopes=state()['slopes']
    assert (slopes[0]['angle'],slopes[1]['angle'])==(15,45)
    near(slopes[0]['length']*math.sin(math.radians(15)),slopes[1]['length']*math.sin(math.radians(45)))
    assert slopes[0]['force']<slopes[1]['force'] and slopes[0]['length']>slopes[1]['length']
    page.locator('#mechanicsStart').click()
    waitstate('s.running && s.slopes[1].traveled===s.slopes[1].length && s.slopes[0].traveled<s.slopes[0].length')
    waitstate('s.canRecord && s.slopes.every(slope => slope.traveled===slope.length)')
    expect(page.locator(rows).last).to_contain_text('15° 缓坡 vs 45° 陡坡')
    page.locator('#sceneExtensionBtn').click()
    waitstate('s.mode==="inclined_plane"')

    for id, submode in [('3b-u1-l3','cart'),('4a-u3-l1','cart'),('6a-u3-l3','lever')]:
        choose(id,'mechanics')
        waitstate(f's.mode==="{submode}"')
    choose('4a-u3-l2','mechanics')
    waitstate('s.mode==="inclined_plane"')
    chat('模拟测力计没归零')
    waitstate('s.mode==="inclined_plane" && s.faultType==="unzeroed_gauge"')

    choose('3b-u3-l1','optics')
    chat('模拟卡纸错位')
    expect(last_ai()).to_contain_text('当前实验未启用')
    waitstate('s.mode==="shadow" && s.faultType==="none"')
    choose('5a-u1-l3','optics')
    waitstate('s.mode==="reflect"')
    assert page.locator('#appSidebar').evaluate('e=>e.offsetWidth')==56
    page.locator('[data-scene-field="mirrorAngle"]').fill('45')
    waitstate('s.hit')
    page.click('#laserSwitch')
    waitstate('!s.laserOn && !s.hit')
    assert page.evaluate('''() => {
        const scene=labScenes.at(-1);
        return !scene.getObjectByName('laser-ray-0').visible && !scene.getObjectByName('laser-ray-1').visible &&
            scene.getObjectByName('reflection-target-lamp').material.color.getHex()===0x475569;
    }''')
    x,y=page.evaluate('''() => {
        const laser=labScenes.at(-1).getObjectByName('laser-source');
        const p=laser.position.clone().project(labCamera), r=document.querySelector('#threeContainer canvas').getBoundingClientRect();
        return [r.left+(1+p.x)*r.width/2,r.top+(1-p.y)*r.height/2];
    }''')
    page.mouse.click(x,y)
    waitstate('s.laserOn && s.hit')
    expect(page.locator('#laserSwitch')).to_have_text('🔦 关闭激光')
    assert page.evaluate("labScenes.at(-1).getObjectByName('reflection-target-lamp').material.color.getHex()===0x45ff9a")
    mode('trial')
    expect(page.locator('[data-inquiry-fault="misaligned_card"]')).to_have_count(0)
    fault('wrong_mirror_angle')
    waitstate('s.mode==="reflect" && s.mirrorAngle===27 && !s.hit')
    assert page.evaluate("labScenes.at(-1).getObjectByName('calibrated-reflection-reference').visible")
    page.wait_for_function('Math.abs(labCamera.position.z + 1.593) < 0.01')
    def reflection_in_frame():
        assert page.evaluate("""async () => {
            const { Vector3, Raycaster } = await import('three');
            const scene = labScenes.at(-1);
            const mirror = scene.getObjectByName('reflection-mirror');
            const lamp = scene.getObjectByName('reflection-target-lamp');
            const bulb = lamp.getWorldPosition(new Vector3());
            const visible = [mirror.getWorldPosition(new Vector3()), bulb, new Vector3(-1.5, 0.98, 2.5)].every(point => {
                const p = point.clone().project(labCamera);
                return Math.abs(p.x) < .98 && Math.abs(p.y) < .98 && Math.abs(p.z) < 1;
            });
            const sight = new Raycaster(labCamera.position, bulb.clone().sub(labCamera.position).normalize());
            return visible && sight.intersectObject(lamp.parent)[0]?.object === lamp;
        }""")
    reflection_in_frame()
    page.locator('#stageWhiteboardBtn').click()
    whiteboard()
    assert page.locator('#inquiryPanel').bounding_box()['y'] < page.locator('#controlDeck').bounding_box()['y']
    reflection_in_frame()
    page.locator('#whiteboardBtn').click()
    chat('模拟卡纸错位')
    expect(last_ai()).to_contain_text('另一种光学实验')
    waitstate('s.mode==="reflect" && s.faultType==="wrong_mirror_angle"')
    mode('mystery')
    waitstate('s.mode==="reflect" && s.faultType==="wrong_mirror_angle"')
    assert page.evaluate("!labScenes.at(-1).getObjectByName('calibrated-reflection-reference').visible")
    wrong(1,'没有校准')
    correct(0)
    waitstate('s.mode==="reflect" && s.hit')
    reflection_in_frame()
    assert page.evaluate("labScenes.at(-1).getObjectByName('reflection-target-lamp').material.color.getHex()===0x45ff9a")
    mode('trial')
    fault('diffuse_paper')
    assert not state()['hit']
    assert page.evaluate('''() => {
        const scene=labScenes.at(-1), group=scene.getObjectByName('diffuse-reflection-rays');
        return scene.getObjectByName('diffuse-white-paper').visible && group.visible
          && group.children.filter(ray => ray.visible).length>=8
          && group.children[0].quaternion.angleTo(group.children.at(-1).quaternion)>.8;
    }''')
    mode('mystery')
    action('next')
    waitstate('s.faultType==="diffuse_paper" && !s.hit')
    assert page.evaluate("!labScenes.at(-1).getObjectByName('fault-focus-ring').visible")
    wrong(1,'粗糙白纸')
    correct(0)
    waitstate('s.hit')
    mode('standard')
    page.click('#stageHelpBtn')
    page.click('#periscopeBtn')
    waitstate('s.mode==="periscope" && s.mirrorBounces===2 && s.hit')
    assert page.evaluate("labScenes.at(-1).getObjectByName('periscope-obstruction').visible")
    page.locator('[data-scene-field="secondMirrorAngle"]').fill('55')
    waitstate('s.mirrorBounces===2 && !s.hit')
    page.locator('[data-scene-field="secondMirrorAngle"]').fill('45')
    waitstate('s.hit')
    page.locator('#newSceneRecord').click()
    expect(page.locator(rows).last).to_contain_text('2 次反射')
    notes=page.evaluate('heardNotes')
    assert {820, 220, 175, 659.25, 880}.issubset(notes), set(notes)
    print('斜向拉力、等高双坡、白纸漫反射、潜望镜与四类 Web Audio 音效通过',flush=True)

    choose('5a-u1-l2','optics')
    waitstate('s.hit')
    mode('trial')
    fault('misaligned_card')
    waitstate('s.blockedCard===2 && !s.hit && s.offset===0.24')
    action('record')
    expect(page.locator(rows).last).to_contain_text('光斑停在 2 号挡板')
    expect(page.locator('[data-inquiry-fault="wrong_mirror_angle"]')).to_have_count(0)
    action('clear')
    waitstate('s.mode==="straight" && s.hit && s.faultType==="none"')
    expect(camera_control).to_be_hidden()
    mode('mystery')
    waitstate('s.blockedCard===2 && !s.hit')
    wrong(1,'卡纸没有对齐')
    correct(0)
    waitstate('s.hit && s.offset===0')
    mode('standard')
    expect(page.locator('[data-scene-mode]')).to_have_count(0)
    page.evaluate("qa.activeScene.applyControl({mode:'shadow'})")
    expect(page.locator('#inquiryModes')).to_be_hidden()
    for sun, shadow in ((135,315), (180,0), (225,45)):
        page.evaluate('(sunAzimuth) => qa.activeScene.applyControl({sunAzimuth})', sun)
        assert state()['shadowAzimuth']==shadow
    assert page.evaluate("""() => {
        const s=labScenes.at(-1), lights=[];
        s.traverseVisible(x => { if (x.isLight && x.castShadow) lights.push(x.name); });
        return s.background.isColor && s.background.getHex()===0xc8e8ff && lights.join()==='shadow-sunlight';
    }""")

    choose('5a-u2-l2','earth')
    expect(page.locator('.stage-science-note')).to_have_text('※ 为便于观察，地壳厚度已放大示意（非真实比例）')
    assert page.evaluate("""() => {
        const s=labScenes.at(-1);
        return ['crust','mantle','outer_core','inner_core'].map(x=>s.getObjectByName('earth-cut-'+x).material.color.getHex()).join()
            === [0x65534e,0xe97142,0xf6c844,0xfff4dd].join();
    }""")
    expect(page.locator('#lessonPlanContent .lesson-plan-note')).to_have_count(2)
    expect(page.locator('[data-prep-rehearse]')).to_have_count(0)
    choose('6b-u3-l3','solar_sandbox')
    expect(page.frame_locator('#sandboxFrame').locator('#stage canvas')).to_be_visible(timeout=25000)
    solar=page.frame_locator('#sandboxFrame').locator('#stage canvas')
    eclipse=page.frame_locator('#sandboxFrame')
    expect(eclipse.locator('#scaleNote')).to_be_visible()
    expect(eclipse.locator('#cardName')).to_contain_text('日全食')
    assert solar.evaluate("""() => {
        const s=qaSolar.scene;
        const u=s.getObjectByName('lunar-umbra').geometry.parameters;
        const p=s.getObjectByName('lunar-penumbra').geometry.parameters;
        return u.radiusTop>0 && u.radiusTop<u.radiusBottom && p.radiusTop>p.radiusBottom &&
            s.getObjectByName('earth-eclipse-shadow').material.isShaderMaterial &&
            ['太阳','月球','地球'].every(name=>s.getObjectByName(name)?.isSprite);
    }""")
    page.locator('#stageEmbedBtn').click()
    expect(modal.locator('#pptInquiryModes')).to_be_hidden()
    download_pptx(page.locator('#stageLessonTitle').inner_text(),
                  BASE+'?lesson=6b-u3-l3&mode=whiteboard&embed=1','动手做',
                  solar.evaluate('(c) => [c.width,c.height]'))
    modal.get_by_role('button',name='关闭').click()
    page.locator('#stageWhiteboardBtn').click()
    expect(page.locator('#sandboxFrame')).to_be_visible()
    expect(page.locator('#whiteboardBtn')).to_have_text('退出白板')
    expect(eclipse.locator('body')).to_have_attribute('data-board','1')
    assert solar.evaluate('qaSolar.camera.zoom===0.74')
    page.locator('#whiteboardBtn').click()
    if OFFLINE:
        assert all(url.startswith(BASE) for url in requested),requested
    assert not errors,errors
    print('断网冷启动、错因案件及内置 WebGL 引擎通过' if OFFLINE else '错因案件、课例隔离及十个引擎交互，AI 请求的模拟防泄题和记录导出通过',flush=True)

    def change_direction(letter):
        page.click('#changeLesson')
        page.click('#generateDirectionsBtn')
        cards=page.locator('.dir-card')
        expect(cards).to_have_count(3)
        assert len(set(cards.locator('.dir-template-preview').all_text_contents()))==3
        page.locator(f'[data-dir-id="{letter}"]').click()
        page.locator('#buildLabBtn').click()

    def camera():
        return page.evaluate('labCamera.position.toArray()')

    def visible_labels(names, expected=True):
        page.wait_for_function("""([names, expected]) => {
            const visible = new Set();
            labScenes.at(-1).traverseVisible(x => { if (x.isSprite) visible.add(x.name); });
            return names.every(name => visible.has(name) === expected);
        }""", arg=[names, expected])

    checked_studios=set()
    for lesson_id, engine, b_state, c_state, labels in [
        ('4b-u2-l2', 'circuit', 's.isLit && s.batteries===2', 's.faultType==="reverse_battery"', ['钨丝发光点','侧壁金属点','底端锡点']),
        ('5a-u3-l3', 'pendulum', 's.lengthCm===45 && s.mass==="heavy"', 's.lengthCm===25 && s.gravity==="moon"', ['悬点（摆长起点）','摆锤重心（终点）']),
        ('5a-u3-l2', 'pendulum', 's.lengthCm===45', 's.faultType==="half_as_one"', ['悬点（摆长起点）']),
        ('5a-u1-l3', 'optics', 's.mirrorAngle===45 && s.hit', 's.faultType==="wrong_mirror_angle"', ['入射角 = 反射角']),
        ('5a-u1-l2', 'optics', 's.offset===0 && s.hit', 's.faultType==="misaligned_card"', ['三点一线同轴光路']),
        ('6a-u3-l2', 'mechanics', 's.angle===30 && s.surface==="wood"', 's.faultType==="unzeroed_gauge"', ['坡度角 30° 基准','拉力方向 →','← 摩擦力方向']),
        ('6a-u3-l3', 'mechanics', 's.mode==="lever" && s.pivot===-0.4', 's.mode==="lever" && s.leftWeights===4', ['支点','动力臂','阻力臂']),
        ('4a-u3-l1', 'mechanics', 's.mode==="cart" && s.pullForce===1.6', 's.mode==="cart" && s.surface==="towel"', ['拉力方向 →','← 滚动摩擦']),
        ('5a-u2-l2', 'earth', 's.cutAngle===105 && s.highlightLayer==="mantle"', 's.cutAngle===160 && s.highlightLayer==="crust" && !s.autoRotate',
         ['地壳（约 17 km）','地幔（约 2900 km）','外核（约 2200 km）','内核（半径约 1220 km）'])
    ]:
        choose(lesson_id, engine)
        if engine not in checked_studios:
            checked_studios.add(engine)
            expect(page.locator('#pptExportModal #captureSceneBtn')).to_have_count(1)
            checks=page.evaluate("""async () => {
                const canvas = document.querySelector('#threeContainer canvas');
                const size = () => [canvas.width, canvas.height, labCamera.aspect].join();
                const scene = qa.activeScene;
                const before = JSON.stringify(scene.getState());
                const view = JSON.stringify(scene.getCameraView());
                const viewport = size();
                const png = scene.captureSnapshot();
                const preserved = before === JSON.stringify(scene.getState()) &&
                    view === JSON.stringify(scene.getCameraView()) && viewport === size();
                const bitmap = await createImageBitmap(await (await fetch(png)).blob());
                const sample = document.createElement('canvas');
                sample.width = sample.height = 32;
                const context = sample.getContext('2d');
                context.drawImage(bitmap, 0, 0, 32, 32);
                const pixels = new Uint32Array(context.getImageData(0, 0, 32, 32).data.buffer);
                const result = {width: bitmap.width, height: bitmap.height, colors: new Set(pixels).size, preserved};
                bitmap.close();
                return result;
            }""")
            assert checks['width']==1920 and checks['height']==1080 and checks['colors']>25 and checks['preserved'], (engine,checks)
        visible_labels(labels,engine=='earth')
        base=camera()
        change_direction('B')
        waitstate(b_state)
        expect(page.locator('#anatomyToggleBtn')).to_have_attribute('aria-pressed','true')
        visible_labels(labels)
        page.wait_for_function('initial => labCamera.position.distanceTo({x:initial[0],y:initial[1],z:initial[2]})>1',arg=base)
        if engine in ['circuit','optics','pendulum'] or lesson_id=='6a-u3-l2':
            expect(page.locator('[data-inquiry-mode="standard"]')).to_have_attribute('aria-pressed','true')
        page.locator('#anatomyToggleBtn').click()
        visible_labels(labels,False)
        page.locator('#anatomyToggleBtn').click()
        visible_labels(labels)
        if engine in ['circuit','pendulum','optics'] or lesson_id=='6a-u3-l2':
            mode('mystery')
            visible_labels(labels,False)
            mode('standard')
            visible_labels(labels)
        change_direction('C')
        waitstate(c_state)
        visible_labels(labels,engine=='earth')
        expect(page.locator('#anatomyToggleBtn')).to_be_hidden()
        if 'faultType' in c_state:
            expect(page.locator('[data-inquiry-mode="mystery"]')).to_have_attribute('aria-pressed','true')
            expect(page.locator('#inquiryNotice')).to_contain_text('第 1 案')
            assert page.evaluate("!labScenes.at(-1).getObjectByName('fault-focus-ring').visible")
        if lesson_id=='5a-u3-l3':
            expect(page.locator('#inquiryNotice')).to_contain_text('月球校准挑战')
        change_direction('A')
        waitstate(f's.engine==="{engine}"')
        visible_labels(labels,engine=='earth')
        expect(page.locator('#anatomyToggleBtn')).to_be_hidden()

    choose('6b-u3-l1','solar_sandbox')
    frame=page.frame_locator('#sandboxFrame')
    expect(frame.locator('#stage canvas')).to_be_visible()
    expect(frame.locator('#cardName')).to_contain_text('太阳')
    expect(frame.locator('#speedVal')).to_have_text('1.0x')
    with page.expect_download() as solar_image:
        page.click('#stageEmbedBtn')
        page.click('#captureSceneBtn')
        page.keyboard.press('Escape')
    assert Path(solar_image.value.path()).read_bytes().startswith(b'\x89PNG\r\n\x1a\n')
    for letter, name, speed in [('B','土星','1.5x'),('C','地球','0.5x'),('A','太阳','1.0x')]:
        change_direction(letter)
        expect(frame.locator('#cardName')).to_contain_text(name)
        expect(frame.locator('#speedVal')).to_have_text(speed)
    page.locator('[data-playbook-act="1"]').click()
    expect(frame.locator('#cardName')).to_contain_text('地球')
    expect(frame.locator('#speedVal')).to_have_text('1.5x')
    page.locator('[data-playbook-act="2"]').click()
    expect(frame.locator('#cardName')).to_contain_text('土星')
    expect(frame.locator('#speedVal')).to_have_text('2.0x')
    choose('3b-u3-l2','solar_sandbox')
    expect(frame.locator('#moonVal')).to_have_text('0°')
    change_direction('B')
    expect(frame.locator('#moonVal')).to_have_text('90°')
    change_direction('C')
    expect(frame.locator('#moonVal')).to_have_text('180°')
    expect(frame.locator('#cardName')).to_contain_text('满月')
    page.locator('[data-playbook-act="1"]').click()
    expect(frame.locator('#moonVal')).to_have_text('90°')
    expect(page.locator(rows)).to_have_count(1)
    if OFFLINE:
        assert all(url.startswith(BASE) for url in requested),requested
    print('A/B/C 默认机位、原理标注开关、防剧透与本地天体指令通过',flush=True)

    # End-to-end Agent Prep & Dual-End Playbook verification
    page.set_viewport_size({'width':1366,'height':768})
    page.evaluate('localStorage.clear()')
    page.goto(BASE,wait_until='networkidle',timeout=60000)
    instrument_scenes()
    assert page.evaluate('!qa.liveMode')

    # a) Demo chip -> 4-step #agentRunPanel -> Step 3 5a-u3-l3 with 4 acts
    page.locator('#agentGoalInput').click()
    page.locator('.agent-demo-chip[data-agent-demo="pendulum"]').click()
    expect(page.locator('#agentGoalInput')).to_be_focused()
    expect(page.locator('#agentGoalInput')).to_have_value(re.compile('半摆当一摆'))
    expect(page.locator('#agentRunPanel')).to_be_hidden()
    page.locator('#agentGoalInput').press('End')
    page.locator('#agentGoalInput').press('Shift+Enter')
    assert page.locator('#agentGoalInput').input_value().endswith('\n')
    page.locator('#agentGoalInput').press('Enter')
    expect(page.locator('#agentRunPanel')).to_be_visible()
    assert page.locator('#agentRunPanel').bounding_box()['y'] >= page.locator('.agent-input-bar').bounding_box()['y'] + page.locator('.agent-input-bar').bounding_box()['height'] - 14
    expect(page.locator('#agentRunPanel .agent-run-step')).to_have_count(4)
    expect(page.locator('#agentRunPanel .agent-run-step.done')).to_have_count(4,timeout=10000)
    expect(page.locator('#stepView3')).to_be_visible()
    waitstate('s.engine==="pendulum"')
    assert page.evaluate('qa.lessonId==="5a-u3-l3"')
    expect(page.locator('#stageLessonTitle')).to_have_text('摆的快慢')
    expect(page.locator('#lessonPlaybookSection')).to_be_visible()
    expect(page.locator('#lessonPlaybookSection .playbook-act')).to_have_count(4)
    expect(page.locator('#lessonPlaybookSection [data-playbook-act]')).to_have_count(4)
    expect(page.locator('[data-playbook-act="0"]')).to_have_attribute('aria-pressed','true')

    # b) Click [data-playbook-act] buttons
    page.locator('[data-playbook-act="1"]').click()
    waitstate('qa.inquiry.mode==="trial" && s.faultType==="half_as_one"')
    expect(page.locator('[data-playbook-act="1"]')).to_have_attribute('aria-pressed','true')
    page.locator('[data-playbook-act="2"]').click()
    waitstate('qa.inquiry.mode==="mystery" && s.faultType==="shortened_knot"')
    expect(page.locator('#faultCameraBtn')).to_be_hidden()
    expect(page.locator('#inquiryNotice')).not_to_contain_text('半摆当一摆')
    expect(page.locator('[data-playbook-act="2"]')).to_have_attribute('aria-pressed','true')
    page.locator('[data-playbook-act="3"]').click()
    page.wait_for_function('qa.inquiry.repairing && qa.inquiry.closeup && qa.activeScene.getState().faultType!=="none"')
    waitstate('qa.inquiry.mode==="standard" && s.faultType==="none"')
    expect(page.locator('[data-playbook-act="3"]')).to_have_attribute('aria-pressed','true')
    page.wait_for_function("labScenes.at(-1).getObjectByName('✅ 已修正！').visible")
    page.wait_for_function("!labScenes.at(-1).getObjectByName('✅ 已修正！').visible && !qa.inquiry.closeup")
    page.locator('[data-playbook-act="0"]').click()
    waitstate('qa.inquiry.mode==="standard" && s.faultType==="none"')

    # c) Whiteboard Playbook at 1280x720 + mutual exclusion with #boardComparison
    page.set_viewport_size({'width':1280,'height':720})
    page.locator('#stageWhiteboardBtn').click()
    whiteboard()
    dock_fits()
    expect(page.locator('#boardPlaybookNav')).to_be_visible()
    expect(page.locator('#boardPlaybookCueBtn')).to_have_text('🎬 1/4 幕')
    expect(page.locator('#boardPlaybookPrevBtn')).to_be_disabled()
    expect(page.locator('#boardPlaybookNextBtn')).to_be_enabled()
    page.keyboard.press('Space')
    waitstate('s.paused === true')
    paused_elapsed=state()['timerElapsed']
    page.wait_for_timeout(180)
    assert state()['timerElapsed']==paused_elapsed
    page.keyboard.press('Space')
    waitstate('!s.paused')
    page.keyboard.press('KeyR')
    waitstate('s.timerElapsed === 0 && !s.timerRunning')
    page.keyboard.press('ArrowRight')
    expect(page.locator('#boardPlaybookCueBtn')).to_have_text('🎬 2/4 幕')
    waitstate('qa.inquiry.mode==="trial" && s.faultType==="half_as_one"')
    dock_fits()
    page.locator('#boardPlaybookNextBtn').click()
    expect(page.locator('#boardPlaybookCueBtn')).to_have_text('🎬 3/4 幕')
    waitstate('qa.inquiry.mode==="mystery" && s.faultType==="shortened_knot"')
    expect(page.locator('#faultCameraBtn')).to_be_hidden()
    dock_fits()
    page.locator('#boardPlaybookCueBtn').click()
    expect(page.locator('#boardPlaybookCue')).to_be_visible()
    expect(page.locator('#boardPlaybookCueBtn')).to_have_attribute('aria-expanded','true')
    expect(page.locator('#boardComparison')).to_be_hidden()
    expect(page.locator('#boardPlaybookActPills [data-board-act]')).to_have_count(4)
    whiteboard()
    dock_fits()
    page.locator('#boardComparisonBtn').click()
    expect(page.locator('#boardComparison')).to_be_visible()
    expect(page.locator('#boardPlaybookCue')).to_be_hidden()
    page.locator('#boardPlaybookCueBtn').click()
    expect(page.locator('#boardPlaybookCue')).to_be_visible()
    expect(page.locator('#boardComparison')).to_be_hidden()
    page.locator('#boardPlaybookPrevBtn').click()
    expect(page.locator('#boardPlaybookCueBtn')).to_have_text('🎬 2/4 幕')
    waitstate('qa.inquiry.mode==="trial" && s.faultType==="half_as_one"')
    page.locator('#boardPlaybookCloseBtn').click()
    expect(page.locator('#boardPlaybookCue')).to_be_hidden()
    expect(page.locator('#boardPlaybookCueBtn')).to_be_focused()
    page.locator('#whiteboardBtn').click()
    expect(page.locator('.lab-copilot-col')).to_be_visible()

    # e) Natural-language input for newly native lessons and an open-ended custom topic
    page.set_viewport_size({'width':1366,'height':768})
    page.locator('#galleryNavBtn').click()
    expect(page.locator('#agentRunPanel')).to_be_hidden()
    page.locator('#newAgentPrepBtn').click()
    page.locator('.agent-demo-chip[data-agent-demo="circuit"]').click()
    page.locator('#runAgentPrepBtn').click()
    expect(page.locator('#agentRunPanel')).to_be_visible()
    page.locator('#catalogNavBtn').click()
    page.locator('[data-lesson-id="5a-u3-l3"]').click()
    expect(page.locator('#agentRunPanel')).to_be_hidden()
    page.locator('#newAgentPrepBtn').click()
    expect(page.locator('#runAgentPrepBtn')).to_be_enabled()

    page.locator('#agentGoalInput').fill('三年级《水沸腾了》')
    page.locator('#runAgentPrepBtn').click()
    expect(page.locator('#agentRunPanel .agent-run-step.done')).to_have_count(4,timeout=10000)
    expect(page.locator('#stepView3')).to_be_visible()
    page.wait_for_function('() => qa.activeEngine === "thermal_lab" && qa.labLesson?.title === "水沸腾了"')
    expect(page.locator('#stageLessonTitle')).to_have_text('水沸腾了')
    expect(page.locator('#lessonPlaybookSection .playbook-act')).to_have_count(4)

    page.click('#changeLesson')
    page.locator('#agentGoalInput').fill('四下《比较不同的土壤》')
    page.locator('#runAgentPrepBtn').click()
    expect(page.locator('#agentRunPanel .agent-run-step.done')).to_have_count(4,timeout=10000)
    expect(page.locator('#stepView3')).to_be_visible()
    page.wait_for_function('() => qa.activeEngine === "life_micro" && qa.labLesson?.title === "比较不同的土壤"')
    expect(page.locator('#stageLessonTitle')).to_have_text('比较不同的土壤')
    expect(page.locator('#lessonPlaybookSection .playbook-act')).to_have_count(4)

    page.click('#changeLesson')
    page.locator('#agentGoalInput').fill('探究降落伞下降快慢')
    page.locator('#agentGoalInput').press('Enter')
    expect(page.locator('#agentRunPanel .agent-run-step.done')).to_have_count(4,timeout=10000)
    expect(page.locator('#stepView3')).to_be_visible()
    page.wait_for_function('() => qa.activeEngine === "ai_sandbox" && qa.labLesson?.title === "探究降落伞下降快慢"')
    expect(page.locator('#stageLessonTitle')).to_have_text('探究降落伞下降快慢')
    expect(page.locator('#lessonPlaybookSection .playbook-act')).to_have_count(3)
    assert not errors,errors
    assert page.evaluate("JSON.parse(localStorage.getItem('xiaoke-prep:recent')).length") == 3
    print('智能体一键备课、双端剧本联动、白板互排浮层及非内置课例保留通过',flush=True)

    draft=browser.new_page(viewport={'width':1280,'height':720})
    draft.on('pageerror',lambda e: errors.append(str(e)))
    draft.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    if OFFLINE:
        draft.route('**/*',lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    draft.add_init_script('''(() => {
      window.SpeechRecognition = class {
        start() {
          if (this.lang !== 'zh-CN') throw Error('Wrong language');
          setTimeout(() => this.onresult({results:[[{transcript:'灯泡'}]]}), 80);
        }
        stop() { this.onend(); }
        abort() { this.onend(); }
      };
    })()''')
    draft.goto(BASE)
    draft.locator('#voicePrepBtn').click()
    expect(draft.locator('#voicePrepBtn')).to_have_attribute('aria-pressed','true')
    expect(draft.locator('#agentGoalInput')).to_have_value('灯泡')
    draft.locator('#voicePrepBtn').click()
    expect(draft.locator('#voicePrepBtn')).to_have_attribute('aria-pressed','false')
    draft.locator('#agentGoalInput').fill('简易电路')
    draft.locator('#lessonSuggestions [data-suggested-lesson="4b-u2-l2"]').click()
    draft.click('#stageHelpBtn')
    expect(draft.locator('.stage-viewport #resetCameraBtn')).to_be_visible()
    draft.keyboard.press('Escape')
    expect(draft.locator('.stage-guide')).to_be_visible()
    draft.locator('#dismissStageGuideBtn').click()
    expect(draft.locator('.stage-guide')).to_be_hidden()
    with draft.expect_download() as snapshot:
        draft.click('#stageEmbedBtn')
        draft.click('#captureSceneBtn')
        draft.keyboard.press('Escape')
    assert snapshot.value.suggested_filename=='小科智教_简易电路_3D实验.png'
    png=Path(snapshot.value.path()).read_bytes()
    assert png.startswith(b'\x89PNG\r\n\x1a\n') and len(png)>15000
    assert (int.from_bytes(png[16:20],'big'),int.from_bytes(png[20:24],'big'))==(1920,1080)
    draft.locator('[data-edit-playbook="add"]').click()
    first=draft.locator('[data-playbook-card="0"]')
    added=draft.locator('[data-playbook-card="4"]')
    added.locator('[data-act-field="title"]').fill('小组交换证据')
    added.locator('[data-act-field="goal"]').fill('比较两组测量条件')
    added.locator('[data-act-field="teacherSay"]').fill('哪一组证据能解释灯泡不亮？')
    expect(added.locator('h4')).to_have_text('第 5 幕 · 小组交换证据')
    first.locator('summary').click()
    first.locator('[data-act-field="title"]').fill('从灯泡观察开始')
    draft.locator('#circuitRecordBtn').click()
    draft.locator('.stage-camera-tools [data-sound-toggle]').click()
    expect(draft.locator('.stage-camera-tools [data-sound-toggle]')).to_have_text('🔇')
    draft.reload()
    resume=draft.locator('#recentPrep [data-resume-prep]').first
    expect(resume).to_contain_text('简易电路（已改剧本 · 1 条记录）')
    resume.click()
    expect(draft.locator('.stage-camera-tools [data-sound-toggle]')).to_have_text('🔇')
    expect(first.locator('h4')).to_have_text('第 1 幕 · 从灯泡观察开始')
    expect(added.locator('h4')).to_have_text('第 5 幕 · 小组交换证据')
    expect(draft.locator('#recordsTabCount')).to_have_text('(1)')
    with draft.expect_download() as saved_plan:
        draft.click('#stageEmbedBtn')
        draft.click('#exportMdBtn')
        draft.keyboard.press('Escape')
    report_text=Path(saved_plan.value.path()).read_text(encoding='utf-8')
    assert all(value in report_text for value in ('小组交换证据','比较两组测量条件','哪一组证据能解释灯泡不亮？','class="records"'))
    draft.locator('#stageEmbedBtn').click()
    with draft.expect_download(timeout=35000) as saved_deck:
        draft.locator('#downloadPptxBtn').click()
    with ZipFile(saved_deck.value.path()) as archive:
        assert archive.testzip() is None
        slide=archive.read('ppt/slides/slide6.xml').decode()
        assert all(value in slide for value in ('小组交换证据','比较两组测量条件','哪一组证据能解释灯泡不亮？'))
        rels=archive.read('ppt/slides/_rels/slide6.xml.rels').decode()
        assert 'act=5' in rels
        assert '课堂观察记录 · 最近实测' in archive.read('ppt/slides/slide7.xml').decode()
    draft.locator('#pptExportModal').press('Escape')
    draft.locator('#stageWhiteboardBtn').click()
    expect(draft.locator('#captureSceneBtn')).to_be_hidden()
    expect(draft.locator('#boardKeyHint')).to_be_visible()
    whiteboard(draft)
    expect(draft.locator('.stage-top-btns [data-sound-toggle]')).to_have_text('🔇')
    draft.locator('.stage-top-btns [data-sound-toggle]').click()
    expect(draft.locator('.stage-top-btns [data-sound-toggle]')).to_have_text('🔊')
    overlay=draft.locator('#boardGuessOverlay')
    draft.keyboard.press('b')
    expect(overlay).to_be_focused()
    draft.wait_for_function("getComputedStyle(document.querySelector('#boardGuessOverlay')).opacity === '1'")
    assert overlay.bounding_box() == dict(x=0,y=0,width=1280,height=720)
    expect(overlay).to_contain_text('请先猜想实验现象')
    expect(draft.locator('#whiteboardDock')).to_have_attribute('inert','')
    draft.keyboard.press('b')
    expect(overlay).to_be_hidden()
    draft.locator('#boardGuessBtn').click()
    expect(overlay).to_be_visible()
    overlay.click()
    expect(overlay).to_be_hidden()
    expect(draft.locator('#boardGuessBtn')).to_be_focused()
    draft.locator('#toggleDockBtn').click()
    expect(draft.locator('#stageHud .hud-metric').first).to_be_visible()
    assert float(draft.locator('#stageHud .hud-metric').first.evaluate('(e) => parseFloat(getComputedStyle(e).fontSize)')) >= 24
    draft.locator('#boardComparisonBtn').click()
    assert draft.locator('#boardComparisonRows td').first.evaluate('(e) => getComputedStyle(e).fontSize') == '18px'
    draft.locator('#boardCloseComparisonBtn').click()
    draft.locator('#boardInkBtn').click()
    ink=draft.locator('#boardInk')
    expect(ink).to_be_visible()
    draft.locator('[data-ink="#fde047"]').click()
    draft.mouse.move(340,410)
    draft.mouse.down()
    draft.mouse.move(440,410,steps=10)
    draft.mouse.up()
    pixel='(canvas) => [...canvas.getContext("2d").getImageData(Math.round(canvas.width*390/1280), Math.round(canvas.height*410/720), 1, 1).data]'
    assert ink.evaluate(pixel) == [253,224,71,255]
    draft.locator('#boardInkBtn').click()
    expect(ink).to_be_hidden()
    assert ink.evaluate('(e) => getComputedStyle(e).pointerEvents') == 'none'
    draft.locator('#boardInkBtn').click()
    assert ink.evaluate(pixel) == [253,224,71,255]
    draft.locator('#clearBoardInkBtn').click()
    assert ink.evaluate(pixel)[3] == 0
    draft.locator('#boardInkBtn').click()
    draft.keyboard.press('PageDown')
    expect(draft.locator('#boardActTitle')).to_contain_text('第 2/5 幕')
    expect(draft.locator('#boardActBanner')).to_have_attribute('inert','',timeout=6000)
    expect(draft.locator('#boardKeyHint')).to_be_hidden()
    draft.locator('#boardPlaybookCueBtn').click()
    draft.locator('[data-board-act="4"]').click()
    expect(draft.locator('#boardActTitle')).to_have_text('第 5/5 幕 · 小组交换证据')
    expect(draft.locator('#boardActQuestion')).to_have_text('哪一组证据能解释灯泡不亮？')
    expect(draft.locator('#boardPlaybookCueBody')).to_contain_text('比较两组测量条件')
    draft.locator('#pinActBannerBtn').click()
    expect(draft.locator('#pinActBannerBtn')).to_have_attribute('aria-pressed','true')
    draft.locator('#closeActBannerBtn').click()
    expect(draft.locator('#boardActBanner')).to_have_attribute('inert','')
    draft.locator('#whiteboardBtn').click()
    added.locator('summary').click()
    added.locator('[data-edit-playbook="delete"]').click()
    expect(added).to_have_count(0)
    draft.locator('[data-edit-playbook="reset"]').click()
    expect(first.locator('h4')).to_contain_text('规范基准演示')
    expect(draft.locator('#recordsTabCount')).to_have_text('(1)')
    draft.close()
    assert not errors,errors
    print('v17 剧本自动暂存、A4 与逐幕 PPT 同步、白板批注、收起读数及切幕横幅通过',flush=True)

    agent=browser.new_page(viewport={'width':1280,'height':720},ignore_https_errors=True)
    agent.add_init_script("AbortSignal.timeout = AbortSignal.any = undefined")
    agent.on('pageerror',lambda e: errors.append(str(e)))
    agent.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    agent.on('response',lambda r: errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
    if OFFLINE:
        agent.route('**/*',lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    agent.route('**/app.js*',instrument_app)
    agent.route('**/api/config-status',lambda route: route.fulfill(status=200,content_type='text/plain',body='static'))
    free_calls=[]
    route_calls=[]
    build_calls=[]
    own_calls=[]
    own_routes=[]
    sandbox_html='<canvas id="mockSandbox"></canvas><script>document.getElementById("mockSandbox").width = 320;</script>'
    def mock_free(route):
        if route.request.method=='GET':
            route.fulfill(json={'available':True,'provider':'deepseek','dailyLimit':30},headers={'X-RateLimit-Remaining':'30'})
            return
        data=route.request.post_data_json
        assert 'Authorization' not in route.request.headers and 'apiKey' not in data
        system=data['messages'][0]['content']
        if '首页意图路由器' in system:
            assert data['max_tokens']==180 and data['response_format']=={'type':'json_object'}
            goal=json.loads(data['messages'][1]['content'])['goal']
            route_calls.append(goal)
            if '土壤' in goal:
                reply=json.dumps({'tool':'generate_3d','lessonId':'4b-u3-l3','reason':'匹配土壤原生实验'})
            elif '课堂剧本' in goal:
                reply=json.dumps({'tool':'prep_builtin','lessonId':'4b-u2-l2','reason':'识别为备课'})
            else:
                reply=json.dumps({'tool':'student_inquiry','reason':'先用问题引导科学探究'})
        elif data['max_tokens']==8192:
            build_calls.append(data)
            reply=sandbox_html
        else:
            free_calls.append(data)
            if '只润色每幕' in system:
                acts=json.loads(data['messages'][1]['content'])['acts']
                reply=json.dumps({'goalSummary':'先预测，后对比。','acts':[{'id':acts[0]['id'],'title':'先预测灯泡状态'}]})
            elif '课堂快照' in system:
                # A question can never execute even an unexpected control returned by the model.
                reply=json.dumps({'reply':'红线接到哪里？试着用记录里的正常通路做对比。','control':{'resetFault':True}})
            else:
                reply='看看灯泡有哪些接点，你想先试接哪两个？'
        remaining=30-len(free_calls)-len(route_calls)-len(build_calls)
        route.fulfill(json={'model':'deepseek-chat','choices':[{'message':{'content':reply}}]},
                      headers={'X-RateLimit-Remaining':str(remaining)})
    def mock_own(route):
        own_calls.append(route.request.headers.get('authorization'))
        data=route.request.post_data_json
        if '首页意图路由器' in data['messages'][0]['content']:
            assert data['max_tokens']==180
            own_routes.append(json.loads(data['messages'][1]['content'])['goal'])
            reply=json.dumps({'tool':'student_inquiry','reason':'观察种子发芽的条件'})
        elif data.get('max_tokens')==8192:
            reply=sandbox_html
        else:
            reply=json.dumps({'reply':'你能先比一比两条回路吗？'})
        route.fulfill(json={'choices':[{'message':{'content':reply}}]})
    agent.route('**/api/chat',mock_free)
    agent.route('https://own-model.test/v1/chat/completions',mock_own)
    agent.goto(BASE,wait_until='networkidle',timeout=60000)
    expect(agent.locator('#modeToggleText')).to_contain_text('今日余 30/30')
    agent.locator('#agentGoalInput').fill('帮我生成土壤的模型')
    agent.locator('#agentGoalInput').press('Enter')
    expect(agent.locator('#agentRunPanel [data-agent-step=search_curriculum]')).to_contain_text('🧠 匹配土壤原生实验')
    expect(agent.locator('#stageLessonTitle')).to_have_text('比较不同的土壤')
    expect(agent.locator('#threeContainer canvas')).to_be_visible()
    expect(agent.locator('#homeInquiry')).to_be_hidden()
    assert not build_calls and route_calls==['帮我生成土壤的模型']
    agent.locator('#galleryNavBtn').click()
    agent.locator('#agentGoalInput').fill('直接告诉我电路怎么连才能亮')
    agent.locator('#agentGoalInput').press('Enter')
    expect(agent.locator('#homeInquiryHistory .assistant')).to_contain_text('你想先试接哪两个')
    expect(agent.locator('#agentRunPanel .agent-run-step')).to_have_count(1)
    expect(agent.locator('#agentRunPanel')).to_contain_text('先用问题引导科学探究')
    agent.locator('#agentGoalInput').fill('还有什么可以观察？')
    agent.locator('#runAgentPrepBtn').click()
    expect(agent.locator('#homeInquiryHistory .assistant')).to_have_count(2)
    assert len(free_calls[2]['messages'])==4 and '苏格拉底' in free_calls[2]['messages'][0]['content']
    expect(agent.locator('#modeToggleText')).to_contain_text('今日余 24/30')
    agent.locator('#agentGoalInput').fill('备一节《简易电路》，生成课堂剧本')
    agent.locator('#runAgentPrepBtn').click()
    expect(agent.locator('#stageLessonTitle')).to_have_text('简易电路')
    expect(agent.locator('#traceSteps li').first).to_contain_text('prep_builtin')
    expect(agent.locator('#traceSteps li').first).to_contain_text('识别为备课')
    expect(agent.locator('#lessonPlaybookSection .playbook-act').first).to_contain_text('先预测灯泡状态')
    expect(agent.locator('#homeInquiry')).to_be_hidden()

    agent.locator('#circuitRecordBtn').click()
    agent.locator('[data-cmode="short"]').click()
    agent.locator('#copilotTab').click()
    expect(agent.locator('#chatHistory')).to_contain_text('沿红色导线找一找')
    agent.locator('#chatInput').fill('直接告诉我电路怎么连？')
    agent.locator('#chatInput').press('Enter')
    expect(agent.locator('#chatHistory .assistant').last).to_contain_text('用记录里的正常通路做对比')
    classroom_snapshot=json.loads(free_calls[-1]['messages'][0]['content'].split('课堂快照')[1].split('\n')[1])
    assert classroom_snapshot['lessonId']=='4b-u2-l2' and classroom_snapshot['state']['isShortAlarm']
    assert classroom_snapshot['recordCount']==1 and classroom_snapshot['records']
    assert agent.evaluate('qa.activeScene.getState().isShortAlarm')
    expect(agent.locator('#copilotModeBadge')).to_contain_text('今日余 21/30')

    agent.locator('#openSettingsBtn').click()
    expect(agent.locator('#envKeyNotice')).to_contain_text('10 大通用 3D 实验引擎 · 驱动 61 节高频实验课')
    agent.locator('#providerSelect').select_option('openai_compat')
    agent.locator('#baseUrlInput').fill('https://own-model.test/v1')
    agent.locator('#modelInput').fill('test-model')
    agent.locator('#apiKeyInput').fill('test-teacher-key')
    agent.locator('#saveApiBtn').click()
    agent.locator('#chatInput').fill('为什么短路时灯泡不亮？')
    agent.locator('#chatInput').press('Enter')
    expect(agent.locator('#chatHistory .assistant').last).to_contain_text('比一比两条回路')
    assert len(free_calls)==5 and own_calls==['Bearer test-teacher-key']
    expect(agent.locator('#modeToggleText')).to_have_text('实时 AI 模式')
    agent.locator('#galleryNavBtn').click()
    agent.locator('.template-card[data-template-id="5a-u3-l3"] .cover-open').click()
    background=agent.locator('.teacher-background')
    expect(background.locator('summary')).to_have_text('教师学科背景锦囊')
    expect(background.locator('p')).to_be_hidden()
    expect(agent.locator('#stageHud')).not_to_contain_text('2π')
    background.locator('summary').click()
    expect(background.locator('p')).to_be_visible()
    agent.locator('#stageWhiteboardBtn').click()
    expect(background.locator('p')).to_be_hidden()
    expect(agent.locator('#stageHud')).not_to_contain_text('2π')
    agent.goto(BASE,wait_until='domcontentloaded')
    agent.locator('#agentGoalInput').fill('为什么种子需要水才能发芽？')
    agent.locator('#agentGoalInput').press('Enter')
    expect(agent.locator('#homeInquiryHistory .assistant')).to_be_visible()
    agent.locator('#homeInquiryBuildBtn').click()
    expect(agent.frame_locator('#sandboxFrame').locator('#mockSandbox')).to_be_visible()
    expect(agent.locator('#homeInquiry')).to_be_hidden()
    assert own_routes==['为什么种子需要水才能发芽？']
    agent.close()
    assert not errors,errors
    print('v22 免费通道、连贯探究对话、备课意图、主动追问、实测上下文、自有 Key 与公式收纳通过',flush=True)

    # Exercise each added native lesson under the current network policy.
    page.goto(BASE,wait_until='load')
    batch=page.evaluate("async () => (await import('./data/studio_lessons.js')).STUDIO_LESSONS")
    evidence={
        'sun_position': ('s.reversed && s.metric.includes("西北")', 's.poleHeight===0.55'),
        'volcano': ('s.elapsed>1.65 && !s.erupting', 's.vent==="sealed" && s.elapsed>1.65 && !s.erupting'),
        'day_night': ('s.revolutionDeg>0 && s.rotationDeg===0', 's.hypothesis==="sun_orbit" && s.revolutionDeg===0'),
        'seasons': ('s.axialTilt===0 && s.directLatitude===0', 's.season===270 && s.directLatitude>23'),
        'oersted': ('Math.abs(s.targetDeflection)<0.1', 's.simulatedCelsius>28 && !s.energized'),
        'electromagnet': ('s.energized && s.pinCount===0', '!s.energized && s.pinCount===0'),
        'magnifier': ('s.imageKind==="real"', 's.imageKind==="parallel" && s.imageDistance===null'),
        'balance': ('s.imbalance===2 && s.clips===0', 's.imbalance===-2'),
        'position': ('s.wrongOrigin && s.reference==="flag"', 's.backwards && s.bearing>=0'),
        'trajectory': ('s.progress>0.12 && s.traceSamples===2', 's.trajectoryKind==="tangent" && s.progress>0.53'),
        'powered_cart': ('s.traveled>0.04 && s.lateral===0', 's.lateral>0.05'),
        'evaporation': ('!s.equalInitial && s.sealedCovered', '!s.sealedCovered && s.sealedMl<80'),
        'boiling': ('s.bulbTouchBottom && s.tempC>103', '!s.gauzePresent && s.blownOut'),
        'dissolving': ('s.dumpedAll && s.saltUndissolved>0 && s.sodaUndissolved>0', 's.saltWaterMl===80 && s.sodaWaterMl===30'),
        'air_space': ('s.paperWet && s.bubblesEscaping && s.cupTiltDeg===30', 's.paperWet && s.paperDropped && s.cupTiltDeg===0'),
        'compress_air': ('!s.capped && s.airMl===0 && s.reboundForce===0', 's.waterForced && s.airMl===20 && s.waterMl===20'),
        'hot_cold_air': ('s.topHole && s.altitude===0', '!s.heated && s.altitude===0'),
        'measure_temp': ('s.inSun && s.trueTempC===34.5', '!s.inSun && s.parallaxError>0'),
        'metal_conduction': ('s.reversedArrow && s.droppedCount>=2', 's.unevenMatches && !s.reversedArrow'),
        'water_convection': ('s.topHeated && !s.convectionActive', 's.muddyWater && s.convectionActive && s.metric.includes("遮挡")'),
        'heat_conductors': ('!s.fairDepth && s.fairSize', '!s.fairSize && s.fairDepth'),
        'gas_reaction': ('!s.neckSealed && s.bubbleActive && s.balloonScale<=1.01', '!s.isVinegar && !s.bubbleActive'),
        'iron_rust': ('!s.oilSealed && s.rustOil>0.25', '!s.dryControlValid && s.rustDry>0.25'),
        'magnet_materials': ('s.elapsed>1.2 && !s.pickedUp && !s.attracted', 's.pickedUp && s.steelCarrierLifted && !s.attracted'),
        'magnet_poles': ('s.counts[0]===1 && s.counts.slice(1).every(n=>n===null)', 's.tiltDegrees>0 && s.counts[0]>s.counts[4] && s.counts[4]===1'),
        'magnet_carts': ('s.elapsed>1.1 && s.separation===2.84', '!s.aligned && s.elapsed>1.3 && s.separation<1.4'),
        'sound_fork': ('s.elapsed>0.55 && !s.vibrating && !s.evidenceReached', 's.vibrating && s.toneHz===440 && !s.evidenceReached'),
        'sound_loudness': ('s.length===12 && s.toneHz===380 && s.peakAmplitudeMm>4', 's.elapsed>0.45 && s.vibrating && s.amplitudeMm<0.12'),
        'sound_pitch': ('s.vibrating && s.samePitchReference && s.toneHz===169 && s.peakAmplitudeMm>4', 's.rattle && s.vibrating && s.looseMotion>0.3'),
        'raft': ('s.scatter>0.85 && !s.floating && !s.cargoHeld', 's.tiltDegrees>85 && !s.floating && !s.cargoHeld'),
        'clay_boat': ('s.faultType==="clay_solid" && s.solidSank && !s.floating', 's.flooding>0.92 && !s.floating'),
        'powered_boat': ('s.tiltDegrees>85 && !s.cargoHeld', 's.heading>5 && s.distanceCm<10'),
        'tower_build': ('!s.braceVisible && s.displacement>55 && !s.collapsed', 's.collapsed'),
        'tower_eval': ('s.collapsed && s.score===0', 's.heightCm<30 && s.slide>0.55 && s.score===null'),
        'breathing': ('s.diaphragmOffset>0.30 && s.lungScale<0.8', 's.diaphragmOffset< -0.38 && !s.sealed && s.lungScale<1.01'),
        'digestion': ('s.activeOrgan==="小肠" && s.foodOrder[2]==="小肠"', 's.absorbing && s.activeOrgan==="胃" && s.absorptionOrgan==="胃"'),
        'arm_motion': ('s.innerContraction===1 && s.outerContraction===1 && s.actualAngle<15', '!s.tendonConnected && s.actualAngle===0 && s.innerContraction>0.8'),
        'circulation': ('s.clamped && s.beats===1 && !s.returning','!s.clamped && s.beats===1 && !s.returning && s.bulbCompression>0.9'),
        'onion_cells': ('s.blur>14 && s.visibleFeatures.length===0', 's.cellLayers===3 && s.visibleFeatures.length===0'),
        'soil_drainage': ('s.sampleVolumes[0]<s.sampleVolumes[1] && s.readings[1]>s.readings[0]', 's.sediment && s.readings[0]>0')
    }
    deep_studio = {id: spec for id, spec in batch.items() if spec['engine'] in ('magnet_sound','buoyancy_structure','life_micro')}
    apparatus = {
        'magnet_materials': 'bar-magnet', 'magnet_poles': 'pole-test-magnet', 'magnet_carts': 'right-cart',
        'sound_fork': 'tuning-fork', 'sound_loudness': 'graduated-steel-ruler', 'sound_pitch': 'graduated-steel-ruler',
        'raft': 'watercraft', 'clay_boat': 'watercraft', 'powered_boat': 'watercraft', 'tower_build': 'tower-frame', 'tower_eval': 'tower-frame',
        'breathing': 'bell-jar', 'digestion': 'digestive-model', 'arm_motion': 'arm-model', 'circulation': 'circulatory-pump',
        'onion_cells': 'cell-view-monitor', 'soil_drainage': 'soil-station-1'
    }
    for lesson_id, spec in batch.items():
        page.goto(BASE+'?lesson='+lesson_id,wait_until='load')
        page.wait_for_function("typeof qa !== 'undefined'")
        instrument_scenes()
        page.locator('#generateDirectionsBtn').click()
        page.locator('#buildLabBtn').click()
        scene_mode=spec['mode']
        waitstate(f's.mode==="{scene_mode}"')
        assert page.evaluate("qa.playbook.acts.length===4 && qa.playbook.acts[1].faultType!==qa.playbook.acts[2].faultType")
        expect(page.locator('#inquiryModes')).to_be_visible()
        expect(page.locator('#pptExportModal #captureSceneBtn')).to_have_count(1)
        is_deep_studio = lesson_id in deep_studio
        if is_deep_studio:
            expect(page.locator('#stepView3 .teacher-background summary')).to_have_text('💡 教师锦囊（备课拓展）')
            assert not page.locator('#stepView3 .teacher-background').evaluate('(e) => e.open')
            assert page.evaluate("labScenes.at(-1).children.filter(x=>x.isLight && x.castShadow).length===1")

        def set_studio(field, value):
            page.locator(f'[data-studio-field="{field}"]').select_option(str(value))

        def run_studio():
            page.locator('[data-studio-start]').click()

        if scene_mode=='magnet_materials':
            for sample, lifts in [('nail', True),('clip',True),('nickel',True),('copper',False),('aluminum',False)]:
                set_studio('sample',sample)
                run_studio()
                waitstate('s.elapsed>1.68')
                assert state()['pickedUp']==lifts and state()['attracted']==lifts, (sample, state())
                assert page.evaluate("""([sample, lifts]) => {
                    const sampleMesh = labScenes.at(-1).getObjectByName('sample-'+sample);
                    return lifts ? sampleMesh.position.y>1 : sampleMesh.position.y<0.2;
                }""",[sample,lifts])
        elif scene_mode=='magnet_poles':
            run_studio()
            waitstate('s.counts.join()==="4,2,0,2,4"')
            set_studio('display','field')
            waitstate('s.fieldVisible')
        elif scene_mode=='magnet_carts':
            for facing, repels in [('NN',True),('SS',True),('NS',False),('SN',False)]:
                set_studio('facing',facing)
                run_studio()
                waitstate('s.elapsed>=1.95')
                assert state()['repel']==repels and (state()['gapCm']>17 if repels else state()['gapCm']==0)
                assert page.evaluate("""async facing => {
                    const T=await import('./vendor/three-r160/three.module.min.js');
                    const scene=labScenes.at(-1);
                    const left=scene.getObjectByName('left-cart').getObjectByName('bar-magnet');
                    const right=scene.getObjectByName('right-cart').getObjectByName('bar-magnet');
                    const bounds=new T.Box3();
                    return left.getObjectByName('magnet-'+facing[0]).getWorldPosition(new T.Vector3()).x > left.position.x+left.parent.position.x
                      && right.getObjectByName('magnet-'+facing[1]).getWorldPosition(new T.Vector3()).x < right.position.x+right.parent.position.x
                      && bounds.setFromObject(right).min.x >= new T.Box3().setFromObject(left).max.x - 0.01
                      && left.getObjectByName('magnet-N').material.color.getHex()===0xd62939
                      && right.getObjectByName('magnet-S').material.color.getHex()===0x1853ba;
                }""",facing)
        elif scene_mode=='sound_fork':
            run_studio()
            waitstate('s.vibrating && s.ballDeflection>0.15')
            page.wait_for_function('heardNotes.includes(440)')
            set_studio('held','true')
            waitstate('s.held && !s.vibrating && !s.wavesVisible && s.ballDeflection===0')
            page.wait_for_function('stoppedNotes.some(hz=>Math.abs(hz-440)<1)')
            set_studio('held','false')
            set_studio('evidence','water')
            run_studio()
            waitstate('s.vibrating && s.wavesVisible && s.ballDeflection===0')
            page.locator('.stage-camera-tools [data-sound-toggle]').click()
            n = page.evaluate('heardNotes.length')
            run_studio()
            waitstate('s.vibrating && s.wavesVisible')
            assert page.evaluate('heardNotes.length')==n
            page.locator('.stage-camera-tools [data-sound-toggle]').click()
        elif scene_mode=='sound_loudness':
            run_studio()
            waitstate('s.vibrating && s.toneHz===169 && s.peakAmplitudeMm>1.5')
            soft=state()['peakAmplitudeMm']
            set_studio('force','strong')
            run_studio()
            waitstate(f's.toneHz===169 && s.peakAmplitudeMm>{soft * 2}')
            expect(page.locator('.studio-waveform')).to_be_visible()
            assert page.locator('.studio-waveform').evaluate("""el => {
                const pixels = el.getContext('2d').getImageData(0,0,el.width,el.height).data;
                return pixels.some((value,i)=>i%4===3 && value===255);
            }""")
            page.wait_for_function('heardNotes.includes(169)')
        elif scene_mode=='sound_pitch':
            pitches=[]
            for instrument in ['ruler','bars']:
                set_studio('instrument',instrument)
                for length in [12,18,24]:
                    set_studio('length',length)
                    run_studio()
                    waitstate(f's.vibrating && s.length==={length}')
                    pitches.append(state()['toneHz'])
                assert pitches[-3]>pitches[-2]>pitches[-1]
            page.wait_for_function('heardNotes.includes(262) && heardNotes.includes(95)')
        if scene_mode=='raft':
            initial=state()['draftCm']
            run_studio()
            waitstate('s.elapsed>2.3 && s.floating && s.cargoHeld===3')
            assert state()['draftCm']>initial
        elif scene_mode=='clay_boat':
            run_studio()
            waitstate('s.solidSank && s.floating && s.cargoHeld===3')
        elif scene_mode=='powered_boat':
            run_studio()
            waitstate('s.elapsed>=3.8 && s.distanceCm>47 && s.heading===0 && s.cargoHeld===4')
            set_studio('bow','flat')
            run_studio()
            waitstate('s.elapsed>=3.8 && s.distanceCm<47')
        elif scene_mode=='tower_build':
            run_studio()
            waitstate('s.elapsed>2 && s.braceVisible && s.displacement<30 && !s.collapsed')
        elif scene_mode=='tower_eval':
            for test in ('wind','shake','load'):
                set_studio('test',test)
                run_studio()
                waitstate(f's.test==="{test}" && s.elapsed>1 && s.score>65')
            for test in ('wind','shake'):
                set_studio('test',test)
                run_studio()
                waitstate('s.elapsed>1 && s.score>65')
                steady=state()['displacement']
                set_studio('brace','false')
                run_studio()
                waitstate(f's.elapsed>1 && s.displacement>{steady*2}')
                set_studio('brace','true')
        elif scene_mode=='breathing':
            run_studio()
            waitstate('s.diaphragmOffset< -0.4 && s.lungScale>1.24 && s.sealed')
            set_studio('breath','out')
            run_studio()
            waitstate('s.diaphragmOffset>0.32 && s.lungScale<0.78')
            assert page.evaluate("labScenes.at(-1).getObjectByName('left-balloon-lung').scale.y<0.40")
        elif scene_mode=='digestion':
            run_studio()
            for organ in ('口腔','食道','胃','小肠','大肠'):
                waitstate(f's.activeOrgan==="{organ}" && s.elapsed>0')
            assert state()['absorptionOrgan']=='小肠'
        elif scene_mode=='arm_motion':
            for angle in (0,100):
                page.locator('[data-studio-field="angle"]').fill(str(angle))
                waitstate(f's.actualAngle==={angle} && '+('s.outerContraction>s.innerContraction' if angle==0 else 's.innerContraction>s.outerContraction'))
        elif scene_mode=='circulation':
            run_studio()
            waitstate('s.pumping && s.bpm===66')
            waitstate('s.returning && s.bpm===66')
            set_studio('activity','active')
            run_studio()
            waitstate('s.returning && s.bpm===110')
        elif scene_mode=='onion_cells':
            assert state()['visibleFeatures']==['细胞壁','细胞核','液泡','细胞质']
        elif scene_mode=='soil_drainage':
            run_studio()
            waitstate('s.readings[0]>0 && s.readings[1]===0')
            waitstate('s.elapsedComparison>2 && s.readings[0]>s.readings[1] && s.readings[1]>s.readings[2] && s.readings[2]>0')
        if scene_mode=='day_night':
            waitstate('s.rotationDeg>2')
            page.locator('[data-studio-field="autoRotate"]').select_option('false')
            waitstate('!s.autoRotate && s.rotationDeg>2')
        if scene_mode=='oersted':
            page.locator('[data-studio-field="polarity"]').select_option('-1')
            waitstate('s.targetDeflection < -20 && s.deflection < -15')
        if scene_mode=='electromagnet':
            waitstate('s.pinCount>0 && s.northAt==="tip"')
            page.locator('[data-studio-field="polarity"]').select_option('-1')
            waitstate('s.pinCount>0 && s.northAt==="head"')
            page.locator('[data-studio-field="switchClosed"]').select_option('false')
            waitstate('!s.energized && s.pinCount===0')
        page.locator('#resetExperimentBtn').click()
        if scene_mode in ('boiling','soil_drainage'):
            assert not page.evaluate('qa.liveMode')
            chat('加热' if scene_mode=='boiling' else '渗水')
            waitstate('s.elapsed>0')
            for idx, [fault_id,label,*_] in enumerate(spec['faults']):
                page.get_by_role('button',name='模拟'+label,exact=True).click()
                waitstate(f's.faultType==="{fault_id}"')
                waitstate(evidence[scene_mode][idx])
                expect(last_ai()).to_contain_text('已模拟「'+label+'」')
                chat('撤销错误' if idx==0 else '复位')
                waitstate('s.faultType==="none" && !qa.inquiry.repairing')
            page.locator('#lessonPlanTab').click()
        mode('trial')
        for idx, [fault_id,*_] in enumerate(spec['faults']):
            fault(fault_id)
            waitstate(evidence[scene_mode][idx])
        page.locator('#repairExperimentBtn').click()
        waitstate('s.faultType==="none"')
        page.wait_for_function("labScenes.at(-1).getObjectByName('fault-focus-ring').children[0].material.color.getHex()===0x36f29a")
        mode('mystery')
        expect(page.locator('#inquiryNotice')).not_to_contain_text(spec['faults'][0][1])
        if is_deep_studio:
            for i, [fault_id, label, *_] in enumerate(spec['faults']):
                waitstate(f's.faultType==="{fault_id}"')
                waitstate(evidence[scene_mode][i])
                wrong(0,label)
                correct(i+1)
                if i==0:
                    action('next')
        else:
            page.locator('[data-inquiry-guess="1"]').click()
            expect(page.get_by_text('🎉 破案成功！')).to_be_visible()
            action('repair')
            waitstate('s.faultType==="none"')
        mode('standard')
        page.set_viewport_size({'width':1280,'height':720})
        page.locator('#stageWhiteboardBtn').click()
        whiteboard()
        if is_deep_studio:
            for width,height in [(1280,720),(1920,1080)]:
                page.set_viewport_size({'width':width,'height':height})
                whiteboard()
                assert page.evaluate("""async name => {
                    const T = await import('./vendor/three-r160/three.module.min.js');
                    const camera = labCamera;
                    const bounds = new T.Box3().setFromObject(labScenes.at(-1).getObjectByName(name));
                    const {min,max} = bounds;
                    return camera.zoom < 0.77 && [min.x,max.x].every(x=>[min.y,max.y].every(y=>[min.z,max.z].every(z=>{
                        const p = new T.Vector3(x,y,z).project(camera);
                        return Math.abs(p.x) < 0.91 && p.y < 0.76 && p.y > -0.72;
                    })));
                }""",apparatus[scene_mode]), (lesson_id,width)
            page.set_viewport_size({'width':390,'height':844})
            whiteboard()
            assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
            page.set_viewport_size({'width':1280,'height':720})
            whiteboard()
        image_result=page.evaluate("""async () => {
          const image = new Image();
          image.src = qa.activeScene.captureSnapshot();
          await image.decode();
          const sample = document.createElement('canvas');
          sample.width = 48;
          sample.height = 27;
          const ctx = sample.getContext('2d');
          ctx.drawImage(image, 0, 0, 48, 27);
          return [image.width, image.height, new Set(new Uint32Array(ctx.getImageData(0,0,48,27).data.buffer)).size];
        }""")
        assert image_result[:2]==[1920,1080] and image_result[2]>30,(lesson_id,image_result)
        if spec.get('scaleNotice'):
            expect(page.locator('.studio-scale-notice')).to_be_visible()
        print('原生母版、两组错因及修复、白板与 16:9 截图通过',lesson_id,flush=True)
    for ppt_lesson, ppt_mode, exp_faults in [
        ('6a-u4-l2', 'electromagnet', [(3,'magnet_wood_core'),(4,'magnet_open_turn')]),
        ('3a-u1-l2', 'boiling', [(3,'boil_touch_bottom'),(4,'boil_unsafe_lamp')]),
        *((id,spec['mode'],[(3,spec['faults'][0][0]),(4,spec['faults'][1][0])]) for id,spec in deep_studio.items())
    ]:
        page.goto(BASE+f'?lesson={ppt_lesson}',wait_until='domcontentloaded')
        page.locator('#generateDirectionsBtn').click()
        page.locator('#buildLabBtn').click()
        waitstate(f's.mode==="{ppt_mode}"')
        page.locator('#stageEmbedBtn').click()
        with page.expect_download(timeout=35000) as batch_pptx:
            page.locator('#downloadPptxBtn').click()
        with ZipFile(batch_pptx.value.path()) as archive:
            presentation=ElementTree.fromstring(archive.read('ppt/presentation.xml'))
            assert len(presentation.find('{*}sldIdLst'))==6 and archive.testzip() is None
            if ppt_lesson in deep_studio:
                for num in range(2,6):
                    png=archive.read(f'ppt/media/image{num}.png')
                    assert int.from_bytes(png[16:20],'big')==1920 and int.from_bytes(png[20:24],'big')==1080
                    rels=ElementTree.fromstring(archive.read(f'ppt/slides/_rels/slide{num}.xml.rels'))
                    target=next(el.get('Target') for el in rels if el.get('TargetMode')=='External')
                    query=parse_qs(urlparse(target).query)
                    assert query['lesson']==[ppt_lesson] and query['embed']==['1'] and query['act']==[str(num-1)]
                print('六页课件与四张高清截图通过',ppt_lesson,flush=True)
            for num, expected_fault in exp_faults:
                rels=ElementTree.fromstring(archive.read(f'ppt/slides/_rels/slide{num}.xml.rels'))
                target=next(el.get('Target') for el in rels if el.get('TargetMode')=='External')
                assert parse_qs(urlparse(target).query)['fault']==[expected_fault]
                assert len(archive.read(f'ppt/media/image{num}.png'))>15000
    assert not errors,errors

    # The studio loop covers the 40 expanded lessons. Also boot every legacy
    # lesson from an embedded whiteboard link to catch catalog-to-engine drift.
    entries=page.evaluate("async () => (await import('./data/textbook_2022.js')).TEXTBOOK_VOLUMES.flatMap(volume => volume.units.flatMap(unit => unit.lessons.map(lesson => [lesson.id, lesson.presetEngine])))")
    assert len(entries)==61 and len({engine for _,engine in entries})==10 and all(engine!='ai_sandbox' for _,engine in entries)
    for legacy, engine in entries:
        if legacy in batch:
            continue
        page.goto(BASE+f'?lesson={legacy}&mode=whiteboard&embed=1',wait_until='domcontentloaded')
        page.wait_for_function("([id,engine]) => qa.labLesson?.id===id && qa.activeEngine===engine && document.querySelector('.whiteboard-mode')",arg=[legacy,engine])
        if engine=='solar_sandbox':
            expect(page.frame_locator('#sandboxFrame').locator('canvas[data-engine]')).to_be_visible()
        else:
            expect(page.locator('#threeContainer canvas')).to_be_visible()
    assert not errors,errors
    page.close()
    print('61 课目录均启动原生离线实验入口，10 引擎 WebGL 挂载通过',flush=True)

    # Classroom tools use the real scenes. Only the speech device and cloud replies are simulated.
    demo=browser.new_page(viewport={'width':1280,'height':720},reduced_motion='reduce')
    demo.on('pageerror',lambda e: errors.append(str(e)))
    demo.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    demo.route('**/app.js*',instrument_app)
    # Chrome rechecks the site icon after a connection change.
    demo.route('**/icon.svg*',lambda route:route.fulfill(path='public/icon.svg'))
    demo.add_init_script("""AbortSignal.timeout = AbortSignal.any = undefined;
        window.SpeechRecognition = class {
          start() { window.mic=this; }
          abort() { this.onend(); }
        };""")
    posts=[]
    def demo_chat(route):
        if route.request.method=='GET':
            route.fulfill(json={'provider':'deepseek','available':True,'dailyLimit':30})
            return
        data=route.request.post_data_json
        posts.append(data)
        answer=({'cause':'第二组读数偏低','fix':'统一浇水量并复测','ask':'三组计时一样吗？'}
                if '疑似操作错因' in data['messages'][0]['content'] else {'reply':'已切换','control':{'faultType':'soil_unequal_water'}})
        route.fulfill(json={'choices':[{'message':{'content':json.dumps(answer)}}]})
    demo.route('**/api/chat',demo_chat)
    demo.goto(BASE+'?lesson=4b-u3-l3&mode=whiteboard',wait_until='networkidle')
    demo.wait_for_function('qa.activeScene?.getState().mode==="soil_drainage" && qa.liveMode')
    if OFFLINE:
        demo.context.set_offline(True)
    for width,height in ((1280,720),(1920,1080)):
        demo.set_viewport_size({'width':width,'height':height})
        dock_fits(demo)
        assert demo.evaluate("""() => [...document.querySelectorAll('.class-tools button,#whiteboardBtn')].every(b=>{
          const r=b.getBoundingClientRect();
          return r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        })""")
        demo.click('#whiteboardControls [data-open-measure]')
        expect(demo.locator('#measureUnit')).to_have_value('mL')
        demo.click('#fillSamples')
        expect(demo.locator('#measureChart rect.measured')).to_have_count(3)
        expect(demo.locator('#measureChart path')).to_have_attribute('stroke-dasharray','5 4')
        demo.keyboard.press('Escape')
        demo.click('#whiteboardControls [data-open-qr]')
        assert demo.locator('#classQr canvas').evaluate("e=>e.width>=240 && e.clientWidth>=240")
        demo.click('#classQr .icon-close')
    demo.click('#voiceBtn')
    assert demo.evaluate("mic.lang==='zh-CN' && mic.interimResults")
    demo.evaluate("mic.onresult({results:[[{transcript:'模拟土壤'}]]})")
    expect(demo.locator('#voiceText')).to_contain_text('模拟土壤')
    demo.evaluate("mic.onresult({results:[Object.assign([{transcript:'模拟三组倒入的水量或土量不等'}],{isFinal:true})]})")
    demo.wait_for_function('qa.activeScene.getState().unfair===true')
    expect(demo.locator('#voiceText')).to_contain_text('已模拟')
    demo.click('#whiteboardControls [data-open-qr]')
    link=demo.locator('#classQr [readonly]').input_value()
    params=parse_qs(urlparse(link).query)
    assert link.startswith(BASE) and params['lesson']==['4b-u3-l3'] and params['act']==['1'] and params['fault']==['soil_unequal_water']
    demo.locator('#classQr [name=shareFault]').last.check()
    clean=demo.locator('#classQr [readonly]').input_value()
    assert 'fault=none' in clean and 'inquiry=standard' in clean
    demo.keyboard.press('Escape')
    demo.click('#voiceBtn')
    demo.evaluate("mic.onerror({error:'not-allowed'})")
    expect(demo.locator('#voiceChoices button')).to_have_count(3)
    demo.locator('#voiceChoices button').nth(1).click()
    demo.wait_for_function('qa.activeScene.getState().faultType==="none" && !qa.inquiry.repairing')
    demo.keyboard.press('Escape')
    demo.evaluate('window.SpeechRecognition=window.webkitSpeechRecognition=undefined')
    demo.click('#voiceBtn')
    expect(demo.locator('#voiceForm')).to_be_visible()
    demo.keyboard.press('Escape')
    expect(demo.locator('#voiceBubble')).to_be_hidden()
    demo.click('#whiteboardControls [data-open-measure]')
    demo.click('#fillSamples')
    demo.fill('#idealValue','50')
    demo.locator('.group-values input').nth(1).fill('40')
    expect(demo.locator('#measureChart')).to_contain_text('-20%')
    demo.click('#diagnose')
    expect(demo.locator('#diagnosisCards article')).to_have_count(3)
    expect(demo.locator('#diagnosisStatus')).to_contain_text('本课规则' if OFFLINE else '实时 AI')
    assert len(posts)==(0 if OFFLINE else 3),posts
    demo.click('#syncDiagnosis')
    demo.click('#measureDialog .icon-close')
    demo.context.set_offline(False)
    demo.click('#whiteboardBtn')
    expect(demo.locator('#traceVerifiedBadge')).to_be_visible()
    expect(demo.locator('#traceVerifiedBadge')).to_contain_text('✓')
    expect(demo.locator('#traceSteps .checked')).to_contain_text('已人工校验 · 已保存')
    with demo.expect_download() as report:
        demo.click('#stageEmbedBtn')
        demo.click('#exportMdBtn')
        demo.keyboard.press('Escape')
    content=report.value.path().read_text(encoding='utf8')
    assert '科学思维误差诊断' in content and '-20%' in content and '课堂示范' in content
    demo.goto(link)
    demo.wait_for_function('qa.activeScene?.getState().unfair===true')
    demo.goto(clean)
    demo.wait_for_function('qa.activeScene?.getState().faultType==="none"')
    demo.goto(BASE+'?lesson=3a-u1-l2')
    demo.click('#generateDirectionsBtn')
    expect(demo.locator('#traceExpandable')).to_be_hidden()
    demo.click('#toggleTraceBtn')
    expect(demo.locator('#stepView2 #traceSteps li')).to_have_count(5)
    demo.click('#toggleTraceBtn')
    demo.click('#buildLabBtn')
    expect(demo.locator('#agentTrace')).to_be_hidden()
    expect(demo.locator('#traceExpandable')).to_be_hidden()
    expect(demo.locator('#toggleTraceBtn')).to_have_attribute('aria-expanded','false')
    expect(demo.locator('#traceVerifiedBadge')).to_be_hidden()
    demo.locator('[data-playbook-card] details summary').first.click()
    demo.locator('[data-act-field=teacherSay]').first.fill('沸腾时温度还会继续升高吗？')
    expect(demo.locator('#traceVerifiedBadge')).to_be_visible()
    expect(demo.locator('#traceVerifiedBadge')).to_contain_text('✓')
    demo.click('#toggleTraceBtn')
    expect(demo.locator('#toggleTraceBtn')).to_have_attribute('aria-expanded','true')
    expect(demo.locator('#stepView3 #traceSteps .checked')).to_be_visible()
    expect(demo.locator('#stepView3 #traceSteps .checked')).to_contain_text('已人工校验 · 已保存')
    demo.click('#recordsTab')
    demo.click('#recordsPanel [data-open-measure]')
    expect(demo.locator('#idealValue')).to_have_value('100')
    demo.keyboard.press('Escape')
    demo.set_viewport_size({'width':390,'height':844})
    demo.wait_for_function('document.documentElement.scrollWidth===390 && traceSteps.scrollWidth>traceSteps.clientWidth',timeout=4000)
    demo.click('#toggleTraceBtn')
    demo.wait_for_function('document.documentElement.scrollWidth===390',timeout=4000)
    demo.close()
    assert not errors,errors
    print('白板语音及兜底、三组误差与诊断、A4 同步、扫码复现、五节点留痕通过',flush=True)

    family=browser.new_page(reduced_motion='reduce')
    family.set_default_timeout(10000)
    family.on('pageerror',lambda e: errors.append(str(e)))
    family.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    family.route('**/app.js*',instrument_app)
    family.route('**/icon.svg*',lambda r:r.fulfill(path='public/icon.svg'))
    family.add_init_script("""AbortSignal.timeout=AbortSignal.any=undefined;
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.copied=t}});
      if (window===top) localStorage.setItem('xiaoke-prep:recent','[]');""")
    calls=[]
    def quiz_reply(route):
        if route.request.method=='GET':
            return route.fulfill(json={'provider':'deepseek','available':True,'dailyLimit':30})
        calls.append(route.request.post_data_json)
        data={'questions':[dict(kind=k,question=k+' · 沸腾时，气泡会怎样？',options=['上升','消失','下沉','结冰'],
            answer=0,explanation='气泡在水中上升。',note=1 if k=='错因辨析' else 0)
            for k in ['现象观察','控制变量','错因辨析','生活应用','证据推理']]}
        route.fulfill(json={'choices':[{'message':{'content':json.dumps(data) if len(calls)%2 else 'invalid'}}]})
    family.route('**/api/chat',quiz_reply)
    family.goto(BASE+'?lesson=3a-u1-l2&mode=whiteboard',wait_until='networkidle')
    family.click('#whiteboardControls [data-open-qr]')
    qr_images=set()
    for role in ['board','preview','quiz']:
        family.click('.qr-modes label:has([value='+role+'])')
        qr_images.add(family.locator('#classQr canvas').evaluate('e=>e.toDataURL()'))
        share=family.input_value('#classQr [readonly]')
        if role=='board':
            assert 'act=1' in share and 'fault=none' in share
        else:
            assert share==BASE+'?lesson=3a-u1-l2&role='+role,share
            family.click('#copyNotice')
            assert family.evaluate('url=>copied.includes(url)&&copied.includes("水沸腾了")',share)
    assert len(qr_images)==3
    family.goto(BASE+'?lesson=6b-u3-l3&mode=whiteboard',wait_until='networkidle')
    family.click('#whiteboardControls [data-open-qr]')
    family.click('.qr-modes label:has([value=quiz])')
    assert family.input_value('#classQr [readonly]')==BASE+'?lesson=6b-u3-l3&role=quiz'
    for width,height in [(390,844),(1280,720)]:
        family.set_viewport_size({'width':width,'height':height})
        for lesson in ['5a-u3-l3','3a-u1-l2']:
            family.goto(BASE+'?lesson='+lesson+'&role=preview',wait_until='networkidle')
            family.wait_for_function('qa.activeScene?.getState && qa.freeChat')
            if OFFLINE: family.context.set_offline(True)
            assert not family.locator('#stageEmbedBtn:visible,#prepExportBtn:visible,#agentTrace:visible,#boardInkBtn:visible,#lessonPlanPanel:visible').count()
            expect(family.locator('#threeContainer canvas')).to_be_visible()
            slider=family.locator('#controlDeck input[type=range]').first
            before=slider.input_value()
            slider.press('ArrowRight')
            assert slider.input_value()!=before
            family.click('[data-inquiry-mode=trial]')
            family.locator('[data-inquiry-fault]').first.click()
            family.wait_for_function('qa.activeScene.getState().faultType!=="none"')
            assert family.evaluate('document.documentElement.scrollWidth<=innerWidth')
            family.click('[data-inquiry-mode=standard]')
            for box in family.locator('#previewTasks input').all(): box.check()
            family.fill('#discovery','气泡小秘密')
            family.click('#finishPreview')
            family.click('#copyPreview')
            assert family.evaluate("copied.includes('2/2') && copied.includes('气泡小秘密')")

            expect(family.locator('#quizTitle')).to_be_visible()
            assert 'role=quiz' in family.url and family.evaluate("localStorage.getItem('xiaoke-prep:recent')==='[]'")
            if lesson=='5a-u3-l3':
                family.context.set_offline(False)
                continue
            family.click('#drawQuiz')
            expect(family.locator('#quizStatus')).to_contain_text('教材题库' if OFFLINE else 'AI 新题')
            cards=family.locator('#quizQuestions fieldset')
            assert cards.count()==5 and family.locator('#quizQuestions input').count()==20
            first=cards.all_inner_texts()
            for i,card in enumerate(cards.all()):
                choice=card.locator('label').first if OFFLINE else card.locator('label',has_text='下沉' if i==0 else '上升')
                choice.click()
            family.click('#gradeQuiz')
            assert family.locator('#quizQuestions p').count()==5
            if not OFFLINE: expect(family.locator('#quizStatus')).to_contain_text('4/5')
            assert family.evaluate('document.documentElement.scrollWidth<=innerWidth')
            review=cards.filter(has_text='错因辨析').locator('a')
            fault=parse_qs(urlparse(review.get_attribute('href')).query)['fault'][0]
            review.click()
            family.wait_for_function('f=>qa.activeScene?.getState().faultType===f',arg=fault)
            family.click('#backToScore')
            family.click('#copyScore')
            assert family.evaluate("copied.includes('3D') && copied.includes('/5')")
            family.click('#drawQuiz')
            expect(family.locator('#quizStatus')).to_contain_text('教材题库')
            assert first!=cards.all_inner_texts() and cards.count()==5
            family.context.set_offline(False)
    assert len(calls)==(0 if OFFLINE else 4) and '气泡小秘密' not in str(calls)
    def preview_chat(route):
        if route.request.method=='GET':
            return route.fulfill(json={'provider':'deepseek','available':True,'dailyLimit':30})
        route.fulfill(json={'choices':[{'message':{'content':'小灯泡亮了吗？试着断开开关。'}}]})
    family.route('**/api/chat',preview_chat)
    family.goto(BASE+'?lesson=4b-u2-l2&role=preview',wait_until='networkidle')
    family.wait_for_function('qa.activeScene && qa.freeChat')
    family.context.set_offline(OFFLINE)
    expect(family.locator('#controlDeck button:visible')).to_have_count(1)
    family.click('#circuitSwitchBtn')
    family.wait_for_function('!qa.activeScene.getState().switchClosed')
    replies=[]
    for text in ('我该观察哪里？','嗯嗯','经过','怎样公平比较？'):
        family.fill('#chatInput',text)
        family.click('#sendChatBtn')
        bubbles=family.locator('#chatHistory .assistant')
        expect(bubbles).to_have_count(len(replies)+2)
        replies.append(bubbles.last.inner_text())
    assert len(set(replies))==4 and '小灯泡' in replies[0] and '试试错法' in replies[1] and '导线' in replies[2] and '只改变' in replies[3],replies
    if not OFFLINE: assert replies[0]=='小灯泡亮了吗？试着断开开关。'
    family.context.set_offline(False)
    family.unroute('**/api/chat',preview_chat)
    family.close()
    assert not errors,errors
    print('家校三档二维码、双尺寸预习打卡、五题计分、错因复盘与重抽通过',flush=True)

    # Check the rendered review desk without approving or publishing any template.
    review=browser.new_page(ignore_https_errors=True)
    review.on('pageerror',lambda e: errors.append(str(e)))
    if '127.0.0.1' in BASE and not OFFLINE:
        review.goto(BASE+'review_templates.html',wait_until='domcontentloaded',timeout=25000)
        expect(review.locator('#lessonList .lesson-item').nth(39)).to_be_attached()
        expect(review.locator('#lessonList [data-lesson-id="6a-u4-l2"]')).to_contain_text('已升级为原生')
    review.close()

    # UI 极简瘦身与高频功能一键直达多端验收（1280x720 / 1920x1080 白板 / 390px 手机）
    ui=browser.new_page(viewport={'width':1280,'height':720})
    ui.set_default_timeout(10000)
    ui.on('pageerror',lambda e: errors.append(str(e)))
    ui.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    ui.route('**/app.js*',instrument_app)
    ui.route('**/icon.svg*',lambda r:r.fulfill(path='public/icon.svg'))
    ui.goto(BASE+'?lesson=4b-u2-l2',wait_until='networkidle')
    ui.click('#generateDirectionsBtn')
    expect(ui.locator('#stepView2 .dir-card')).to_have_count(3)
    ui.locator('#buildLabBtn').click()
    ui.wait_for_function("qa.activeScene?.getState().engine === 'circuit'",timeout=20000)
    expect(ui.locator('#threeContainer canvas')).to_be_visible()
    expect(ui.locator('#agentTrace')).to_be_hidden()
    expect(ui.locator('#traceExpandable')).to_be_hidden()
    expect(ui.locator('#stageHud')).not_to_contain_text('3D 直接交互提示')
    expect(ui.locator('#stageHelpBtn')).to_be_visible()
    expect(ui.locator('#stageHelpPopover')).to_be_hidden()
    ui.click('#stageHelpBtn')
    expect(ui.locator('#stageHelpPopover')).to_be_visible()
    expect(ui.locator('#stageHelpText')).to_contain_text('点击开关')
    ui.keyboard.press('Escape')
    expect(ui.locator('#stageHelpPopover')).to_be_hidden()
    expect(ui.locator('.stage-guide')).to_be_visible()
    ui.locator('#threeContainer').dispatch_event('pointerdown')
    expect(ui.locator('.stage-guide')).to_be_hidden(timeout=3000)
    first_act=ui.locator('[data-playbook-card="0"]')
    expect(first_act.locator('.playbook-act-goal')).to_be_hidden()
    first_act.locator('.playbook-edit summary').click()
    expect(first_act.locator('.playbook-act-goal')).to_be_visible()
    expect(ui.locator('.lesson-plan-actions, #openFamilyPreview, #openFamilyQuiz, #prepExportBtn, [data-cmode=test]')).to_have_count(0)
    ui.click('.stage-top-btns [data-open-qr]')
    direct_open=ui.locator('#classQr #qrDirectOpen')
    expect(direct_open).to_be_visible()
    for role in ['preview','quiz','board']:
        ui.click('.qr-modes label:has([value='+role+'])')
        assert direct_open.get_attribute('href')==ui.input_value('#classQr [readonly]')
    ui.click('.qr-modes label:has([value=preview])')
    preview_href=direct_open.get_attribute('href')
    with ui.expect_popup() as popup_info:
        direct_open.click()
    ui.click('#classQr .icon-close')
    preview_tab=popup_info.value
    preview_tab.wait_for_load_state('networkidle')
    expect(preview_tab.locator('#previewCard')).to_be_visible()
    preview_tab.close()
    assert preview_href==BASE+'?lesson=4b-u2-l2&role=preview'
    for lid in ('4b-u2-l2','3a-u1-l2'):
        ui.goto(BASE+'?lesson='+lid+'&mode=whiteboard',wait_until='networkidle')
        ui.set_viewport_size({'width':1920,'height':1080})
        expect(ui.locator('#agentTrace')).to_be_hidden()
        expect(ui.locator('#stageHelpWrap')).to_be_hidden()
        expect(ui.locator('.stage-guide')).to_be_hidden()
        dock_fits(ui)
        assert float(ui.locator('#stageHud .hud-metric').first.evaluate('e=>parseFloat(getComputedStyle(e).fontSize)'))>=24
    ui.goto(BASE+'?lesson=3a-u1-l2',wait_until='networkidle')
    ui.set_viewport_size({'width':390,'height':844})
    ui.click('#generateDirectionsBtn')
    ui.click('#buildLabBtn')
    ui.wait_for_function('document.documentElement.scrollWidth===390',timeout=4000)
    ui.close()
    assert not errors,errors
    print('UI 极简瘦身、折叠链路、? 浮层、渐隐引导与家校一键直达多端通过',flush=True)
    browser.close()
