// 工坊街。剩余时间和原料都在下单之前列出来。翻手册时照常开工，下次再来仍能领取。
(() => {
  'use strict';
  const W=window.Workshop,F=window.Farm;
  const p=t=>'<p>'+t+'</p>';
  const small=t=>'<small>'+t+'</small>';
  const when=n=>'现实'+F.realTime(n);
  const label=k=>W.labels[k];
  const icon=k=>({coins:'coin',wool:'sheepRest'})[k]||k;
  const words=pack=>Object.entries(pack).map(([k,n])=>label(k)+' × '+n).join('、');
  const siteName=(s,id)=>id==='windmill'?W.built(s,id)?'风车磨坊':'手摇石磨':W.plans[id].name;
  const sitePic=(s,id)=>id==='windmill'&&!W.built(s,id)?'handmill':id;
  const list=who=>W.orderIds.filter(k=>!who||W.orders[k].who===who);
  const opportunities=(s,who)=>list(who).filter(k=>W.possible(s,k)).length;
  const delivered=(s,who)=>list(who).reduce((n,k)=>n+s.workshop.delivered[k],0);
  const description={vera:'面包铺的预订',otto:'木匠的清单',neighbor:'隔壁的新点子',angler:'船上的补给'};
  function create(ui,state){
    const {btn,item,controls,show,flash,sync,travel}=ui;
    const page=(id,title,body)=>show(id,title,body,'wide-page workshop-page');
    const here=act=>state().place==='ranch'?act():travel('ranch',act);
    const back=()=>btn('workshop','回工坊街','sub');
    const board=()=>btn('orderBoard',item('mail')+'邻里的订单');
    const store=()=>btn('shopStore',item('hamper')+'成品柜');
    const sources=()=>btn('shopSources','材料去哪儿找','sub');
    const street=()=>btn('street',window.Countryside?.street?'回到牧场':'看看街景');
    const grid=(t,cls='')=>'<div class="shop-grid '+cls+'">'+t+'</div>';
    const banner=(pic,title,caption)=>'<div class="shop-banner">'+item(pic)+'<div><b>'+title+'</b>'+small(caption)+'</div></div>';
    const card=(id,k,pic,title,detail,cls='')=>btn(id,pic+'<span><b>'+title+'</b>'+small(detail)+'</span>','shop-card '+cls,k);
    const tag=(text,cls='')=>'<i class="shop-tag '+cls+'">'+text+'</i>';
    const flow=(sound,act,note)=>{
      window.Scene?.stop();sync();Nature.play(sound);act();if(note)flash(note,2400);
    };
    const need=(s,cost)=>'<div class="shop-pile">'+Object.entries(cost).map(([k,n])=>{
      const number=W.amount(s,k),enough=number>=n;
      return '<span class="'+(enough?'':'short')+'">'+item(icon(k))+label(k)+' <b>'+number+' / '+n+'</b></span>';
    }).join('')+'</div>';
    const pack=(t,things)=>'<div class="shop-pile">'+t+Object.entries(things).map(([k,n])=>
      '<span>'+item(icon(k))+label(k)+' × '+n+'</span>').join('')+'</div>';
    const hint=()=>'<div class="shop-hint">可用 / 所需。周转区的材料可以直接用。保管区、食槽和晚饭留菜都不动。</div>';
    function workshop(){
      const s=state();
      if(s.place!=='ranch')return here(workshop);
      const ready=W.ready(s),pending=W.pending(s)-ready,open=opportunities(s);
      const prompt=ready?ready+' 批等你来收':pending?pending+' 批正在做':'手磨随时能用';
      const cards=W.stations.map(id=>{
        const n=W.ready(s,id),k=W.pending(s,id);
        const detail=n?'领 '+n+' 批成品':k?'还有 '+when(s.workshop.jobs[id][0].end-W.stamp(s)):
          id==='windmill'?'饲料、面粉':W.built(s,id)?({dairy:'奶酪',loom:'花呢布、香囊',bakery:'面包、果酱',patisserie:'五种庆祝蛋糕'})[id]:'看看图纸';
        return card('shopfront',id,item(sitePic(s,id)),siteName(s,id),detail,n?'ripe':'');
      }).join('');
      const views=W.buildings.filter(k=>W.plans[k].rest).map(k=>{
        const built=W.built(s,k);
        return card('shopfront',k,item(k),W.plans[k].name,built?'去歇一歇':'建造图纸',built?'ripe':'');
      }).join('');
      page('workshop','工坊街',banner('windmill',prompt,'有 '+open+' 张订单能交货 · 已送 '+W.total(s)+' 单')+
        controls(board(),store(),btn('daily','今日委托'))+grid(cards)+
        '<div class="shop-title">沿街走走</div>'+grid(views,'shop-walk')+controls(street(),btn('wheat',item('wheat')+'金穗麦坡'),btn('ranch','牧场手册','sub'),sources()));
    }
    function blueprint(s,id){
      const q=W.plans[id],ok=W.afford(s,q.cost);
      page('shopfront',q.name,banner(id,'图纸上的'+q.name,q.text)+need(s,q.cost)+hint()+
        controls(btn('shopBuild','用这些材料建造','primary',id,!ok),sources())+controls(back(),btn('terrace','云上梯田','sub')));
    }
    function garden(s,id){
      const q=W.plans[id],sat=s.workshop.rest[id]===s.day;
      page('shopfront',q.name,banner(id,'午后散步',q.text)+
        (sat?'<div class="shop-story">'+q.rest+'</div>':p('想在这儿歇一会儿吗？'))+
        controls(!sat?btn('shopSit','坐一会儿','primary',id):'',btn('improve','修缮 · '+Tiers.numeral[Tiers.level(s,id)],'soft',id),street(),back()));
    }
    function shopBuild(id){
      if(W.build(state(),id))flow('chop',()=>shopfront(id),W.plans[id].name+'落成了。');
    }
    function shopSit(id){
      if(W.rest(state(),id))flow('seed',()=>shopfront(id));
    }
    function shopfront(id){
      if(!W.buildings.includes(id)&&id!=='windmill')return;
      const s=state();
      if(s.place!=='ranch')return here(()=>shopfront(id));
      if(id!=='windmill'&&!W.built(s,id))return blueprint(s,id);
      if(W.plans[id]?.rest)return garden(s,id);
      const free=W.capacity(s,id)-W.pending(s,id),ready=W.ready(s,id),hand=!W.built(s,id);
      const list=s.workshop.jobs[id].map(job=>{
        const end=job.end-W.stamp(s);
        return '<div class="shop-ticket">'+item(icon(Object.keys(W.recipes[job.key].out)[0]))+
          '<span>'+words(W.recipes[job.key].out)+'</span>'+tag(end<=0?'已做好':(job.start>W.stamp(s)?'排队 · ':'还需 ')+when(end),end<=0?'ready':'')+'</div>';
      }).join('');
      const recipes=Object.entries(W.recipes).filter(([,q])=>q.site===id).map(([key,q])=>{
        const ok=W.afford(s,q.cost),pic=Object.keys(q.out)[0];
        return '<div class="shop-recipe"><div class="shop-line">'+item(icon(pic))+
          '<span><b>'+words(q.out)+'</b>'+small(when(W.minutes(s,key)))+'</span>'+
          btn('makeBatch',!free?'已排满':ok?'做一批':'缺原料','primary',key,!ok||!free)+'</div>'+need(s,q.cost)+'</div>';
      }).join('');
      const lead=hand?'手磨慢些，建好风车后，新一批只花三分之一的时间。':
        id==='windmill'?'领到的面粉和饲料直接入库。厨房能用面粉，给动物加餐时能用饲料。':'领到的成品直接入库，可以交订单，也能在成品柜里卖。';
      page('shopfront',siteName(s,id),banner(sitePic(s,id),'还能排 '+free+' 批',lead)+
        (!hand?controls(btn('improve','修缮 · '+Tiers.numeral[Tiers.level(s,id)]+' 级','soft',id),btn('tiers','建筑修缮册','sub','street')):'')+
        (id==='windmill'?controls(btn('wheat',item('wheat')+'去种麦子','soft'),btn('bag','看看粮袋','sub')):'')+
        list+(ready?controls(btn('takeBatch','按批入库 · '+ready+' 批待领','primary',id),btn('warehouse','仓库')):'')+
        '<div class="shop-recipes">'+recipes+'</div>'+hint()+
        (id==='windmill'?p('混合饲料能喂家里的鸡和猪，也能给牧场里的小鸡、小猪仔和小鸭加餐。'):'')+
        p('翻手册、出门或者关掉游戏，工坊都会照常开工。')+
        controls(back(),hand?btn('castlePlan','去建风车','soft','windmill'):store(),sources()));
    }
    const mill=()=>shopfront('windmill');
    function makeBatch(key){
      if(W.start(state(),key))flow('seed',()=>shopfront(W.recipes[key].site),'材料备齐，已经排上了。');
    }
    function takeBatch(id){
      const s=state(),pack=W.take(s,id);
      if(pack)flow('harvest',()=>shopfront(id),words(pack)+'已入库。'+(W.ready(s,id)?'其余的还在台面上。':''));
      else flash(W.ready(s,id)?'仓库放不下这一批，成品还在台面上。':'还没做好，等会儿再来吧。');
    }
    function shopStore(){
      const s=state(),box=s.workshop.stock;
      const rows=W.products.map(k=>{
        const qty=box[k],price=W.goods[k].sale;
        return '<div class="shop-line">'+item(k)+'<span><b>'+label(k)+' × '+qty+'</b>'+small('每份底价 '+price+' 金币')+'</span>'+
          btn('shopSell','卖 1 份 · '+Haul.proceeds(s,price),'soft',k,!qty||!Haul.canSell(s))+(qty>1?btn('shopSell','卖完 · '+Haul.proceeds(s,qty*price),'soft',k+':all',!Haul.canSell(s)):'')+'</div>';
      }).join('');
      page('shopStore','成品柜',banner('hamper',s.coins+' 金币','周转区的手工成品能在这里直接卖。赶集卖整篓收成也会留下它们。')+
        saleHint(s)+rows+controls(back(),board(),sources()));
    }
    function shopSell(key){
      const [k,all]=key.split(':'),s=state();
      const v=W.sell(s,k,all==='all'?s.workshop.stock[k]:1);
      if(v)flow('coins',shopStore,'收到 '+v+' 金币。');
    }
    function shopSources(){
      const s=state();
      const info=[
        ['travel','yard','maize','小院','收鸡蛋，种甜玉米和胡萝卜。'],
        ['wheat','','wheat','金穗麦坡','亲手开一块麦田。割下的麦子能磨面、配饲料，麦种单独留着。'],
        ['terrace','','lavender','云上梯田','南瓜、薰衣草、葡萄、玫瑰和金莲花。想换建材，找山顶货郎。'],
        ['works','','lumberyard','山麓工场','采木场出木料，采石场出石料，砖窑烧红砖，木工坊做房梁。'],
        ['materialShop','','beam','建材铺','缺一两份又赶时间，可以去镇上高价补货。'],
        ['toMarket','store','milk','镇上杂货摊','补一点鲜奶、面粉和蜂蜜。'],
        ['ranchStock','','sheep','风车牧场','收蛋、挤奶、剪羊毛。草甸和牧场的羊毛都能用。'],
        ['travel','wood','berry','松影林','沿着小路捡黑莓和木料。'],
        ['travel','brook','shell','白桦溪桥','在水边找珍珠贝和雏菊。']
      ];
      page('shopSources','材料去哪儿找',p('给晚餐留的菜在背篓里。粮袋里还有 '+s.granary.stock+' 份饲料。')+
        grid(info.map(([act,arg,id,title,text])=>card(act,arg,item(id),title,text)).join(''))+controls(back(),board(),btn('bag','背篓','sub')));
    }
    function orderBoard(){
      const s=state(),n=W.total(s),rank=W.grade(s),next=W.badges[rank];
      if(s.place!=='ranch')return here(orderBoard);
      const people=F.friends.map(k=>{
        const can=opportunities(s,k);
        const icon='<canvas data-character="'+Friends.kind(s,k)+'"></canvas>';
        const caption=can?'可交 '+can+' 单 · 已送 '+delivered(s,k):description[k];
        return card('orderList',k,icon,F.friend(s,k),caption,can?'ripe':'');
      }).join('');
      const caption=next?'再送 '+(next[0]-n)+' 单，收到「'+next[1]+'」':'五枚印章已经收齐。';
      page('orderBoard','邻里的订单',banner('mail',n?'已送 '+n+' 单 · '+W.badges[rank-1][1]:'谁家需要帮忙？',caption)+
        p('每张单子每天能送一回，没做完的隔天接着做。只在交货时扣材料。')+
        controls(btn('daily','今日鱼单和蛋糕预订','primary'))+grid(people,'shop-people')+controls(btn('shopBadges','印章册 · '+rank+' / 5'),store(),back()));
    }
    function orderList(who){
      if(!F.friends.includes(who))return;
      const s=state(),served=s.workshop.last;
      const tickets=list(who).map(key=>{
        const o=W.orders[key],done=served[key]===s.day,can=W.possible(s,key);
        return '<div class="shop-request'+(done?' sent':'')+'"><div class="shop-line"><b>'+o.title+'</b>'+
          btn('fillOrder',done?'今天已送':can?'按单交货':'还差材料','primary',key,!can)+'</div>'+small(o.text)+
          need(s,o.cost)+pack('回礼',o.reward)+'</div>';
      }).join('');
      page('orderList',F.friend(s,who)+'的订单',hint()+tickets+controls(board(),back(),sources()));
    }
    function fillOrder(key){
      const s=state(),before=W.grade(s);
      if(!W.deliver(s,key))return;
      flow('coins',()=>{
        const o=W.orders[key],rank=W.grade(s),newBadge=before<rank?W.badges[rank-1]:null;
        page('shopReceipt','收到回礼了',banner('mail',o.title,'送给'+F.friend(s,o.who)+' · 第 '+s.day+' 天')+
          pack('收下',o.reward)+(newBadge?'<div class="shop-story">新印章 · '+newBadge[1]+'<br>'+newBadge[2]+'</div>':'')+
          controls(btn('orderList','再看看订单','primary',o.who),board(),back()));
      });
    }
    function shopBadges(){
      const s=state(),total=W.total(s),level=W.grade(s);
      const badges=W.badges.map(([n,title,text],i)=>
        '<div class="shop-stamp'+(i<level?' on':'')+'"><i>'+n+' 单</i><div><b>'+title+'</b>'+small(text)+'</div></div>').join('');
      page('shopBadges','回执上的印章',p('累计送出 '+total+' 单。已经开工的批次保持原来的时间。')+badges+controls(board(),back()));
    }
    return {workshop,shopfront,mill,shopBuild,shopSit,makeBatch,takeBatch,shopStore,shopSell,shopSources,
      orderBoard,orderList,fillOrder,shopBadges};
  }
  window.WorkshopBook={create};
})();
