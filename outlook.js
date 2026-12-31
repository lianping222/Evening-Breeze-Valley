// 明日打算。用手头现货和已知的明日行情试算，不往背篓中虚增预计收成。
(() => {
  'use strict';
  const F=window.Farm,H=window.Haul;
  const sum=list=>list.reduce((n,v)=>n+v,0);
  const validMode=mode=>['cash','plan','wait'].includes(mode);
  const targets=s=>window.Hopes?.total(s).items||[];
  function load(s,mode){
    if(!validMode(mode))return null;
    const guard={},pack={},reserved={};
    if(mode!=='cash')for(const {id,n,stock} of targets(s))guard[id]=Math.max(0,n-stock);
    let left=H.capacity(s),today=0,tomorrow=0,waiting=0;
    const rows=F.ids.map(id=>{
      const qty=F.available(s,id),protect=Math.min(guard[id]||0,qty);
      if(protect)reserved[id]=protect;
      const now=F.price(s,id),next=F.quote(s.day+1,id),free=qty-protect;
      return {id,free,now,next};
    }).filter(q=>q.free>0).sort((a,b)=>b.now-a.now||a.next-b.next);
    for(const {id,free,now,next} of rows){
      if(mode==='wait'&&next>now){waiting+=free;continue}
      const n=Math.min(free,left);if(!n)break;
      pack[id]=n;today+=now*n;tomorrow+=next*n;left-=n;
    }
    const todayBonus=H.bonus(s,today),tomorrowBonus=H.bonus(s,tomorrow,s.day+1);
    return {pack,today:today+todayBonus,tomorrow:tomorrow+tomorrowBonus,todayBonus,tomorrowBonus,waiting,reserved,qty:H.capacity(s)-left};
  }
  function apply(s,mode){
    if(s.place==='village'||!H.canSell(s))return false;
    const q=load(s,mode);if(!q?.qty)return false;
    H.manual(s,true);
    for(const [k,n] of Object.entries(q.pack))H.set(s,k,n);
    return true;
  }
  function fields(s,wet=false){
    const free=s.plots.filter((p,i)=>!p&&(i<s.yardPlots||i>=6&&i<6+s.cleared)).length;
    const picked=s.plots.filter(F.ripe).length,bonus=Number(s.full>0),yieldPerPlot=F.cropYield(s);
    const candidates=F.crops.map(k=>{
      const minutes=F.data[k].time/(wet||s.weather==='rain'?2.2:1),seed=F.priceIn(s,k);
      const day=s.day+Math.floor((s.minute+minutes)/1440),hour=F.hour(s.minute+minutes);
      const at=F.quote(day,k),value=H.proceeds(s,F.quote(s.day+1,k)*yieldPerPlot,s.day+1)-seed;
      return {k,minutes,day,hour,seed,at,net:H.proceeds(s,at*yieldPerPlot,day)-seed,value,owned:s.seeds[k]};
    });
    return {free,picked,bonus,yieldPerPlot,candidates};
  }
  function book(ui,state){
    const {btn,controls,show,sync,flash,item}=ui;
    const names={plan:'先顾计划',cash:'今天多卖',wait:'留涨价货'};
    const word=n=>(n>0?'+':'')+n;
    const label=k=>F.data[k].name;
    const list=box=>Object.entries(box).map(([k,n])=>label(k)+' × '+n).join('、');
    const back=()=>btn('outlook','回到打算','sub');
    let chosen='plan',watered=true;
    function outlook(k){
      if(validMode(k))chosen=k;
      const s=state(),q=load(s,chosen),next=H.next(s),left=H.left(s),inTown=s.place==='village';
      const price=next?.cost.coins,need=price?Math.max(0,price-s.coins):0;
      const progress=H.level(s)===1?H.basket(s):null;
      const tip=next?'换成'+next.name+'能装 '+next.size+' 份。'+(need?'还差 '+need+' 金币。':'金币已够。')+
        (need&&q.qty?'按今天的价格卖完这车，'+(need<=q.today?'金币就够了。':'还差 '+(need-q.today)+' 金币。'):'')+
        (progress?(progress.ready?'收菜或卖货已达标。':progress.text+'，满足一项即可。'):'')+'用料见运具图纸。':'运具已满级。';
      const rows=Object.entries(q.pack).map(([id,n])=>{
        const a=F.price(s,id),b=F.quote(s.day+1,id);
        return '<div class="ledger-row">'+item(id)+'<b>'+label(id)+' × '+n+'</b><span>'+a*n+' → '+b*n+'</span><b>'+word((b-a)*n)+'</b></div>';
      }).join('');
      show('outlook','明日打算',
        '<div class="strip">'+item(H.icon(s))+'<div><b>'+H.title(s)+' · '+H.capacity(s)+' 份</b><small>'+(left?'今天还剩 '+left+' 笔加成':'今天按原价继续卖')+' · 明天'+(F.isFair({day:s.day+1})?'赶大集':'是平常集市')+'</small></div></div>'+
        controls(...Object.entries(names).map(([key,text])=>btn('outlook',text,chosen===key?'primary':'soft',key)))+
        '<p>'+(chosen==='cash'?'按今天单价从高到低装。会用到原本打算给计划留的货。':'先给计划留料，保管区有的不用再留。')+
        (chosen==='wait'?'明天涨价的 '+q.waiting+' 份先不装。':'')+'周转区的货可装车，厨房留菜和保管区的物资不动。</p>'+
        (list(q.reserved)?'<p>给计划留出 '+list(q.reserved)+'。</p>':'')+
        '<h3>试装 '+q.qty+' 份 · 今天 '+q.today+' 金币</h3>'+
        (rows?'<p>同一车明天卖 '+q.tomorrow+' 金币，差 '+word(q.tomorrow-q.today)+' 金币。下方各行按基础价比较。</p>'+rows+
          '<p>总价含整单加成。今天下一笔多得 '+q.todayBonus+' 金币，明天第一笔多得 '+q.tomorrowBonus+' 金币。</p>':'<p>暂时没有适合装车的货。可以先收菜，或换一种装法。</p>')+
        controls(inTown?btn('haulReturn','回家再装货'):btn('packLook','按这张货单装','primary',chosen,!q.qty),btn('haul','自己挑货'))+
        '<p>'+tip+'</p>'+controls(btn('tomorrowField','田地怎么排','primary'),btn('haulGear','升级运具'),btn('hopes','看计划'),btn('ledger','查账','sub'))+
        '<small>只算现货和当前这辆车。试算不改货单，到镇上后货物按出发时锁定。</small>','wide-page');
    }
    function packLook(mode){
      const s=state(),q=load(s,mode);if(!q?.qty)return;
      show('packLook','要换成这张货单吗？','<p>'+list(q.pack)+'</p><p>这会替换原货单。以后按这张单子装车，不够的位置会空着。随时可以再改为自动。</p>'+
        controls(back(),btn('setLook','确定换单','primary',mode)));
    }
    function setLook(mode){
      if(!apply(state(),mode)){outlook();flash('库存有变化，先看看新货单吧。');return}
      sync();ui.close();flash('货单已经换好。可以去镇上了。');
    }
    function tomorrowField(arg){
      const s=state();if(arg)watered=arg==='wet';
      const f=fields(s,watered);
      const rows=f.candidates.sort((a,b)=>b.value-a.value).map(q=>{
        const {k,minutes,day,hour,value,net,seed}=q;
        return '<div class="row">'+item(k)+'<div class="desc">'+label(k)+' · 有 '+q.owned+' 包种子<small>'+
          (day===s.day?'今天':'明天')+' '+hour+' 熟，现实还需'+F.realTime(minutes)+'<br>种子 '+seed+' 金币 · 熟时卖净得 '+net+' 金币</small></div><b>明天 '+word(value)+'</b></div>';
      }).join('');
      show('tomorrowField','给明天留几畦', '<p>小院和草甸共 '+(s.yardPlots+s.cleared)+' 畦，空着 '+f.free+' 畦，已熟 '+f.picked+' 畦。累计收了 '+s.harvests+' 畦，现在每畦通常收 '+f.yieldPerPlot+' 份。</p>'+
        (s.weather==='rain'?'<p>今天的雨雪会替你浇水。</p>':controls(btn('tomorrowField','浇好水',watered?'primary':'soft','wet'),btn('tomorrowField','不浇水',watered?'soft':'primary','dry')))+
        rows+'<p>每畦按现在的产量单独卖一笔，扣掉今天买一包种子的钱。今天按下一笔、明天按第一笔计算加成。熟练后增产、饱腹多收和跨日降雨都没算进去。</p>'+
        '<p>累计收满 12 畦后，每畦能收 10 份。比如种胡萝卜，5 畦 × 3 轮 × 10 份 = 150 份。想晚些再收也行，熟了会等你。</p>'+
        '<details><summary>小储物箱和大背篓怎么装下三轮收成？</summary>'+
        '<p>从空箱开始，每次整篓卖 30 份。第一轮收完卖一篓，箱里还剩 20 份。第二轮先收 4 畦，卖一篓腾出位置，再收最后一畦，卖一篓。第三轮收完正好两篓。</p>'+
        '<p>这样共卖 5 笔。加成用完也能按原价继续卖，想留到明天也行。</p></details>'+
        controls(btn('travel','去小院','primary','yard'),btn('travel','去草甸','soft','meadow'),btn('gear','用工具'),back()),'wide-page');
    }
    return {outlook,packLook,setLook,tomorrowField};
  }
  window.Outlook={load,apply,fields,book};
})();
