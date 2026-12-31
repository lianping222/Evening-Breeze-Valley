// 工具不磨损。批量照料仍逐畦走普通浇水、收获规则，只选小院和屋后已经开出的菜地。
(() => {
'use strict';
const F=window.Farm;
const names=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ'],reach=[0,1,3,6,10],relief=[0,0,9,18,27];
const tools={
  can:{name:'洒水壶',icon:'waterCan',verb:'浇水',cost:[
    {coins:20,wood:2},{coins:75,wood:5,brick:4,stone:3},{coins:210,wood:9,brick:10,stone:8,beam:4}
  ]},
  sickle:{name:'收割镰',icon:'sickle',verb:'收菜',cost:[
    {coins:30,wood:3,stone:1},{coins:92,wood:6,stone:6,brick:3},{coins:265,wood:11,stone:14,brick:8,beam:6}
  ]},
  rod:{name:'钓竿',icon:'rod',cost:[
    {coins:28,wood:3,wool:1},{coins:110,wood:6,beam:3,wool:3},{coins:290,wood:12,beam:8,wool:7,stone:6}
  ]}
};
const materials={wood:['lumberyard','采木场'],stone:['quarry','采石场'],brick:['kiln','砖窑'],beam:['sawmill','木工坊']};
const ids=Object.keys(tools),known=k=>ids.includes(k),field=k=>k==='can'||k==='sickle';
const create=()=>({can:1,sickle:1,rod:1});
function validate(raw){
  if(raw===undefined)return create();
  if(!raw||Array.isArray(raw)||ids.some(k=>!Number.isInteger(raw[k])||raw[k]<1||raw[k]>4))throw Error('工具箱的记录不完整。');
  return Object.fromEntries(ids.map(k=>[k,raw[k]]));
}
const level=(s,k)=>known(k)?s.gear?.[k]||1:0;
const cost=(s,k)=>known(k)?tools[k].cost[level(s,k)-1]||null:null;
const capacity=(s,k)=>field(k)?reach[level(s,k)]:0;
const ease=s=>relief[level(s,'rod')];
const effect=(k,n)=>k==='rod'?(relief[n]?'张力增长减慢 '+relief[n]+'%':'普通鱼线'):tools[k].verb+' '+reach[n]+' 畦';
function upgrade(s,k,expected=level(s,k)){
  const bill=cost(s,k);
  if(!bill||!s.gear||expected!==level(s,k)||!Workshop.spend(s,bill))return false;
  s.gear[k]++;
  F.note(s,'把'+tools[k].name+'升到了 '+names[s.gear[k]]+' 级。');
  return true;
}
const place=i=>i<6?'yard':'meadow';
const where=k=>k==='yard'?'小院':'屋后';
const number=i=>i<6?i+1:i-5;
const near=s=>s.place==='yard'||s.place==='meadow';
function plots(s,all){
  const indices=[];
  for(let i=0;i<6+s.cleared;i++){
    if(i<6&&i>=s.yardPlots)continue;
    if(all||s.place===place(i))indices.push(i);
  }
  return indices;
}
function eligible(s,k,i){
  const p=s.plots[i];
  return !!p&&(k==='can'?!F.ripe(p)&&!p.watered&&s.weather!=='rain':k==='sickle'&&F.ripe(p));
}
// 距离按原绘本的脚下坐标计算。指定起点后先走该片的近畦，再去另一片地。
function plan(s,k,start=null,all=true){
  if(!field(k)||!near(s))return [];
  const candidates=plots(s,all).filter(i=>eligible(s,k,i));
  const focus=candidates.includes(start)?start:null,site=focus===null?s.place:place(focus);
  const [x,y]=focus===null?[s.x,s.y]:Valley.plots[focus];
  const distance=i=>Math.hypot(Valley.plots[i][0]-x,Valley.plots[i][1]-y);
  return candidates.sort((a,b)=>Number(place(a)!==site)-Number(place(b)!==site)||distance(a)-distance(b)||a-b)
    .slice(0,capacity(s,k));
}
function use(s,k,start=null,all=true){
  const result={done:[],goods:{},blocked:0};
  for(const i of plan(s,k,start,all)){
    const id=s.plots[i].id,n=s.bag[id],kind=F.tend(s,i);
    if(kind==='full'){result.blocked++;continue}
    if(kind==='water'||kind==='harvest')result.done.push(i);
    if(kind==='harvest')result.goods[id]=(result.goods[id]||0)+s.bag[id]-n;
  }
  if(Object.keys(result.goods).length)window.Hearth?.enjoy(s,'harvest',2);
  return result;
}
function book(ui,state){
  const {show,btn,item,controls,save,travel,flash}=ui;
  let selected='can',start=null,all=true;
  const small=t=>'<small>'+t+'</small>';
  const page=(key,title,body)=>show(key,title,body,'wide-page gear-page');
  function effectBar(k,n){
    const next=n+1;
    const sample=(grade,label)=>{
      const slots=Array.from({length:k==='rod'?3:10},(_,i)=>'<i class="'+(i<(k==='rod'?grade-1:reach[grade])?'lit':'')+'"></i>').join('');
      return '<div><b>'+label+' · '+names[grade]+' 级</b>'+small(effect(k,grade))+
        '<span class="gear-bar">'+slots+'</span></div>';
    };
    return '<div class="gear-compare">'+sample(n,'现在')+(n<4?'<span>›</span>'+sample(next,'升级后'):'')+'</div>';
  }
  function portrait(k,n){
    return '<div class="gear-image quality-'+n+'">'+item(tools[k].icon)+
      '<span>'+names[n]+'</span></div>';
  }
  function chooseTools(s){
    return '<div class="gear-tools">'+ids.map(k=>btn('gear',portrait(k,level(s,k))+
      '<span>'+tools[k].name+'</span>','gear-tab'+(k===selected?' active':''),k)).join('')+'</div>';
  }
  function board(s,k,ids){
    const fields=plots(s,all);
    return [s.place,s.place==='yard'?'meadow':'yard'].map(site=>{
      const cells=fields.filter(i=>place(i)===site);
      if(!cells.length)return '';
      return '<div class="gear-row"><b>'+where(site)+'</b><div class="gear-cells">'+cells.map(i=>{
        const p=s.plots[i],on=ids.includes(i),can=eligible(s,k,i);
        const label=!p?'空地':F.ripe(p)?'成熟':p.watered?'已浇':'生长中';
        const tip=where(site)+'第'+number(i)+'畦'+(p?' · '+F.data[p.id].name:'')+' · '+label;
        return '<button data-act="gearStart" data-id="'+i+'" aria-label="'+tip+'" aria-pressed="'+on+'" '+
          (can?'':'disabled')+' class="gear-bed'+(on?' on':'')+(i===ids[0]?' first':'')+'">'+
          item(p?p.id:'seed')+small(number(i)+' · '+(on?'已选':label))+'</button>';
      }).join('')+'</div></div>';
    }).join('');
  }
  function receipt(k,result){
    if(!result)return '';
    const n=result.done.length,yard=result.done.filter(i=>i<6).length;
    const sites=[yard?'小院 '+yard+' 畦':'',n-yard?'屋后 '+(n-yard)+' 畦':''].filter(Boolean);
    const label=!n?'菜地没有变化':(k==='can'?'浇好':'收好')+'了 '+sites.join('、');
    const goods=Object.entries(result.goods).map(([id,num])=>'<span>'+item(id)+F.data[id].name+' +'+num+'</span>').join('');
    return '<div class="gear-result" role="status"><b>'+label+'</b>'+goods+
      (result.blocked?small(result.blocked+' 畦没能装下，仍留在田里。'):'')+'</div>';
  }
  function gear(k='',result){
    if(known(k)){selected=k;start=null}
    const s=state(),id=selected,n=level(s,id),tool=tools[id];
    const intro=chooseTools(s)+effectBar(id,n);
    const upgradeLink=n<4?btn('gearPlan','升级到 '+names[n+1]+' 级','soft',id):'';
    let body='';
    if(id==='rod'){
      body='<p>收线时，鱼线绷紧得慢一些。鱼猛地往外冲时仍要松手。随时能抛竿，想多带鱼回家，可以去水边升级钓位。</p>'+
        controls(btn('spots','去水边试竿','primary'),upgradeLink);
    }else if(!near(s)){
      body='<p>到菜地旁就能用'+tool.name+'。只照料小院和屋后的普通菜畦。</p>'+
        controls(btn('gearTravel','去小院','primary','yard'),btn('gearTravel','去屋后','soft','meadow'),upgradeLink);
    }else{
      const chosen=plan(s,id,start,all);
      const word=chosen.length?tool.verb+' · '+chosen.length+' 畦':id==='sickle'?'还没有熟菜':s.weather==='rain'?'雨雪已浇过':'不用浇水';
      const sites='<div class="tabs">'+btn('gearScope','两地一起',all?'on':'','both')+btn('gearScope','只做这里',all?'':'on','here')+'</div>';
      body=receipt(id,result)+(id==='sickle'?small('仓库空 '+Warehouse.free(s)+' 格。能放下整畦才收，收好自动入库。'):'')+
        controls(btn('gearUse',word,'primary',id,!chosen.length),upgradeLink,result?.blocked?btn('warehouse','整理仓库'):'')+
        sites+board(s,id,chosen)+'<p>绿框是这次要照看的菜，金边的是起点。点一畦换起点，再从近到远做。梯田、麦田和留菜都不动。</p>';
    }
    page('gear','随身工具箱',intro+body+small('工具不会磨损。'+(n===4?'这件已经升到最高级。':''))+
      controls(btn('journal','回到手记','sub'),btn('close','收好工具','sub')));
  }
  function gearPlan(k){
    if(!known(k))return;
    const s=state(),bill=cost(s,k),n=level(s,k);
    if(!bill){gear(k);return}
    const lines=Object.entries(bill).map(([id,need])=>{
      const have=Workshop.amount(s,id),info=materials[id];
      const source=info?btn('worksSite',info[1],'soft',info[0]):id==='wool'?btn('pen','去羊圈','soft','sheep'):btn('orderBoard','交订单');
      return '<div class="row">'+item(id==='coins'?'coin':id)+'<div class="desc">'+Workshop.labels[id]+' · '+have+' / '+need+
        small(have>=need?'够用了':'差 '+(need-have))+'</div>'+(have<need?source:'')+'</div>';
    }).join('');
    page('gearPlan','升级'+tools[k].name,effectBar(k,n)+lines+'<p>周转区的材料可以直接用，保管区和晚饭预留的照旧留下。</p>'+
      controls(btn('gear','返回','soft',k),btn('gearImprove','确认升级','primary',k+'-'+n,!Workshop.afford(s,bill)))+
      controls(btn('materialShop','高价买建材','sub'),btn('warehouse','去仓库','sub')));
  }
  function gearImprove(token){
    const [k,v]=String(token).split('-'),s=state();
    if(!upgrade(s,k,+v)){if(known(k))gearPlan(k);flash('等级或材料变了，先看看再决定。');return}
    save();gear(k);Nature.play('chop');
    flash(tools[k].name+'已升到 '+names[level(s,k)]+' 级。');
  }
  function gearUse(id){
    if(!field(id)||id!==selected)return;
    const s=state(),result=use(s,id,start,all);
    start=null;
    if(result.done.length){
      save();Scene.refresh();Scene.draw();
      Nature.play(id==='can'?'water':'harvest');
    }
    gear('',result);
  }
  function gearStart(i){start=+i;gear()}
  function gearScope(scope){start=null;all=scope==='both';gear()}
  function gearTravel(place){
    if(['yard','meadow'].includes(place))travel(place,()=>gear(selected));
  }
  return {gear,gearPlan,gearImprove,gearStart,gearUse,gearScope,gearTravel};
}
window.Gear={create,validate,level,capacity,cost,upgrade,ease,plan,use,book,ids,tools,names};
})();
