"""逐一旋转视口，检查标题、长名、金币和常用控件。安全区仅模拟 CSS 空间。"""
import sys

from browser import session
from manor import hud


def run(g):
    p=g.p
    views=[(390,844),(320,568),(430,932),(768,1024),(844,390),(568,320),(1024,768)]
    def layout(w,h):
        p.set_viewport_size({"width":w,"height":h})
        inset=w in (430,844)
        p.evaluate("""([portrait,inset])=>{
          const style=document.documentElement.style;
          for(const key of ['top','bottom','left','right'])style.removeProperty('--'+key);
          if(!inset)return;
          if(portrait)style.setProperty('--top','56px');
          else for(const side of ['left','right'])style.setProperty('--'+side,'46px');
          style.setProperty('--bottom',portrait?'34px':'21px');
          window.dispatchEvent(new Event("resize"));
        }""",[h>=w,inset])
        p.wait_for_timeout(310)
    def overlaps(group):
        return p.evaluate("""group=>{
          const buttons=Array.from(document.querySelectorAll(group)).filter(b=>b.offsetWidth);
          const results=[];
          buttons.forEach((a,i)=>{
            const r=a.getBoundingClientRect();
            if(r.y<0||r.x<0||r.bottom>innerHeight+1||r.right>innerWidth+1)results.push([a.dataset.act||a.id,'outside']);
            for(const b of buttons.slice(i+1)){
              const s=b.getBoundingClientRect();
              if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>2&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>2)
                results.push([a.dataset.act||a.id,b.dataset.act||b.id]);
            }
          });
          return results
        }""",group)
    issues=[]
    for w,h in views:
        layout(w,h)
        cover="assets/cover-phone.webp" if h>=w else "assets/cover.webp"
        assert cover in p.locator(".cover").evaluate("q=>getComputedStyle(q).backgroundImage")
        assert p.evaluate("""async url=>{const i=new Image();i.src=url;await i.decode();return i.naturalWidth>=900}""",cover)
        errors=overlaps("#title button,.music,.edition,h1,.english,#motto")
        if errors:issues.append((w,h,"cover",errors))
        g.shot(f"front-{w}",100)
    g.fixture("s.coins=235699;s.day=389;s.dog='巧克力榛子酱小圆面包';s.name='小溪边上种花的人';s.minute=421;")
    for w,h in views:
        layout(w,h)
        errors=overlaps(".music,.settings,#where,.calendar,.money,.side,.vista,#tip,.dock,#rushQuick")
        if errors:issues.append((w,h,"hud",errors))
        g.shot(f"buttons-{w}",120)
        try:hud(g)
        except AssertionError as e:issues.append((w,h,str(e)))
        g.click("map")
        g.page("map")
        p.wait_for_timeout(290)
        errors=overlaps("#panel .pin button,#panel .close,#panel h2")
        if errors:issues.append((w,h,"map",errors))
        g.click("close")
    print("标题、按钮和长存档测试",issues or "无重叠",flush=True)
    assert not issues,issues


if __name__=="__main__":
    engine=sys.argv[1] if len(sys.argv)>1 else "webkit"
    with session(engine,390,844) as g:run(g)
    print("PASS",engine)
