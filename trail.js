// 六一寻宝。只用现成山谷插画和图集。出发时记下图纸编号，途中读档不会换题。
(() => {
  'use strict';
  const F=window.Farm;
  const places=[
    ['yard','小院','门廊旁边种着菜，母鸡顺着一块窄木板回窝。',[
      ['小小守门员','kennel','金毛把一只旧鞋放在门口当枕头。谁一推门，它就先醒了。'],
      ['第七颗番茄','tomato','碗里明明只摘了六颗。篱笆外伸进来一只手，又偷偷放了一颗。'],
      ['咯咯声','chick','一只小鸡把跟在身后的影子当成了妹妹，走三步便停下来等一等。']]],
    ['brook','白桦溪桥','脚下的木板通往钟楼小镇。过桥前，左手边有个钓台。',[
      ['水面的句号','float','漂没动，蜻蜓倒是落在了漂尖上。一句没说完的话，终于有了句号。'],
      ['一只旧靴','boot','老乔把钓回来的旧靴装上泥，种了一棵特别神气的葱。'],
      ['鱼背上的光','carp','有人把手里的鱼放了回去。它甩甩尾巴，带走了一小片夕阳。']]],
    ['meadow','屋后草甸','绕到屋后，苹果落在草地上，远处有低低的牛铃。',[
      ['红围巾','calf','一头小牛从晾衣绳下穿过，出来时，脖子上多了一条红围巾。'],
      ['一口苹果','apple','最圆的苹果上有小小的牙印。树下的松鼠把脸埋在了尾巴里。'],
      ['云朵的边角','wool','篱笆上挂着一小撮羊毛。傍晚路过的时候，已经被鸟儿衔走了。']]],
    ['wood','松影林','树影遮着一口清潭，长椅旁常能捡到牛肝菌。',[
      ['松风邮票','mushroom','一枚小蘑菇从落叶里探出头，伞沿上还粘着一小片松针。'],
      ['绿薄荷','mint','有人把一片薄荷夹进书里。后来每次翻到这一页，都是清凉的夏天。'],
      ['长椅的另一头','bench','金毛费了好大劲爬上长椅，等你坐好，才把头搁到你膝盖上。']]],
    ['lake','星镜湖','旧船屋前挂着小旗，从码头能望见水面上的星星。',[
      ['一张旧船票','boat','潮气把船票的四角都卷起来了，背面铅笔写的日期却很清楚。'],
      ['最小的乘客','cygnet','小天鹅追着船桨的涟漪游，一路跟到了浅滩才肯掉头。'],
      ['星星落脚处','scope','你指给金毛看天上的星星，它却只顾追水里那些会跑的。']]],
    ['village','钟楼小镇','站在报时的钟楼下，左手能买种子，右手能找木匠。',[
      ['赶集日','hamper','薇拉先把最圆的蛋装进篮里，又往每个空隙塞了一颗草莓。'],
      ['磨过的斧柄','axe','斧柄上有几道浅浅的刻痕。奥托说，那是他小时候学着刻自己的名字。'],
      ['面包香','bun','顺着香味拐过两个街角。果然，第一屉面包恰好出炉。']]],
    ['garden','山坡花园','一扇旧门，一道石墙，山坡上有个给苹果树留的位置。',[
      ['耳朵露出来了','hare','野兔躲在一朵花后面，一双耳朵却把自己出卖了。'],
      ['第一阵花雨','blossom','风停下以后，小路上多了一串粉白的脚印。'],
      ['隔着石墙','deer','石墙那边的小鹿抬头看你。你也不动，直到它先眨了一次眼。']]],
    ['wheat','金穗麦坡','两列麦垄，中间一条窄路，远远看得见转动的风叶。',[
      ['麦穗书签','wheat','把一支穗子夹进书里，翻到哪一页，秋天就停在哪一页。'],
      ['风车慢了一拍','windmill','傍晚风小了。最后一点面粉落进袋子，磨坊也该关门了。'],
      ['草垛旁的午觉','hay','小狗醒来后打了两个滚。背上沾的草屑，比睡前还多。']]]
  ];
  const props={
    well:'水井',kennel:'狗窝',roseGate:'花门',lantern:'路灯',hive:'蜂箱',bench:'长椅',wheelbarrow:'花车',
    house:'小屋',boat:'木船',handcart:'推车',windmill:'风车',fountain:'喷泉',coop:'鸡舍',axe:'斧头',
    honey:'蜂蜜',apple:'苹果',daisies:'雏菊',mint:'薄荷',wheat:'麦穗',shell:'贝壳',mushroom:'蘑菇',
    carrot:'胡萝卜',pumpkin:'南瓜',grape:'葡萄',sunflower:'向日葵',strawberry:'草莓',tomato:'番茄',
    basket:'菜篮',seedBag:'种子袋',mail:'信封',alarm:'闹钟',camera:'相机',rod:'鱼竿',boot:'旧靴'
  };
  const icons=Object.keys(props);
  const gifts=['apple','egg','berry','mint','carrot','mushroom','milk'];
  const create=()=>({rounds:0,hard:0,book:Array(places.length*3).fill(0),active:null,last:-1,giftDay:0});
  const count=s=>s.trail?.rounds||0;
  const got=s=>s.trail.book.filter(Boolean).length;
  const headline=s=>s.trail?.active?'还有一只宝盒没拆开':'找到 '+count(s)+' 次 · '+got(s)+' / 24 枚贴纸';
  const area=n=>Math.floor(n/3);
  const sticker=n=>places[area(n)][3][n%3];
  const valid=(n,cap)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const reward=s=>gifts[Math.floor(F.chance(s.day,877)*gifts.length)];
  const nowGift=s=>s.trail.giftDay!==s.day&&s.bag[reward(s)]<100000000;
  function validate(raw,s){
    const a=create(),check=ok=>{if(!ok)throw Error('寻宝图的记录不完整。')};
    check(raw&&valid(raw.rounds,100000000)&&valid(raw.hard,raw.rounds)&&valid(raw.giftDay,s.day));
    check(Array.isArray(raw.book)&&raw.book.length===a.book.length&&raw.book.every(d=>valid(d,s.day))&&
      raw.book.filter(Boolean).length===Math.min(raw.rounds,a.book.length));
    check(raw.rounds?valid(raw.last,a.book.length-1)&&raw.book[raw.last]:raw.last===-1&&!raw.giftDay);
    if(raw.active!==null){
      const q=raw.active;
      check(q&&valid(q.seed,2147483647)&&valid(q.prize,a.book.length-1)&&valid(q.step,7)&&valid(q.season,3)&&
        ['easy','logic'].includes(q.mode)&&typeof q.hint==='boolean'&&(!raw.book[q.prize]||raw.rounds>=a.book.length));
      const {seed,prize,mode,season,step,hint}=q;a.active={seed,prize,mode,season,step,hint};
    }
    return Object.assign(a,{rounds:raw.rounds,hard:raw.hard,last:raw.last,giftDay:raw.giftDay,book:raw.book.slice()});
  }
  function random(seed){
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  function shuffled(items,r){
    const out=items.slice();
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(r()*(i+1));[out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function start(s,mode,rng=Math.random){
    const a=s.trail,seed=Math.floor(rng()*2147483648);
    if(a.active||a.rounds>=100000000||!['easy','logic'].includes(mode)||!valid(seed,2147483647))return false;
    const open=a.book.map((d,i)=>!d||a.rounds>=a.book.length?i:-1).filter(i=>i>=0);
    const away=open.filter(i=>area(i)!==area(a.last));
    const prize=shuffled(away.length?away:open,random(seed))[0];
    a.active={seed,prize,mode,season:F.season(s.day),step:0,hint:false};return true;
  }

  // 在九宫格上出题。两条线索单看都至少能指向两处，叠起来只能有一个答案。
  const row=i=>Math.floor(i/3),col=i=>i%3;
  const cells=[0,1,2,3,4,5,6,7,8];
  const conditions=[
    ['和@在同一排',(x,a)=>row(x)===row(a)],
    ['和@在同一列',(x,a)=>col(x)===col(a)],
    ['比@靠左',(x,a)=>col(x)<col(a)],
    ['比@靠右',(x,a)=>col(x)>col(a)],
    ['在@上方的行里',(x,a)=>row(x)<row(a)],
    ['在@下方的行里',(x,a)=>row(x)>row(a)],
    ['紧挨@，只算上下左右',(x,a)=>Math.abs(row(x)-row(a))+Math.abs(col(x)-col(a))===1],
    ['和@斜着相邻',(x,a)=>Math.abs(row(x)-row(a))===1&&Math.abs(col(x)-col(a))===1],
    ['与@之间隔着一排',(x,a)=>Math.abs(row(x)-row(a))===2],
    ['与@之间隔着一列',(x,a)=>Math.abs(col(x)-col(a))===2]
  ];
  const test=(i,[a,k])=>conditions[k][1](i,a);
  const candidates=pair=>cells.filter(i=>pair.every(([a])=>a!==i)&&pair.every(q=>test(i,q)));
  const pairs=[];
  function possible(i){
    if(pairs[i])return pairs[i];
    const clues=[];
    cells.forEach(a=>{
      if(i===a)return;
      conditions.forEach(([,match],k)=>{if(match(i,a))clues.push([a,k])});
    });
    const both=[];
    for(const a of clues)for(const b of clues){
      if(a[0]>=b[0]||a[1]===b[1])continue;
      const available=cells.filter(n=>n!==a[0]&&n!==b[0]);
      if(available.filter(n=>test(n,a)).length<2||available.filter(n=>test(n,b)).length<2)continue;
      if(candidates([a,b]).length===1)both.push([a,b]);
    }
    pairs[i]=both;return both;
  }
  function puzzle(s){
    const a=s.trail.active;if(!a)return null;
    const r=random(a.seed^0xf1c9),where=area(a.prize);
    const scenes=shuffled([where,...shuffled(places.map((_,i)=>i).filter(i=>i!==where),r).slice(0,2)],r);
    const board=shuffled(icons,r).slice(0,9),find=shuffled(cells,r).slice(0,3);
    const hints=find.map(i=>{
      const all=possible(i);
      return all[Math.floor(r()*all.length)];
    });
    const order=shuffled(find,r),pattern=Math.floor(r()*3);
    const [x,y,z]=order.map(i=>props[board[i]]);
    const sentence=[
      x+'和'+z+'分别在两头，'+x+'要排在'+z+'之前。',
      y+'紧跟在'+x+'后面，'+z+'不排第一。',
      z+'排在'+y+'后面，'+x+'排在'+y+'前面。'
    ][pattern];
    return {where,scenes,board,find,hints,order,sentence,pattern,answer:[where,...find,...order][a.step]};
  }
  function choose(s,step,i){
    const a=s.trail.active;
    if(!a||a.step!==step||a.step>=7||!valid(i,8)||puzzle(s).answer!==i)return false;
    a.step++;a.hint=false;return true;
  }
  function help(s){
    const a=s.trail.active;
    if(!a||a.step>=7)return false;
    a.hint=true;return true;
  }
  function finish(s){
    const t=s.trail,a=t.active;
    if(!a||a.step!==7||t.rounds>=100000000)return false;
    const prize=a.prize,first=!t.book[prize],gift=nowGift(s)?reward(s):'';
    if(gift){s.bag[gift]++;t.giftDay=s.day}
    if(first){
      t.book[prize]=s.day;
      F.note(s,'和'+s.dog+'在'+places[area(prize)][1]+'找到「'+sticker(prize)[0]+'」贴纸。');
    }
    t.rounds++;if(a.mode==='logic')t.hard++;
    t.last=prize;t.active=null;
    return {prize,first,gift};
  }
  const suffix=['','-autumn','-winter','-spring'];
  const bg=(i,season)=>'style="--sniff:url(assets/'+places[i][0]+suffix[season]+'.webp)"';
  const small=t=>'<small>'+t+'</small>';
  const p=t=>'<p>'+t+'</p>';
  function book(ui,state){
    const {show,controls,item,btn,sync,html,flash}=ui;
    const page=(id,label,body,extra='')=>show(id,label,body,'wide-page sniff-page '+extra);
    const home=()=>btn('trail','回寻宝图','sub');
    const album=()=>btn('trailAlbum',item('journal')+'贴纸册');
    const caption=s=>nowGift(s)?'今天第一只宝盒还带一份食材。':'今天的食材已收好，还能继续找贴纸。';
    const stickerArt=n=>'<div class="sniff-sticker tone-'+(n%4)+'">'+item(sticker(n)[1])+'</div>';
    const prize=(n,day)=>'<div class="sniff-prize">'+stickerArt(n)+'<div><b>'+sticker(n)[0]+'</b>'+
      small(places[area(n)][1]+' · 第 '+day+' 天找到')+p(sticker(n)[2])+'</div></div>';
    function trail(){
      const s=state(),t=s.trail;
      if(t.active)return turn();
      page('trail',s.dog+'寻宝','<div class="sniff-head" '+bg(t.last<0?0:area(t.last),F.season(s.day))+'>'+item('dog')+
        '<div><b>跟着鼻尖去探险</b>'+small('找到 '+t.rounds+' 次 · '+got(s)+' / 24 枚贴纸')+'</div></div>'+
        '<div class="sniff-mode">'+
        btn('trailStart',item('compass')+'<span><b>轻松找一找</b>'+small('照图找出三个物件，再按图开盒。')+'</span>','sniff-card','easy')+
        btn('trailStart',item('tackle')+'<span><b>推理小侦探</b>'+small('读两条位置线索，推断藏点和开锁顺序。')+'</span>','sniff-card','logic')+'</div>'+
        p('走错了可以再试。随时能问'+html(s.dog)+'，中途关掉也会记住找到哪儿。')+
        small(caption(s))+controls(album(),btn('journal','山谷手记','sub')));
    }
    function trailStart(mode){
      if(start(state(),mode)){sync();Nature.play('pet')}
      trail();
    }
    function turn(){
      const s=state(),a=s.trail.active,q=puzzle(s);
      if(!a)return trail();
      const n=a.step,easy=a.mode==='easy',action=(i,label,cls,off=false)=>
        btn('trailTap',label,cls+(a.hint&&i===q.answer?' pointed':''),n+':'+i,off);
      const foot=controls(n===7?'':btn('trailHelp',item('dog')+'给点提示','soft','',a.hint),
        btn('close','下回接着找','sub'),n===7?'':btn('trailCancel','换一轮','sub'));
      const cue=(t,pic='dog')=>'<div class="sniff-clue">'+item(pic)+'<span>'+t+'</span></div>';
      if(!n){
        const map=q.scenes.map(i=>action(i,'<span '+bg(i,a.season)+'></span><b>'+places[i][1]+'</b>','sniff-map')).join('');
        page('trailMap','一 · 辨认地点',cue(places[q.where][2])+'<div class="sniff-sites">'+map+'</div>'+
          p(a.hint?html(s.dog)+'把爪子按在了'+places[q.where][1]+'上。':'哪一幅画里藏着这条线索？')+foot);return;
      }
      if(n<=3){
        const id=q.board[q.answer],pair=q.hints[n-1];
        const words=pair.map(([v,k])=>conditions[k][0].replace('@',props[q.board[v]])).join('，');
        const lead=easy?cue('找一找「'+props[id]+'」，碰一碰它。',id):
          '<div class="sniff-clue">'+pair.map(([i])=>item(q.board[i])).join('')+'<span>'+words+'。'+small('提到的两件物品只作参照。')+'</span></div>';
        const areaName=places[q.where][1];
        const board=q.board.map((key,i)=>{
          const picked=q.find.slice(0,n-1).includes(i);
          return action(i,item(key)+'<small>'+(picked?'✓ ':'')+props[key]+'</small>','sniff-object pos-'+(key.length%3)+(picked?' picked':''),picked);
        }).join('');
        const next=a.hint?cue('看看第 '+(row(q.answer)+1)+' 排、第 '+(col(q.answer)+1)+' 列的'+props[id]+'。',id):'';
        page('trailFind','二 · '+areaName+'　'+n+' / 3','<div class="sniff-layout"><div class="sniff-left">'+
          lead+next+'</div><div class="sniff-board" '+bg(q.where,a.season)+'>'+board+'</div>'+foot+'</div>','sniff-find');return;
      }
      if(n<7){
        const lead=easy?q.order.map(i=>props[q.board[i]]).join(' → '):q.sentence;
        const steps=q.order.map((i,k)=>'<span>'+(k<n-4?item(q.board[i]):k+1)+'</span>').join('');
        const buttons=q.find.map(i=>action(i,item(q.board[i])+props[q.board[i]],'sniff-piece',q.order.slice(0,n-4).includes(i))).join('');
        page('trailLock','三 · 宝盒上的暗号',cue(lead,'storeBox')+
          '<div class="sniff-slots">'+steps+'</div><div class="sniff-sites">'+buttons+'</div>'+
          p(a.hint?'下一件是'+props[q.board[q.answer]]+'。':'从左到右，依次按下三个图案。')+foot);return;
      }
      page('trailChest','找到了！','<div class="sniff-head" '+bg(q.where,a.season)+'>'+item('storeBox')+
        '<div><b>一只小木盒</b>'+small('盖子上还有'+html(s.dog)+'的爪印。')+'</div></div>'+
        p('三声轻响。锁扣松开了。')+controls(btn('trailOpen','打开宝盒','primary')));
    }
    function trailTap(key){
      const [step,i]=key.split(':').map(Number),s=state();
      if(choose(s,step,i)){sync();Nature.play('nibble');turn()}
      else if(s.trail.active?.step===step)flash('再看看线索，'+s.dog+'还在等你。',1300);
    }
    function trailHelp(){
      if(help(state())){sync();Nature.play('pet');turn()}
    }
    function trailCancel(mode){
      const s=state();
      if(mode==='yes'){
        if(s.trail.active?.step===7)return turn();
        s.trail.active=null;sync();trail();return;
      }
      page('trailCancel','换张寻宝图？',p('这轮找到的线索会放回去。已经收好的贴纸和故事都还在。')+
        controls(btn('trail','继续这一轮','primary'),btn('trailCancel','换一轮','soft','yes')));
    }
    function trailOpen(){
      const s=state(),o=finish(s);if(!o)return;
      sync();Nature.play('bell');
      page('trailPrize',o.first?'新贴纸 · '+got(s)+' / 24':'熟悉的老朋友',prize(o.prize,s.trail.book[o.prize])+
        (o.gift?'<div class="sniff-clue">'+item(o.gift)+'今天第一只宝盒，多带回一份'+F.data[o.gift].name+'。</div>':p('今天的探险还可以继续。'))+
        controls(btn('trail','再找一轮','primary'),album(),btn('close','回山谷','sub')));
    }
    function trailAlbum(k){
      const s=state(),t=s.trail,i=k!==''&&valid(+k,7)?+k:Math.max(0,area(t.last));
      const tabs=places.map(([place,label],j)=>btn('trailAlbum',label,j===i?'primary':'soft',j)).join('');
      const sheets=places[i][3].map((q,j)=>{
        const id=i*3+j,d=t.book[id];
        return d?prize(id,d):'<div class="sniff-prize empty">'+item('storeBox')+small('空着一页，留给下一次发现。')+'</div>';
      }).join('');
      page('trailAlbum',s.dog+'寻宝 · '+got(s)+' / 24','<div class="sniff-tabs">'+tabs+'</div>'+sheets+
        small('共 '+t.rounds+' 轮，其中推理寻宝 '+t.hard+' 轮。')+controls(home(),btn('close','合上册子','sub')));
    }
    return {trail,trailStart,trailTap,trailHelp,trailCancel,trailOpen,trailAlbum};
  }
  window.Trail={create,validate,count,got,headline,places,props,puzzle,candidates,start,choose,help,finish,book};
})();
