// 白帆渡口。旅店的日落是可以回看的景色，农场仍按原来的时钟走。
(() => {
  'use strict';
  const F=window.Farm;
  const create=()=>({stay:0});
  const tools={
    boat:{name:'白帆船',icon:'boat',levels:[2,3,4,5],unit:'趟 / 天',
      costs:[{coins:65,wood:4},{coins:160,wood:8,beam:3},{coins:330,wood:12,beam:6}]},
    net:{name:'撒网',icon:'castNet',levels:[6,10,15,20],unit:'份 / 网',
      costs:[{coins:48,wood:2},{coins:116,wool:2},{coins:235,wool:4,cloth:2}]}
  };
  const trips=s=>tools.boat.levels[s.fleet.boat-1];
  const size=s=>tools.net.levels[s.fleet.net-1];
  const left=s=>Math.max(0,trips(s)-s.fleet.trips);
  function improve(s,id,level){
    if(s.place!=='coast'||!Object.hasOwn(tools,id)||s.fleet[id]!==level)return false;
    const cost=tools[id].costs[level-1];
    if(!cost||!Workshop.spend(s,cost))return false;
    s.fleet[id]++;
    F.note(s,tools[id].name+'升到了 '+s.fleet[id]+' 级。');
    return true;
  }
  // 每段航行至多收一网。未抵达、过午夜、仓满都不改变当天的趟数。
  function land(s,b,day){
    if(s.place!=='coast'||!b?.arrived||!Number.isInteger(b.i)||!Sailing.stops[b.i])return {ok:false,reason:'invalid'};
    if(b.fished)return {ok:false,reason:'used'};
    if(day!==s.day)return {ok:false,reason:'day'};
    if(!left(s))return {ok:false,reason:'limit'};
    const n=size(s),pack={},main=F.seafood[b.i];
    // 礁边鲳鱼、海湾鲜虾、岛边梭子蟹。每一网总量固定，配比随当天的鱼群变化。
    for(let j=0;j<n;j++){
      const id=j<n/2?main:F.seafood[Math.floor(F.chance(s.day,1100+s.fleet.trips*30+j)*F.seafood.length)];
      pack[id]=(pack[id]||0)+1;
    }
    if(!Warehouse.room(s,pack)||Object.entries(pack).some(([id,qty])=>s.bag[id]+qty>100000000))return {ok:false,reason:'full'};
    for(const [id,qty] of Object.entries(pack))s.bag[id]+=qty;
    Warehouse.received(s,pack);
    s.fleet.trips++;b.fished=true;
    window.Ledger?.harvest(s,pack);
    F.record(s,'firstNet','在'+Sailing.stops[b.i].name+'收起第一网海鲜，浪花溅到了船舷上。');
    return {ok:true,n,pack};
  }
  function restore(raw,day){
    if(!Number.isSafeInteger(raw?.stay)||raw.stay<0||raw.stay>day)throw Error('旅店的住客簿不完整。');
    return {stay:raw.stay};
  }
  function stay(s){
    if(s.place!=='coast'||s.coast.stay===s.day)return false;
    if(!s.coast.stay)F.note(s,'和'+s.dog+'在白帆渡口看了一场日落。海风吹进窗来，桌上有热茶和草莓挞。');
    s.coast.stay=s.day;
    window.Hearth?.enjoy(s,'balcony',4);
    return true;
  }
  function actions(ui,state){
    const {btn,show,item,controls,html,travel}=ui;
    const here=fn=>state().place==='coast'?fn():travel('coast',fn);
    const caption=s=>'今天还能捕 '+left(s)+' / '+trips(s)+' 趟 · 一网 '+size(s)+' 份';
    function seaGear(){
      const s=state();
      const rows=Object.entries(tools).map(([id,q])=>{
        const level=s.fleet[id],bill=q.costs[level-1];
        const effect=q.levels[level-1]+(bill?' → '+q.levels[level]:'')+' '+q.unit;
        const cost=bill?Object.entries(bill).map(([k,n])=>{
          const have=Workshop.amount(s,k);
          return '<span class="'+(have<n?'short':'')+'">'+Workshop.labels[k]+' '+have+' / '+n+'</span>';
        }).join(''):'';
        return '<section class="net-card">'+item(q.icon)+'<div><b>'+q.name+' · '+level+' 级</b><strong>'+effect+'</strong></div>'+
          (bill?'<div class="net-cost">'+cost+'</div>'+btn('seaImprove','升到 '+(level+1)+' 级','primary',id+'-'+level,!Workshop.afford(s,bill)):'<b>已满级</b>')+'</section>';
      }).join('');
      const where=F.seafood.map((id,i)=>'<span>'+item(id)+Sailing.stops[i].name+' · '+F.data[id].name+'</span>').join('');
      show('seaGear','船和渔网','<div class="net-count">'+caption(s)+'</div>'+rows+
        '<p>材料按可用 / 所需显示。升级不重置已捕趟数，谷里午夜恢复。</p>'+
        '<div class="net-fish">'+where+'</div>'+
        '<p>每到一站能撒一网。收网成功才算一趟，海鲜自动入库。沿途看风景不限次数。</p>'+
        controls(btn('sailing',Sailing.moored(s)?'回到帆船':'乘船出发','primary'),btn('warehouse','仓库'),btn('coast','回渡口','sub')),'wide-page net-page');
    }
    function seaImprove(key){
      const [id,level]=key.split('-'),s=state();
      if(!improve(s,id,+level)){seaGear();ui.flash('等级或材料变了，请重新确认。');return}
      ui.sync();seaGear();Nature.play('chop');ui.flash(tools[id].name+'已升到 '+s.fleet[id]+' 级。');
    }
    function coast(){
      const s=state(),sea=s.place==='coast';
      const trip=(id,pic,name,line,arg='')=>btn(id,item(pic)+'<span><b>'+name+'</b><small>'+line+'</small></span>','shore-card',arg);
      const lead='<div class="shore-post"><span>白帆渡口</span><small>'+F.clock(s)+'　·　'+F.skyName(s)+'</small></div>';
      show('coast','去看海吧',lead+'<div class="shore-days">'+
        trip('sailing','boat','帆船出海','到站撒网 · '+Sailing.count(s)+' / 3 枚航印')+
        trip('seaGear','castNet','船和渔网',caption(s))+
        trip('tide','shell','礁石赶海','找找水泡和闪光 · '+Tide.count(s)+' / 12')+
        trip('balcony','house','住进海景旅店','和'+html(s.dog)+'在阳台看晚霞')+
        trip('rare','cria','海岸伙伴',Rare.headline(s,'sea'),'sea')+
        trip('toMarket','hamper','去镇上卖货',Haul.left(s)?'还剩 '+Haul.left(s)+' 笔加成':'按正常价卖 · 不限次数','sell')+
        '</div>'+controls(btn('beach','坐下听海'),btn(sea?'close':'travel',sea?'去沙滩散步':'出发去海边','primary','coast'),btn('coastPhoto','寄明信片')),'wide-page shore-page');
    }
    function balcony(){
      const s=state();
      if(stay(s)){Nature.play('door');ui.save()}
      show('balcony','海景旅店 · 窗外的晚霞',
        '<div class="balcony-view"><div class="balcony-sun"></div><span>白帆渡口　·　海景旅店</span>'+
        '<div class="balcony-dusk"><b>给'+html(s.name)+'和'+html(s.dog)+'留的窗边座。</b><small>这片晚霞随时都能看，山谷的时间照常走。</small></div></div>'+
        controls(btn('coast','再逛逛'),btn('close','下楼去沙滩','primary'),btn('travel','回小屋','soft','cottage')),'balcony-page');
    }
    return {coast,seaGear:()=>here(seaGear),seaImprove,coastPhoto:()=>here(ui.photo),balcony:()=>here(balcony),sailing:()=>here(()=>Sailing.open(state(),ui)),
      tide:()=>here(()=>Tide.open(state(),ui)),beach:()=>here(()=>ui.rest('beach')),
      hunting(){
        const enter=()=>Hunting.open(state(),ui);
        if(state().place==='wood')enter();else travel('wood',enter);
      }};
  }
  function surf(s,g,t){
    Air.water(g,s,t,627,339,246,47,38);
    Air.water(g,s,t,1054,290,386,112,101);
    Air.water(g,s,t,809,469,300,38,34);
    // 近岸泡沫沿沙滩的弧线推进再退下去，岸边转弯处一段段错开。
    g.save();g.lineCap='round';
    for(let i=0;i<60;i++){
      const x=673+i*14.8;
      if(x>1132&&x<1319)continue;
      const a=(t*.205+i*.011)%1,w=Math.sin(a*Math.PI);
      const y=506+88*(1-Math.exp((670-x)/355))+10*w-6+3*Math.sin(i*.47+a*3);
      g.strokeStyle='rgba(255,255,243,'+(.61*w*w)+')';
      g.lineWidth=1.5+w*2.4;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+7,y+3*w,x+17,y+1);g.stroke();
    }
    g.restore();
  }
  function lights(s,g,t){
    const n=F.night(s);if(n<.04)return;
    g.save();g.globalCompositeOperation='screen';g.globalAlpha=n;
    for(const [x,y,r] of [[176,358,52],[257,422,120],[458,207,59],[321,262,81],[606,238,36]]){
      Air.glow(g,x,y,r,'#ffb64bba');
    }
    const a=Math.sin(t*.95);
    g.translate(1295,172);g.scale(a,1);
    const beam=g.createLinearGradient(0,0,712,0);
    beam.addColorStop(0,'#ffeca49c');beam.addColorStop(1,'#ffeca400');
    g.fillStyle=beam;g.beginPath();g.moveTo(0,-3);g.lineTo(712,-28);g.lineTo(712,101);g.lineTo(0,2);g.fill();
    g.restore();Air.glow(g,1295,172,34,'rgba(255,232,140,'+n+')');
  }
  function chime(g,t){
    g.save();g.translate(396,254);g.rotate(Math.sin(t*1.83)*.095);
    g.strokeStyle='#754728';g.lineWidth=3;
    g.beginPath();g.moveTo(-28,39);g.lineTo(0,1);g.lineTo(28,39);g.closePath();g.stroke();
    for(let i=-1;i<=1;i++){
      const x=23*i,y=115-Math.abs(i)*25,a=x+Math.sin(t*2.2+i)*5;
      g.beginPath();g.moveTo(x,39);g.lineTo(a,y);g.stroke();
      Air.oval(g,a,y-19,4,5,'#ffbe4b');
      g.save();g.translate(a,y);g.rotate(.15*i);g.lineWidth=1.5;
      g.fillStyle=['#f9b297','#fff7cc','#8bd7d2'][i+1];
      g.beginPath();g.moveTo(0,-10);g.bezierCurveTo(-24,3,-12,16,0,12);g.bezierCurveTo(13,16,24,2,0,-10);g.fill();g.stroke();
      for(const d of [-6,0,6]){g.beginPath();g.moveTo(0,-7);g.lineTo(d,11);g.stroke()}
      g.restore();
    }
    g.restore();
  }
  window.Coast={create,restore,stay,actions,surf,lights,chime,trips,left,size,land,tools,improve};
})();
