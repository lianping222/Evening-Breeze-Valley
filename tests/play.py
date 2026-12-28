from playwright.sync_api import sync_playwright
from pathlib import Path
import json
Path('.qa').mkdir(exist_ok=True)
url=Path("index.html").resolve().as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True)
 for w,h in [(844,390),(1366,768),(390,844)]:
    ctx=b.new_context(viewport=dict(width=w,height=h),is_mobile=w!=1366,has_touch=w!=1366,accept_downloads=True)
    p=ctx.new_page();errs=[]
    p.set_default_timeout(6000)
    p.on('pageerror',lambda e:errs.append(str(e)))
    p.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    def click(a,i=''):
        el=p.locator('button[data-act="'+a+'"]'+('[data-id="'+str(i)+'"]' if i!='' else '')+':visible').last
        el.tap() if w!=1366 else el.click()
    def shot(name):
        p.wait_for_timeout(320)
        p.screenshot(path='.qa/'+name+str(w)+'.png')
    def store():
        return p.evaluate('JSON.parse(localStorage.getItem(Farm.key))')
    def until(expr):
        p.wait_for_function('()=>{let s=JSON.parse(localStorage.getItem(Farm.key)); return '+expr+'}')
    def tap(x,y):
        xy=p.evaluate('([x,y])=>{const [a,b]=Scene.point(0,0),[c,d]=Scene.point(innerWidth,innerHeight);return [(x-a)*innerWidth/(c-a),(y-b)*innerHeight/(d-b)]}',[x,y])
        p.touchscreen.tap(*xy) if w!=1366 else p.mouse.click(*xy)
    p.goto(url);p.wait_for_timeout(500)
    click('start');click('role','girl');p.fill('#yourName','木叶');click('confirm')
    p.wait_for_timeout(2210)
    shot('day')
    if w>h: tap(780,476)
    else: click('tutorial')
    until("s.bag.tomato===2")
    print('picked',w)
    click('market');click('tab','sell');click('sell','all');until('s.coins===30')
    click('tab','buy');click('buy','strawberry');until('s.seeds.strawberry===2&&s.coins===22')
    click('close');tap(781,519);click('plant','strawberry');until("s.plots[0]?.id==='strawberry'")
    tap(781,519);until('s.plots[0].watered')
    print('watered',w)
    click('house');click('sleep');until('s.day===2');p.wait_for_timeout(900)
    shot('rain')
    assert all((not d) or d['age']>0 for d in store()['plots'])
    if w>h:tap(781,504)
    else:
        click('next');p.wait_for_timeout(650);tap(781,504)
    until('s.bag.strawberry===2')
    click('animals');click('dog');click('ball');until('s.pet===1')
    click('animals');click('dog');click('pat');until('s.pet===2')
    click('animals');click('coop');click('feed');click('collect');until('s.bag.egg===6')
    click('bag');click('sell','all');click('close')
    click('market');click('tab','yard');click('hen');until('s.hens===3')
    click('market');click('tab','yard');click('decor','0');until('s.decor===1')
    click('weather');click('sky','sun');click('weather');click('evening')
    click('view');shot('dusk');click('leaveView')
    click('menu')
    with p.expect_download() as ev: click('export')
    data=ev.value;fn='.qa/bak'+str(w)+'.json';data.save_as(fn)
    assert json.loads(Path(fn).read_text(encoding='utf-8'))['dog']=='六一'
    click('close');click('house');click('change');p.fill('#dogName','另一只');click('confirm');until("s.dog==='另一只'")
    p.reload();p.wait_for_timeout(450);click('start')
    assert store()['name']=='木叶' and store()['dog']=='另一只' and store()['role']=='girl'
    click('menu');p.locator('#file').set_input_files(fn);click('restore')
    assert store()['dog']=='六一'
    p.evaluate('''()=>{const k=Farm.key,s=JSON.parse(localStorage.getItem(k));s.minute=1280;localStorage.setItem(k,JSON.stringify(s));}''')
    p.reload();p.wait_for_timeout(460);click('start');p.wait_for_timeout(2130);shot('night')
    print('PASS',w,store(),errs)
    assert not errs
    ctx.close()
 b.close()
