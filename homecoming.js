// 回来时看一眼谷里的变化。只比较补算前后的同一份进度，领取仍走原来的菜地、畜舍和工坊。
(() => {
'use strict';
const F=window.Farm,minimum=120000;
let visits=new WeakMap();
const clear=()=>{visits=new WeakMap()};

// 每行一个可去的地方。数量只取确实可收的份数，不能按离开天数乘出多轮鲜奶、羊毛或作坊成品。
function current(s){
  const rows=[];
  function add(key,n,icon,title,unit,detail,action,arg='',benefit=true){
    if(n>0)rows.push({key,n,icon,title,unit,detail,action,arg,benefit});
  }
  for(const [i,p] of s.plots.entries())if(F.ripe(p)){
    const place=i<6?'小院':'屋后草甸',n=i<6?i+1:i-5;
    const q=F.harvestPlan(s,i);
    add('plot-'+i,1,p.id,F.data[p.id].name+'熟了','畦',place+'第 '+n+' 畦，先收这畦有 '+q.n+' 份。'+(q.short?'仓库还差 '+q.short+' 格。':''),'homePlot',i);
  }
  add('eggs',s.eggs,'egg','牧场鸡舍的蛋','枚','鸡窝里还暖着。','seeCoop');
  if(s.pig){
    add('truffle',Number(!s.dug),s.pig===1?'mushroom':'truffle','小猪拱开的松土','处','牧场猪窝旁，翻开看看。','seePig');
  }
  if(s.granary.found){
    add('snack',s.granary.found,'mushroom','小猪找到的牛肝菌','朵','给它加餐后留下的。','seePig');
  }
  if(window.Rare&&s.rare)for(const k of Rare.ids){
    const q=Rare.animals[k];
    add('rare-'+k,s.rare[k].stock,q.icon,q.name+' · '+q.product,'份','产物已经收好。可以看食槽或卖出。','rare',q.side);
  }
  const p=s.pasture;
  if(p?.cow&&p.milked!==s.day)add('milk',2+Number(p.cowTreat===s.day),'milk','草甸的鲜奶','瓶','只算今天能挤的奶。','pasture','cow');
  if(p?.sheep&&s.day-(p.sheared||p.sheep)>=3)add('wool',1+Number(p.sheepTreat>p.sheared),'wool','草甸的羊毛','捆','羊毛长齐了，可以剪了。','pasture','sheep');
  if(s.ranch?.animals&&window.Ranch){
    for(const k of Ranch.ids){
      const animal=Ranch.animals[k],herd=Ranch.herd(s,k);
      const n=Ranch.count(s,k);
      add('pen-'+k,n,animal.product,'牧场 · '+animal.name,'份',animal.house+'里可以收'+Ranch.labels[animal.product]+'。','pen',k);
    }
    for(const k of Ranch.buildings)if(Ranch.ready(s,k)){
      add('castle-'+k,1,k,Ranch.plans[k].name,'份','城堡里留给你的今日出产。','castlePlan',k);
    }
  }
  if(window.Works&&s.works)for(const id of Works.ids){
    const q=Works.plans[id];
    add('works-'+id,Works.ready(s,id),q.product,q.name+' · '+Ranch.labels[q.product],'份','领出后可以继续生产。','worksSite',id);
  }
  if(s.workshop?.jobs&&window.Workshop){
    for(const k of Workshop.stations){
      const n=Workshop.ready(s,k);
      const name=k==='windmill'?(Workshop.built(s,k)?'风车磨坊':'手摇石磨'):Workshop.plans[k].name;
      add('work-'+k,n,k,name+'完工了','批','做好的成品还在台面上。','shopfront',k);
    }
  }
  if(s.terrace?.rows&&window.Terrace){
    for(const [i,row] of s.terrace.rows.entries()){
      for(const [j,crop] of row.entries())if(crop&&Terrace.stage(s,crop)===3){
        add('terrace-'+i+'-'+j,1,crop.id,Terrace.crops[crop.id].name+'成熟了','株',
          Terrace.fields[i].name+' · '+(j?'右边':'左边'),'field',i);
      }
    }
  }
  if(s.wheat?.plots&&window.Wheat){
    for(const [i,q] of s.wheat.plots.entries()){
      const stage=Wheat.stage(s,i);
      if(stage===3)add('wheat-'+i,1,'wheat',Wheat.rows[i].name+'的麦子黄了','垄','金穗麦坡 · 可以收割。','furrow',i);
      if(stage===-1&&!Wheat.remaining(s,i))add('tilled-'+i,1,'axe',Wheat.rows[i].name+'歇好土了','垄',
        '备好木料和金币就能翻土。','furrow',i,false);
    }
  }
  if(s.caravan?.active&&window.Caravan){
    const phase=Caravan.phase(s);
    const label={fork:'到了岔路口，等你选路。',camp:'到了中转站，等你选货。',arrived:'已经抵达，可以收货拆信了。'}[phase];
    if(label)add('caravan-'+phase,1,'carriage','商队的消息','封',label,'caravan','',phase==='arrived');
  }
  if(s.garden?.planted&&window.Garden){
    const age=Garden.age(s),tree=s.garden;
    if(age>=Garden.year&&!tree.opened)add('letter',1,'mail','留给自己的信','封','石墙里的信到了拆开的日子。','garden');
    if(age>=Garden.flowerAge&&!tree.first)add('bloom',1,'blossom','第一场花','树',
      age>=Garden.fruitAge?'先一起看花，之后就能摘苹果。':'去山坡碰一碰花苞。','garden');
    if(age>=Garden.fruitAge&&tree.first&&tree.lastApple!==s.day)add('apple',2,'apple','树上的苹果','颗','可以带回家，也可以分给邻居。','garden');
  }
  if(s.buildings.includes('hive')&&!s.pickedHoney)add('honey',1,'honey','草甸的蜂蜜','罐','去蜂箱边取今天的蜜。','visitBuilt','hive');
  if(s.buildings.includes('greenhouse')&&!s.finds.includes('greenhouse'))add('seeds',1,'seedBag','暖房的种子','袋','暖房里有一袋种子。','visitBuilt','greenhouse');
  if(s.tiers?.taken&&window.Tiers){
    const n=Tiers.ready(s);
    add('tiers',n,'axe','修缮过的房子','处','修缮册里可以领取今天的礼物。','tiers');
  }
  return rows;
}
function grown(s){
  return new Set((s.ranch?.animals||[]).filter(a=>Ranch.grown(s,a)).map(a=>a.id));
}
function before(s,now=Date.now()){
  if(!s?.stamp||!Number.isFinite(now)||now-s.stamp<minimum)return null;
  return {owner:s,stamp:s.stamp,day:s.day,hens:s.hens,adults:grown(s),
    amounts:new Map(current(s).map(a=>[a.key,a.n]))};
}
function after(s,snapshot){
  if(!snapshot||snapshot.owner!==s||s.stamp-snapshot.stamp<minimum)return [];
  visits.delete(s);
  const changes=[];
  if(s.hens>snapshot.hens)changes.push({key:'chicks',n:s.hens-snapshot.hens,icon:'hen',title:'小鸡长大了',
    unit:'只',detail:'现在和母鸡一起在院子里觅食。',action:'seeCoop',arg:'',benefit:true});
  for(const row of current(s)){
    const n=row.n-(snapshot.amounts.get(row.key)||0);
    if(n<=0)continue;
    if(row.key.startsWith('pen-')){
      const k=row.arg,who=Ranch.animals[k];
      const adults=Ranch.herd(s,k).filter(a=>Ranch.grown(s,a)&&!snapshot.adults.has(a.id)).length;
      if(adults)row.detail=adults+' 只'+who.baby+'长大了。'+row.detail;
    }
    changes.push({...row,n});
  }
  if(changes.length)visits.set(s,{changes,day:s.day,seen:false});
  return changes;
}
const recent=s=>visits.get(s)?.changes||[];
// 提醒只来自实际天气、地点和刚发生的变化。收获详情仍放在手记里。
function greeting(s){
  const rows=recent(s);
  const plant=rows.find(r=>r.key.startsWith('plot-'));
  const hello='欢迎回来，'+s.name+'。';
  if(s.place==='coast')return s.dog+'陪你回到了海边。';
  if(s.place==='garden'&&rows.some(r=>r.key==='bloom'))return hello+'山坡上的花开了。';
  if(F.snow(s))return hello+(s.place==='cottage'?'窗外正飘着雪。':'谷里下雪了。');
  if(s.weather==='rain')return hello+(s.place==='cottage'?'听，雨落在屋檐上了。':'这场雨把菜地浇透了。');
  if(plant&&['yard','meadow','cottage'].includes(s.place))return hello+plant.title+'。';
  if(s.place==='lake'&&F.night(s)>.5)return hello+'湖面有星光。';
  return hello+s.dog+'也在这儿。';
}
function headline(s){
  const capture=visits.get(s);
  if(!capture||capture.seen||!capture.changes.some(r=>r.benefit))return '';
  return '回来啦 · '+capture.changes.length+' 件新鲜事';
}
function book(ui,state){
  const {show,controls,btn,item,html,travel}=ui;
  function homecoming(tab){
    const s=state(),capture=visits.get(s);
    const history=!!capture&&(tab==='then'||tab!=='now'&&!capture.seen);
    if(capture)capture.seen=true;
    const rows=history?capture.changes:current(s);
    const heading=history?'第 '+capture.day+' 天，推开院门时':'现在可以去哪儿？';
    const desc=history?'只记离开那阵子的变化。东西要到原处领取，收过的不会再发。':
      rows.length?'成熟的留在地里，做好的留在工坊。想从哪儿开始都行。':'地里还在长，先去镇上逛一圈吧。';
    const cover='<div class="hc-cover"><b>'+heading+'</b><small>'+desc+'</small></div>';
    const tabs=capture?'<div class="tabs">'+btn('homecoming','离开这阵子',history?'on':'','then')+
      btn('homecoming','现在可收',history?'':'on','now')+'</div>':'';
    const list=rows.map(r=>'<div class="hc-item" data-home="'+r.key+'">'+item(r.icon)+
      '<span><b>'+html(r.title)+'</b> <em>'+r.n+' '+r.unit+'</em><small>'+html(r.detail)+'</small></span>'+
      btn(r.action,'去看看','soft',r.arg)+'</div>').join('');
    show('homecoming','回到晚风谷',cover+tabs+'<div class="hc-list">'+list+'</div>'+
      controls(btn('hopeTimes','还要多久'),btn('rush','赶集挑战'),btn('puzzle','旧镇修复师'))+
      controls(btn('journal','回手记','sub'),btn('close','出门走走','primary')),'wide-page homecoming-page');
  }
  function homePlot(key){
    const i=Number(key);
    if(!Number.isInteger(i)||i<0||i>=state().plots.length)return;
    travel(i<6?'yard':'meadow',()=>Scene.lookAt(Valley.plots[i][0]));
  }
  return {homecoming,homePlot};
}
window.Homecoming={before,after,clear,current,recent,headline,greeting,book};
})();
