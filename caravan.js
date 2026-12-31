// 远行不改变山谷的钟。商队在两个岔口等玩家回信，回来的路上才结算这一程。
(() => {
  'use strict';
  const F=window.Farm,M=window.Workshop,H=window.Haul;
  const routes={
    ford:{name:'白帆渡口',view:'brook',level:1,leg:30,pic:'boat',line:'去送早饭，赶一班挂白帆的小船。',
      orders:[['船夫的早餐',{egg:2,tomato:1},{wood:3}],['野餐小篮',{bun:2,apple:1},{wood:5,brick:1}]],
      fork:['浅滩上的石头','石缝间冒着细小的白泡，船夫说上游刚开过水闸。','水退了，半条白石路刚刚露出来。','踩石过河','沿岸等渡船'],
      rough:'浪头扑上脚边。货没湿，空篮子却得摊开晒。',safe:'白石头只有一层浅浅的水。过了河，鞋底还干着。',
      tasks:[
        ['把钉子送到船台','小木船','船匠在舷板上敲了三下。明天修好的第一条船，就叫“早饭号”。',{brick:2},'boat'],
        ['给候船的人留点心','蓝围裙','最后一块点心分给了船夫。他解下围裙，和大家挤在木凳上吃。',{honey:1,milk:2},'honey'],
        ['捎回河口的来信','白帆','信封里是一片压平的芦苇叶。对岸的孩子用它做了第一面帆。',{daisies:2,berry:2},'mail']
      ]},
    grove:{name:'松香驿站',view:'wood-autumn',level:2,leg:120,pic:'lantern',line:'穿过林场，给看守夜路的人送一趟补给。',
      orders:[['驿站的补给',{wood:4,flour:3,grain:2,coins:6},{stone:6,brick:3}],
        ['守夜人的饭盒',{bun:3,cheese:2,coins:8},{stone:8,beam:4}]],
      fork:['松林里的近道','林边那一排松树上还垂着水珠，倒木挡住了半边小路。','新铺的松针厚厚一层，能看见上一辆车的车辙。','穿过伐木道','绕过旧锯坊'],
      rough:'一路颠簸。赶车人拆开两个空筐，垫在车轮底下。',safe:'风卷走了最后几根枯枝。轮子滚过松针，一点声音都没有。',
      tasks:[
        ['帮木工运榫头','松木榫','木工给冬天的窗子装上最后一道榫。风终于从门缝里退了出去。',{beam:4},'beam'],
        ['给巡林人捎毯子','守夜灯','驿站那盏灯下，巡林人正披着毯子，替一只小鹿挑脚底的刺。',{wool:3,wood:3},'wool'],
        ['送一箱小树苗','年轮','有人在老树桩旁种了一排小树，细细的枝条上还系着红绳。',{honey:3,mushroom:4},'sapling']
      ]},
    amber:{name:'琥珀谷仓',view:'wheat-autumn',level:3,leg:480,pic:'wheat',line:'越过麦浪，把工坊的手艺带到秋收集市。',
      orders:[['田间的长午餐',{wheat:6,bun:4,cheese:3,coins:25},{beam:9,brick:13}],
        ['丰收会的花车',{sunflower:5,cloth:4,sachet:2,coins:28},{beam:12,stone:15}]],
      fork:['两丘之间的风口','低处的风车转得飞快。高处的麦穗全朝同一边倒。','高地那片麦子刚刚收好，碾平的路又宽又直。','上迎风坡','走谷仓外环'],
      rough:'风把捆麦绳吹散了。好在空货位上还能压两块石头，稳住车身。',safe:'风从背后推着车走。到了坡顶，远处一盏盏谷仓灯刚亮起来。',
      tasks:[
        ['捎一架筛谷机','麦芒','风把谷壳吹到空地上，孩子们追着一片金色的云跑。',{stone:12,brick:6},'wheat'],
        ['给谷仓缝布帘','拼布帘','帘子太长，裁下的边角料刚好能缝成几只小钱袋。',{cloth:4},'cloth'],
        ['替蜂农送空罐','蜂蜡印','回程时，空罐里已经装满了最后一拨秋蜜。',{honey:8,flour:6},'honey']
      ]},
    beacon:{name:'雪线灯塔',view:'terrace-winter',level:4,leg:1440,pic:'tower',line:'把棉布、食物和花香送上雪线。守灯人有一封回信。',
      orders:[['山口的过冬箱',{cloth:7,jam:4,cheese:6,wheat:10,coins:75},{beam:24,brick:30,stone:24}],
        ['守灯人的年礼',{sachet:7,rose:2,bun:8,honey:4,coins:80},{beam:32,brick:30,wool:14}]],
      fork:['通往雪线的山口','一圈乳白色的雾围住了月亮。昨晚落了新雪，路桩只剩半截。','巡山人刚从山口下来，带回来一小束结霜的松枝。','翻越山口','沿旧邮路进山'],
      rough:'山口的风扬起雪粒。车上的空架拆下来两格，给大家做了一面挡风墙。',safe:'雪上留着一串串小脚印。顺着脚印，天亮前就看见了塔顶的灯。',
      tasks:[
        ['给塔顶送灯架','冬夜的火','那晚的灯光第一次照到了山脚下。守灯人吹熄手里的油灯，靠着窗歇了一会儿。',{beam:16,stone:12},'lantern'],
        ['替山脚的人带冬衣','雪中信','回信上只有四个字，“袖子正好”。纸角盖着一朵红色小花。',{wool:14,cloth:5},'mail'],
        ['为回程留一盏灯','山间星','夜里下山，前面的驿站一间接一间亮起灯。回头才发现，那是山脊的形状。',{shell:8,sachet:4,honey:10},'scope']
      ]}
  };
  const allies={
    dog:['领路犬 · 糯米','dog','闻得出近路好不好走。顺利抄近路，还能多带一格。'],
    alpaca:['驮羊 · 小丘','alpaca','到中转站时总能多匀出一格货位。'],
    duck:['信鸭 · 阿渡','duck','熟悉沿路的水道，每一段路都能快一些。']
  };
  const ids=Object.keys(routes),friends=Object.keys(allies),limit=100000000;
  const create=()=>({active:null,visits:[0,0,0,0],marks:ids.map(()=>[0,0,0]),last:null});
  const valid=(n,m)=>Number.isSafeInteger(n)&&n>=0&&n<=m;
  const count=s=>s.caravan?.visits.filter(Boolean).length||0;
  const trips=s=>s.caravan?.visits.reduce((n,m)=>n+m,0)||0;
  const stamps=s=>s.caravan?.marks.flat().filter(Boolean).length||0;
  const clock=M.stamp,round=n=>Math.round(n*1000)/1000;
  const route=a=>routes[a.id];
  const base=a=>route(a).orders[a.cargo];
  const risk=a=>(Math.floor(a.seed/100)%2?40:18)+3*route(a).level;
  // 天气和货筐大小出发时就定好。反复看信、重读存档都不会抽到另一条路。
  const challenge=a=>a.seed%100<risk(a);
  const duration=(a,road=2)=>Math.ceil(route(a).leg*(a.ally==='duck'?85:100)*(road===0?65:road===1?115:100)/10000);
  const stages=a=>[duration(a),duration(a,a.path),duration(a)];
  const capacity=a=>3+Number(a.ally==='alpaca')+Number(a.level===5)+
    (a.path===1?1:a.path===0?(challenge(a)?-2:Number(a.ally==='dog')):0);
  const size=(a,i)=>[1,2,4][(i+Math.floor(a.seed/101))%3];
  const selected=(a,i)=>!!(a.mask&(1<<i));
  const load=a=>[0,1,2].reduce((n,i)=>n+(selected(a,i)?size(a,i):0),0);
  const target=a=>a.sent!==null?round(a.sent+duration(a)):a.fork!==null?
    round(a.fork+duration(a,a.path)):round(a.start+duration(a));
  const left=s=>s.caravan.active?Math.max(0,round(target(s.caravan.active)-clock(s))):0;
  function phase(s){
    const a=s.caravan.active;
    if(!a)return 'home';
    if(left(s)>0)return 'road';
    return a.sent!==null?'arrived':a.fork!==null?'camp':'fork';
  }
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('商队的路单不完整。')};
    const c=create(),now=clock(s);
    check(raw&&Array.isArray(raw.visits)&&raw.visits.length===4&&Array.isArray(raw.marks)&&raw.marks.length===4);
    let mostRecent=0,minimum=0;
    for(let i=0;i<4;i++){
      const n=raw.visits[i],marks=raw.marks[i];
      check(valid(n,limit)&&Array.isArray(marks)&&marks.length===3&&marks.every(d=>valid(d,s.day))&&marks.filter(Boolean).length<=2*n&&
        !!n===marks.some(Boolean)&&(!n||H.level(s)>=routes[ids[i]].level));
      const fastest={id:ids[i],ally:'duck'};
      minimum+=n*(2*duration(fastest)+duration(fastest,0));
      c.visits[i]=n;c.marks[i]=marks.slice();mostRecent=Math.max(mostRecent,...marks);
    }
    check((raw.last===null)===!mostRecent&&minimum<=now);
    if(raw.last!==null){
      const p=raw.last;
      check(p&&ids.includes(p.id)&&valid(p.day,s.day)&&p.day>=mostRecent&&valid(p.mask,6)&&p.mask>0&&
        c.visits[ids.indexOf(p.id)]&&[0,1,2].every(i=>!selected(p,i)||c.marks[ids.indexOf(p.id)][i]));
      c.last={id:p.id,day:p.day,mask:p.mask};
    }
    if(raw.active!==null){
      const a=raw.active;
      check(a&&ids.includes(a.id)&&friends.includes(a.ally)&&valid(a.cargo,1)&&valid(a.seed,999999)&&
        valid(a.level,H.level(s))&&a.level>=route(a).level&&valid(a.mask,7));
      const time=(n,from)=>Number.isFinite(n)&&n>=from&&n<=now&&round(n)===n;
      check(time(a.start,minimum));
      if(a.fork===null)check(a.path===-1&&a.sent===null&&!a.mask);
      else{
        check(valid(a.path,1)&&time(a.fork,round(a.start+duration(a)))&&load(a)<=capacity(a));
        if(a.sent!==null)check(a.mask&&time(a.sent,round(a.fork+duration(a,a.path))));
      }
      const {id,ally,cargo,seed,level,mask,path,start,fork,sent}=a;
      c.active={id,ally,cargo,seed,level,mask,path,start,fork,sent};
    }
    return c;
  }
  function cost(id,cargo){return routes[id].orders[cargo][1]}
  function canStart(s,id,cargo,ally){
    return !s.caravan.active&&ids.includes(id)&&valid(cargo,1)&&friends.includes(ally)&&
      H.level(s)>=routes[id].level&&s.caravan.visits[ids.indexOf(id)]<limit&&M.afford(s,cost(id,cargo));
  }
  function start(s,id,cargo,ally,rng=Math.random){
    if(!canStart(s,id,cargo,ally))return false;
    const seed=Math.floor(rng()*1000000);
    if(!valid(seed,999999)||!M.spend(s,cost(id,cargo)))return false;
    s.caravan.active={id,ally,cargo,seed,level:H.level(s),mask:0,path:-1,start:clock(s),fork:null,sent:null};
    F.note(s,'商队捎上「'+base(s.caravan.active)[0]+'」，往'+routes[id].name+'去了。');
    return true;
  }
  function fork(s,path){
    if(phase(s)!=='fork'||!valid(path,1))return false;
    const a=s.caravan.active;a.path=path;a.fork=clock(s);return true;
  }
  function arrange(s,i){
    if(phase(s)!=='camp'||!valid(i,2))return false;
    const a=s.caravan.active;
    if(!selected(a,i)&&load(a)+size(a,i)>capacity(a))return false;
    a.mask^=1<<i;return true;
  }
  function send(s){
    if(phase(s)!=='camp'||!s.caravan.active.mask)return false;
    s.caravan.active.sent=clock(s);return true;
  }
  function reward(a){
    const pack={...base(a)[2]};
    route(a).tasks.forEach((q,i)=>{
      if(selected(a,i))for(const [k,n] of Object.entries(q[3]))pack[k]=(pack[k]||0)+n;
    });
    return pack;
  }
  function finish(s){
    if(phase(s)!=='arrived')return false;
    const c=s.caravan,a=c.active,i=ids.indexOf(a.id),pack=reward(a);
    const box=k=>Ranch.resources.includes(k)?s.ranch.stock:M.products.includes(k)?s.workshop.stock:s.bag;
    if(Object.entries(pack).some(([k,n])=>!valid(box(k)[k]+n,limit)))return false;
    for(const [k,n] of Object.entries(pack))box(k)[k]+=n;
    c.visits[i]++;
    c.marks[i].forEach((day,j)=>{if(!day&&selected(a,j))c.marks[i][j]=s.day});
    c.last={id:a.id,day:s.day,mask:a.mask};c.active=null;
    F.note(s,'商队从'+route(a).name+'回来，交给我一封沿途的回信。');
    return pack;
  }

  const small=t=>'<small>'+t+'</small>';
  const p=t=>'<p>'+t+'</p>';
  const words=pack=>Object.entries(pack).map(([k,n])=>M.labels[k]+' × '+n).join('、');
  const view=q=>'style="--road:url(assets/'+q.view+'.webp)"';
  function book(ui,state){
    const {btn,item,controls,show,flash,sync}=ui;
    const page=(key,title,body)=>show(key,title,body,'wide-page caravan-page');
    const home=()=>btn('caravan','商队远行','sub');
    const album=()=>btn('caravanAlbum',item('mail')+'远行邮册');
    const foot=()=>controls(home(),album(),btn('close','回山谷','sub'));
    const banner=(q,line)=>'<div class="cv-banner" '+view(q)+'><b>'+q.name+'</b>'+small(line)+'</div>';
    const chips=pack=>'<div class="cv-chips">'+Object.entries(pack).map(([k,n])=>
      '<span>'+item(k==='coins'?'coin':k)+M.labels[k]+' × '+n+'</span>').join('')+'</div>';
    const timing=a=>F.realTime(stages({...a,path:0}).reduce((n,m)=>n+m,0))+' 至 '+
      F.realTime(stages({...a,path:1}).reduce((n,m)=>n+m,0)).replace('约 ','');
    function caravan(){
      const s=state(),a=s.caravan.active;
      if(a)return journey();
      const list=ids.map((id,i)=>{
        const q=routes[id],open=H.level(s)>=q.level,n=s.caravan.visits[i];
        return btn('caravanOffer','<span class="cv-photo" '+view(q)+'>'+item(q.pic)+'</span><span><b>'+q.name+'</b>'+
          small(open?'路程 '+F.realTime(q.leg*3):'需要'+H.tiers[q.level-1].name)+
          small(n?'抵达 '+n+' 次':'第一次出发')+'</span>','cv-route'+(open?'':' closed'),id);
      }).join('');
      page('caravan','商队远行','<div class="cv-summary">'+item(H.icon(s))+'<div><b>'+H.title(s)+' · 已走 '+count(s)+' / 4 条路</b>'+
        small('抵达 '+trips(s)+' 次 · 留下 '+stamps(s)+' / 12 枚邮戳')+'</div></div>'+
        '<div class="cv-choices">'+list+'</div>'+p('山谷外有四条路。商队在路口和中转站各等你一封回信，晚些来没关系。')+
        controls(album(),btn('haulGear','升级运具'),btn('close','先回家','sub')));
    }
    function caravanOffer(id){
      if(!ids.includes(id))return;
      caravanPlan(id+':0:dog');
    }
    function caravanPlan(key){
      const [id,index,ally]=key.split(':'),cargo=Number(index),q=routes[id],s=state();
      if(!ids.includes(id)||!valid(cargo,1)||!friends.includes(ally))return;
      if(s.caravan.active)return journey();
      const a={id,cargo,ally},offer=base(a),open=H.level(s)>=q.level,ok=canStart(s,id,cargo,ally);
      const loadout=q.orders.map(([name,items,gift],i)=>btn('caravanPlan',
        '<span><b>'+name+'</b>'+small(words(items))+small('回礼 · '+words(gift))+'</span>',
        'cv-option'+(i===cargo?' on':''),id+':'+i+':'+ally)).join('');
      const partners=friends.map(k=>btn('caravanPlan',item(allies[k][1])+allies[k][0].split(' · ')[0],
        'cv-friend'+(k===ally?' on':''),id+':'+cargo+':'+k)).join('');
      const needs=Object.entries(offer[1]).map(([k,n])=>{
        const have=M.amount(s,k);
        return '<span class="'+(have<n?'short':'')+'">'+item(k==='coins'?'coin':k)+M.labels[k]+' '+have+' / '+n+'</span>';
      }).join('');
      page('caravanPlan','备货与同行',banner(q,q.line)+
        '<div class="cv-section">挑一张送货单</div><div class="cv-choices">'+loadout+'</div>'+
        '<div class="cv-chips">'+needs+'</div>'+small('可用 / 要带走的。周转区的货能直接装车，留菜和保管区的物品不动。')+
        '<div class="cv-section">请一位伙伴带队</div><div class="cv-friends">'+partners+'</div>'+
        p(allies[ally][0]+'。'+allies[ally][2])+small('现实路程'+timing(a)+'，不含等回信的时间。')+
        controls(home(),open?btn('caravanCheck',ok?'核对货单':'还缺货物','primary',key,!ok):
          btn('haulGear','需要'+H.tiers[q.level-1].name,'primary'),btn('shopSources','找材料','sub'),btn('warehouse','仓库','sub')));
    }
    function caravanCheck(key){
      const [id,k,ally]=key.split(':'),a={id,cargo:+k,ally};
      if(!canStart(state(),id,+k,ally))return;
      page('caravanCheck','确认启程',banner(route(a),allies[ally][0]+'带队 · '+base(a)[0])+
        '<div class="cv-section">现在带走</div>'+chips(base(a)[1])+
        '<div class="cv-section">抵达必得</div>'+chips(base(a)[2])+
        p('第一段路要走'+F.realTime(duration(a))+'。途中再选路线和委托，能多带回一些礼物。')+
        small('一次只能派出一支商队，出发就会扣货，途中不能撤回。你在谷里照常活动，赶集运具仍可用。')+
        controls(btn('caravanPlan','重新准备','soft',key),btn('caravanStart','装车出发','primary',key)));
    }
    function caravanStart(key){
      const [id,k,ally]=key.split(':');
      if(start(state(),id,+k,ally)){sync();Nature.play('door');journey()}
      else caravan();
    }
    function road(s,a){
      const q=route(a),i=a.sent!==null?2:a.fork!==null?1:0;
      const heading=['第一程 · 去路口','第二程 · 去中转站','第三程 · 送到终点'][i];
      const marker=['启程','路口','中转站','抵达'].map((l,j)=>'<span class="'+(j<=i?'passed':'')+'">'+l+'</span>').join('');
      const line=i===0?'伙伴会在路口停下来，等你选路。':i===1?
        (a.path===0?q.fork[3]+'。'+(challenge(a)?q.rough:q.safe):'绕远路的时候，顺手在车尾多绑了一个空筐。'):
        '收件人已经备好回礼。等商队抵达，就能在这里拆开回信。';
      page('caravanRoad',heading,'<div class="cv-land" '+view(q)+'><b>'+q.name+'</b><div class="cv-run">'+
        '<div class="cv-cart">'+item(H.tiers[a.level-1].icon)+'</div></div><div class="cv-track">'+marker+'</div></div>'+
        '<div class="cv-clock" role="timer"></div>'+p(line)+small(allies[a.ally][0]+'带队 · '+base(a)[0])+
        chips(reward(a))+small(i===2?'抵达后带回以上物品。':'这是保底回礼，路上的选择只影响额外收获。')+
        controls(album(),btn('close','回谷里走走','primary')));
      const time=document.querySelector('#panel .cv-clock'),wagon=document.querySelector('#panel .cv-cart');
      function update(){
        if(!time.isConnected||state()!==s||s.caravan.active!==a)return;
        if(phase(s)!=='road'){journey();return}
        const remaining=left(s),f=(i+1-remaining/stages(a)[i])/3;
        wagon.style.left=(f*100)+'%';
        time.textContent='这一程还要 '+F.realTime(remaining);
        setTimeout(update,1000);
      }
      update();
    }
    function crossroads(s,a){
      const q=route(a),guide=a.ally==='dog',fog=Math.floor(a.seed/100)%2;
      const guess=guide?'糯米探过路了。'+(challenge(a)?'近路颠簸，要少两格。':'近路平坦，它还能多捎一格。'):
        '近路有 '+risk(a)+'% 的可能少两格货位。';
      const options=[0,1].map(i=>{
        const path={...a,path:i},n=capacity(path);
        const effect=i||guide?'下一站有 '+n+' 格':(3+Number(a.ally==='alpaca')+Number(a.level===5))+' 格，颠簸时少两格';
        return btn('caravanFork',item(i?'sign':'compass')+'<span><b>'+q.fork[3+i]+'</b>'+small(F.realTime(duration(a,i)))+
          small(effect)+'</span>','cv-option',i);
      }).join('');
      page('caravanFork',q.fork[0],banner(q,q.fork[fog?1:2])+p(guess)+
        '<div class="cv-choices">'+options+'</div>'+p('选一条路就继续出发。货位用来帮人捎东西，原来的回礼不会少。')+
        controls(btn('close','想好再回信','sub')));
    }
    function camp(s,a){
      const q=route(a),total=capacity(a),used=load(a);
      const boxes=Array.from({length:total},(_,i)=>'<i class="'+(i<used?'filled':'')+'"></i>').join('');
      const cards=q.tasks.map(([name,stamp,text,gift,pic],i)=>{
        const active=selected(a,i),n=size(a,i);
        return btn('caravanPack',item(pic)+'<span><b>'+name+'</b>'+small('回礼 · '+words(gift))+'</span>'+
          '<b>'+(active?'✓ ':'')+n+' 格</b>','cv-task'+(active?' on':''),i,!active&&used+n>total);
      }).join('');
      page('caravanCamp','中转站的托付',banner(q,'空筐分给谁？选好再出发。')+
        '<div class="cv-slots">'+boxes+'<b>'+used+' / '+total+' 格</b></div>'+cards+
        small('至少挑一份，可再次点选撤回。托运的货由当地人准备，不另扣你的物资。')+
        controls(btn('close','先歇一歇','sub'),btn('caravanSend','装好，出发 · '+F.realTime(duration(a)),'primary','',!a.mask)));
    }
    function journey(){
      const s=state(),a=s.caravan.active;
      switch(phase(s)){
        case 'home':return caravan();
        case 'road':return road(s,a);
        case 'fork':return crossroads(s,a);
        case 'camp':return camp(s,a);
        case 'arrived':return page('caravanArrived','商队到站了',banner(route(a),'有人把回信压在了窗台上。')+
          chips(reward(a))+controls(btn('close','稍后再来'),btn('caravanFinish','收货拆信','primary')));
      }
    }
    function caravanFork(k){
      if(fork(state(),Number(k))){sync();Nature.play('seed')}journey();
    }
    function caravanPack(k){
      if(arrange(state(),Number(k))){sync();Nature.play('click')}journey();
    }
    function caravanSend(){
      if(send(state())){sync();Nature.play('door')}journey();
    }
    const stampCard=(q,i,day)=>'<div class="cv-stamp'+(day?' ink':'')+'">'+item(q.tasks[i][4])+
      '<div><b>'+q.tasks[i][1]+'</b>'+small(day?'第 '+day+' 天 · '+q.tasks[i][2]:q.tasks[i][0]+'，等一封回信。')+'</div></div>';
    function caravanFinish(){
      const s=state(),a=s.caravan.active,pack=finish(s);
      if(!pack){flash('暂时装不下了，腾些地方再来收货。');return}
      sync();Nature.play('bell');
      page('caravanFinish','来自'+route(a).name+'的回信',route(a).tasks.map((v,i)=>selected(a,i)?stampCard(route(a),i,s.day):'').join('')+
        chips(pack)+foot());
    }
    function caravanAlbum(k){
      const s=state(),i=k!==undefined&&k!==''&&valid(+k,3)?+k:Math.max(0,ids.indexOf(s.caravan.last?.id));
      const q=routes[ids[i]],tabs=ids.map((id,j)=>btn('caravanAlbum',routes[id].name,'cv-tab'+(j===i?' on':''),j)).join('');
      page('caravanAlbum','远行邮册 · '+stamps(s)+' / 12',banner(q,'来过 '+s.caravan.visits[i]+' 次 · 每份托付都有一封回信')+
        '<div class="cv-tabs">'+tabs+'</div>'+q.tasks.map((task,j)=>stampCard(q,j,s.caravan.marks[i][j])).join('')+
        controls(home(),btn('close','合上邮册','sub')));
    }
    return {caravan,caravanOffer,caravanPlan,caravanCheck,caravanStart,caravanFork,caravanPack,caravanSend,caravanFinish,caravanAlbum};
  }
  window.Caravan={routes,ids,allies,friends,create,validate,count,trips,stamps,phase,left,capacity,size,load,selected,
    target,duration,challenge,cost,canStart,start,fork,arrange,send,reward,finish,book};
})();
