// 只在去钟楼集市卖普通收成时计算运力。货单没有第二份库存，卖掉、留菜和入库都以 s.bag 为准。
(() => {
  'use strict';
  const F=window.Farm,limit=5,max=100000000;
  const tiers=[
    {name:'小背篓',icon:'creel',size:12,cost:{}},
    {name:'大背篓',icon:'largeCreel',size:30,cost:{coins:30,wood:3}},
    {name:'手推车',icon:'handcart',size:60,cost:{coins:108,wood:8,brick:6,stone:4}},
    {name:'牛车',icon:'oxcart',size:150,cost:{coins:295,wood:16,beam:8,stone:12,wool:4}},
    {name:'马车',icon:'carriage',size:360,cost:{coins:680,wood:26,brick:28,beam:18,stone:24,wool:10}}
  ];
  const create=()=>({level:1,mode:'auto',plan:{},load:{},trip:0});
  const valid=(n,cap)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const town=s=>s.place==='village';
  const level=s=>s.haul?.level||1;
  const tier=s=>tiers[level(s)-1];
  const capacity=s=>tier(s).size;
  const title=s=>tier(s).name;
  const icon=s=>tier(s).icon;
  const trips=s=>s.haul?.trip||0;
  const left=s=>limit-trips(s);
  const canSell=s=>left(s)>0;
  function sold(s){
    if(!s.haul||!canSell(s))return false;
    s.haul.trip++;return true;
  }
  const sum=pack=>Object.values(pack).reduce((n,v)=>n+v,0);
  const total=s=>sum(s.bag);
  const held=s=>sum(s.kept);
  const sorted=s=>F.ids.filter(k=>F.available(s,k)>0).sort((k,l)=>F.price(s,l)-F.price(s,k));
  const price=(s,pack)=>Object.entries(pack).reduce((n,[k,v])=>n+v*F.price(s,k),0);
  const hasMill=s=>window.Ranch?.castle(s).includes('windmill');
  function unlocked(s,n){
    return n<4||n===4&&hasMill(s)||n===5&&window.Ranch?.complete(s);
  }
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('赶集的货单不完整。')};
    check(raw&&valid(raw.level,tiers.length)&&raw.level>0&&unlocked(s,raw.level));
    check(['auto','manual'].includes(raw.mode)&&valid(raw.trip,limit));
    const h={...create(),level:raw.level,mode:raw.mode,trip:raw.trip};
    for(const field of ['plan','load']){
      const pack=raw[field],size=tiers[h.level-1].size;
      check(pack&&typeof pack==='object'&&!Array.isArray(pack));
      for(const [k,n] of Object.entries(pack)){
        check(F.ids.includes(k)&&valid(n,size)&&n>0);
        if(field==='load')check(town(s)&&n<=F.available(s,k));
        h[field][k]=n;
      }
      check(sum(h[field])<=size);
    }
    check(h.mode==='manual'||!sum(h.plan));
    return h;
  }
  // 预排按今天的行情和库存重算，到了镇上就锁定本趟货物。后来购入和刚出库的都等下一趟。
  function preview(s){
    const a=s.haul||create(),out={};
    let free=capacity(s);
    for(const k of sorted(s)){
      const n=Math.min(free,F.available(s,k),a.mode==='manual'?a.plan[k]||0:free);
      if(n)out[k]=n;
      free-=n;if(!free)break;
    }
    return out;
  }
  function reconcile(s){
    if(!s.haul||!town(s))return;
    const load=s.haul.load;
    for(const k of Object.keys(load)){
      const n=Math.min(F.available(s,k),load[k]);
      if(n>0)load[k]=n;else delete load[k];
    }
  }
  function list(s){
    const pack=town(s)&&s.haul?s.haul.load:preview(s);
    return Object.fromEntries(F.ids.map(k=>[k,Math.min(F.available(s,k),pack[k]||0)]));
  }
  const count=s=>sum(list(s));
  const value=s=>price(s,list(s));
  function depart(s,from,to){
    if(!s.haul||from===to)return;
    s.haul.load=to==='village'?preview(s):{};
  }
  function morning(s){
    if(!s.haul)return;
    s.haul.trip=0;
  }
  function auto(s){
    s.haul.mode='auto';s.haul.plan={};
  }
  function manual(s,empty=false){
    const a=s.haul;
    if(empty)a.plan={};
    else if(a.mode==='auto')a.plan=preview(s);
    a.mode='manual';
  }
  function set(s,k,n){
    const a=s.haul;
    if(!F.ids.includes(k)||a.mode!=='manual'||!valid(n,capacity(s)))return false;
    const old=a.plan[k]||0;
    if(n>old&&n>F.available(s,k)||sum(a.plan)-old+n>capacity(s))return false;
    if(n)a.plan[k]=n;else delete a.plan[k];
    return true;
  }
  function canReturn(s){
    return town(s);
  }
  function sell(s,k='all',n){
    if(!s.haul||!town(s)||!canSell(s))return 0;
    const pack=list(s),all=k==='all';
    if(all?n!==undefined:!F.ids.includes(k)||n!==undefined&&(!valid(n,pack[k])||!n))return 0;
    const out=all?pack:{[k]:n??pack[k]},v=price(s,out);
    if(!v||!valid(s.coins+v,max)||!valid(s.sold+v,max))return 0;
    // 在整笔交易校验完后逐项走原来的卖货逻辑。按卖前装载量扣，避免库存同步时重复扣同一份。
    for(const [id,qty] of Object.entries(out))if(qty){
      F.sell(s,id,qty);
      const left=pack[id]-qty;
      if(left)s.haul.load[id]=left;else delete s.haul.load[id];
    }
    sold(s);return v;
  }
  const next=s=>tiers[level(s)]||null;
  const canUpgrade=s=>!!next(s)&&unlocked(s,level(s)+1)&&window.Ranch.afford(s,next(s).cost);
  function upgrade(s){
    if(!canUpgrade(s))return false;
    const to=next(s);
    for(const [k,n] of Object.entries(to.cost)){
      if(k==='coins')s.coins-=n;
      else if(k==='wood')F.take(s,k,n);
      else{
        const box=s.ranch.stock,part=Math.min(box[k],n);
        box[k]-=part;
        if(k==='wool')s.pasture.wool-=n-part;
      }
    }
    s.haul.level++;reconcile(s);
    F.note(s,'添置了'+to.name+'。下次赶集，一趟能带 '+to.size+' 份收成。');
    return true;
  }

  function book(ui,state,actions){
    const {btn,item,controls,show,sync,flash}=ui;
    const page=(id,name,body)=>show(id,name,body,'wide-page haul-page');
    const note=t=>'<p class="haul-note">'+t+'</p>';
    const back=()=>btn('haul','回货单','sub');
    const market=()=>btn('toMarket',town(state())?'回摊位':'去赶集','primary','sell');
    const guide=s=>note('每天最多成交 '+limit+' 次，今天还剩 '+left(s)+' 次。卖一份、一种或一整车各算一次。买东西不限次数。');
    const group=(pack,f)=>Object.entries(pack).filter(([,n])=>n>0).map(([k,n])=>f(k,n)).join('');
    const chips=pack=>'<div class="haul-chips">'+group(pack,(k,n)=>'<span>'+item(k)+F.data[k].name+' × '+n+'</span>')+'</div>';
    function summary(s,pack,caption){
      const n=sum(pack),size=capacity(s);
      return '<div class="haul-hero">'+item(icon(s))+'<div><b>'+title(s)+' · '+n+' / '+size+' 份</b>'+
        '<small>'+caption+' · '+price(s,pack)+' 金币</small><div class="haul-meter"><i style="width:'+100*n/size+'%"></i></div></div></div>';
    }
    function totalLine(s){
      return '<div class="haul-counts">普通物品 '+total(s)+' 份 · 留在家 '+held(s)+' 份 · 未装 '+(total(s)-held(s)-count(s))+' 份</div>';
    }
    function haul(){
      const s=state(),pack=list(s),n=count(s),plan=preview(s);
      const line=town(s)?'进镇时已装好。编辑货单只影响下一趟。':'出发时按货单装货，超出的留在家里。';
      const mode=s.haul.mode==='auto'?'按单价从高到低装':'按手写货单装';
      page('haul','赶集的货单',summary(s,pack,town(s)?'本趟货值':'预计货值')+totalLine(s)+
        (n?chips(pack):note('还没装上货。可用的东西不够，或这趟已经售完。'))+
        controls(btn('haulEdit',town(s)?'安排下一趟':'自己挑货'),btn('haulGear','升级运具'))+
        note(line+mode+'。'+(town(s)?'下一趟预计 '+sum(plan)+' 份。':''))+guide(s)+
        controls(btn('bag','留菜','sub'),btn('warehouse','仓库','sub'),town(s)?againButton(s):'',market()));
    }
    function haulEdit(){
      const s=state(),a=s.haul,manualMode=a.mode==='manual',pack=preview(s);
      const planned=manualMode?sum(a.plan):sum(pack);
      const rows=F.ids.filter(k=>F.available(s,k)||a.plan[k]).map(k=>{
        const n=manualMode?a.plan[k]||0:pack[k]||0,available=F.available(s,k),free=capacity(s)-planned;
        const status=n>available?' · 缺 '+(n-available)+' 份':'';
        const control=manualMode?'<div class="haul-step">'+
          btn('haulLess','−','soft',k,!n)+'<b>'+n+'</b>'+btn('haulMore','＋','soft',k,free<1||available<=n)+
          btn('haulMax',n>=available||!free&&n?'清零':'装满','soft',k,!free&&!n)+'</div>':
          '<b>装 '+n+' 份</b>';
        return '<div class="haul-line">'+item(k)+'<div><b>'+F.data[k].name+' · '+F.price(s,k)+' 金币</b><small>可用 '+available+' 份'+status+'</small></div>'+control+'</div>';
      }).join('');
      page('haulEdit',town(s)?'下一趟怎么装':'挑选收成',summary(s,pack,'按今日行情')+
        controls(btn('haulMode','按价值自动装',manualMode?'soft':'primary','auto'),
          btn('haulMode','手动挑',manualMode?'primary':'soft','manual'),btn('haulMode','清单重写','sub','clear'))+
        note(manualMode?'货单已占 '+planned+' / '+capacity(s)+' 格。缺货的格子留空，下一趟还按这个数量装。':'先装单价高的。改成手动后，可以自己定数量。')+
        (rows||note('去田里收点菜，也可以从仓库里取出一些。'))+
        '<div class="sticky-foot">'+controls(back(),btn('warehouse','仓库','sub'),town(s)?againButton(s):market())+'</div>');
    }
    function haulMode(mode){
      const s=state();
      if(mode==='auto')auto(s);
      else if(['manual','clear'].includes(mode))manual(s,mode==='clear');
      else return;
      sync();haulEdit();
    }
    function change(k,delta){
      const s=state(),a=s.haul,n=a.plan[k]||0,free=capacity(s)-sum(a.plan);
      const to=delta?n+delta:n>=F.available(s,k)||!free?0:Math.min(n+free,F.available(s,k));
      if(set(s,k,to)){sync();haulEdit()}
    }
    function haulGear(){
      const s=state(),i=level(s),to=next(s),r=window.Ranch;
      const ladder='<div class="haul-road">'+tiers.map((t,j)=>'<span class="'+(j===i-1?'now':j<i?'past':'')+'">'+item(t.icon)+
        '<b>'+t.name+'</b><small>'+t.size+' 份</small></span>').join('')+'</div>';
      let body=note('马车是镇上最大的运具，一趟能带 360 份收成。');
      if(to){
        const requirements=Object.entries(to.cost).map(([k,n])=>{
          const have=r.amount(s,k);
          return '<span class="'+(have>=n?'ok':'')+'">'+item(k==='coins'?'coin':k)+r.labels[k]+' '+have+' / '+n+'</span>';
        }).join('');
        const gate=unlocked(s,i+1)?'':i===3?'城堡里先建好风车磨坊。':'先把城堡的六座建筑都建好。';
        body=note('换成'+to.name+'，一趟多带 '+(to.size-capacity(s))+' 份。'+gate)+
          '<div class="haul-chips">'+requirements+'</div>'+
          note('手头可用 / 所需。留菜和库里的东西不会扣。'+(town(s)?'本趟不补货，下一趟就能用上。':''))+
          controls(btn('haulUpgrade','换成'+to.name,'primary','',!canUpgrade(s)),gate?btn('castle','去城堡'):'');
      }
      page('haulGear','添一件赶集的家当',ladder+body+controls(back(),btn('ranchStock','材料去哪儿找','sub'),btn('warehouse','仓库','sub')));
    }
    function haulUpgrade(){
      const s=state();
      if(!upgrade(s))return;
      sync();Nature.play('chop');haulGear();flash('换上了'+title(s)+'，能装 '+capacity(s)+' 份。');
    }
    function againButton(s){
      return btn('haulReturn','回家装货','soft','',!canReturn(s));
    }
    function haulReturn(){
      const s=state();if(!canReturn(s))return;
      const pack=preview(s);
      page('haulReturn','回小院装下一趟？',summary(s,pack,'按今天估价')+chips(pack)+
        note('没卖完的货一起带回小院。整理好货单，再从家里出发。往返不占成交次数。')+
        controls(back(),btn('haulEdit','改货单','sub'),btn('haulAgain','回到小院','primary')));
    }
    function haulAgain(){
      const s=state();
      if(!canReturn(s))return;
      ui.travel('yard',haul);
    }
    return {haul,haulEdit,haulMode,haulLess:k=>change(k,-1),haulMore:k=>change(k,1),haulMax:k=>change(k,0),
      haulGear,haulUpgrade,haulReturn,haulAgain};
  }
  window.Haul={tiers,limit,create,validate,level,capacity,title,icon,trips,left,canSell,sold,total,held,
    list,count,value,preview,depart,morning,reconcile,auto,manual,set,canReturn,sell,next,canUpgrade,upgrade,book};
})();
