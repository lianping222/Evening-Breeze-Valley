"""从国王演示档实际画布制作全景图鉴。只读演示数据，使用隔离浏览器。"""
from browser import ROOT, QA, session
from pathlib import Path
import sys
import json

PLACES=[
    ("kingdom","国王城堡","六道工序 · 麦穗城门",3,810),
    ("throne","王座大厅","长桌晚宴 · 花冠蛋糕",0,866),
    ("garden","山坡花园","老苹果树 · 六件礼物",3,1020),
    ("yard","我的小院","六畦菜地 · 花门与工具房",0,585),
    ("cottage","窗边小屋","厨房 · 灯火 · 窗前的花",1,1075),
    ("meadow","屋后草甸","四畦菜地 · 玻璃暖房",3,944),
    ("ranch","风车牧场","六类圈舍 · 城堡与粮仓",0,755),
    ("works","山麓工场","木料 · 石料 · 红砖 · 房梁",1,867),
    ("street","工坊街","七座建筑 · 花冠蛋糕坊",3,810),
    ("terrace","云上梯田","六块花田 · 从向日葵到金莲花",3,683),
    ("wheat","金穗麦坡","六道麦垄 · 留种与丰收",1,940),
    ("wood","松影林","松影潭 · 林间的收获",0,599),
    ("brook","白桦溪桥","溪边灯会 · 钓台与回湾",0,1215),
    ("village","钟楼小镇","集市 · 木匠铺 · 满载的马车",2,793),
    ("lake","星镜湖","老船屋 · 湖上晚会",0,1242)
]

def capture():
    folder=QA/"estate";folder.mkdir(exist_ok=True)
    with session("edge",1600,900) as game:
        p=game.p
        for name,title,desc,season,minute in PLACES:
            ready=p.evaluate("""async ([id,season,m])=>{
              const s=KingVisit.sample(id,season,m);
              if(!s.demo||s.v!==0||!await Air.prepare(s))return false;
              document.querySelector('#title').hidden=true;
              document.querySelector('#world').hidden=false;
              document.querySelector('#hud').hidden=true;
              document.querySelector('.music').hidden=true;
              if(id==='kingdom')s.y=675;
              if(id==='ranch')s.x=774;
              if(id==='works')s.x=808;
              if(id==='lake')s.x=804;
              Scene.setState(s);
              if(id==='street'){Countryside.toggle();Scene.refresh()}
              Scene.quiet(true);
              for(let i=0;i<30;i++)Scene.update(.06,{x:0,y:0});
              Scene.draw();
              return true;
            }""",[name,season,minute])
            assert ready,name
            p.locator('#yard').screenshot(path=str(folder/(name+'.jpg')),type='jpeg',quality=96)
        assert not p.evaluate('localStorage.getItem(Farm.key)')
        assert not game.errors,game.errors
        print("15 处参观实景已取景，未写本地玩家存档",flush=True)

def poster():
    folder=QA/"estate";path=folder/"index.html"
    cards=[]
    for i,(name,title,desc,season,minute) in enumerate(PLACES):
        cards.append(f'<article class="p-{name}"><img src="{name}.jpg"><footer><em>{i+1:02}</em><b>{title}</b><small>{desc}</small></footer></article>')
    markup="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>国王的家</title>
    <style>
    *{box-sizing:border-box;margin:0}
    body{background:#153c3a;color:#ffeebb;padding:20px;font-family:"Microsoft YaHei",sans-serif}
    main{border:2px solid #d2a960;padding:0 30px 24px;border-radius:18px}
    header{display:flex;gap:24px;align-items:center;padding:23px 16px}
    header img{width:112px;height:112px;object-fit:contain}
    header section{flex:1}
    h1{font: bold 72px/1.2 KaiTi,serif;letter-spacing:9px;color:#fff4cc}
    header p{color:#eed69d;font:24px/1.6 Georgia,serif;letter-spacing:6px}
    aside{text-align:right;font:32px/1.65 KaiTi,serif}
    aside span{display:block;font-family:"Microsoft YaHei";letter-spacing:3px;font-size:20px;color:#e3c487}
    div{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
    article{background:#fcf2d5;border:3px solid #eac27a;border-radius:14px;overflow:hidden}
    article img{width:100%;height:410px;object-fit:cover;display:block}
    .p-kingdom{grid-column:span 2;position:relative;background:linear-gradient(90deg,#092f2c,#2d5547)}
    .p-kingdom img{height:100%;position:absolute;object-position:50% 40%}
    .p-kingdom footer{position:absolute;bottom:0;left:0;padding:24px;width:100%;height:110px;background:linear-gradient(transparent,#122e2df0)}
    .p-kingdom b,.p-kingdom small{color:#fff5d9;text-shadow:0 2px 6px #102727}
    footer{height:79px;display:flex;align-items:center;padding-inline:16px;gap:15px;color:#183e34}
    em{border:1px solid #b8792d;background:#33644d;color:#ffedbd;border-radius:50%;height:44px;width:44px;font:24px/42px Georgia;text-align:center}
    b{font:bold 35px KaiTi,serif;letter-spacing:1px}
    small{font-size:22px;color:#85552e;margin-left:auto}
    </style><main><header><img src="../../assets/icon.png"><section><h1>国王的家</h1><p>EVENING BREEZE VALLEY</p></section>
    <aside>满级庄园 · 十五处风景<span>晚风谷　／　风车与炉火　／　1.4</span></aside></header><div>"""+''.join(cards)+"</div></main></html>"
    path.write_text(markup,encoding="utf-8")
    with session("edge",3160,2160,True) as game:
        p=game.p
        p.goto(path.as_uri())
        p.evaluate("Promise.all([...document.images].map(im=>im.decode()))")
        assert p.evaluate("Array.from(document.querySelectorAll('footer')).every(f=>f.scrollWidth<=f.clientWidth+1)")
        assert p.evaluate("document.documentElement.scrollWidth===innerWidth")
        p.screenshot(path=str(ROOT/'tests'/'screens'/'国王的家.jpg'),full_page=True,type='jpeg',quality=94)
        print('图鉴',p.evaluate('[innerWidth,document.documentElement.scrollHeight]'),flush=True)

if __name__=='__main__':
    if '--layout' not in sys.argv:capture()
    poster()
