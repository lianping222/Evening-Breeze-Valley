"""从无注资经营模拟接上真实 UI。模拟隔离页的系统钟，不修改物资、成就或王城状态。"""
from base64 import b64decode, b64encode
import json
import os
import subprocess
import sys
from browser import ROOT, QA, session


def before_deadline():
    result=subprocess.run(["node",str(ROOT/"tests"/"kingdom.test.cjs")],cwd=ROOT,
                          env=dict(os.environ,VALLEY_ROYAL_FIXTURE="pipe"),
                          capture_output=True,check=True,timeout=120)
    prefix=b"VALLEY_ROYAL_SAVE="
    assert result.stdout.count(prefix)==1
    raw=b64decode(result.stdout.partition(prefix)[2].splitlines()[0],validate=True)
    state=json.loads(raw)
    assert state["crown"]["seen"]-state["crown"]["start"]==30*86400000-1
    assert state["crown"]["royal"]==0 and len(state["crown"]["parts"])==6
    assert len(state["charter"])==6 and state["place"]=="ranch"
    return raw,state


def day_in_castle(g,start):
    """逐小时看一整天。每一格都是浏览器当时的画面，原始单帧只在测试内存中使用。"""
    p=g.p
    g.click("close");g.click("view")
    p.wait_for_selector(".back:visible")
    original=g.state()
    assert abs(original["minute"]-390)<0.001
    assert original["stamp"]==start and original["crown"]["seen"]==start,(original["stamp"],original["crown"]["seen"],start)
    frames=[]
    for hour in range(25):
        target=start+hour*60*20000
        p.evaluate("ms=>sessionStorage.setItem('test-royal-clock',String(ms))",target)
        g.until(f"s.stamp==={target}&&s.place==='kingdom'")
        state=g.state()
        assert state["day"]==original["day"]+(390+hour*60)//1440
        assert abs(state["minute"]-(390+hour*60)%1440)<0.001
        assert state["crown"]["royal"]==30*86400000
        assert state["crown"]["seen"]==target,(hour,state["stamp"],state["crown"]["seen"],target)
        assert p.evaluate("()=>Crown.found(Farm.validate(JSON.parse(localStorage.getItem(Farm.key))))")
        p.wait_for_selector("#notice",state="hidden")
        p.wait_for_timeout(140)
        if hour==24:break
        if hour in (6,12,16,23):g.shot("royal-hour-%02d"%((6+hour)%24),80)
        data=b64encode(p.screenshot(type="jpeg",quality=90)).decode("ascii")
        label=f"第 {state['day']} 天　{(6+hour)%24:02d}:30"
        frames.append(f'<figure><img src="data:image/jpeg;base64,{data}"><figcaption>{label}</figcaption></figure>')
    assert state["stamp"]-original["stamp"]==8*3600000,(state["stamp"],original["stamp"])
    sheet=p.context.new_page()
    try:
        sheet.set_viewport_size({"width":1800,"height":1200})
        sheet.set_content("""<!doctype html><meta charset="utf-8"><title>晚风谷王城一日</title>
          <style>
          body{margin:0;padding:26px;background:#1c3434;color:#fff3d8;font-family:'Microsoft YaHei',sans-serif}
          header{display:flex;justify-content:space-between;align-items:center;padding:0 0 20px}
          h1{font:700 32px KaiTi,serif;margin:0}span{font-size:17px;color:#f2d99d}
          main{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
          figure{position:relative;overflow:hidden;margin:0;border:1px solid #cfb384;border-radius:7px}
          img{width:100%;height:auto;display:block}
          figcaption{position:absolute;bottom:7px;left:8px;padding:3px 9px;border-radius:5px;background:#142929db;font-size:14px}
          </style><header><h1>晚风谷 · 王城的一天</h1><span>谷中每小时一景　｜　浏览器模拟 8 小时现实时间</span></header><main>"""
          +"".join(frames)+"</main>")
        sheet.wait_for_function("()=>document.images.length===24&&Array.from(document.images).every(i=>i.complete&&i.naturalWidth)")
        sheet.screenshot(path=str(QA/(g.prefix+"royal-day.jpg")),quality=92,full_page=True)
    finally:
        sheet.close()
    print("王城一昼夜 24 个时点和次日 06:30 的日期、时钟、存档与落成状态通过。",flush=True)


def play(g,raw,before,show_day=False):
    p,c,u=g.p,g.click,g.until
    clock=before["crown"]["seen"]
    # 冻结测试标签的 Date.now，画面与输入照常运行。重开后仍以同一毫秒为准。
    p.add_init_script("""{
      const normal=Date.now.bind(Date);
      Date.now=()=>Number(sessionStorage.getItem('test-royal-clock'))||normal();
    }""")
    p.evaluate("ms=>sessionStorage.setItem('test-royal-clock',String(ms))",clock)
    p.reload(wait_until="load");p.wait_for_selector(".begin:enabled")
    with p.expect_file_chooser() as event:
        c("file")
    event.value.set_files({"name":"山谷临时测试.json","mimeType":"application/json","buffer":raw})
    g.page("restore");c("restore")
    u("s.place==='ranch'&&Crown.remain(s,6)===1")
    assert g.state()["crown"]==before["crown"]
    assert p.evaluate("""()=>{
      const s=Farm.validate(JSON.parse(localStorage.getItem(Farm.key)));
      return Crown.goals(s,6).every(([,v,n])=>v>=n)&&Workshop.afford(s,Crown.cost(6));
    }""")

    def open_book():
        c("journal");g.page("journal");c("crown");g.page("crown")
        return p.locator('#panel button[data-act="royalConfirm"][data-id="6"]')

    gate=open_book()
    assert gate.is_disabled()
    gate.scroll_into_view_if_needed()
    rect=gate.bounding_box();assert rect
    p.mouse.click(rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2)
    g.page("crown");assert g.state()["crown"]==before["crown"]
    g.shot("royal-locked");c("close")
    c("map");g.page("map")
    for place in ("kingdom","throne"):
        assert p.locator('#panel [data-act="travel"][data-id="'+place+'"]:visible').count()==0
    c("close")
    print("真实经营所得存档导入通过。其余条件都齐，提前一毫秒仍不能进城。",flush=True)

    p.evaluate("""ms=>{
      sessionStorage.setItem('test-royal-clock',String(ms));
      window.dispatchEvent(new Event('pagehide'));
      window.dispatchEvent(new Event('pageshow'));
    }""",clock+1)
    u("Crown.eligible(s)&&Crown.elapsed(s)===30*86400000")
    assert open_book().is_enabled()
    c("royalConfirm","6");g.page("royalConfirm")
    assert g.state()["coins"]==before["coins"]
    c("royalBuild","6")
    u("s.place==='kingdom'&&Crown.found(s)&&s.crown.royal===30*86400000")
    p.wait_for_selector(".back:visible");g.shot("royal-gate",3150)
    after=g.state()
    assert after["album"].count("royalGate")==1
    assert after["coins"]==before["coins"]-3000
    assert after["bag"]["wood"]==before["bag"]["wood"]-50
    for k,n in (("stone",60),("beam",35),("brick",60)):
        assert after["ranch"]["stock"][k]==before["ranch"]["stock"][k]-n
    assert after["terrace"]["stock"]["lotus"]==before["terrace"]["stock"]["lotus"]-2
    warehouse=json.loads(json.dumps(before["warehouse"]))
    for k,n in (("wood",50),("stone",60),("beam",35),("brick",60),("lotus",2)):
        in_use=warehouse["fresh"].get(k,0)
        if in_use>n:warehouse["fresh"][k]=in_use-n
        else:warehouse["fresh"].pop(k,None)
    assert after["warehouse"]==warehouse and after["kept"]==before["kept"]

    c("leaveView");c("places");c("way","travel-throne")
    u("s.place==='throne'&&!document.querySelector('#fade').className")
    c("context");g.page("royalHall");c("royalColor","lake")
    p.wait_for_selector(".back:visible");u("s.crown.trim==='lake'")
    g.shot("royal-throne",1800);c("leaveView")
    c("places");c("way","royalHall-");g.page("royalHall")
    c("royalFeast");u("Crown.party(s)&&Scene.people.length===4")
    p.wait_for_selector(".back:visible");g.shot("royal-feast",3000)
    party=g.state()
    p.reload(wait_until="load");c("start");p.wait_for_selector("#world:visible")
    u("Crown.party(s)&&Scene.people.length===4&&s.crown.trim==='lake'")
    assert g.state()["crown"]==party["crown"]
    assert g.state()["coins"]==after["coins"] and g.state()["album"].count("royalGate")==1
    c("context");g.page("royalHall");c("royalFeast");u("!Crown.party(s)")
    if p.locator(".back").is_visible():c("leaveView")
    c("places");c("way","travel-kingdom")
    u("s.place==='kingdom'&&!document.querySelector('#fade').className")
    c("context");g.page("crown")
    assert p.locator('#panel [data-act="royalBuild"]').count()==0
    assert p.locator('#panel [data-act="royalConfirm"]').count()==0
    print("满30日确认、按数扣料、城门与大厅、换色、四人晚宴、重开保留与散席通过。",flush=True)
    if show_day:day_in_castle(g,clock+1)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    raw,fixture=before_deadline()
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game,raw,fixture,"--day" in args)
