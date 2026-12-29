// 每个谷中日换一组鱼市和甜点委托。两种鱼单各有自己的收件人，珍稀鱼只登记观察，不收走鱼。
(() => {
  'use strict';
  const F=window.Farm,W=window.Workshop;
  const regular=['carp','perch','minnow','tench','common','chub','trout','crayfish'];
  const special=['pike','catfish','salmon','eel','sunfish','moonfish','koi','sturgeon'];
  const cakes=['shortcake','honeycake','spicecake','mousse','royalcake'];
  const stories=[
    ['窗前的生日会','今天小女儿七岁。她在窗台边摆了七只小勺，谁来都能分一口。'],
    ['借住一晚的养蜂人','帽檐上跟了一只小蜜蜂。帮我把这块带蜂蜜的蛋糕送到客栈吧。'],
    ['给看守麦仓的人','收麦时那股肉桂香，他隔着田埂也闻得见。给他留块带南瓜的。'],
    ['紫色的野餐布','我们约在葡萄架下，铺一张紫色格子布。你也来吃一块吧。'],
    ['麦穗上的小皇冠','记得第一年那张歪歪扭扭的小桌子吗？今晚想把最漂亮的蛋糕摆在上面。']
  ];
  const frost=['桥下的小摊','晚归的船员','湖边的画师','老乔的鱼讯'];
  const create=()=>({last:[0,0,0,0],counts:[0,0,0,0]});
  function validate(raw,s){
    const a=create();
    if(!raw||!Array.isArray(raw.counts)||raw.counts.length!==4||!Array.isArray(raw.last)||raw.last.length!==4)
      throw Error('今日委托的回执不完整。');
    for(let i=0;i<4;i++){
      const n=raw.counts[i],d=raw.last[i];
      if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||n<0||n>d||d>s.day||!!n!==!!d)throw Error('委托日期有误。');
      a.last[i]=d;a.counts[i]=n;
    }
    return a;
  }
  const total=s=>s.requests.counts.reduce((a,b)=>a+b,0);
  const cakeReward=[{wood:6,brick:3},{stone:5,wood:4},{brick:8,flour:3},{beam:6,wool:3},{beam:10,stone:16,brick:14}];
  function order(s,i){
    if(!Number.isInteger(i)||i<0||i>3)return;
    const d=s.day-1;
    if(i>=2){
      const j=i===2?d%2:2+d%3;
      return {i,id:cakes[j],who:'vera',title:stories[j][0],note:stories[j][1],gift:cakeReward[j]};
    }
    const id=i?special[d%8]:regular[d%8],watch=id==='koi'||id==='sturgeon'||id==='moonfish';
    const title=watch?'老乔的观察簿':frost[d%frost.length];
    return {i,id,watch,title,who:i?'angler':'neighbor',
      note:(watch?'今天亲眼见过就行，放流也算。':'收一尾'+W.labels[id]+'。')+Angling.species[id][6],
      gift:i?watch?{beam:5,wool:3}:{stone:4,brick:3}:{wood:2,flour:1}};
  }
  const available=(s,q)=>q.watch?s.fishingBook.some(f=>f.id===q.id&&f.day===s.day):W.amount(s,q.id)>0;
  function deliver(s,i,id,date){
    const q=order(s,i);
    if(!q||q.id!==id||s.day!==date||s.requests.last[i]===s.day||!available(s,q))return false;
    const target=k=>Ranch.resources.includes(k)?s.ranch.stock:s.bag;
    for(const [k,n] of Object.entries(q.gift))if(target(k)[k]+n>100000000)return false;
    if(!q.watch&&!W.spend(s,{[q.id]:1}))return false;
    s.requests.last[i]=s.day;s.requests.counts[i]++;
    for(const [k,n] of Object.entries(q.gift))target(k)[k]+=n;
    s.bonds[q.who]=Math.min(100000000,s.bonds[q.who]+1);
    F.note(s,q.title+' · '+(q.watch?'把'+W.labels[id]+'的样子画给老乔看。':'把'+W.labels[id]+'送到了。'));
    if(i>=2)F.addOnce(s.album,'cake-'+q.id);
    return q;
  }
  function book(ui,state){
    const {show,btn,controls,item,flash,sync,html}=ui;
    const fmt=pack=>Object.entries(pack).map(([k,n])=>W.labels[k]+' × '+n).join('、');
    function daily(){
      const s=state();
      const ticket=i=>{
        const q=order(s,i),ok=available(s,q),done=s.requests.last[i]===s.day;
        const body='<div class="shop-line">'+item(q.id)+'<span><b>'+q.title+'</b><small>'+html(F.friend(s,q.who))+' · '+W.labels[q.id]+'</small></span>'+
          btn('orderPreview',done?'已送达':q.watch?'看鱼讯':'看委托',ok?'primary':'soft',i,done)+'</div>';
        return '<div class="shop-request'+(done?' sent':'')+'">'+body+'<small>'+q.note+'</small><small>回礼　'+fmt(q.gift)+'</small></div>';
      };
      show('daily','第 '+s.day+' 天 · 今日委托','<p>已送达 '+total(s)+' 单。午夜换一组，喜欢哪一张就做哪一张。回礼是物品，不占卖货次数。</p>'+
        '<h3>水边的捎话</h3>'+ticket(0)+ticket(1)+'<h3>蛋糕坊的预订</h3>'+ticket(2)+ticket(3)+
        '<h3>薇拉的青壳蛋篮</h3><div class="strip">'+item('eggTray')+'<div>鸭蛋 '+F.available(s,'duckEgg')+' / 3 枚<small>送三枚鸭蛋，换两份面粉和两瓶鲜奶，每天一次。</small></div></div>'+
        controls(btn('pen','去鸭舍','soft','duck'),btn('duckOrder',s.ledger.pages[0].duckOrder?'今天已送':'送出三枚','primary','',s.ledger.pages[0].duckOrder||F.available(s,'duckEgg')<3))+
        controls(btn('spots','去钓鱼'),btn('shopfront','去蛋糕坊','primary','patisserie'),btn('orderBoard','常年订单','sub')),'wide-page workshop-page');
    }
    function orderPreview(num){
      const s=state(),q=order(s,+num);
      if(!q||s.requests.last[q.i]===s.day)return daily();
      const have=available(s,q),name=W.labels[q.id];
      const need=q.watch?(have?'今天的鱼册里已经画下了它。':'还没在今天的鱼册里见到它。'):'需要 '+name+' × 1，手上有 '+W.amount(s,q.id)+' 份。';
      show('orderPreview',q.title,'<div class="strip">'+item(q.id)+'<div><b>'+name+'</b><small>'+q.note+'</small></div></div>'+
        '<p>'+need+'<br>收下 '+fmt(q.gift)+'。不会动仓库或预留的食材。</p>'+
        controls(btn('daily','回去看看'),q.i<2?btn('spots','去水边'):btn('shopfront','去做蛋糕','soft','patisserie'),
          btn('deliverDaily',q.watch?'分享观察':'送一份','primary',[s.day,q.i,q.id].join('-'),!have)));
    }
    return {daily,orderPreview,duckOrder(){if(Ledger.order(state())){sync();daily();flash('收到了两份面粉和两瓶鲜奶。')}},deliverDaily(code){
      const [day,i,id]=code.split('-'),q=deliver(state(),+i,id,+day);
      if(q){sync();Nature.play('harvest')}
      daily();flash(q?'回礼收好了，'+fmt(q.gift)+'。':'委托或库存变了，东西还在。',2900);
    }};
  }
  window.Requests={cakes,create,validate,total,order,available,deliver,book};
})();
