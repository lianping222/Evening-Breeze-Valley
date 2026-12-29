"""用演示存档从实际游戏取景。--lake 录《湖上有星光》，--garden 录《等一树花开》。"""
from base64 import b64decode
from pathlib import Path
from subprocess import run,Popen,PIPE
import json
import sys

import imageio_ffmpeg
from browser import session,QA,ROOT
from angling import forecast_catch

FFMPEG=imageio_ffmpeg.get_ffmpeg_exe()
FPS=25
GARDEN="--garden" in sys.argv[1:]
LAKE="--lake" in sys.argv[1:]
ESTATE="--estate" in sys.argv[1:]
FOLDER=QA/"reel"/"garden" if GARDEN else QA/"reel"
FOLDER.mkdir(exist_ok=True,parents=True)
TITLE="晚风谷 · 等一树花开" if GARDEN else "晚风谷 · 溪桥来信"
DELIVERY=ROOT/"交付"/("晚风谷-等一树花开-山坡上的一年.mp4" if GARDEN else "晚风谷-溪桥来信-谷里的一天.mp4")
# 镜头、时长（帧）、取景帧、场景、日期、分钟、天气、人物坐标
SHOTS=[
    ("morning", 86,24,"cottage",1,398,False,862,661),
    ("welcome", 114,30,"yard",7,998,False,342,537),
    ("veggies", 85,35,"yard",9,625,False,512,606),
    ("corn", 93,43,"yard",9,646,False,971,604),
    ("pig", 85,47,"meadow",16,899,False,865,708),
    ("forest", 94,53,"wood",39,675,False,367,631),
    ("village", 104,18,"village",27,554,True,1138,701),
    ("fishing", 172,64,"brook",14,1068,False,319,461),
    ("supper", 100,83,"cottage",15,1117,True,688,591),
    ("porch", 146,98,"yard",3,1126,False,348,535),
    ("lights", 185,98,"brook",8,1194,False,1094,666),
]
if GARDEN:
    SHOTS=[
        ("catDawn",   89, 60,"cottage", 6, 402,False, 673,662),
        ("cattle",    92, 68,"meadow",  6, 638,False, 689,603),
        ("sapling",  103, 64,"garden",  6, 878,False, 441,639),
        ("ribbon",    92, 57,"garden", 11, 682,False,1185,517),
        ("wildlife",  88, 41,"garden", 14, 781,False, 183,582),
        ("hush",      98, 69,"garden", 21,1090,False, 398,711),
        ("snowWalk", 104, 33,"garden", 32, 583, True, 184,781),
        ("petals",   120, 91,"garden", 38, 779,False, 743,676),
        ("tea",       94, 47,"garden", 38,1032,False, 743,676),
        ("evenfall", 166,126,"garden", 54,1092,False, 389,686),
    ]
if LAKE:
    FOLDER=QA/"reel"/"lake"
    FOLDER.mkdir(exist_ok=True,parents=True)
    TITLE="晚风谷 · 湖上有星光"
    DELIVERY=ROOT/"交付"/"晚风谷-湖上有星光-从麦坡到城堡.mp4"
    SHOTS=[
        ("welcome",   85, 55,"yard",1,487,False,342,537),
        ("tulips",   112, 78,"terrace",54,781,False,275,605),
        ("sails",    109, 40,"lake",57,922,False,819,585),
        ("calves",   107, 81,"ranch",63,752,False,410,645),
        ("gold",     103, 58,"wheat",65,1031,False,800,755),
        ("cart",      91, 66,"village",70,774,False,495,764),
        ("avenue",   102, 53,"ranch",78,934,False,535,665),
        ("fair",     115, 83,"ranch",88,1068,False,777,659),
        ("sparks",   105, 44,"ranch",88,1240,False,771,652),
        ("king",     127, 95,"kingdom",91,563,False,790,775),
        ("throne",   100, 62,"throne",91,863,False,809,690),
        ("lastBoat", 169, 58,"lake",95,1261,False,792,687)
    ]
if ESTATE:
    FOLDER=QA/"reel"/"estate"
    FOLDER.mkdir(exist_ok=True,parents=True)
    TITLE="晚风谷 · 风车与炉火"
    DELIVERY=ROOT/"交付"/"晚风谷-风车与炉火-国王的家.mp4"
    SHOTS=[
        ("farmI", 56,30,"yard",1,467,False,371,588),
        ("farmIV",86,46,"yard",24,495,False,371,588),
        ("flock",104,53,"ranch",4,576,False,168,725),
        ("alpaca",86,39,"ranch",4,642,False,1006,581),
        ("waterfall",72,55,"works",11,726,False,450,698),
        ("craft",102,48,"works",11,726,False,450,698),
        ("shops",93,53,"ranch",24,823,False,372,651),
        ("tulips",83,53,"terrace",24,904,False,276,605),
        ("gold",84,52,"wheat",11,1068,False,798,758),
        ("sails",109,42,"lake",26,1034,False,814,576),
        ("gate",107,44,"kingdom",25,990,False,775,739),
        ("dinner",96,54,"throne",25,1010,False,817,666),
        ("sparkle",151,56,"ranch",25,1249,False,813,627)
    ]
FADE=12
FRAMES=sum(s[1] for s in SHOTS)-FADE*(len(SHOTS)-1)
DURATION=FRAMES/FPS

def visuals(poster=False, select=()):
    width,height=(1600,900)
    if LAKE:
        from royalty import before_deadline
        _,palace=before_deadline()
    with session("edge",width,height) as g:
        p=g.p
        p.add_script_tag(path=str(Path(__file__).with_suffix(".js")))
        for name,total,still,place,day,minute,rain,x,y in SHOTS:
            if select and name not in select:continue
            if name=="fishing":forecast_catch(g)
            config=dict(shot=name,place=place,day=day,minute=minute,rain=rain,x=x,y=y,rate=FPS)
            if LAKE and place in ("kingdom","throne"):config["royal"]=palace
            if ESTATE:config["estate"]=True
            res=p.evaluate("v=>Reel.load(v)",config)
            assert res==[width,height],res
            if not poster:
                record=Popen([FFMPEG,"-nostdin","-y","-hide_banner","-loglevel","error","-f","image2pipe",
                    "-framerate",str(FPS),"-vcodec","mjpeg","-i","pipe:0","-pix_fmt","yuv420p","-threads","3",
                    "-c:v","libx264","-preset","veryfast","-crf","14",str(FOLDER/(name+".mp4"))],stdin=PIPE)
            try:
                if poster:
                    shot=p.evaluate("""([still,total])=>{
                      for(let i=0;i<=still;i++)Reel.animate(i,total,true);
                      return Reel.still()
                    }""",[still,total])
                    (FOLDER/(name+".jpg")).write_bytes(b64decode(shot))
                    if name=="petals":(FOLDER/"portrait.jpg").write_bytes(b64decode(shot))
                else:
                    for i in range(total):
                        shot=p.evaluate("a=>Reel.animate(...a)",[i,total,False])
                        record.stdin.write(b64decode(shot))
                        if i==still:
                            (FOLDER/(name+".jpg")).write_bytes(b64decode(shot))
                    events,step=p.evaluate("Reel.finish")
                    if name=="fishing":assert step==2,(step,events)
                    (FOLDER/(name+".json")).write_text(json.dumps(events),encoding="utf-8")
            finally:
                if not poster:
                    record.stdin.close()
                    assert record.wait()==0
            print("取景完成", name, "照片" if poster else f"{total} 帧", flush=True)

def score():
    events=[]
    pos=0
    extras={"morning":[(.15,"morning"),(2.95,"door")],"welcome":[(2.76,"cluck")],
            "village":[(1.8,"bell")],"supper":[(.25,"cook")],"lights":[(3.84,"bell")]}
    if GARDEN:
        extras={"catDawn":[(.15,"morning"),(3.05,"door")],"hush":[(.75,"pet")],
                "tea":[(.85,"water")],"evenfall":[(3.32,"bell")]}
    if LAKE:
        extras={"welcome":[(.25,"morning")],"calves":[(.5,"cluck")],"cart":[(2.1,"bell")],
                "sails":[(.45,"water")],"king":[(1.4,"bell")],"throne":[(.4,"door")],"lastBoat":[(2.65,"bell")]}
    if ESTATE:
        extras={"farmI":[(.2,"morning")],"flock":[(.6,"cluck"),(1.9,"snuffle")],"craft":[(1.2,"chop")],
                "shops":[(1.2,"bell")],"sails":[(.5,"water")],"dinner":[(.2,"door")],"sparkle":[(2,"bell")]}
    for name,total,_,place,day,minute,rain,x,y in SHOTS:
        events.append([pos,"weather",[rain and not 16<=(day-1)%30+1<=22, min(1,max(0,(minute-1085)/146)),
                                     "water" if name=="fishing" else place]])
        if name=="evenfall":events.append([pos+2.2,"weather",[False,.95,place]])
        for offset,key in json.loads((FOLDER/(name+".json")).read_text())+extras.get(name,[]):
            events.append([pos+offset,"play",key])
        pos+=(total-FADE)/FPS
    assert round(pos+FADE/FPS,3)==DURATION
    return sorted(events)

def audio():
    # 只把测试页面的 Web Audio 输出接到独立的录音轨，不录电脑或麦克风。
    with session("edge",960,540) as g:
        p=g.p
        p.add_init_script("""(()=>{
          const audio=window.Audio,calls=[];
          window.Audio=class extends audio{constructor(...args){super(...args);calls.push(this)}};
          const original=AudioNode.prototype.connect;
          AudioNode.prototype.connect=function(dest,...more){
            const ctx=this.context;
            if(!window.testMix&&dest===ctx.destination){
              window.testMix=ctx.createMediaStreamDestination();
              original.call(this,testMix);
              for(const a of calls)ctx.createMediaElementSource(a).connect(testMix);
            }
            return original.call(this,dest,...more);
          };
        })()""")
        p.reload()
        p.wait_for_selector(".begin:enabled")
        p.locator(".begin").click()
        p.wait_for_function("window.testMix && testMix.context.state==='running'")
        with p.expect_download(timeout=90000) as ev:
            p.evaluate("""async([events,duration])=>{
              const rec=new MediaRecorder(testMix.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:160000});
              const data=[];rec.ondataavailable=e=>data.push(e.data);
              rec.onstop=()=>{
                const a=document.createElement('a');a.download='valley.webm';
                a.href=URL.createObjectURL(new Blob(data,{type:'audio/webm'}));
                document.body.append(a);a.click();
              };
              rec.start();
              for(const [t,method,value] of events)setTimeout(()=>{
                if(method==='weather')Nature.weather(...value);else Nature.play(value)
              },t*1000);
              setTimeout(()=>rec.stop(),duration*1000+350);
            }""",[score(),DURATION])
        ev.value.save_as(str(FOLDER/"sound.webm"))
        print("录制游戏环境声",DURATION,flush=True)

def edit():
    args=[FFMPEG,"-nostdin","-y","-hide_banner","-loglevel","error","-filter_complex_threads","2"]
    for name,*_ in SHOTS:args+=["-threads","1","-i",str(FOLDER/(name+".mp4"))]
    args+=["-i",str(FOLDER/"sound.webm")]
    prev="0:v"
    filters=[]
    pos=SHOTS[0][1]
    for i,(_,total,*_) in enumerate(SHOTS[1:],1):
        start=pos-FADE
        filters.append(f"[{prev}][{i}:v]xfade=transition=fade:duration={FADE/FPS}:offset={start/FPS}[d{i}]")
        pos=start+total
        prev=f"d{i}"
    assert pos==FRAMES
    filters.append(f"[{prev}]format=yuv420p,fade=out:st={DURATION-.8}:d=0.8[screen]")
    filters.append(f"[{len(SHOTS)}:a]atrim=end={DURATION},afade=in:d=0.25,afade=out:st={DURATION-1}:d=1,volume=3.45,alimiter=limit=0.88:level=0:latency=1[sound]")
    DELIVERY.parent.mkdir(exist_ok=True)
    ready=FOLDER/"finished.mp4"
    args+=["-filter_complex",";".join(filters),"-map","[screen]","-map","[sound]","-c:v","libx264",
           "-threads","3","-crf","18","-preset","medium","-profile:v","high","-pix_fmt","yuv420p",
           "-c:a","aac","-ar","48000","-b:a","160k","-movflags","+faststart",
           "-metadata","title="+TITLE,str(ready)]
    run(args,check=True)
    run([FFMPEG,"-v","error","-xerror","-i",str(ready),"-f","null","-"],check=True)
    ready.replace(DELIVERY)
    print(DELIVERY,DURATION,"秒",DELIVERY.stat().st_size,"字节",flush=True)

if __name__=="__main__":
    args=[arg for arg in sys.argv[1:] if arg not in ("--garden","--lake","--estate")]
    what=args[0] if args else "all"
    if what in ("all","poster","render"):visuals(what=="poster",args[1:])
    if what in ("all","audio"):audio()
    if what in ("all","edit"):edit()
