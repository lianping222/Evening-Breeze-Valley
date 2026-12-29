// 金穗麦坡。清过草的地可以慢慢等，留种袋和送去磨坊的麦粒分开算。
(() => {
  'use strict';
  const F=window.Farm,limit=100000000;
  const rows=[
    {name:'晨光垄',hours:0,cuts:0,wood:0,cost:0},
    {name:'燕尾垄',hours:6,cuts:1,wood:1,cost:20},
    {name:'白石垄',hours:12,cuts:2,wood:3,cost:45},
    {name:'风铃垄',hours:18,cuts:4,wood:4,cost:95},
    {name:'斜阳垄',hours:24,cuts:7,wood:6,cost:175},
    {name:'长风垄',hours:36,cuts:11,wood:8,cost:280}
  ];
  const types={
    early:{name:'早熟麦',days:2,yield:5},
    late:{name:'长穗麦',days:5,yield:13}
  };
  const valid=(n,cap=limit)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const here=s=>s.place==='wheat';
  const time=s=>(s.day-1)*1440+s.minute;
  // 分多次推进同一段时间时，浮点尾差不能让成熟时间多跳一分钟。
  const span=(to,from)=>Math.round((to-from)*1000000)/1000000;
  const open=s=>s.wheat.plots.filter(q=>q.tilled!==null).length;
  const cuts=s=>s.wheat.plots.reduce((n,q)=>n+q.cuts,0);
  const golden=s=>rows.filter((v,i)=>stage(s,i)===3).length;
  const quote=s=>4+Math.floor(F.chance(s.day,705)*3)+(F.isFair(s)?2:0);
  function create(){
    return {plots:rows.map(()=>({start:null,tilled:null,plant:null,cuts:0})),seed:0,grain:0,brought:0};
  }
  function validate(raw,s){
    const a=create(),now=time(s),check=v=>{if(!v)throw Error('金穗麦坡的记录不完整。')};
    const stamp=(n,after=0)=>Number.isFinite(n)&&n>=0&&span(n,after)>=0&&n<=now;
    check(Array.isArray(raw?.plots)&&raw.plots.length===rows.length&&valid(raw.seed,rows.length)&&
      valid(raw.brought)&&valid(raw.grain,raw.brought));
    for(const [i,q] of raw.plots.entries()){
      check(q&&valid(q.cuts));
      const row=rows[i],prev=i?a.plots[i-1].tilled:0;
      if(q.start!==null)check(prev!==null&&stamp(q.start,prev));
      if(q.tilled!==null)check(q.start!==null&&stamp(q.tilled,q.start+row.hours*60));
      else check(q.plant===null&&!q.cuts);
      if(q.cuts)check(span(now,q.tilled)>=q.cuts*2880);
      const plot=a.plots[i];
      Object.assign(plot,{start:q.start,tilled:q.tilled,cuts:q.cuts});
      if(q.plant!==null){
        check(q.plant&&stamp(q.plant.at,q.tilled+q.cuts*2880));
        const {id,at,weed,tie}=q.plant;
        check(typeof id==='string'&&Object.hasOwn(types,id)&&typeof weed==='boolean'&&typeof tie==='boolean');
        check(!tie||span(now,at)>=types[id].days*720);
        plot.plant={id,at,weed,tie};
      }
    }
    const state={wheat:a},n=cuts(state);
    check(raw.brought>=n*5&&raw.brought<=n*15);
    check(raw.seed===open(state)-a.plots.filter(q=>q.plant).length);
    for(const [i,q] of a.plots.entries())if(q.start!==null)check(n>=rows[i].cuts);
    return Object.assign(a,{seed:raw.seed,grain:raw.grain,brought:raw.brought});
  }
  function stage(s,i){
    if(!valid(i,5))return -2;
    const q=s.wheat.plots[i],p=q.plant;
    if(q.start===null)return -2;
    if(q.tilled===null)return -1;
    if(!p)return 0;
    const age=span(time(s),p.at),full=types[p.id].days*1440;
    return age>=full?3:age>=full/2?2:1;
  }
  function remaining(s,i){
    const q=s.wheat.plots[i],p=q.plant;
    if(stage(s,i)===-1)return Math.max(0,rows[i].hours*60-span(time(s),q.start));
    return p?Math.max(0,types[p.id].days*1440-span(time(s),p.at)):0;
  }
  const canClear=(s,i)=>valid(i,5)&&i===open(s)&&stage(s,i)===-2&&cuts(s)>=rows[i].cuts;
  function clear(s,i){
    if(!here(s)||!canClear(s,i))return false;
    s.wheat.plots[i].start=time(s);return true;
  }
  const canTill=(s,i)=>stage(s,i)===-1&&!remaining(s,i)&&F.available(s,'wood')>=rows[i].wood&&s.coins>=rows[i].cost;
  function till(s,i){
    if(!here(s)||!canTill(s,i))return false;
    const row=rows[i];
    s.coins-=row.cost;
    if(row.wood)F.take(s,'wood',row.wood);
    s.wheat.plots[i].tilled=time(s);s.wheat.seed++;
    F.note(s,'翻好'+row.name+'。'+(i?'新垄和老垄之间，留了一条能走过人的小路。':'第一把麦种放在掌心，沉甸甸的。'));
    return true;
  }
  function sow(s,i,id){
    if(!here(s)||stage(s,i)!==0||!s.wheat.seed||typeof id!=='string'||!Object.hasOwn(types,id))return false;
    s.wheat.seed--;
    s.wheat.plots[i].plant={id,at:time(s),weed:false,tie:false};
    return true;
  }
  // 两次照料都可跳过。拔草和扶穗各多收一份，任意天气都有保底收成。
  function tend(s,i){
    const phase=stage(s,i);
    if(!here(s)||![1,2].includes(phase))return false;
    const p=s.wheat.plots[i].plant,key=phase===1?'weed':'tie';
    if(p[key])return false;
    p[key]=true;return true;
  }
  const yieldCount=p=>types[p.id].yield+Number(p.weed)+Number(p.tie);
  function reap(s,i){
    if(!here(s)||stage(s,i)!==3)return 0;
    const a=s.wheat,q=a.plots[i],n=yieldCount(q.plant);
    if(!valid(a.brought+n))return 0;
    a.grain+=n;a.brought+=n;a.seed++;q.plant=null;q.cuts++;
    F.record(s,'firstWheat','割下第一捆金黄的麦子，'+s.dog+'的耳朵上挂着一根麦芒。');
    window.Hearth?.enjoy(s,'goldenWheat',3);
    return n;
  }
  function sell(s,n=1){
    if(!here(s)||!n||!valid(n,s.wheat.grain))return 0;
    const v=quote(s)*n;
    if(!valid(s.coins+v)||!valid(s.sold+v)||window.Haul&&!window.Haul.canSell(s))return 0;
    s.wheat.grain-=n;s.coins+=v;s.sold+=v;window.Haul?.sold(s);window.Ledger?.sale(s,'wheat',n,v);return v;
  }
  window.Wheat={rows,types,create,validate,open,cuts,golden,quote,stage,remaining,canClear,clear,
    canTill,till,sow,tend,yieldCount,reap,sell};
})();
