"""本地演示档实机取景。python -B tests/seaside-preview.py [audio|render|edit]"""
from pathlib import Path
from subprocess import Popen, PIPE, run
from time import monotonic, sleep
import sys

from browser import session, QA, ROOT
import preview

FPS=25
SHOTS=[("coast",90),("tide",120),("whales",158),("sea",66),("land",66),
       ("yard",100),("woods",163),("balcony",82),("sunset",105)]
TOTAL=sum(n for _,n in SHOTS)
DURATION=TOTAL/FPS
FOLDER=QA/"reel"/"seaside"
FOLDER.mkdir(parents=True,exist_ok=True)
DELIVERY=ROOT/"交付"/"晚风谷-去看海吧-白帆渡口.mp4"
FFMPEG=preview.FFMPEG


def score():
    sounds={"tide":[(.85,"water"),(2.65,"nibble")],"whales":[(.1,"water"),(5.2,"bell")],
            "woods":[(4.5,"snap")],"balcony":[(.15,"door")],"sunset":[(.4,"water")]}
    frame=0
    events=[]
    for name,n in SHOTS:
        place="yard" if name in ("land","yard") else "wood" if name=="woods" else "coast"
        events.append([frame/FPS,"weather",[False,.15 if name=="sunset" else 0,place]])
        for sec,sound in sounds.get(name,[]):
            events.append([frame/FPS+sec,"play",sound])
        frame+=n
    return events


def audio():
    preview.FOLDER=FOLDER
    preview.DURATION=DURATION
    preview.score=score
    preview.audio()


def render():
    from base64 import b64decode
    width,height=1280,720
    sizes=dict(SHOTS)
    movie=FOLDER/"screen.mp4"
    with session("edge",width,height) as g:
        p,c=g.p,g.click
        g.fixture("""
          s.day=28;s.minute=748;s.weather='sun';s.sailing.marks=1;
          s.harvests=25;s.tide.marks=[0,15,15];
          for(const k of Rare.ids){
            if(k==='seal')continue;
            const d=['puffin','rabbit'].includes(k)?16:['otter','quail'].includes(k)?10:3;
            s.rare[k]={since:s.day-d,name:Rare.animals[k].nick,food:4,days:d,stock:2};
          }
          Farm.travel(s,'coast',420,671);
        """)
        p.add_style_tag(content="#notice,.back,.take-photo{display:none!important}")
        screen=p.context.new_cdp_session(p)
        def shot():
            return b64decode(screen.send("Page.captureScreenshot",{"format":"jpeg","quality":92})["data"])
        proc=Popen([FFMPEG,"-nostdin","-y","-hide_banner","-loglevel","error","-f","image2pipe",
            "-framerate",str(FPS),"-vcodec","mjpeg","-i","pipe:0","-pix_fmt","yuv420p","-threads","3",
            "-c:v","libx264","-preset","veryfast","-crf","16",str(movie)],stdin=PIPE)
        def clip(name,events=()):
            n=sizes[name]
            agenda=list(events)
            start=monotonic()
            index=seen=0
            print("开始取景",name,flush=True)
            while index<n:
                while agenda and agenda[0][0]<=monotonic()-start:
                    agenda.pop(0)[1]()
                data=shot()
                dest=min(n,max(index+1,round((monotonic()-start)*FPS)))
                if index<=n//2<dest:
                    (FOLDER/(name+".jpg")).write_bytes(data)
                for _ in range(index,dest):
                    proc.stdin.write(data)
                index=dest
                seen+=1
                sleep(max(0,start+index/FPS-monotonic()-.009))
            print("取景完成",name,index,seen,flush=True)
        def tap(selector):
            p.locator(selector).first.dispatch_event("click",timeout=4500)
        try:
            c("view");p.wait_for_timeout(440)
            p.evaluate("Scene.go(1124,681)")
            clip("coast")
            p.keyboard.press("Escape")
            c("context");c("tide");p.wait_for_timeout(380)
            clip("tide",[(.72,lambda:tap("[data-find='0']")),(2.1,lambda:tap("[data-tide=keep]")),
                         (2.58,lambda:tap("[data-find='2']")),(4.25,lambda:tap("[data-tide=keep]"))])
            c("close");c("context");c("sailing")
            tap("[data-sail=buoy]")
            p.wait_for_timeout(1000)
            clip("whales")
            c("close");c("context");c("rare","sea")
            p.wait_for_timeout(330)
            clip("sea")
            c("rare","land")
            p.wait_for_timeout(275)
            clip("land")
            c("close");g.move("yard");c("view");p.wait_for_timeout(380)
            p.evaluate("Scene.go(680,773)")
            clip("yard")
            p.keyboard.press("Escape");g.move("wood")
            c("places");c("way","hunting-")
            p.wait_for_timeout(360)
            def follow():
                tap("[data-hunt=pick][data-value='1']")
                p.locator("[data-hunt=track]").filter(has_text="拖着长线").dispatch_event("click")
                hide=int("向右" in p.locator(".hunt-label").inner_text())
                tap("[data-hunt=hide][data-value='%s']"%hide)
            def camera():
                tap("[data-hunt=camera]")
                p.evaluate("""()=>{
                  const view=document.querySelector('.hunt-live');
                  const fire=new MutationObserver(()=>{
                    if(view.classList.contains('in-frame')){
                      fire.disconnect();setTimeout(()=>document.querySelector('[data-hunt=release]')?.click(),140);
                    }
                  });
                  fire.observe(view,{attributes:true,attributeFilter:['class']});
                }""")
            clip("woods",[(1.33,follow),(2.64,camera)])
            assert p.locator(".hunt-book").get_attribute("data-step")=="photo"
            c("close")
            g.fixture("""
              s.day=29;s.minute=1107;s.weather='sun';s.sailing.marks=3;s.tide.marks=[15,15,15];
              for(const [k,d] of [['puffin',15],['otter',11],['seal',3]]){
                s.rare[k]={since:s.day-d,name:Rare.animals[k].nick,food:4,days:d,stock:2};
              }
              Farm.travel(s,'coast',1050,674);
            """)
            p.add_style_tag(content="#notice,.back,.take-photo{display:none!important}")
            c("context");c("balcony");p.wait_for_timeout(380)
            clip("balcony")
            c("coast");c("beach");p.wait_for_timeout(435)
            clip("sunset")
        finally:
            proc.stdin.close()
            assert proc.wait()==0


def edit():
    ready=FOLDER/"final.mp4"
    run([FFMPEG,"-nostdin","-y","-v","error","-i",str(FOLDER/"screen.mp4"),"-i",str(FOLDER/"sound.webm"),
        "-map","0:v","-map","1:a","-vf",f"fade=in:d=0.32,fade=out:st={DURATION-.6}:d=0.6",
        "-af",f"atrim=end={DURATION},afade=in:d=0.25,afade=out:st={DURATION-1}:d=1,volume=3.45,alimiter=limit=0.88:level=0:latency=1",
        "-c:v","libx264","-threads","4","-preset","veryfast","-crf","17","-profile:v","high","-pix_fmt","yuv420p",
        "-c:a","aac","-ar","48000","-b:a","160k","-movflags","+faststart",
        "-metadata","title=晚风谷 · 去看海吧",str(ready)],check=True)
    run([FFMPEG,"-v","error","-xerror","-i",str(ready),"-f","null","-"],check=True)
    ready.replace(DELIVERY)
    print(DELIVERY,DURATION,"秒",DELIVERY.stat().st_size,"字节",flush=True)


if __name__=="__main__":
    what=sys.argv[1] if len(sys.argv)>1 else "all"
    if what in ("all","audio"):audio()
    if what in ("all","render","movie"):render()
    if what in ("all","edit","movie"):edit()
