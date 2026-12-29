"""真实页面验证泉眼、联动齿轮、提示、撤销、读档及重看。后期以规则内旋转准备已修过的街区。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until
    def enter():
        c("journal");c("puzzle");g.page("puzzle")
        p.wait_for_selector(".aq-buttons:visible")
        assert p.evaluate("""()=>['.aq-board','.aq-desk'].every(sel=>{
          const q=document.querySelector(sel),r=q.getBoundingClientRect();
          return q.scrollWidth<=q.clientWidth+1&&r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
        })""")
    def cmd(name):
        g.raw(f'[data-water="{name}"]:visible')
    def guided():
        cmd("hint");g.raw(".aq-buttons .guided:visible")

    g.start()
    before=g.state()
    enter();g.shot("oldtown")
    cmd("atlas")
    assert p.locator("[data-water=site-1]").is_disabled()
    cmd("site-0")
    guided();u("s.puzzle.sites[0].moves===1")
    cmd("undo");u("s.puzzle.sites[0].moves===0")
    guided();u("s.puzzle.sites[0].moves===1")
    p.reload(wait_until="load");c("start");p.wait_for_selector("#world:visible")
    enter();guided();guided();u("Puzzle.count(s)===1")
    g.shot("first-flower")
    cmd("replay");guided()
    assert p.evaluate("Puzzle.count(JSON.parse(localStorage.getItem(Farm.key)))===1")
    cmd("atlas");cmd("site-0");cmd("next")
    assert p.locator("[data-pipe]").count()==16
    c("close")
    assert not p.locator(".aqueduct").count()
    assert g.state()["coins"]==before["coins"] and g.state()["bag"]==before["bag"]
    print("修水渠、提示、撤销、重载接续、花开、图册和重玩保护通过",flush=True)
    g.fixture("""for(let i=0;i<11;i++){
      const l=Puzzle.levels[i],page=Puzzle.fresh(l);
      while(!Puzzle.water(l,page).done)Puzzle.turn(l,page,Puzzle.hint(l,page).i);
      Puzzle.commit(s,i,page);
    }""")
    enter();cmd("hint");g.shot("gears")
    pos=p.evaluate("Puzzle.levels[11].mate.findIndex(i=>i>=0)")
    g.raw(f'[data-pipe="{pos}"]')
    assert p.evaluate("""i=>{
      const l=Puzzle.levels[11],j=l.mate[i],d=JSON.parse(localStorage.getItem(Farm.key)).puzzle.sites[11].turns;
      return d[i]===(l.start[i]+1)%4&&d[j]===(l.start[j]+3)%4;
    }""",pos)
    cmd("again");cmd("reset")
    p.evaluate("""()=>{
      const one=()=>document.querySelector('[data-water=hint]')?.click();
      for(let n=0;n<100&&!document.querySelector('.restored');n++){
        one();document.querySelector('.aq-buttons .guided').click();
      }
    }""")
    u("Puzzle.count(s)===12")
    g.shot("all-lit")
    cmd("atlas");g.shot("oldtown-atlas")
    assert p.locator(".aq-stops button:enabled").count()==12
    cmd("site-1");p.wait_for_selector(".restored");g.shot("waterwheel")
    c("close")
    assert g.state()["coins"]==before["coins"] and g.state()["bag"]==before["bag"]
    print("末关联动齿轮、复位、十二关全通及水车重看通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g)
