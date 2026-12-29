"""实景参观和个人进度对照。使用临时浏览器，真实存档和王家样板始终分开。"""
import sys
from browser import session


def check(engine,w,h,localfile=False):
    with session(engine,w,h,localfile) as g:
        p,c,u=g.p,g.click,g.until
        def script(action,key=None):
            q='#panel button[data-kg="'+action+'"]'
            if key!=None:q+='[data-kg-key="'+key+'"]'
            g.raw(q+':visible')
        def open_list():
            c('journal');c('kingsHome');g.page('kingsHome')
            c('kingList');g.page('kingList')
        g.start();open_list()
        assert p.locator('#panel .kg-card').count()==86
        g.shot('king-list')
        script('filter','5');g.page('kingList')
        script('open','pier-pool');g.page('kingGuide');g.shot('king-pier')
        script('plan');g.page('kingPlan');script('cancel');g.page('kingGuide')
        assert not g.state()['hopes']['key']
        script('list');g.page('kingList')
        script('filter','4');script('open','shop-patisserie');g.page('kingGuide')
        script('visit','street')
        p.wait_for_function("()=>KingVisit.pose()?.place==='street'&&!KingVisit.pose().loading")
        g.raw('#kingTour [data-tour="list"]');g.page('kingList')
        assert p.locator('.kg-card').count()==7
        script('open','shop-patisserie');g.page('kingGuide');g.shot('king-patisserie')
        script('plan');g.page('kingPlan');script('confirm')
        g.page('hopeShow');u("!KingVisit.active()&&s.hopes.key==='tier-patisserie-4'&&s.place==='cottage'")
        assert not g.state()['workshop']['opened']['patisserie']
        assert (g.state()['coins'],g.state()['ranch']['serial'])==(20,0)
        c('close');open_list();script('open','works-kiln');g.page('kingGuide')
        script('visit','works');p.wait_for_function("()=>KingVisit.pose()?.place==='works'&&!KingVisit.pose().loading")
        g.raw('#kingTour [data-tour="list"]');g.page('kingList');script('open','works-kiln')
        script('source','stone');g.page('worksPlan')
        u("!KingVisit.active()&&s.place==='works'&&!s.works.quarry.level")
        assert g.state()['coins']==20
        c('close');open_list();script('open','pier-dock')
        script('plan');script('confirm');g.page('hopeShow')
        u("s.hopes.later.some(q=>q.key==='pier-dock-4')")
        c("pier","dock");g.page("pier")
        assert g.state()["piers"]["dock"]==1 and g.state()["coins"]==20
        print('PASS',engine,w,'86 项、钓位、参观工坊、蛋糕坊计划、取消、无扣费领料跳转',flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    check(args[0] if args else 'edge',width,height,'file' in args)
