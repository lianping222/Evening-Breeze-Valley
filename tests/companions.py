"""只在隔离新档走完六种伙伴的成长过程。到实景触摸它们，检查实际打开的照料页。"""
import sys
from browser import session


def check(g):
    g.fixture("""
        s.harvests=20;s.coins=900;Ledger.start(s);s.sailing.marks=3;
        s.tide.marks=[15,15,15];Tide.hang(s);
        for(const [land,sea,n] of [['rabbit','puffin',3],['quail','otter',7],['peacock','seal',1]]){
          for(const k of [land,sea]){
            if(!Rare.adopt(s,k)||!Rare.feed(s,k,n,true))throw Error(k);
          }
          Farm.advance(s,n*1440);
        }
        Farm.travel(s,'yard',797,798);s.minute=965;s.weather='sun';s.wandering=true;
    """)
    p,c=g.p,g.click
    g.until("Rare.count(s)===6&&s.rare.seal.stock===1&&s.rare.peacock.stock===1")
    for side,place in [('land','yard'),('sea','coast')]:
        if place!='yard':g.move(place)
        p.wait_for_function("Rare.loaded()")
        g.shot("all-"+side,3000)
        for k in p.evaluate("side=>Rare.ids.filter(k=>Rare.animals[k].side===side)",side):
            x,y=p.evaluate("k=>Rare.point(k)",k)
            g.tap(x,y)
            g.page('rareCare')
            assert p.locator('#panel h2').inner_text()==g.state()['rare'][k]['name']
            c('rarePet',k)
            assert p.locator('.rare-greeting').inner_text().startswith(g.state()['rare'][k]['name'])
            c('close')
        c("friends");c("rare");c("rare",side);g.page("rare");g.shot("album-"+side)
        c("close")
    print("六种稀有伙伴都已出现在原场景，点选、昵称、回应和照料册通过",flush=True)


if __name__=="__main__":
    with session(sys.argv[1] if len(sys.argv)>1 else "edge",1366,768,True) as game:
        check(game)
