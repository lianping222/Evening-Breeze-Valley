"""仅在临时 WebKit/Edge 页面按真实生产时钟检查工人。运行 python -B tests/workers.py edge。"""
import sys
from browser import session


def play(g):
    p=g.p
    p.evaluate("""()=>{
      const F=Farm,W=Workshop,A=Works,C=Countryside;
      const ctx=document.createElement('canvas').getContext('2d'),draw=ctx.drawImage.bind(ctx);
      let frames=[],tool,grips=[],arms=[];
      // 斧柄、锤柄与锯条从各自握把的局部原点起画。比较随后的手心锚点，不在测试里重算动作。
      for(const op of ['moveTo','lineTo']){
        const drawPoint=ctx[op].bind(ctx);
        ctx[op]=(x,y)=>{
          if(!tool&&((x===-9&&y===0)||(x===4&&y===-6))){
            const m=ctx.getTransform();tool=[m.e,m.f];
          }
          // 手掌轮廓的起笔在腕线旋转后，局部 x 轴应与对应前臂的纵轴同向。
          if(op==='moveTo'&&x===-7&&y===-3.6)grips.push(ctx.getTransform());
          drawPoint(x,y);
        };
      }
      const source=(a)=>a[3]>800?'figure':[86,566,993,1421].includes(a[0])?'sleeve':
        [143,628,1055,1505].includes(a[0])?'waist':[138,601,1032,1481].includes(a[0])?'chest':'other';
      // 仅观察这块画布上真实工人图集的变换。按场景原来的深度回调分组，落脚点也必须能点回对应工位。
      ctx.drawImage=(image,...args)=>{
        if(image.src?.endsWith('/craftspeople.webp')){
          const {a,b,c,d,e,f}=ctx.getTransform();
          if(args[0]===69&&args[1]===326)arms.push({c,d,e,f});
          // 满仓歇工时直接绘整幅站姿，位置在 drawImage 的目标框里。
          frames.push([a,b,c,d,e+a*(args[4]+args[6]/2)+c*(args[5]+args[7]),f,source(args)]);
        }
        draw(image,...args);
      };
      window.workerReady=()=>{frames=[];Produce.draw(ctx,'staffWood',3,0,0,100);return frames.length>0};
      function frame(s,t){
        const body=[],people={},before=JSON.stringify(s);
        C.paint(s,body,ctx,t,true,()=>{});
        for(const [y,paint] of body){
          frames=[];tool=null;grips=[];arms=[];paint();
          if(!frames.length)continue;
          const [kind,id]=C.hit(s,frames[0][4],y-14)||[];
          if(kind!==(s.place==='works'?'worksSite':'shopfront')||people[id])throw Error('工位与触摸区不符 '+id);
          const from=kind=>frames.filter(m=>m[6]===kind);
          const fig=from('figure'),sleeve=from('sleeve');
          if(sleeve.length){
            if(grips.length!==2||arms.length!==2||sleeve.length!==2)throw Error(id+' 双臂素材不完整');
            grips.forEach(({a,b,e,f},i)=>{
              const arm=arms[i],x=e-arm.e,y=f-arm.f;
              if(Math.hypot(a-arm.c,b-arm.d)>.002||Math.abs(x*b-y*a)>.2||x*a+y*b<=0)
                throw Error(id+' 腕掌没有接在同一条前臂轴上 '+t);
            });
            const {e,f}=grips[1];
            if(['lumberyard','quarry','sawmill'].includes(id)&&(!tool||Math.hypot(e-tool[0],f-tool[1])>.2))
              throw Error(id+' 手心离开握把 '+t);
          }
          people[id]={foot:fig[0],knee:fig[1],head:fig.at(-1),waist:from('waist')[0],chest:from('chest')[0],sleeve:sleeve.at(-1)};
        }
        if(JSON.stringify(s)!==before)throw Error('绘图改变了生产或存档');
        return people;
      }
      function inspect(s,ids,motion){
        const samples=[.1,.52,1.04,1.77,2.18].map(t=>frame(s,t));
        for(const people of samples){
          if(Object.keys(people).length!==ids.length)throw Error('在岗数量不对 '+Object.keys(people));
          for(const id of ids)if(!people[id])throw Error('工位缺人 '+id);
        }
        for(const id of ids){
          const count=fn=>new Set(samples.map(a=>JSON.stringify(fn(a[id])))).size;
          if(count(v=>v.foot)!==1)throw Error(id+' 鞋底移动了');
          if((count(v=>v)>1)!==motion)throw Error(id+' 动作与工期或减少动态设置不符');
          if(motion){
            // 分开核对膝/裙摆、围裙、头颈、胸口和近侧袖口。
            const angle=m=>Math.atan2(m[1],m[0]);
            const diff=(x,y)=>Math.sin(angle(x)-angle(y)).toFixed(3);
            if(count(v=>v.knee)<3||count(v=>v.waist[5])<3)throw Error(id+' 下身没有独立承力');
            if(count(v=>diff(v.chest,v.waist))<3)throw Error(id+' 胸背与髋部一起僵转');
            if(count(v=>diff(v.head,v.chest))<3)throw Error(id+' 头颈没有独立转动');
            if(count(v=>diff(v.sleeve,v.chest))<3)throw Error(id+' 袖口没有跟随动作');
          }
        }
        return samples[0];
      }
      function continuous(s){
        // 按录制帧率跨过蓄力、落点、收势和组间停歇，检查相邻帧的腰部位移与胸背转角。
        let before;
        for(let i=0;i<=48*8;i++){
          const people=frame(s,i/48);
          if(before)for(const [id,v] of Object.entries(people)){
            const prev=before[id],a=prev.waist,b=v.waist,c=prev.chest,d=v.chest;
            if(JSON.stringify(prev.foot)!==JSON.stringify(v.foot))throw Error(id+' 动作中鞋底滑动');
            if(Math.hypot(a[4]-b[4],a[5]-b[5])>6||Math.hypot(c[0]-d[0],c[1]-d[1])>.15)
              throw Error(id+' 第 '+i+' 帧重心或转角突变');
          }
          before=people;
        }
      }
      function start(site){
        C.reset();
        const s=F.create('girl','小禾','六一');
        F.travel(s,site,775,650);s.coins=2500;
        for(const id of F.ids)s.bag[id]=100;
        for(const id of Ranch.resources)s.ranch.stock[id]=100;
        s.terrace.stock.lavender=s.terrace.stock.grape=10;
        return s;
      }
      window.workers=motion=>{
        const ok=(value,id)=>{if(!value)throw Error('准备工位失败 '+id)};
        const s=start('works');
        for(const id of A.ids)if(!A.level(s,id))ok(A.build(s,id),id);
        inspect(s,[],false);
        for(const id of A.ids)ok(A.hire(s,id,3),id);
        inspect(s,A.ids,motion);
        if(motion)continuous(s);
        F.advance(s,2160);
        ok(A.ids.every(id=>A.paused(s,id)),'满仓停工');inspect(s,A.ids,false);
        ok(A.collect(s),'领取建材');inspect(s,A.ids,motion);
        const short=start('works');
        ok(A.hire(short,'lumberyard',1),'采木场');inspect(short,['lumberyard'],motion);
        F.advance(short,1440);inspect(short,[],false);

        const q=start('ranch');C.toggle();
        for(const id of W.stations.slice(1))ok(W.build(q,id),id);
        inspect(q,[],false);
        ok(W.start(q,'grain'),'手磨');ok(Ranch.build(q,'windmill',0),'建风车');
        for(const key of ['flour','cheese','cloth','bun','shortcake'])ok(W.start(q,key),key);
        const hand=inspect(q,W.stations,motion);
        if(motion)continuous(q);
        F.advance(q,90);
        ok(W.ready(q,'windmill')===1,'首批做好但尚未领走');
        const wind=inspect(q,W.stations,motion);
        if(hand.windmill.foot[4]===wind.windmill.foot[4])throw Error('手磨批次结束后没有换到风车工位');
        F.advance(q,300);inspect(q,[],false);
        ok(W.take(q,'loom')&&W.take(q,'dairy'),'取出布料与奶酪');
        for(const key of ['sachet','jam','honeycake'])ok(W.start(q,key),key);
        inspect(q,['loom','bakery','patisserie'],motion);
        F.advance(q,300);inspect(q,[],false);
        if(localStorage.getItem(F.key)!==null)throw Error('写入了测试页的玩家存档');
      };
    }""")
    p.wait_for_function("workerReady()")
    for mode in ("no-preference","reduce"):
        p.emulate_media(reduced_motion=mode)
        p.wait_for_function("v=>matchMedia('(prefers-reduced-motion: reduce)').matches===v",arg=mode=="reduce")
        p.evaluate("v=>workers(v)",mode!="reduce")
        print(mode,"工场和工坊开停、雇期、手磨转风车、重心与分段关节、腕掌与握把、脚底与点击对应、绘图不改档通过",flush=True)


if __name__=="__main__":
    with session(sys.argv[1] if len(sys.argv)>1 else "edge",1600,900) as game:
        game.prefix="worker161-"
        play(game)
