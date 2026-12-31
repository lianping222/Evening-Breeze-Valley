// 国王城堡是普通城堡之后的另一个地方。用现实经过的毫秒计工期，不用可迁移的山谷日历。
(() => {
  'use strict';
  const F=window.Farm,M=window.Workshop,R=window.Ranch;
  const day=86400000,minimum=day*30;
  const plans=[
    ['谷地的测绘图','scroll',{coins:45,wood:3},'把第一根木桩敲在山坡上。站在这里，能听见小院的鸡叫声。'],
    ['引水入城','fountain',{coins:155,wood:7,stone:5,brick:4},'泉水流进了山下的公共水槽。第一位来喝水的是一头小牛。'],
    ['玫瑰城墙','rose',{coins:320,wood:12,stone:11,brick:10,beam:4},'石匠特意漏砌了几块石砖。来年春天，蔷薇会从缝里钻出来。'],
    ['面包长廊','bun',{coins:610,wood:18,stone:18,brick:17,beam:8,bun:6},'门口的长椅上，每天都有人放一袋面包，留给走远路的人。'],
    ['四季钟塔','chapel',{coins:980,wood:25,stone:27,brick:26,beam:13,cloth:5},'老乔说，隔着湖面他也听见了钟响。他的船正在回来的路上。'],
    ['金穗王座','shield',{coins:1580,wood:34,stone:39,brick:37,beam:21,cloth:8,rose:3},'椅背上刻着第一株麦穗。旁边多做了一把椅子，留给想来坐坐的朋友。'],
    ['国王城堡','crown',{coins:3000,wood:50,stone:60,brick:60,beam:35,lotus:2},'城门开了。第一个跑进去的是你的金毛。它穿过大厅，回头看你，像刚搬来小院的那天。']
  ];
  const create=()=>({start:0,seen:0,parts:[],royal:0,trim:'gold',feast:0});
  const elapsed=s=>Math.max(0,s.crown.seen-s.crown.start);
  function clock(s,now){
    const c=s.crown;
    if(!c||!Number.isSafeInteger(now)||now<=0)return;
    if(!c.start)c.start=now;
    c.seen=Math.max(c.seen,now);
  }
  const cost=i=>plans[i]?.[2];
  const found=s=>s.crown?.royal>0;
  const inCastle=s=>['kingdom','throne'].includes(s.place);
  const party=s=>s.place==='throne'&&s.crown?.feast===s.day;
  const full=s=>Tiers.ids.filter(k=>Tiers.level(s,k)===4).length;
  function tracks(s){
    return [
      ['田野园丁','sunflower',Terrace.kinds(s),6,'terrace'],
      ['谷仓主人','wheat',Wheat.cuts(s),36,'wheat'],
      ['村庄巧匠','cloth',M.total(s),85,'orderBoard'],
      ['山林写生','deer',[...s.garden.hare,...s.garden.deer].filter(Boolean).length,6,'wild'],
      ['湖上星图','scope',Stargaze.count(s),8,'stargaze'],
      ['老乔的徒弟','rod',Object.values(s.fishBest).filter(Boolean).length,12,'fishBook'],
      ['赶集好手','basket',Rush.stars(s),12,'rush'],
      ['雪线商队','carriage',window.Caravan?.count(s)||0,4,'caravan'],
      ['旧镇修复师','well',window.Puzzle?.count(s)||0,9,'puzzle']
    ];
  }
  const medals=s=>tracks(s).filter(([, ,v,n])=>v>=n).length;
  function goals(s,i){
    const fields=s.yardPlots+s.cleared,buildings=R.castle(s).filter(Boolean).length;
    const chapters=s.charter.length;
    switch(i){
      case 0:return [['开出菜畦',fields,4,'clear','yard'],['收菜',s.harvests,3,'travel','yard']];
      case 1:return [['麦垄',Wheat.open(s),2,'wheat'],['交付订单',M.total(s),4,'orderBoard']];
      case 2:return [['普通城堡建筑',buildings,2,'castle'],['星穗开拓册',chapters,2,'charter']];
      case 3:return [['普通城堡建筑',buildings,4,'castle'],['运具等级',Haul.level(s),3,'haulGear']];
      case 4:return [['普通城堡建筑',buildings,6,'castle'],['星穗开拓册',chapters,4,'charter']];
      case 5:return [['主楼等级',Tiers.level(s,'hall'),3,'improve','hall'],['满级建筑',full(s),6,'tiers']];
      case 6:return [['星穗开拓册',chapters,6,'charter'],['主楼等级',Tiers.level(s,'hall'),4,'improve','hall'],
        ['满级建筑',full(s),12,'tiers'],['仓库等级',Warehouse.level(s),5,'warehouse'],['拿手本领',medals(s),3,'honors']];
      default:return [];
    }
  }
  function eligible(s,i=6){
    return !found(s)&&Number.isInteger(i)&&i>=0&&i<=6&&s.crown.parts.length===i&&elapsed(s)>=i*5*day&&
      goals(s,i).every(([,v,n])=>v>=n)&&M.afford(s,cost(i));
  }
  function build(s,i){
    if(i>=6||!eligible(s,i)||!M.pay(s,cost(i)))return false;
    s.crown.parts.push(elapsed(s));
    F.note(s,'王城手记 · '+plans[i][0]+'。'+plans[i][3]);return true;
  }
  function foundCity(s){
    if(!eligible(s)||!M.pay(s,cost(6)))return false;
    s.crown.royal=elapsed(s);F.record(s,'royalGate',plans[6][3]);return true;
  }
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('王城的建造记录不完整。')};
    const num=v=>Number.isSafeInteger(v)&&v>=0;
    check(raw&&num(raw.start)&&num(raw.seen)&&raw.seen>=raw.start&&(!raw.seen||raw.start));
    check(Array.isArray(raw.parts)&&raw.parts.length<=6&&num(raw.royal)&&num(raw.feast)&&raw.feast<=s.day);
    check(['gold','poppy','lake'].includes(raw.trim));
    const age=raw.seen-raw.start;
    for(const [i,q] of raw.parts.entries())check(num(q)&&q<=age&&q>=i*5*day&&(!i||q>=raw.parts[i-1]));
    if(raw.royal)check(raw.parts.length===6&&raw.royal>=minimum&&raw.royal>=raw.parts[5]&&raw.royal<=age);
    else check(!inCastle(s)&&!s.visited.some(k=>['kingdom','throne'].includes(k))&&!raw.feast&&raw.trim==='gold');
    const a={start:raw.start,seen:raw.seen,parts:raw.parts.slice(),royal:raw.royal,trim:raw.trim,feast:raw.feast};
    const copy={...s,crown:a};
    for(let i=0;i<a.parts.length+Number(!!a.royal);i++)check(goals(copy,i).every(([,v,n])=>v>=n));
    check(!party(copy)||!s.guest&&!Friends.festival(copy));
    return a;
  }
  const remain=(s,i)=>Math.max(0,i*5*day-elapsed(s));
  const time=ms=>{
    const m=Math.ceil(ms/60000),d=Math.floor(m/1440),h=Math.floor(m/60)%24;
    return [d?d+' 天':'',h?h+' 小时':'',m%60?m%60+' 分':''].filter(Boolean).join(' ')||'已到期';
  };
  const colors={gold:'#f6c24e',lake:'#51c3d0',poppy:'#df5843'};
  function book(ui,state){
    const {show,controls,btn,html,item,travel,sync,flash,view}=ui;
    const link=(k,t,arg='',off=false)=>btn(k,t,'soft',arg,off);
    const top=(id,title,desc)=>'<div class="royal-top">'+item(id)+'<div><b>'+title+'</b><small>'+desc+'</small></div></div>';
    const row=(key,n,m,act,arg)=>'<div class="royal-step">'+btn(act,key,'sub',arg)+'<progress max="'+m+'" value="'+n+'"></progress><span>'+n+' / '+m+(n>=m?' ✓':'')+'</span></div>';
    const payText=c=>Object.entries(c).map(([k,n])=>M.labels[k]+' × '+n).join('、');
    function honors(){
      const s=state();
      const list=tracks(s).map(([title,k,n,total,act])=>btn(act,item(k)+'<span>'+title+'<small>'+n+' / '+total+(n>=total?'　✓':'')+'</small></span>','tile')).join('');
      show('honors','九种本领，挑你喜欢的三种',top('shield','已点亮 '+medals(s)+' 枚纹章','以前的成绩也算。点一枚纹章去看看。')+
        '<div class="tiles">'+list+'</div>'+controls(link('crown','王城手记')),'wide-page');
    }
    function crown(id){
      const s=state(),c=s.crown,done=c.parts.length+Number(found(s));
      const i=id!==''&&id!==undefined&&plans[+id]?+id:Math.min(6,done);
      const [name,icon,bill,detail]=plans[i];
      const left=remain(s,i),wait=left?'还需现实 '+time(left):'工期已到';
      const buttons=plans.map(([n],j)=>btn('crown',(j<done?'✓ ':'')+n,'soft'+(i===j?' active':''),j)).join('');
      const progress=found(s)?'城门已开':Math.min(30,Math.floor(elapsed(s)/day))+' / 30 个现实日 · 离线也算';
      const stage=c.parts.length;
      const lead=window.Skyline?btn('royalVista','<canvas aria-hidden="true"></canvas><span><b>'+
        (found(s)?'国王城堡 · 城门已开':stage+' / 6 · '+Skyline.names[stage])+'</b><small>'+progress+
        '</small></span><em>去湖畔看 ›</em>','royal-vista'):top('palace','山坡上的国王城堡',progress);
      const list=goals(s,i).map(x=>row(...x)).join('');
      const price=Object.entries(bill).map(([k,n])=>'<span class="'+(M.amount(s,k)>=n?'ready':'')+'">'+item(k==='coins'?'coin':k)+M.labels[k]+' '+M.amount(s,k)+' / '+n+'</span>').join('');
      const action=done<i?link('crown','先看看「'+plans[done][0]+'」',done):btn('royalConfirm',i===6?'打开最后一道门':'备好材料，去牧场','primary',i,!eligible(s,i));
      show('crown','王城手记',lead+(found(s)?controls(btn('travel','进国王城堡','primary','kingdom'),link('royalHall','王座大厅')):'')+
        '<div class="trip-role">'+buttons+'</div>'+
        (i<done?top(icon,name+' · 已完成',detail)+controls(i<6?link('crown','下一页',i+1):link('royalHall','去宴会厅')):
        '<h3>'+name+'</h3><p>'+(i?'住满 '+i*5+' 个现实日 · '+wait:'从第一次走进新版山谷开始计时。')+'</p>'+
        list+'<div class="royal-bill">'+price+'</div>'+
        controls(link('warehouse','去取料'),action))+
        '<p>王城工期从第一次进入这个版本起算。每隔 5 个现实日开放一道工序，晚来可以补建。满 30 日后，条件和材料齐了就能落成。</p>'+
        controls(link('honors','九枚纹章'),link('tiers','修缮册'),link('charter','开拓册')),'wide-page royal-page');
      window.Skyline?.plate(document.querySelector('.royal-vista canvas'),s);
      if(left&&done===i){
        const current=document.querySelector('.royal-page h3+p');
        const update=()=>{
          if(!current?.isConnected)return;
          const rest=remain(s,i);
          if(!rest){crown(i);return}
          current.textContent='住满 '+i*5+' 个现实日 · 还需现实 '+time(rest);
          setTimeout(update,Math.min(1000,Math.max(100,rest)));
        };
        setTimeout(update,250);
      }
    }
    function royalConfirm(id){
      const i=Number(id),s=state();if(!eligible(s,i))return crown();
      if(s.place!=='ranch')return travel('ranch',()=>royalConfirm(id));
      show('royalConfirm',plans[i][0],'<p>本次用掉'+payText(cost(i))+'。周转区的材料能直接用，预留食材和保管区的物品不动。</p>'+
        controls(link('crown','再想一想'),btn('royalBuild',i===6?'国王城堡落成':'确认开工','primary',i)));
    }
    function royalBuild(id){
      const s=state(),i=Number(id);
      if(i===6?foundCity(s):build(s,i)){
        sync();Nature.play('bell');
        if(i===6)return travel('kingdom',()=>{view();flash('城门开了，'+s.dog+'第一个跑了进去。',2800)});
      }
      crown(i);
    }
    function royalHall(){
      const s=state();if(!found(s))return crown();
      if(s.place!=='throne')return travel('throne',royalHall);
      const blocked=s.guest||Friends.festival(s)||Friends.together(s)||Friends.visitor(s);
      show('royalHall','王座大厅',top('crown',html(s.ranch.name),'当初那块小菜地还在，从这扇窗就看得见。')+
        '<h3>为窗边换一道颜色</h3>'+controls(...['麦穗金','湖水蓝','虞美人红'].map((n,i)=>link('royalColor',n,Object.keys(colors)[i])))+
        controls(btn('royalFeast',party(s)?'和朋友们道别':blocked?'先赴之前的约':'请四位朋友来吃饭','primary','',!party(s)&&!!blocked),
          link('photo','拍一张留念'),link('travel','到城门外去','kingdom')));
    }
    return {crown,honors,royalBuild,royalConfirm,royalHall,royalVista(){
      travel('lake',()=>{view();Scene.lookAt(820)});
    },royalColor(id){
      const s=state();if(!found(s)||!Object.hasOwn(colors,id))return;
      s.crown.trim=id;sync();view();flash('推开窗，听见远处的牛铃。');
    },royalFeast(){
      const s=state();if(!found(s)||s.place!=='throne')return;
      if(!party(s)&&(s.guest||Friends.festival(s)||Friends.together(s)||Friends.visitor(s)))return royalHall();
      s.crown.feast=party(s)?0:s.day;
      if(party(s))F.record(s,'royalSupper','把老朋友都请到了城堡里。第一盘是自家田里种的番茄。');
      Scene.stop();s.x=809;s.y=683;sync();view();Nature.play('bell');
    }};
  }
  window.Crown={day,minimum,plans,create,validate,clock,tracks,medals,elapsed,goals,cost,found,eligible,
    build,foundCity,remain,party,colors,book};
})();
