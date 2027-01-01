// 屋后的奶牛和绵羊，窗边小屋的橘猫。用山谷的日期记住上一次挤奶、剪毛和加餐。
(() => {
  'use strict';
  const F=window.Farm,H=window.Hearth;
  const animals={
    cow:{name:'奶牛',price:52,place:'meadow',x:1120,y:756,w:202,food:'maize',
      about:'每天能挤两瓶鲜奶。给它留一穗甜玉米，还能多挤一瓶。'},
    sheep:{name:'绵羊',price:36,place:'meadow',x:1330,y:727,w:137,food:'carrot',
      about:'过三个清晨就能剪一捆羊毛。喂一根胡萝卜，这茬能多剪一捆。'},
    cat:{name:'橘猫',price:0,place:'cottage',x:1187,y:418,w:106,
      about:'常在面包摊旁蜷成一团。家里有一块晒得到太阳的地方就好。'}
  };
  const ids=Object.keys(animals),limit=100000000;
  function create(){
    return {cow:0,sheep:0,cat:0,milked:0,sheared:0,cowTreat:0,sheepTreat:0,wool:0};
  }
  function validate(raw,day){
    const p=create(),check=v=>{if(!v)throw Error('这份存档里的小动物记录不完整。')};
    check(raw&&typeof raw==='object'&&!Array.isArray(raw)&&Number.isSafeInteger(day)&&day>0&&day<=limit);
    for(const k of Object.keys(p)){
      const n=raw[k];
      check(Number.isSafeInteger(n)&&n>=0&&n<=(k==='wool'?limit:day));
      p[k]=n;
    }
    for(const day of [p.milked,p.cowTreat])check(!day||p.cow&&day>=p.cow);
    check(!p.sheepTreat||p.sheep&&p.sheepTreat>=p.sheep);
    check(!p.sheared||p.sheep&&p.sheared>=p.sheep+3);
    check(!p.wool||p.sheared&&p.wool<=2*Math.floor((p.sheared-p.sheep)/3));
    return p;
  }
  const quote=s=>6+Math.floor(F.chance(s.day,157)*6)+(F.isFair(s)?2:0);
  const present=(s,id)=>ids.includes(id)&&s.pasture[id]>0&&s.place===animals[id].place;
  const untilShearing=s=>Math.max(0,(s.pasture.sheared||s.pasture.sheep)+3-s.day);
  const extraWool=p=>p.sheepTreat>p.sheared;
  function buy(s,id){
    if(s.place!=='village'||!ids.includes(id)||s.pasture[id]||s.coins<animals[id].price)return false;
    s.coins-=animals[id].price;
    s.pasture[id]=s.day;
    F.record(s,'pasture-'+id,({
      cow:'草甸上传来了牛铃声。奶牛埋头吃草，我站着听了很久。',
      sheep:'解开篱笆门，绵羊一头扎进了又软又深的草里。',
      cat:'从镇上领回一只橘猫。它跟着'+s.dog+'进了屋，径直跳上了床。'
    })[id]);
    return true;
  }
  // 鲜奶这一天先挤或先喂都一样。羊毛长好会一直等着，离开山谷不会丢掉加餐。
  function canTreat(s,id){
    const p=s.pasture;
    return present(s,id)&&(id==='cow'?p.cowTreat!==s.day:
      id==='sheep'&&!extraWool(p)&&p.sheared!==s.day);
  }
  function treat(s,id){
    if(!canTreat(s,id))return false;
    const food=animals[id].food,extra=id==='cow'&&s.pasture.milked===s.day;
    const pack={milk:1};
    // 加餐用掉周转区的一穗玉米，正好给这瓶鲜奶腾出一格。
    if(extra&&(s.bag.milk>=limit||window.Warehouse&&!Warehouse.fresh(s,food)&&!Warehouse.room(s,pack)))return false;
    if(!F.available(s,food)||!F.take(s,food))return false;
    s.pasture[id+'Treat']=s.day;
    if(extra){
      s.bag.milk++;window.Warehouse?.received(s,pack);
      window.Ledger?.harvest(s,pack);
    }
    H.enjoy(s,'pasture-'+id,2);
    return true;
  }
  function collect(s,id){
    if(!present(s,id))return 0;
    const p=s.pasture;
    if(id==='cow'&&p.milked!==s.day){
      const n=2+Number(p.cowTreat===s.day),pack={milk:n};
      if(s.bag.milk+n>limit||window.Warehouse&&!window.Warehouse.room(s,pack))return 0;
      s.bag.milk+=n;p.milked=s.day;window.Warehouse?.received(s,pack);
      window.Ledger?.harvest(s,pack);
      F.record(s,'firstMilk','头一次挤奶。拎回去的时候，瓶子还是暖的。');
      return n;
    }
    if(id==='sheep'&&!untilShearing(s)){
      const n=1+Number(extraWool(p)),pack={fleece:n};
      if(p.wool+n>limit||window.Warehouse&&!window.Warehouse.room(s,pack))return 0;
      p.wool+=n;p.sheared=s.day;window.Warehouse?.received(s,pack);
      window.Ledger?.harvest(s,{wool:n});
      F.record(s,'firstFleece','剪下来的羊毛软绵绵的，里面还夹着两根干草。');
      return n;
    }
    return 0;
  }
  function sell(s){
    if(s.place!=='village'||!s.pasture.wool)return 0;
    const n=s.pasture.wool;
    return F.settleSale(s,n*quote(s),{wool:n},()=>{
      s.pasture.wool=0;window.Warehouse?.consume(s,'fleece',n);
    });
  }
  function pat(s){
    if(!present(s,'cat'))return false;
    F.record(s,'catNap','橘猫抱住我的手指，把下巴搁在了我手心里。');
    H.enjoy(s,'pasture-cat',3);
    return true;
  }

  // 三行依次是奶牛、绵羊、橘猫。每只都有独立的站姿、吃草或洗脸、休息姿势。
  const poses=['cow','cowEat','cowRest','sheep','sheepEat','sheepRest','cat','catWash','catRest'];
  const frames=[
    [31,1,458,338],[536,62,455,276],[1051,46,464,293],
    [61,353,376,320],[564,404,399,265],[1084,393,385,269],
    [55,694,410,310],[609,698,301,305],[1100,775,364,215]
  ];
  function sheet(register){register('pasture',poses,frames)}
  function hit(s,x,y){
    for(const id of ids){
      if(!present(s,id))continue;
      const a=animals[id];
      if(Math.abs(x-a.x)<=a.w*.51&&y<=a.y+8&&y>=Math.max(id==='cat'?0:626,a.y-a.w*.82))return id;
    }
    return '';
  }
  // 只在玩家亲自加餐或摸猫后短暂回应。再次读档不重播。
  let reaction=null;
  function paint(s,list,g,t,shade){
    if(reaction&&(reaction.state!==s||!present(s,reaction.id)))reaction=null;
    for(const [i,id] of ids.entries()){
      if(!present(s,id))continue;
      const {x,y,w,food}=animals[id],cat=id==='cat',dir=id==='cow'?1:-1;
      const active=reaction?.id===id;
      let age=Infinity;
      if(active){
        reaction.at??=t;
        age=t-reaction.at;
        if(age>=3||age<0){reaction=null;age=Infinity}
      }
      const phase=(t+i*5.4+s.day*1.7)%23;
      const frame=age<3?1:F.roosting(s)?2:cat?(phase<3?0:phase<10?1:2):phase<7?0:phase<19?1:2;
      const size=cat&&frame===1?78:w;
      list.push([y,()=>{
        shade(x,y-3,size*.41,cat?5:size*.07);
        g.save();g.translate(x,y);g.scale(dir,1);
        window.Produce.draw(g,poses[i*3+frame],3,0,0,size,size*1.05);
        if(age<3&&food){
          const n=Math.ceil(3-age);
          g.translate(w*.433,-9);g.rotate(.28);
          window.Produce.draw(g,food,3,0,0,16+9*n,14+7*n,true);
        }
        g.restore();
        if(age<3){
          g.save();g.globalAlpha=Math.min(1,(3-age)*2);
          g.fillStyle='#fc8d78';g.strokeStyle='#fff4cb';g.lineWidth=2;
          g.font='bold 27px sans-serif';g.textAlign='center';
          const top=y-(cat?84:w*.67)-age*11;
          g.strokeText('♥',x,top);g.fillText('♥',x,top);g.restore();
        }
      }]);
    }
  }

  function book(ui,getState){
    const {item,row,btn,controls,show,flash,sync,travel}=ui;
    const back=()=>btn('pasture','看看其他伙伴','sub');
    const price=s=>'今天每捆底价 '+quote(s)+' 金币'+(F.isFair(s)?'，已算上赶集日加价。':'。');
    const wool=s=>row(item('sheepRest'),'羊毛 · '+s.pasture.wool+' 捆',price(s),
      btn('pastureMarket',s.place==='village'?'卖羊毛':'去卖羊毛','soft'));
    const summary=(s,id)=>{
      const p=s.pasture;
      if(!p[id])return id==='cat'?'在镇上等人领养。':animals[id].about;
      if(id==='cat')return F.roosting(s)?'在被子上睡得正香。':'在小屋里晒太阳。';
      if(id==='cow')return p.milked===s.day?'今天挤过奶了。':'今天还有鲜奶。';
      const n=untilShearing(s);
      return n?'再过 '+n+' 个清晨能剪毛。':'羊毛长好了。';
    };
    function pasture(id=''){
      const s=getState(),p=s.pasture;
      if(!id){
        const body=ids.map(k=>{
          const a=animals[k],status=p[k]?(k==='cat'?'窗边小屋':'屋后草甸'):a.price?a.price+' 金币':'免费领养';
          return row(item(k),a.name+' · '+status,summary(s,k),btn('pasture','看看'+a.name,p[k]?'primary':'soft',k));
        }).join('');
        show('pasture','草甸与小屋',body+(p.wool?wool(s):'')+
          '<p>牛羊自己吃草。羊毛分开放，整篓卖菜时会给你留下。</p>'+
          controls(btn('toMarket','钟楼集市','soft','livestock'),btn('friends','回到伙伴','sub')),'wide-page');
        return;
      }
      if(!ids.includes(id))return;
      const a=animals[id],place=p[id]?a.place:'village',title='pasture-'+id;
      if(s.place!==place){travel(place,()=>pasture(id));return}
      if(!p[id]){
        const label=id==='cat'?'领养橘猫':'接'+a.name+'回家';
        show(title,'钟楼集市 · '+s.coins+' 金币',
          row(item(id),a.name,a.about,'<b>'+(a.price?a.price+' 金币':'免费')+'</b>')+
          (s.coins<a.price?'<p>还差 '+(a.price-s.coins)+' 金币。可以先去卖些收成。</p>':'')+
          controls(btn('pastureBuy',label,'primary',id,s.coins<a.price),
            s.coins<a.price?btn('toMarket','去卖收成','soft','sell'):'')+controls(back()));
        return;
      }
      window.Scene.lookAt(a.x);
      if(id==='cat'){
        const story=s.dayJoy.includes('pasture-cat')?'它把下巴搭在你手上，轻轻打起了呼噜。':summary(s,id);
        show(title,'拼布被上的橘猫',row(item(F.roosting(s)?'catRest':'catWash'),'一起住了 '+(s.day-p.cat+1)+' 天',story,'')+
          controls(btn('pasturePat','挠挠下巴','primary','cat'),btn('close','陪它坐会儿'))+controls(back()));
        return;
      }
      const cow=id==='cow',ready=cow?p.milked!==s.day:!untilShearing(s);
      const food=a.food,n=F.available(s,food),name=F.data[food].name;
      const next=cow?'挤牛奶':'剪羊毛',done=cow?'明天再挤':'等它长好';
      const snack=cow?'今天喂过甜玉米了。':extraWool(p)?'这茬喂过了，能多剪一捆。':'今天刚剪过毛，明天再喂。';
      const info=cow?(ready?'能挤 '+(2+Number(p.cowTreat===s.day))+' 瓶奶。':summary(s,id)):
        ready?'能剪 '+(1+Number(extraWool(p)))+' 捆羊毛。':summary(s,id);
      show(title,'屋后草甸 · '+a.name,
        row(item(id),info,cow?'鲜奶能煮汤，也能冲蜂蜜牛奶。':'每隔三个清晨剪一次。毛长好了，晚点来也行。',
          btn('pastureCollect',ready?next:done,'primary',id,!ready))+
        (canTreat(s,id)?row(item(food),name+' × '+n,cow?'今天多一瓶奶。':'这茬多一捆羊毛。',
          btn('pastureTreat','喂'+name,'soft',id,!n)):'<p>'+snack+'</p>')+
        (canTreat(s,id)&&!n?controls(s.kept[food]?btn('bag','看看预留的菜'):btn('seeds','去播种')):'')+
        (!cow&&p.wool?wool(s):'')+controls(back(),btn('close','去看看它','soft')));
    }
    function pastureMarket(){
      const s=getState();
      if(!s.pasture.wool)return;
      if(s.place!=='village'){travel('village',pastureMarket);return}
      const n=s.pasture.wool;
      show('pasture-market','钟楼集市 · 羊毛',
        row(item('sheep'),'羊毛 · '+n+' 捆',price(s),'<b>'+Haul.proceeds(s,n*quote(s))+' 金币</b>')+
        saleHint(s)+controls(btn('pasture','先留着'),btn('pastureSell','卖掉这 '+n+' 捆','primary','',!Haul.canSell(s))));
    }
    return {
      pasture,pastureMarket,
      pastureBuy(id){
        if(!buy(getState(),id))return;
        window.Nature.play(id==='cat'?'seed':'coins');
        sync();pasture();flash(animals[id].name+'已经到家啦。');
      },
      pasturePat(id){
        const s=getState();
        if(id!=='cat'||!pat(s))return;
        reaction={state:s,id};sync();pasture(id);
      },
      pastureTreat(id){
        const s=getState();
        if(!treat(s,id)){
          if(id==='cow'&&canTreat(s,id)&&s.pasture.milked===s.day)flash('先给鲜奶腾个空位吧，甜玉米还留着。');
          return;
        }
        reaction={state:s,id};window.Nature.play('seed');
        sync();pasture(id);flash(id==='sheep'?'胡萝卜嚼得咔嚓响。':s.pasture.milked===s.day?'多挤的一瓶鲜奶已经入库了。':'它慢慢嚼起了甜玉米。');
      },
      pastureCollect(id){
        const n=collect(getState(),id);
        if(!n){flash('仓库空位不够，腾出地方再来收吧。');return}
        window.Nature.play('harvest');sync();pasture(id);
        flash((id==='cow'?n+' 瓶鲜奶':n+' 捆羊毛')+'已入库。');
      },
      pastureSell(){
        const n=sell(getState());
        if(!n)return;
        window.Nature.play('coins');sync();pasture();flash('羊毛卖了 '+n+' 枚金币。');
      }
    };
  }
  window.Pasture={create,validate,sheet,paint,hit,book,buy,treat,collect,sell,pat,quote};
})();
