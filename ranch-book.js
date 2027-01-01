// 风车牧场的圈舍、成长手册与城堡图纸。看材料、预览和搬动都不扣库存。
(() => {
  'use strict';
  const R=window.Ranch,F=window.Farm,S=window.Scene;
  const levels=['常住小屋','小窝','暖棚','大院','花篱庭院','宽草场'];
  const sounds={hen:'cluck',pig:'snuffle',sheep:'pet',cow:'bell',duck:'plop',alpaca:'pet'};
  const home={
    hen:['薇拉的面包铺','薇拉在后院铺了一层碎麦秆。面包出炉时，这里总能分到最香的面包屑。'],
    pig:['奥托的松林小屋','奥托给屋檐下装了个蹭痒的木桩，出门十步就是一片长菌子的松林。'],
    sheep:['山坡花园的邻居家','篱笆另一头是缓缓起伏的草坡。主人答应了，剪下来的第一把羊毛要织成小围巾。'],
    cow:['老乔的溪畔草场','老乔在溪边拴了只叮当响的铜铃。每天傍晚，摇三下铃就知道该回家了。'],
    duck:['星镜湖的船屋','老乔修了条矮矮的木坡。走到尽头，往前一跳，就能游进一湖星光。'],
    alpaca:['山脚下的织布坊','院子里晒着柔软的毛线，窗下有一小片苜蓿。织布的人说，等天冷了，要给它织条小围巾。']
  };
  const greetings={
    hen:['掌心里那团小绒球忽然动了动，探出一只尖尖的小嘴。','啄一粒谷子，抬头看你一眼。走到哪儿，脚边都跟着一串小爪印。'],
    pig:['小鼻子一拱，额头上多了一顶干草帽。','鼻尖沾了点泥，像是偷偷去林子里找过什么。'],
    sheep:['才走了两步，四条细腿就打了个结。再走两步，已经能追上风了。','把手埋进毛里，指尖暖洋洋的。还有一颗蒲公英的种子。'],
    cow:['它伸出舌头，轻轻卷走了你衣角上的草叶。','低下头的时候，脖子上的铃铛跟着响了一声。'],
    duck:['它先把一只脚伸进水盆，扑通一声，整团绒毛都坐进去了。','低头扎进水里，只剩一截白尾巴在外面晃。过了一会儿，水面冒出一串小泡泡。'],
    alpaca:['一截小脖子从篱笆后探出来。和你对上眼，它又慢慢缩回去了。','它凑过来闻你的袖口，额头那撮卷毛软软地扫过手背。']
  };
  const slotNames=['一号地','二号地','三号地','四号地','五号地','六号地'];
  const seasons=['','-autumn','-winter','-spring'];
  const youngest={hen:'chick',cow:'calf',sheep:'lamb',duck:'duckling',alpaca:'cria'};
  const heroPic=(a,grown)=>!grown&&youngest[a.kind]||a.kind;
  const icon=k=>k==='coins'?'coin':k;
  const label=k=>k==='grain'?'混合饲料':R.labels[k]||F.data[k]?.name||'金币';
  const goods=items=>Object.entries(items).filter(([,n])=>n>0);
  const amount=items=>goods(items).map(([k,n])=>label(k)+' × '+n).join('，');
  const total=s=>R.ids.reduce((n,k)=>n+R.family(s,k).length,0);
  const built=s=>R.castle(s).filter(Boolean).length;
  const babies=Object.fromEntries(R.ids.map(k=>[k,R.animals[k].baby]));
  const productName=k=>k==='alpaca'?'羊驼绒':k==='pig'?'菌子':label(R.animals[k].product);
  const yieldText=k=>productName(k)+' × 1';
  const source=k=>k==='duck'?'鸭蛋和鸡蛋分开入库。':k==='alpaca'?'剪下的羊驼绒和羊毛放在一起。':
    k==='pig'?'有时它还会找到一颗黑松露。':'';
  const shared=k=>k==='hen'||k==='pig';
  const resident=a=>a.id<0;
  const {grown,until:waiting}=R;
  const unclaimed=(s,k)=>k==='hen'?R.eggCount(s):k==='pig'?R.pigCount(s):R.count(s,k);
  const floorName=(s,k)=>R.level(s,k)?R.level(s,k)+' 级'+levels[R.level(s,k)]:levels[0];
  const sites={wood:['lumberyard','采木场'],stone:['quarry','采石场'],brick:['kiln','砖窑'],beam:['sawmill','木工坊']};
  const caption=(s,a)=>{
    const adult=grown(s,a),days=waiting(s,a);
    if(resident(a))return '常住 · '+(!adult?'还差 '+days+' 天长大':a.kind==='hen'?'鸡蛋一起捡':'和猪群一起找菌子');
    if(!adult)return '还差 '+days+' 天长大';
    const n=R.available(s,a);
    return n?productName(a.kind)+' × '+n:'再过 '+days+' 天可收'+(a.meal?.extra?' · 加餐 +1':'');
  };
  function create(ui,state){
    const {$,btn,html,item,controls,show,close,flash,sync,travel,view}=ui;
    const at=act=>{if(state().place==='ranch')act();else travel('ranch',act)};
    function page(id,title,body){
      if(state().place==='ranch'&&window.Countryside?.street){
        Countryside.toggle();sync();
      }
      show(id,title,'<div style="--ranch:url(assets/ranch'+seasons[F.season(state().day)]+'.webp)">'+body+'</div>','wide-page ranch-page');
    }
    const small=x=>'<small>'+x+'</small>';
    const p=x=>'<p>'+x+'</p>';
    const field=(title,value,empty)=>'<label class="ranch-field">'+title+'<input id="ranchName" autocomplete="off" maxlength="10" placeholder="'+html(empty)+'" value="'+html(value)+'"></label>';
    const input=()=>$('#ranchName')?.value.trim()||'';
    const back=()=>btn('ranch','风车牧场','sub');
    const house=k=>k+'House';
    const tally=(n,cap,cls='')=>'<div class="ranch-dots '+cls+'">'+Array.from({length:cap},(_,i)=>'<i'+(i<n?' class="on"':'')+'></i>').join('')+'</div>';
    const pill=(k,n)=>'<span>'+item(icon(k))+'<b>'+label(k)+'</b> '+n+'</span>';
    const stock=items=>'<div class="ranch-stock">'+goods(items).map(([k,n])=>pill(k,n)).join('')+'</div>';
    const hint=x=>'<small class="ranch-hint">'+x+'</small>';
    const pick=(act,key,pic,name,sub,cls='',off=false)=>btn(act,(pic?item(pic):'')+'<span>'+name+small(sub)+'</span>','ranch-pick '+cls,key,off);
    const grid=(body,cls='')=>'<div class="ranch-grid '+cls+'">'+body+'</div>';
    const cover=(pic,name,desc,tail='')=>'<div class="ranch-cover">'+item(pic)+'<div><b>'+name+'</b>'+small(desc)+tail+'</div></div>';
    const ranchLink=()=>btn('ranchStock',item('wood')+'材料和来处','soft');
    const castleLink=()=>btn('castle',item('hall')+'我的城堡','soft');
    const workshopLink=()=>btn('workshop',item('windmill')+'磨坊与工坊','soft');
    const resources=s=>'<div class="ranch-stock">'+['coins','wood',...R.resources].map(k=>pill(k,R.amount(s,k))).join('')+'</div>';
    const toPen=k=>btn('pen','回'+R.animals[k].house,'sub',k);
    const period=n=>n===1?'每天':'每 '+n+' 天';
    const shop=()=>btn('materialShop','高价买建材','soft');
    const works=()=>btn('works',item('axe')+'山麓工场');
    const pickUp=(s,k)=>{
      const n=unclaimed(s,k),hen=k==='hen';
      return btn(hen?'collect':'dig',item(hen?'egg':'mushroom')+(hen?'捡鸡蛋 · '+n+' 枚':'找菌子 · '+n+' 份'),'primary','',!n);
    };
    function familyCare(s,k,compact=false){
      if(!shared(k)||!R.penOpen(s,k))return '';
      const hen=k==='hen',houseName=R.animals[k].house,who=hen?'鸡群':'猪群';
      const food=s.granary[k+'Meal'],active=hen||R.hasPig(s);
      const text=!active?'还没有小猪，先接一只回家。':(food?'今天吃过'+label(food)+'了':'今天还没加餐')+
        ' · 食槽已备 '+s.granary[k].length+' / '+F.troughSize+' 顿';
      const adj=btn('feedBarn',who+'加餐','soft',k,!active);
      const action=compact?btn('pen','进'+houseName,'soft',k):
        btn('improve','修缮'+houseName,'soft',hen?'coop':'sty');
      return '<div class="family-care" data-family="'+k+'"><div class="family-food">'+item(house(k))+
        '<span><b>'+(compact?houseName+' · '+R.family(s,k).length+' 只':who+'的食槽')+'</b>'+small(text)+'</span></div>'+
        '<div class="family-actions">'+pickUp(s,k)+adj+btn('trough','预备口粮','soft',k,!active)+action+'</div></div>';
    }
    const supplies={
      ...Object.fromEntries(Object.entries(sites).map(([k,[site,name]])=>[k,['worksSite','去'+name,site]])),
      coins:['toMarket','去卖收成','sell'],daisies:['travel','去摘花','meadow'],wool:['pen','去羊圈','sheep'],
      egg:['pen','去鸡舍','hen'],duckEgg:['pen','去鸭舍','duck'],milk:['pen','去牛棚','cow']
    };
    const done=(sound,act,msg='')=>{
      S.stop();sync();Nature.play(sound);act();if(msg)flash(msg,2600);
    };
    const failure=()=>flash('再看看材料和今天的收成，进度没有变化。');
    const noSpace=()=>flash('仓库空位不够，收成还在原处。');
    function cost(s,items){
      const list=goods(items).map(([k,n])=>{
        const have=R.amount(s,k);
        const body=item(icon(k))+'<b>'+label(k)+'</b><span>'+have+' / '+n+'</span>';
        if(have>=n)return '<div class="ranch-price">'+body+small('够了')+'</div>';
        const [act,text,arg]=supplies[k]||['travel','回家种菜','yard'];
        return btn(act,body+small('缺 '+(n-have)+' · '+text+' ›'),'ranch-price short',arg);
      });
      return list.length?'<div class="ranch-cost">'+list.join('')+'</div>'+hint('可用 / 本次需要。周转区的材料能直接用，保管区和留菜不动。'):p('奥托送来了一车旧木板。头一回加盖鸡舍，木料和工钱都省了。');
    }
    function ranch(){
      if(state().place!=='ranch')return at(ranch);
      const s=state(),n=total(s),first=!R.level(s,'hen'),capacity=R.ids.reduce((a,k)=>a+R.room(s,k),0);
      const goods=R.ids.reduce((a,k)=>a+unclaimed(s,k),0);
      const text=first?'先去鸡舍看看吧。加盖第一间新窝和接第一只小鸡都免费。':
        !n?'小窝铺好了干草。挑一只喜欢的小家伙，带它来认认门。':
        '住着 '+n+' 只 · 还有 '+(capacity-n)+' 个空位'+(goods?' · 有 '+goods+' 份收成':'');
      const pens=R.ids.map(k=>{
        const a=R.animals[k],open=R.penOpen(s,k),count=R.family(s,k).length,r=unclaimed(s,k);
        const status=open?floorName(s,k)+' · '+count+' / '+R.room(s,k)+' 只':'查看用料';
        const countText=k==='hen'||k==='duck'?productName(k)+' '+r+' 枚':'可收 '+r+' 份';
        return pick('pen',k,open?house(k):k,a.house,status+(r?' · '+countText:''),r?'ready':'');
      }).join('');
      const guide=controls(btn('ranchRound','巡牧 · '+n+' 只'+(goods?' · 可收 '+goods+' 份':''),'primary'),works());
      page('ranch','风车牧场',cover('windmill',n?'风车下的小家伙们':'给它们一个家',text)+guide+grid(pens,'ranch-pens')+
        pick('castle','','hall',html(s.ranch.name),'我的城堡 · 已建 '+built(s)+' / 6 座'+(R.complete(s)?' · 可以开宴会':''),'ranch-estate')+
        controls(ranchLink(),shop(),workshopLink(),btn('terrace','开垦梯田'),btn('close','看看牧场','sub')));
    }
    function adultMeal(s,a,quick){
      const n=R.available(s,a),extra=a.meal?.extra||0;
      const food=R.animals[a.kind].food,have=R.amount(s,food),grain=R.acceptsGrain(a.kind);
      if(!R.canTreat(s,a)){
        const text=extra?(n?'已含加餐 '+extra+' 份':'下轮多 1 份'):'今天已加餐';
        return quick?'<span class="round-tag">'+text+'</span>':p(text+'。');
      }
      const act=quick?'roundTreat':'ranchTreat';
      const snack=btn(act,'喂'+label(food)+(quick?'':' · 有 '+have+' 份'),'soft',a.id,!have);
      const feed=grain?btn(act+'Grain','喂饲料'+(quick?'':' · 有 '+s.granary.stock+' 份'),'soft',a.id,!s.granary.stock):'';
      if(quick)return snack+feed;
      return p((n?'这轮':'下轮')+'加餐多 1 份'+productName(a.kind)+'，不喂也有收成。')+
        controls(snack,feed)+(!have&&(!grain||!s.granary.stock)?controls(
          s.kept[food]?btn('bag','看看预留的菜','sub'):btn('travel','回小院种菜','sub','yard'),
          grain?btn('mill','去磨饲料','sub'):''):'');
    }
    function ranchRound(){
      if(state().place!=='ranch')return at(ranchRound);
      const s=state(),gifts=R.castle(s).filter(k=>k&&R.ready(s,k)).length;
      const ready=R.ids.reduce((a,k)=>a+unclaimed(s,k),0);
      const young=s.ranch.animals.filter(a=>!grown(s,a)&&a.fed!==s.day).length;
      const adults=s.ranch.animals.filter(a=>R.canTreat(s,a)).length;
      const cards=R.ids.map(k=>{
        const family=R.family(s,k);if(!family.length)return '';
        const list=family.map(a=>{
          const adult=grown(s,a),snack=R.animals[k].food,have=R.amount(s,snack);
          const canGrain=R.acceptsGrain(k)&&s.granary.stock,n=R.available(s,a);
          const action=resident(a)||adult&&shared(k)?'<span class="round-tag">'+(resident(a)?'常住':'一起收')+'</span>':
            adult?'<div class="round-actions">'+adultMeal(s,a,true)+
              (n?btn('roundCollect','收下 '+n+' 份','primary',a.id):'')+'</div>':
            a.fed===s.day?btn('roundCare','吃饱了','soft',a.id,true):have?btn('roundCare','喂 1 份'+label(snack),'soft',a.id):
            canGrain?btn('roundGrain','喂 1 份饲料','soft',a.id):btn('travel','去种'+label(snack),'soft','yard');
          return '<div class="ranch-round">'+pick('herd',a.id,heroPic(a,adult),html(a.name),caption(s,a))+action+'</div>';
        }).join('');
        return '<section class="round-block" data-ranch-group="'+k+'">'+btn('pen',R.animals[k].house+' · '+family.length+' 只','sub',k)+list+'</section>';
      }).join('');
      const skips=total(s)>8?'<div class="round-skips">'+R.ids.filter(k=>R.family(s,k).length)
        .map(k=>btn('roundJump',R.animals[k].name,'sub',k)).join('')+'</div>':'';
      page('ranchRound','巡牧',p('有 '+ready+' 份收成。还能加餐的有 '+young+' 只幼崽、'+adults+' 只成年伙伴。')+
        familyCare(s,'hen',true)+familyCare(s,'pig',true)+hint('幼崽加餐早一天长大。成年牛、羊、白鸭和羊驼每轮加餐一次，多收 1 份。点名字看详情。')+
        (gifts?controls(btn('castleCollect','城堡还有 '+gifts+' 份礼物','primary')):'')+skips+cards+controls(back(),btn('close','去走走','sub')));
    }
    function roundJump(k){
      if(!R.ids.includes(k))return;
      $('#panel [data-ranch-group="'+k+'"]')?.scrollIntoView({block:'start'});
    }
    function roundCare(id,food){
      const s=state(),b=R.find(s,+id);if(!b)return;
      if(!R.feed(s,b.id,food)){ranchRound();return failure()}
      done(sounds[b.kind],ranchRound,b.name+(R.grown(s,b)?'长大了！':'吃饱了。'));
    }
    function treat(id,food,quick){
      const s=state(),b=R.find(s,+id);if(!b)return;
      const next=quick?ranchRound:()=>herd(id);
      if(!R.treat(s,b.id,food)){next();return failure()}
      done(sounds[b.kind],next,b.name+'吃饱了，'+(R.available(s,b)?'这轮':'下轮')+'多 1 份'+productName(b.kind)+'。');
    }
    function pen(k){
      if(!R.ids.includes(k))return;
      if(state().place!=='ranch')return at(()=>pen(k));
      const s=state(),a=R.animals[k],level=R.level(s,k),cap=R.room(s,k),family=R.family(s,k),price=R.adoptPrice(s,k);
      if(!R.penOpen(s,k))return ranchUpgrade(k);
      const ready=unclaimed(s,k),vacant=level&&cap>family.length,permanent=R.residents(s,k).length;
      const list=family.map(b=>{
        const adult=grown(s,b);
        return pick('herd',b.id,heroPic(b,adult),html(b.name),caption(s,b),resident(b)?'resident':R.available(s,b)?'ready':'');
      }).join('');
      const desc=(permanent?'常住 '+permanent+' 只。'+(level?'另有 '+R.capacity(s,k)+' 个领养位。':'加盖新窝就能领养。'):'')+
        babies[k]+'长大要 '+a.days+' 天，喜欢吃'+label(a.food)+'。';
      const summary='<div data-pen-kind="'+k+'">'+cover(house(k),floorName(s,k)+' · '+family.length+' / '+cap+' 只',desc,tally(family.length,cap))+'</div>';
      const add=vacant?btn('ranchAdopt','接'+babies[k]+(price?' · '+price+' 金币':' · 免费'),'primary',k):'';
      const expand=!level&&k==='hen'?'免费加盖 · 再住 2 只':'扩到 '+(cap+2)+' 只';
      page('pen',a.house,summary+familyCare(s,k)+controls(add,R.upgradeCost(s,k)?btn('ranchUpgrade',expand,vacant?'soft':'primary',k):'',
        ready&&!shared(k)?btn('ranchCollectAll','收下 '+ready+' 份','primary',k):'')+
        (list?grid(list):p('干草晒得松松软软，等第一只'+babies[k]+'来睡。'))+
        hint('领养的幼崽长大后，'+period(a.period)+'产出'+yieldText(k)+'，最多存三轮。'+
          (shared(k)?'':'每轮加餐一次，能多收 1 份。')+source(k))+
        controls(back(),btn('warehouse','仓库'),castleLink(),btn('close','去看看它们','sub')));
    }
    function ranchUpgrade(k){
      if(!R.ids.includes(k))return;
      const s=state(),a=R.animals[k],level=R.level(s,k),items=R.upgradeCost(s,k);
      if(!items)return pen(k);
      const ok=R.afford(s,items),cap=R.room(s,k)+2,open=R.penOpen(s,k);
      const phrase=level?'保留现在的小伙伴，再给两只'+babies[k]+'腾出地方。':
        (R.adoptPrice(s,k)?'接一只'+babies[k]+'要 '+R.adoptPrice(s,k)+' 金币。':'第一只小鸡免费。')+'长大后，'+period(a.period)+'能收'+yieldText(k)+'。';
      page('ranchUpgrade',open?'给'+a.house+'扩建':'搭一座'+a.house,
        cover(house(k),levels[level+1]+' · 能住 '+cap+' 只',phrase,tally(level+1,a.costs.length,'levels'))+
        cost(s,items)+controls(btn('ranchBuild',open?'动手扩建':'动手搭窝','primary',k,!ok),!ok?ranchLink():'')+
        controls(open?toPen(k):back(),works(),shop()));
    }
    function ranchBuild(k){
      if(!R.ids.includes(k)||!R.upgrade(state(),k))return failure();
      done('chop',()=>pen(k),R.animals[k].house+'盖好了，能住 '+R.room(state(),k)+' 只。');
    }
    function ranchAdopt(k){
      if(!R.ids.includes(k))return;
      const s=state(),a=R.animals[k],price=R.adoptPrice(s,k),ok=s.coins>=price;
      if(!R.level(s,k)||R.family(s,k).length>=R.room(s,k))return pen(k);
      page('ranchAdopt','接一只'+babies[k],cover(youngest[k]||k,a.house+'的新伙伴',greetings[k][0])+
        field('给它取个名字','', '留空也有小名')+
        hint('过 '+a.days+' 个清晨就能长大。'+(price?'你有 '+s.coins+' 金币。':'邻居把它送给了你。'))+
        controls(btn('ranchBring',price?'花 '+price+' 金币带回家':'免费带回家','primary',k,!ok),ok?'':btn('toMarket','去卖收成','soft','sell'),toPen(k)));
    }
    function ranchBring(k){
      if(!R.ids.includes(k))return;
      const b=R.adopt(state(),k,input());
      if(!b)return failure();
      done(sounds[k],()=>herd(b.id),b.name+'住进了'+R.animals[k].house+'。');
    }
    function herd(id){
      if(state().place!=='ranch')return at(()=>herd(id));
      const s=state(),b=R.find(s,+id);if(!b)return ranch();
      const k=b.kind,a=R.animals[k],adult=grown(s,b),d=waiting(s,b),fed=b.fed===s.day,food=R.amount(s,a.food);
      const fixed=resident(b),n=R.available(s,b);
      const desc=adult?(fixed?(k==='hen'?'每天和鸡群一起下蛋。':'和伙伴一起在松土里找菌子。'):
        n?'攒了 '+n+' 份'+productName(k)+'，现在可以收取。':'再过 '+d+' 天可以收取'+productName(k)+'。'):'再过 '+d+' 个清晨长大。';
      const about=(fixed?'常住伙伴':'第 '+b.born+' 天到家')+' · '+(adult?a.name:babies[k]);
      const first=b.first?'第一次收获 · 第 '+b.first+' 天':b.last?'上一次收获 · 第 '+b.last+' 天':
        fixed?'第一次收获 · 常住伙伴一起收取，不单记日子。':'第一次收获 · 等你亲手来收';
      const profile=cover(heroPic(b,adult),about,desc,!adult&&!fixed?tally(Math.max(0,a.days-d),a.days):'')+
        '<div class="ranch-memory" data-herd-id="'+b.id+'">'+item('journal')+first+'</div>';
      const grain=R.acceptsGrain(k);
      const next=fixed?hint('它会一直住在这里，可以给它改个小名。')+familyCare(s,k):
        adult?(n&&k!=='pig'?stock({[a.product]:n}):'')+hint('长大后'+period(a.period)+'收一份，最多攒三轮。'+source(k))+
          (shared(k)?'':adultMeal(s,b,false))+
        controls(shared(k)?pickUp(s,k):n?btn('ranchCollect','收下 '+n+' 份','primary',id):'',btn('ranchOffer','看看谁想接它','soft',id)):
        p((grain?label(a.food)+'和混合饲料任选一种。':'')+'每天加餐一次，能早一天长大。不喂也会好好长大。')+
        controls(btn('ranchFeed',fed?'今天吃过了':'喂一份'+label(a.food)+' · 有 '+food+' 份','primary',id,fed||!food),
          grain&&!fed?btn('ranchGrain','喂一份饲料 · 有 '+s.granary.stock+' 份','soft',id,!s.granary.stock):'')+
        (!fed&&(!food||grain&&!s.granary.stock)?controls(!food?btn('travel','回小院种菜','sub','yard'):'',
          grain&&!s.granary.stock?btn('mill','去磨坊做饲料','sub'):''):'');
      page('herd',b.name,profile+p(greetings[k][adult?1:0])+next+
        controls(toPen(k),btn('ranchRename','改个小名','sub',id),btn('close','去看它','sub')));
    }
    function ranchRename(id){
      const b=R.find(state(),+id);if(!b)return;
      page('ranchRename','换个小名',field('叫它什么好？',b.name,'小名')+
        controls(btn('ranchNamed','就叫这个','primary',b.id),btn('herd','再想想','sub',b.id)));
    }
    function ranchNamed(id){
      if(!input()){flash('先写下一个名字吧。');return}
      if(R.rename(state(),+id,input()))done('pet',()=>herd(id));
      else flash('换个小名试试。');
    }
    function ranchFeed(id,food){
      const s=state(),b=R.find(s,+id);if(!b||resident(b)||!R.feed(s,b.id,food))return failure();
      done(sounds[b.kind],()=>herd(b.id),b.name+(R.grown(s,b)?'长大了！':'吃饱了，能早一天长大。'));
    }
    function ranchCollect(id,quick=false){
      const b=R.find(state(),+id);if(!b)return;
      if(resident(b)||shared(b.kind))return pen(b.kind);
      const reward=R.collect(state(),+id);if(!reward)return R.available(state(),b)?noSpace():failure();
      done('harvest',quick?ranchRound:()=>herd(id),amount(reward)+'已入库。');
    }
    function ranchCollectAll(k){
      if(shared(k))return pen(k);
      const s=state(),reward=R.collectAll(s,k);if(!reward)return R.count(s,k)?noSpace():failure();
      done('harvest',()=>pen(k),amount(reward)+'已入库。'+(R.count(s,k)?'其余的等有空位再收。':''));
    }
    function ranchOffer(id){
      const s=state(),b=R.find(s,+id);if(!b||resident(b)||!R.grown(s,b))return;
      const [place,desc]=home[b.kind],a=R.animals[b.kind],name=html(b.name);
      page('ranchOffer','给它找个新家',cover(b.kind,place,desc)+p('邻居愿意用这些东西，换你把'+name+'托付给他们。')+
        stock(a.gift)+p('<strong>确认后，'+name+'会永久离开牧场，空出一个位置。</strong>')+
        (b.meal?.extra?p('还没领的加餐收成也会随它离开。'):'')+
        (R.available(s,b)?controls(shared(b.kind)?pickUp(s,b.kind):btn('ranchCollect','先收下攒好的'+productName(b.kind),'soft',b.id)):'')+
        controls(btn('herd','留下来陪我','primary',b.id),btn('ranchRelease','确认送去新家','soft',b.id)));
    }
    function ranchRelease(id){
      const s=state(),b=R.find(s,+id);if(!b||resident(b))return;
      const reward=R.release(s,b.id);if(!reward)return failure();
      done('welcome',()=>page('ranchSent','在新家安顿好了',
        cover(b.kind,html(b.name)+'搬到了'+home[b.kind][0],'邻居捎来了回礼。')+
        stock(reward)+controls(toPen(b.kind),ranchLink(),castleLink())));
    }
    function ranchStock(){
      const s=state();
      const list=Object.entries(sites).map(([k,[site,name]])=>pick('worksSite',site,k,
        label(k)+' · '+R.amount(s,k)+' 份','到'+name+'看看')).join('');
      page('ranchStock','材料和来处',resources(s)+p('四处工地都能备料。要是赶着开工，也可以花高价买现成的。')+
        grid(list,'ranch-origins')+controls(works(),shop())+
        p('羊圈和羊驼舍都能剪毛，屋后草甸剪下的羊毛也能一起用。')+
        controls(btn('pen','去羊圈','soft','sheep'),btn('pen','去羊驼舍','soft','alpaca'),btn('toMarket','卖收成','soft','sell'))+
        controls(back(),castleLink(),btn('terrace','开垦梯田')));
    }
    // 同一张图既能点亮已建成的房子，也能在建造和搬家时预览位置。
    function blueprint(s,id=''){
      const slots=R.castle(s),from=slots.indexOf(id),moving=from>=0&&!!id;
      const areas=slots.map((old,i)=>{
        const key=old||i;
        const blocked=id&&(moving?i===from:!!old);
        const label=old?R.plans[old].name:id?'放在这里':'空地';
        const title=old&&moving&&i!==from?'调换 · '+label:label;
        const sub=slotNames[i]+(old&&R.ready(s,old)?' · 有礼物':'');
        const tag=old?item(old):'<i aria-hidden="true">＋</i>';
        return btn(id?'castleSet':old?'castlePlan':'castleEmpty',tag+'<b>'+title+'</b>'+small(sub),
          'castle-slot'+(old?' built':'')+(old&&R.ready(s,old)?' fresh':''),id?id+'-'+i:key,!!blocked);
      }).join('');
      return '<div class="castle-board">'+areas+'</div>';
    }
    function castle(){
      if(state().place!=='ranch')return at(castle);
      const s=state(),n=built(s),slots=R.castle(s),a=s.ranch;
      const unbuilt=R.buildings.filter(k=>!slots.includes(k));
      const plans=unbuilt.map(k=>pick('castlePlan',k,k,R.plans[k].name,R.afford(s,R.plans[k].cost)?'可动工':'看看材料')).join('');
      const gifts=slots.filter(k=>k&&R.ready(s,k)).length;
      const intro='<div class="castle-title">'+item('pennant')+'<div><b>'+html(a.name)+'</b>'+small('盖好 '+n+' / 6 座'+(gifts?' · 有 '+gifts+' 份礼物':''))+'</div>'+btn('castleName','改名字','soft')+'</div>';
      const party=R.party(s);
      const ready=R.complete(s)?controls(btn('castleFlag','换面旗帜'),btn('castleParty',party?'送朋友们回家':'开一场宴会','primary',party?'end':'start')):'';
      page('castle','我的城堡',intro+blueprint(s)+controls(btn('charter','星穗开拓册'),btn('warehouse','仓库'),btn('haul','运货'))+
        (gifts?controls(btn('castleCollect','收下 '+gifts+' 份礼物','primary')):'')+
        ready+(plans?'<h3>挑一张图纸</h3>'+grid(plans,'ranch-plans'):'')+
        hint('一到六号地在山坡上从左往右排开。点房子可以挪位置。'+(!R.complete(s)?'六座都盖好后，可以换旗帜、请朋友来做客。':'离开牧场时，大家会各自回家。'))+
        controls(back(),ranchLink(),workshopLink(),btn('close','去看看','sub')));
    }
    function castleEmpty(index){
      const s=state(),slots=R.castle(s),at=+index;
      if(slots[at]!==''||!slotNames[at])return;
      const plans=R.buildings.filter(k=>!slots.includes(k)).map(k=>pick('castlePlan',k+'-'+at,k,R.plans[k].name,R.afford(s,R.plans[k].cost)?'可动工':'看看材料')).join('');
      page('castleEmpty',slotNames[at]+'的空地',grid(plans)+controls(castleLink()));
    }
    function castlePlan(key){
      if(state().place!=='ranch')return at(()=>castlePlan(key));
      const [k,where]=key.split('-');if(!R.buildings.includes(k))return;
      const s=state(),plan=R.plans[k],slots=R.castle(s),i=slots.indexOf(k),ok=R.afford(s,plan.cost),fixed=slots[+where]==='';
      const action=i<0?cost(s,plan.cost)+controls(btn(fixed?'castleSet':'castleChoose',fixed?'在'+slotNames[+where]+'动工':'选个位置','primary',fixed?key:k,!ok),!ok?ranchLink():''):
        controls(btn('castleGather',R.ready(s,k)?'收下礼物':'今天收过了','primary',k,!R.ready(s,k)),btn('castleChoose','换个位置','soft',k),
          btn('improve','修缮 · '+Tiers.numeral[Tiers.level(s,k)]+' 级','soft',k));
      page('castlePlan',plan.name,cover(k,i<0?'还在图纸上':slotNames[i]+' · 已建好',plan.about)+
        p('建好后每天能收到'+amount(plan.reward)+'。')+action+
        controls(castleLink(),k==='windmill'?btn('mill','去磨坊做饲料'):k==='hall'?workshopLink():'',back()));
    }
    function castleChoose(k){
      if(!R.buildings.includes(k))return;
      const s=state(),moved=R.castle(s).includes(k);
      const word=moved?'点一块空地搬过去。选有房子的地方，两栋房子会互换位置。':'点一块空地开始建造。用掉'+amount(R.plans[k].cost)+'。';
      page('castleChoose','安放'+R.plans[k].name,p(word)+blueprint(s,k)+controls(castleLink(),btn('castlePlan','看图纸','sub',k)));
    }
    function castleSet(key){
      const [k,index]=key.split('-'),s=state(),to=+index;
      if(!R.buildings.includes(k)||!slotNames[to])return;
      const from=R.castle(s).indexOf(k);
      if(!(from<0?R.build(s,k,to):R.move(s,from,to)))return failure();
      done(from<0?'chop':'seed',castle,R.plans[k].name+(from<0?'建好了！':'搬到了'+slotNames[to]+'。'));
    }
    function castleGather(k){
      const reward=R.gather(state(),k);if(!reward)return R.ready(state(),k)?noSpace():failure();
      done('harvest',()=>castlePlan(k),'收到'+amount(reward)+'。');
    }
    function castleCollect(){
      const s=state(),total={};
      for(const k of R.buildings)if(R.ready(s,k)){
        const reward=R.gather(s,k);if(reward)for(const [key,n] of goods(reward))total[key]=(total[key]||0)+n;
      }
      const waiting=R.buildings.some(k=>R.ready(s,k));
      if(!goods(total).length)return waiting?noSpace():failure();
      const text=waiting?'仓库放不下的礼物还在城堡，腾出空位再来领。':'今天的礼物收好了。明天再来，门口又会有些新东西。';
      done('harvest',()=>page('castleBasket','城堡里的礼物',stock(total)+p(text)+controls(castleLink(),ranchLink(),btn('warehouse','仓库'))));
    }
    function castleName(){
      page('castleName','城堡叫什么？',field('写在城门上',state().ranch.name,'给城堡取名')+
        controls(btn('castleNamed','挂好名牌','primary'),castleLink()));
    }
    function castleNamed(){
      if(!input()){flash('先写下一个名字吧。');return}
      if(R.name(state(),input()))done('seed',castle);
      else flash('换个名字试试。');
    }
    function castleFlag(){
      const s=state();if(!R.complete(s))return;
      const choices=Object.entries(R.flags).map(([id,name])=>btn('castleHoist',name,'soft ranch-flag '+id,id,s.ranch.flag===id)).join('');
      page('castleFlag','风吹过塔尖',p('换一面喜欢的旗帜。以后回来，还能再换。')+controls(choices)+controls(castleLink()));
    }
    function castleHoist(k){
      if(R.flag(state(),k))done('seed',castle,'城堡上空飘着一面'+R.flags[k]+'的旗子。');
    }
    function castleParty(arg){
      const s=state();
      if(arg==='end'&&R.feast(s,false)){done('seed',close,'朋友们挥挥手，各自回家了。');return}
      if(arg!=='start'||!R.complete(s))return;
      const note=R.blocker(s);
      if(!R.canFeast(s)){
        page('castleParty','下回再聚',p(html(note))+controls(castleLink(),btn('friends','看看朋友们')));return;
      }
      if(!R.feast(s,true))return failure();
      S.stop();[s.x,s.y]=Valley.ground(s,800,643);S.fit();S.call();sync();view();Nature.play('bell');
      flash('欢迎来'+s.ranch.name+'做客。'+s.dog+'已经跑去迎接大家了。',3400);
    }
    return {ranch,pen,herd,ranchRound,roundJump,roundCare,roundGrain:id=>roundCare(id,'grain'),ranchGrain:id=>ranchFeed(id,'grain'),
      roundCollect:id=>ranchCollect(id,true),roundTreat:id=>treat(id,undefined,true),roundTreatGrain:id=>treat(id,'grain',true),
      ranchTreat:id=>treat(id),ranchTreatGrain:id=>treat(id,'grain'),
      ranchStock,ranchUpgrade,ranchBuild,ranchAdopt,ranchBring,ranchRename,ranchNamed,
      ranchFeed,ranchCollect,ranchCollectAll,ranchOffer,ranchRelease,castle,castleEmpty,castlePlan,castleChoose,
      castleSet,castleGather,castleCollect,castleName,castleNamed,castleFlag,castleHoist,castleParty};
  }
  window.RanchBook={create};
})();
