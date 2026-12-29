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
    return {pack,today,tomorrow,waiting,reserved,qty:H.capacity(s)-left};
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
    const picked=s.plots.filter(F.ripe).length,bonus=Number(s.full>0);
    const candidates=F.crops.map(k=>{
      const minutes=F.data[k].time/(wet||s.weather==='rain'?2.2:1),seed=F.priceIn(s,k);
      const day=s.day+Math.floor((s.minute+minutes)/1440),hour=F.hour(s.minute+minutes);
      const at=F.quote(day,k),value=F.quote(s.day+1,k)*2-seed;
      return {k,minutes,day,hour,seed,at,net:at*2-seed,value,owned:s.seeds[k]};
    });
    return {free,picked,bonus,candidates};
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
      const tip=next?'升到'+next.name+'能装 '+next.size+' 份。'+(need?'还差 '+need+' 金币。':'金币已够。')+
        (left&&need?'这车卖完'+(need<=q.today?'就够了。':'还差 '+(need-q.today)+' 金币。'):'')+'木料等条件看运具图纸。':'运具已满级。';
      const rows=Object.entries(q.pack).map(([id,n])=>{
        const a=F.price(s,id),b=F.quote(s.day+1,id);
        return '<div class="ledger-row">'+item(id)+'<b>'+label(id)+' × '+n+'</b><span>'+a*n+' → '+b*n+'</span><b>'+word((b-a)*n)+'</b></div>';
      }).join('');
      show('outlook','明日打算',
        '<div class="strip">'+item(H.icon(s))+'<div><b>'+H.title(s)+' · '+H.capacity(s)+' 份</b><small>今天还能卖 '+left+' 笔 · 明天'+(F.isFair({day:s.day+1})?'赶大集':'是平常集市')+'</small></div></div>'+
        controls(...Object.entries(names).map(([key,text])=>btn('outlook',text,chosen===key?'primary':'soft',key)))+
        '<p>'+(chosen==='cash'?'按今天单价从高到低装。会用到原本打算给计划留的货。':'先给计划留好材料，扣除仓库里已经备好的数量。')+
        (chosen==='wait'?'明天涨价的 '+q.waiting+' 份先不装。':'')+'厨房留菜和仓库里的东西都不动。</p>'+
        (list(q.reserved)?'<p>给计划留出 '+list(q.reserved)+'。</p>':'')+
        '<h3>试装 '+q.qty+' 份 · 今天 '+q.today+' 金币</h3>'+
        (rows?'<p>同一车明天卖 '+q.tomorrow+' 金币，差 '+word(q.tomorrow-q.today)+' 金币。</p>'+rows:'<p>暂时没有适合装车的货。可以先收菜，或换一种装法。</p>')+
        controls(inTown?btn('haulReturn','回家再装货'):btn('packLook',!left?'明天再来':'按这张货单装','primary',chosen,!left||!q.qty),btn('haul','自己挑货'))+
        '<p>'+tip+'</p>'+controls(btn('tomorrowField','田地怎么排','primary'),btn('haulGear','升级运具'),btn('hopes','看计划'),btn('ledger','查账','sub'))+
        '<small>只算现货和当前这辆车。试算不改货单，到镇上后货物按出发时锁定。</small>','wide-page');
    }
    function packLook(mode){
      const s=state(),q=load(s,mode);if(!q?.qty)return;
      show('packLook','要换成这张货单吗？','<p>'+list(q.pack)+'</p><p>这会替换原货单。以后按这张单子装车，不够的位置会空着。随时可以再改为自动。</p>'+
        controls(back(),btn('setLook','确定换单','primary',mode)));
    }
    function setLook(mode){
      if(!apply(state(),mode)){outlook();flash('库存或可卖次数有变化，先看看新货单吧。');return}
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
      show('tomorrowField','给明天留几畦', '<p>小院和草甸共 '+(s.yardPlots+s.cleared)+' 畦，空着 '+f.free+' 畦，已熟 '+f.picked+' 畦。</p>'+
        (s.weather==='rain'?'<p>今天的雨雪会替你浇水。</p>':controls(btn('tomorrowField','浇好水',watered?'primary':'soft','wet'),btn('tomorrowField','不浇水',watered?'soft':'primary','dry')))+
        rows+'<p>从现在播种算，每畦按 2 份收成，扣今天买一包种子的费用。明天一栏按明日出售计算。没计入饱腹多收、跨日降雨和其他用途。手里已有的种子不用再花钱。</p>'+
        controls(btn('travel','去小院','primary','yard'),btn('travel','去草甸','soft','meadow'),btn('gear','用工具'),back()),'wide-page');
    }
    return {outlook,packLook,setLook,tomorrowField};
  }
  window.Outlook={load,apply,fields,book};
})();
