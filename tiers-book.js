// 看一眼这栋房子现在的样子，也能提前翻到下两页，看看将来需要些什么。
(() => {
  'use strict';
  const T=window.Tiers,M=window.Workshop;
  const small=text=>'<small>'+text+'</small>';
  const p=text=>'<p>'+text+'</p>';
  const icons={coins:'coin',grain:'grain'};
  const mark=n=>T.numeral[n]+(n?' 级':'');
  const costs=pack=>Object.entries(pack).map(([k,n])=>M.labels[k]+' × '+n).join('、');
  function create(ui,state){
    const {btn,item,show,controls,sync,flash}=ui;
    const page=(id,title,body)=>show(id,title,body,'wide-page tiers-page');
    const top=(pic,title,text)=>'<div class="tier-banner">'+item(pic)+'<div><b>'+title+'</b>'+small(text)+'</div></div>';
    const meter=n=>'<span class="tier-meter">'+[1,2,3,4].map(k=>'<i class="'+(k<=n?'full':'')+'"></i>').join('')+'</span>';
    const back=id=>btn('tiers','回修缮册','sub',T.plans[id]?.group||'');
    const link=(pair,label,cls='soft')=>btn(pair[0],label,cls,pair[1]||'');
    const pile=pack=>'<div class="tier-pile">'+Object.entries(pack).map(([k,n])=>'<span>'+item(icons[k]||k)+M.labels[k]+' × '+n+'</span>').join('')+'</div>';
    function tiers(group){
      const s=state(),groups=Object.keys(T.groups);
      if(!groups.includes(group))group='home';
      const n=T.ready(s),owned=T.ids.filter(k=>T.owned(s,k)).length,done=T.ids.filter(k=>T.level(s,k)===4).length;
      const tabs=controls(...groups.map(k=>btn('tiers',T.groups[k],group===k?'primary':'soft',k)));
      const cards=T.ids.filter(k=>T.plans[k].group===group).map(k=>{
        const q=T.plans[k],level=T.level(s,k),due=T.due(s,k),upgrade=T.canImprove(s,k);
        const tag=due?'有礼物':!level?'看去处':level===4?'已到顶':upgrade?'可修缮':'看用料';
        return btn('improve',item(q.icon)+'<span><b>'+q.name+'</b>'+meter(level)+small(mark(level)+' · '+tag)+'</span>',
          'tier-card'+(due?' fresh':upgrade?' ready':!level?' empty':''),k);
      }).join('');
      const hero=top('house','已有 '+owned+' / '+T.ids.length+' · 满级 '+done,
        n?'有 '+n+' 处留了礼物，打开看看。':'从Ⅱ级起，每个谷中日都能多收一份礼物。');
      const bonus=n?controls(btn('tierGift','一起领 · '+n+' 处','primary'),btn('tierPreview','先看看')):'';
      page('tiers','建筑修缮册',hero+bonus+'<div class="tier-tabs">'+tabs+'</div>'+
        '<div class="tier-grid">'+cards+'</div>'+p('用料随等级增加。原来能收的东西照常收，额外礼物在这里领。错过几天也不影响等级。')+
        '<div class="tier-sub">另外几处也能扩建</div>'+controls(btn('ranch','动物圈舍'),btn('warehousePlan','仓库'),btn('haulGear','赶集运具'))+
        controls(btn('journal','回手记','sub'),btn('close','继续散步','sub')));
    }
    function use(s,cost){
      return '<div class="tier-cost">'+Object.entries(cost).map(([k,n])=>{
        const have=T.amount(s,k),stored=(s.warehouse?.stock?.[k]||0)+(k==='wool'?s.warehouse?.stock?.fleece||0:0);
        return '<span class="'+(n<=have?'ok':'')+'">'+item(icons[k]||k)+'<div>'+M.labels[k]+
          small(have+' / '+n+(stored?' · 另存 '+stored:''))+'</div></span>';
      }).join('')+'</div>';
    }
    function description(id,n){
      const goods=n>1?'每天另有'+costs(T.bonus(id,n))+'。':'保留原有用途。';
      const shop=M.stations.includes(id)&&n>1?'多排 '+(n-1)+' 批，工时缩短 '+(n-1)*10+'%。':'';
      return '<div class="tier-effect"><b>'+mark(n)+'</b>'+small(goods)+small(shop)+'</div>';
    }
    function improve(id){
      if(!T.ids.includes(id))return;
      const s=state(),q=T.plans[id],n=T.level(s,id);
      const hero=top(q.icon,n?q.name+' · '+mark(n):'还没有'+q.name,q.text);
      if(!n){
        const reason=id==='boathouse'?'先去星镜湖把老船屋的门打开。':id==='garden'?'先在山坡花园种下第一棵苹果树。':
          q.group==='yard'?'可以在钟楼小镇的木匠铺添置。':'还在图纸上，建好就能修缮。';
        page('improve',q.name,hero+p(reason)+controls(back(id),link(q.go,'去看看','primary')));return;
      }
      const effects='<div class="tier-effects">'+description(id,n)+(n<4?'<i>›</i>'+description(id,n+1):'')+'</div>';
      const daily=T.due(s,id)?controls(btn('tierGift','领今天的礼物','soft',id)):'';
      const ready=T.canImprove(s,id);
      const more=n<4?'<div class="tier-sub">升到'+mark(n+1)+' · 可用 / 所需</div>'+use(s,T.cost(s,id))+
        p('可用量已含周转区的材料。确认后才扣，保管区和晚饭留菜都不动。')+
        controls(btn('tierBuild','修到'+mark(n+1),'primary',id,!ready),btn('warehouse','去仓库'),btn('shopSources','找材料','sub'))+
        (n<3?controls(btn('tierLater','看看更高等级','sub',id)):''):p('这座建筑已经修到最高等级。');
      const lead=M.stations.includes(id)?p('修好后，新排的批次会更快。已开工和排队中的批次仍按原来的时刻交货。'):'';
      page('improve',q.name,hero+effects+daily+lead+more+controls(back(id),link(q.go,'去看看','sub')));
    }
    function tierLater(id){
      if(!T.ids.includes(id))return;
      const s=state(),q=T.plans[id];
      const steps=[2,3,4].filter(n=>n>T.level(s,id)).map(n=>description(id,n)+use(s,T.price(id,n))).join('');
      page('tierLater',q.name+'的图纸',p('每一档单独列出用料。先修好上一档，才能动工。')+steps+
        controls(btn('improve','回到当前等级','primary',id),back(id)));
    }
    function tierBuild(id){
      if(!T.improve(state(),id)){flash('先核对一下用料和当前等级。');return}
      sync();Nature.play('chop');improve(id);
      flash(T.plans[id].name+'修好了，到了'+mark(T.level(state(),id))+'。');
    }
    function tierPreview(){
      const s=state(),n=T.ready(s);
      page('tierPreview','今天的礼物',top('hamper',n+' 处建筑的心意','每处一天一份，搬动或再修缮都不会多领。')+pile(T.basket(s))+
        controls(back(),btn('tierGift','一起收下','primary','',!n)));
    }
    function tierGift(id){
      const pack=T.collect(state(),id||undefined);
      if(!pack){flash('今天已经领过，或东西暂时放不下。');return}
      sync();Nature.play('harvest');
      page('tierGift','收下了',pile(pack)+p('礼物已经放好。新的一天还有新的一份。')+
        controls(back(id),id?btn('improve','再看看'+T.plans[id].name,'soft',id):btn('warehouse','去仓库')));
    }
    return {tiers,improve,tierBuild,tierLater,tierGift,tierPreview};
  }
  window.TiersBook={create};
})();
