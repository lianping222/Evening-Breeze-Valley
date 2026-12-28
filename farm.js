// 游戏只计算打开小院时度过的时间，离开后作物不会枯萎。
(() => {
  'use strict';
  const data = {
    tomato:     {name:'番茄', price:4, sale:5, time:72},
    carrot:     {name:'胡萝卜', price:2, sale:3, time:42},
    cabbage:    {name:'卷心菜', price:5, sale:7, time:100},
    strawberry: {name:'草莓', price:8, sale:11, time:135},
    egg:        {name:'鸡蛋', sale:5}
  };
  const ids = Object.keys(data), crops = ids.slice(0,4);
  const key = 'evening-breeze.valley.save.1';
  const fresh = (id,age=0)=>({id,age,watered:false});
  const create = (role,name,dog)=>({
    v:1,role,name,dog,day:1,minute:16*60+20,weather:'sun',
    coins:20,seeds:{tomato:3,carrot:3,cabbage:2,strawberry:1},
    bag:{tomato:0,carrot:0,cabbage:0,strawberry:0,egg:0},
    plots:[fresh('tomato',72),null,fresh('carrot',22),null,fresh('cabbage',18),null],
    eggs:2,hens:2,fed:false,pet:0,seen:0,harvests:0,sold:0,decor:0,
    x:512,y:602
  });
  const cleanName = (str,def)=> Array.from(String(str||'').replace(/[<>\u0000-\u001f]/g,'').trim()).slice(0,10).join('') || def;
  const integer = v=>Number.isSafeInteger(v)&&v>=0 && v<1e8;
  function validate(s) {
    if(!s || s.v!==1 || !['boy','girl'].includes(s.role) ||
      !['sun','rain'].includes(s.weather) || !Number.isFinite(s.minute) || s.minute<0 || s.minute>=1440 ||
      ![s.coins,s.day,s.eggs,s.hens,s.pet,s.seen,s.harvests,s.sold,s.decor].every(integer) ||
      s.day===0 || s.hens<1 || s.hens>5 || s.decor>3 || typeof s.fed!=='boolean' ||
      !s.bag || !s.seeds || !ids.every(k=>integer(s.bag[k])) || !crops.every(k=>integer(s.seeds[k])) ||
      !Array.isArray(s.plots) || s.plots.length!==6 ||
      !s.plots.every(p=>p===null || (p && crops.includes(p.id) && Number.isFinite(p.age) && p.age>=0 && typeof p.watered==='boolean')) ||
      !Number.isFinite(s.x) || s.x<30 || s.x>1570 || !Number.isFinite(s.y) || s.y<370 || s.y>890) throw Error('存档无法识别');
    s.name=cleanName(s.name,'小禾');s.dog=cleanName(s.dog,'六一');
    return s;
  }
  const ripe = p=>p&&p.age>=data[p.id].time;
  const stage = p=>ripe(p)?2:p.age>=data[p.id].time*.38?1:0;
  const value = s=>ids.reduce((n,id)=>n+s.bag[id]*data[id].sale,0);
  function newDay(s) {
    s.day++;s.minute=6*60+30;
    s.weather= s.day%4===2?'rain':'sun';
    s.eggs+=s.hens;s.fed=false;
    for(const p of s.plots)if(p){p.age=data[p.id].time;}
  }
  function tick(s,dt){
    s.minute+=dt*1.35;
    for(const p of s.plots)if(p&&!ripe(p)){
      if(s.weather==='rain')p.watered=true;
      p.age=Math.min(data[p.id].time,p.age+dt*(p.watered?2.2:1));
    }
    if(s.minute>=23*60){newDay(s);return true;}
    return false;
  }
  function plant(s,i,id){
    if(!crops.includes(id)||s.seeds[id]<1||s.plots[i]!==null)return false;
    s.plots[i]=fresh(id);s.seeds[id]--;return true;
  }
  function tend(s,i){
    const p=s.plots[i];
    if(!p)return;
    if(ripe(p)){
      s.bag[p.id]+=2;s.harvests++;s.plots[i]=null;return 'harvest';
    }
    if(!p.watered){p.watered=true;return 'water';}
    return 'growing';
  }
  function buy(s,id){
    if(!crops.includes(id)||s.coins<data[id].price)return false;
    s.coins-=data[id].price;s.seeds[id]++;return true;
  }
  function sell(s,id){
    const which=id==='all'?ids:ids.includes(id)?[id]:[];
    let v=0;
    for(const k of which){v+=data[k].sale*s.bag[k];s.bag[k]=0;}
    s.coins+=v;s.sold+=v;return v;
  }
  function collect(s){const n=s.eggs;s.bag.egg+=n;s.eggs=0;return n;}
  function feed(s){if(s.fed)return false;s.fed=true;s.eggs+=s.hens;return true;}
  function night(s){
    return Math.max(0,Math.min(1, (s.minute-1080)/150));
  }
  function clock(s){
    const m=Math.floor(s.minute);
    return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  }
  window.Farm={key,data,ids,crops,create,validate,cleanName,ripe,stage,clock,night,tick,newDay,plant,buy,tend,sell,value,feed,collect};
})();