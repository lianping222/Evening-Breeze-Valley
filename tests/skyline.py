"""从原有经营模拟的开城前存档逐段回看。旧工序截取副本，不在真实存档里发材料或写入时间。"""
from hashlib import sha256
import json
import sys

from browser import QA, session
from royalty import before_deadline


def play(g,before):
    p,c=g.p,g.click
    p.add_init_script("Date.now=()=>"+str(before["crown"]["seen"]))
    original=json.dumps(before,sort_keys=True)
    plates=set()
    for n in range(7):
        raw=json.loads(original)
        raw["crown"]["parts"]=raw["crown"]["parts"][:n]
        p.evaluate("s=>localStorage.setItem(Farm.key,JSON.stringify(Farm.validate(s)))",raw)
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible");c("journal");c("crown");g.page("crown")
        button=p.locator(".royal-vista")
        assert f"{n} / 6" in button.inner_text()
        digest=sha256(button.locator("canvas").evaluate("c=>c.toDataURL()").encode()).hexdigest()
        assert digest not in plates
        plates.add(digest)
        button.screenshot(path=str(QA/(g.prefix+f"sky-{n}.png")))
        assert g.state()["crown"]==raw["crown"]
        if n in (1,3,5,6):
            c("royalVista")
            g.until("s.place==='lake'&&!Crown.found(s)")
            p.wait_for_selector(".back:visible")
            p.wait_for_selector("#notice",state="hidden")
            g.shot("sky-lake-"+str(n),200)
            c("leaveView")
            if n==6:
                g.move("yard");c("view")
                p.wait_for_selector("#notice",state="hidden");g.shot("sky-yard")
        assert g.state()["crown"]==raw["crown"]
    assert len(plates)==7
    print("空山坡和六道实景各不相同，跨场景、重开保留实际进度，提前一毫秒仍未开城。",flush=True)


if __name__=="__main__":
    _,state=before_deadline()
    engine,w,h=sys.argv[1:4]
    with session(engine,int(w),int(h),"file" in sys.argv) as g:play(g,state)
