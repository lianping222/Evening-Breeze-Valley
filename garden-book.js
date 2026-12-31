// 入口共用手记和花园里的树。不同玩法的信分别保存，不要求选定一种身份。
(() => {
  'use strict';
  const F=window.Farm,G=window.Garden,S=window.Scene;
  function create(ui,state,actions){
    const {$,btn,item,html,controls,show,close,flash,sync,travel,row,view,rest}=ui;
    const p=x=>'<p>'+x+'</p>';
    const back=()=>btn('garden','回到花园手记','sub');
    const field=(label,k,placeholder,max)=>'<label class="garden-field">'+label+'<input id="'+k+'" type="text" placeholder="'+placeholder+'" maxlength="'+max+'" autocomplete="off"></label>';
    const here=act=>state().place==='garden'?act():travel('garden',act);
    const scenic=(s,id,heading,caption)=>'<div class="garden-card season-'+F.season(s.day)+'">'+item(id)+
      '<div><b>'+heading+'</b><small>'+caption+'</small></div></div>';
    const date=d=>F.seasonName(d)+' · 第 '+d+' 天';
    const lightsLabel=()=>F.night(state())>.55?'去看树下的灯':'去树下走走';
    const lightsTime=s=>F.night(s)>.55?'':p('谷里 19:30 左右，树下就能看见灯光。离那时还有'+F.realTime(F.until(s,1170))+'。');
    function excuse(s){
      const visitor=Friends.visitor(s);
      if(Friends.festival(s))return p('朋友们在溪桥看灯，清晨五点散场。')+controls(btn('travel','去看灯','soft','brook'));
      if(s.guest)return p(F.friend(s,s.guest)+'还在家里等你吃饭。')+controls(btn('cook','回家开饭'));
      if(visitor)return p(F.friend(s,visitor)+'正在小院等你收礼。')+controls(btn('travel','去院门口','soft','yard'));
      if(Friends.together(s))return p('上午约了老乔钓鱼。离中午还有'+F.realTime(F.until(s,720))+'。')+controls(btn('travel','去溪桥','soft','brook'));
      return '';
    }
    const ribbon={sun:'麦穗黄',rose:'晚霞红',sky:'溪水蓝'};
    function garden(){
      const s=state(),g=s.garden,d=G.age(s),near=s.place==='garden';
      const ready=G.ids.filter(id=>G.ready(s,id)).length;
      const main=(act,label,id='')=>btn(act,label,'primary',id);
      const pages=G.ids.reduce((n,k)=>n+g.pages[k],0);
      const links='<div class="tiles garden-links">'+
        [['wishes','mail','各自的心愿',ready?ready+' 条心愿有新信':pages?'读过 '+pages+' 封信':'六种过日子的方法'],
         ['layout','seat','布置花园',g.layout.filter(Boolean).length+' 件摆设 · 能搬动'],
         ['wild','hare','林间访客',g.hare.concat(g.deer).filter(Boolean).length+' / 8 幅小画'],
         ['treeBook','journal','树的年轮',g.opened?'再读那封信':g.planted?'种于第 '+g.planted+' 天':'门背后的刻痕']]
        .map(([act,pic,title,sub])=>btn(act,item(pic)+'<span>'+title+'<small>'+sub+'</small></span>','tile')).join('')+'</div>';
      let head,caption,word,cta=[];
      if(!g.planted){
        head='松影林的另一边';caption='一棵树，一年后的一封信';
        word=html(s.dog)+'把鼻尖伸进半开的门缝。石墙下放着一棵小树苗，根上还裹着湿布。纸条上写着，“挑个看得见钟楼的地方吧。”';
        cta.push(main(near?'plantTree':'toGarden',near?'给花园取个名字':'跟着'+html(s.dog)+'去看看'));
      }else{
        head=html(g.name);caption=d?'第 '+g.planted+' 天种下 · 已过 '+d+' 天':'今天刚种下';
        if(!g.first&&d>=G.flowerAge){
          word='枝头挤满了花苞，碰一碰最低的那枝。第一场花一直等着你。';
          cta.push(main('flowerDay','去看第一场花'));
        }else if(!g.opened&&d>=G.year){
          word='石墙上多了一枚爪印。那封一年前的信，还好好地躺在石缝里。';
          cta.push(main('readYear','取出那封信'));
        }else if(!g.fruit&&d>=G.fruitAge){
          word='枝头有两颗熟苹果。小一点的那颗挨着大一点的，太阳把它们晒得暖暖的。';
          cta.push(main('appleDay','去摘第一对苹果'));
        }else if(!g.ribbon&&d>=3){
          word='新枝已经高过'+html(s.dog)+'的耳朵。邻居捎来了三条旧布，想请你替风挑个颜色。';
          cta.push(main('ribbon','去系一条布带'));
        }else if(d<G.flowerAge){
          word=(d<3?'今天的树苗，刚好够'+html(s.dog)+'凑近闻一闻。':'站在树下，能听见布条在叶子间轻轻地响。')+
            '再过 '+(G.flowerAge-d)+' 个清晨就能看花。忙自己的事，树会自己长。';
        }else{
          word=d<G.fruitAge?'再过 '+(G.fruitAge-d)+' 个清晨能摘到第一对苹果。':d<G.year?'再过 '+(G.year-d)+' 个清晨，就能读到种树那天留给自己的信。':'又是一年。'+html(s.dog)+'已经记住了这条路，一到门口，就回头等你。';
        }
        if(g.first&&d>=G.fruitAge&&g.lastApple!==s.day&&(g.fruit||!cta.length))cta.push(main('appleDay','摘苹果'));
        if(d>=G.year&&!g.opened&&!g.first)cta.push(btn('readYear','取出那封信'));
        if(!near)cta.push(btn('travel','去花园','soft','garden'));
        if(d>=G.flowerAge&&g.first)cta.push(btn('flowerDay','再看花开'));
      }
      if(near)cta.push(btn('close','随便走走'));
      if(G.party(s))cta.push(btn('tea','送朋友们回家','soft','end'));
      const label=g.badge?' · '+G.paths[g.badge].honor:'';
      const markers=g.planted?'<div class="tree-steps">'+[['树苗',1],['系布带',g.ribbon],['花开',g.first],['初果',g.fruit],['一年',g.opened]]
        .map(([name,ok])=>'<span class="'+(ok?'done':'')+'">'+name+'</span>').join('')+'</div>':'';
      show('garden','等一树花开',scenic(s,G.tree(s),head,caption)+markers+p(word)+controls(...cta)+links+
        '<small class="garden-sign">'+html(s.name)+label+'</small>'+controls(btn('journal','山谷手记','sub'),btn('map','展开地图','sub')),'wide-page garden-page');
    }
    function plantTree(){
      if(state().place!=='garden'||state().garden.planted)return;
      show('plantTree','门背后的刻痕',p('奥托说，小时候他们每年都在门上量一次身高。你也可以留下一封信，等谷里过完一年，再回来拆开。')+
        field('给这座花园起个名字','gardenName','晚风花园',10)+
        field('给一年后的自己留一句话','myLetter','一年后的我，还记得今天把树种在这里的心情吗？',60)+
        p('都可以留空。信会随存档保存。山谷里一年有 '+G.year+' 天，树会陪你走过四季。')+controls(back(),btn('sowTree','种下苹果树','primary')));
    }
    function sowTree(){
      const s=state();
      if(!G.plant(s,$('#gardenName').value,$('#myLetter').value))return;
      close();S.gardenMoment('plant');Nature.play('seed');sync();
      flash('信藏好了。'+s.dog+'在新土上印了个小爪印。',3400);
    }
    function treeBook(){
      const s=state(),g=s.garden,d=G.age(s);
      const page=(pic,name,body,action='')=>row(item(pic),name,body,action);
      const disabled='日子照常过，晚点来也赶得上。';
      show('treeBook','树的年轮',p('门背后，最高的一道刻痕旁写着奥托的名字。'+(g.opened?'下边多了你的名字和一枚小小的爪印。':'他承认当时踮了脚。'))+
        page('sapling','一 · 把信藏好',g.planted?date(g.planted)+'，和'+html(s.dog)+'种下第一棵树。':'带上金毛，去找门边的树苗。',g.planted?'':btn('toGarden','去花园'))+
        page('youngTree','二 · 风的颜色',g.ribbon?'枝头系着'+ribbon[g.ribbon]+'的布条。':'种下 3 天后能系上布条。',d>=3?btn('ribbon',g.ribbon?'换颜色':'去系上'):'')+
        page('blossom','三 · 满树花',g.first?date(g.first)+'，第一片花瓣落下来。':'树龄满 '+G.flowerAge+' 天时，碰一碰枝头的花苞。',d>=G.flowerAge?btn('flowerDay','看花'):'')+
        page('redTree','四 · 第一对苹果',g.fruit?date(g.fruit)+'，苹果红了。':'看过花、树龄满 '+G.fruitAge+' 天后，每天都能摘两颗。',g.first&&d>=G.fruitAge&&g.lastApple!==s.day?btn('appleDay','去摘'):'')+
        page('mail','五 · 一年后的我',g.opened?date(g.opened)+'，读到了旧日的字迹。':g.planted?'到第 '+(g.planted+G.year)+' 天就能拆信。':'种树时留下自己的话。',d>=G.year?btn('readYear',g.opened?'重读':'拆信'):'')+
        p(disabled)+controls(g.planted?btn('newSign','重写园名'):'',back()),'wide-page');
    }
    function ribbonPage(){
      if(G.age(state())<3)return;
      show('ribbon','给风挑个颜色',p('挑一段布系上。以后想换颜色，随时可以回来。')+
        controls(...Object.entries(ribbon).map(([key,name])=>btn('tieRibbon',name,'soft cloth '+key,key)))+controls(back()));
    }
    function flowerDay(){
      const s=state(),ok=G.guestsFree(s);
      show('flowerDay','树下给谁留座？',scenic(s,'blossom','花要开了','花会一直开到今天结束。')+
        p('选一个喜欢的时刻，和'+html(s.dog)+'一起看，或把朋友们也叫来。再来还能重温。')+
        controls(btn('bloom','只和'+html(s.dog),'primary','quiet'),btn('bloom','请朋友们来','soft','party',!ok))+
        excuse(s)+controls(back()));
    }
    function bloom(id){
      if(!G.flower(state(),id==='party'))return;
      close();S.gardenMoment('bloom');sync();Nature.play('bell');view();
      flash(state().dog+'打了个喷嚏。花瓣落在了鼻尖。',2900);
    }
    function appleDay(){
      const s=state();
      const name=F.friend(s,F.friends[s.garden.fruit?(s.day-s.garden.fruit)%4:0]);
      show('appleDay',s.garden.fruit?'两颗熟苹果':'第一对苹果',scenic(s,'redTree','一颗大的，一颗小的','明天还会有。')+
        p('两颗正好够烤一个苹果派。也可以留一颗给'+name+'，明天再摘。')+
        controls(btn('treePick','都带回家','primary','mine'),btn('treePick','分给'+name+'一颗','soft','share'))+controls(back()));
    }
    function readYear(){
      const s=state(),g=s.garden;
      if(G.age(s)<G.year)return;
      if(G.open(s)){Nature.play('bell');sync()}
      show('yearLetter','写给一年后的我','<div class="letter-paper garden-letter">'+p(html(g.letter))+
        '<address>'+date(g.planted)+'　'+html(s.name)+'</address></div>'+
        p('第 '+g.opened+' 天拆开信。'+html(s.dog)+'抬起前爪，你把一枚爪印留在名字旁边。入夜以后，树上会亮起一串星星灯。')+
        lightsTime(s)+controls(btn('treeLights',lightsLabel(),'primary'),back()));
    }
    function wishes(){
      const s=state(),g=s.garden;
      const cards=G.ids.map(id=>{
        const a=G.paths[id],n=g.pages[id],ready=G.ready(s,id);
        const stateName=ready?'新来信':n===3?a.honor:n?a.gift+' · '+n+' / 3':a.gift;
        return btn('wish',item(id)+'<span><b>'+a.title+'</b><small>'+stateName+'</small></span>','tile wish-card'+(ready?' fresh':''),id);
      });
      show('wishes','各自的心愿',p('每条路都有三封信，第一封带来一件摆设。喜欢哪一条就走哪一条，走过的路都记得。')+
        '<div class="tiles">'+cards.join('')+'</div>'+controls(back(),btn('layout','布置花园')),'wide-page');
    }
    function wish(id){
      if(!G.ids.includes(id))return;
      const s=state(),g=s.garden,a=G.paths[id],n=g.pages[id],ok=G.ready(s,id);
      const entries=G.milestones(s,id).map((opts,i)=>{
        const req=opts.map(o=>o.label+' '+Math.min(o.n,o.target)+' / '+o.target).join('　或　');
        return row(item([id,'mail','blossom'][i]),[a.gift,'来自'+a.who+'的心意',a.honor][i],
          i<n?[a.use,a.extra,'把这个称呼写在花园的名牌上。'][i]:req,
          i<n?btn('oldWish','重读','soft',id+'-'+i):i===n&&ok?btn('getWish','拆信','primary',id):'');
      }).join('');
      show('wish',a.title,entries+p('有两种做法时，任选一种就好。')+
        controls(n===3?btn('badge',g.badge===id?'收起称呼':'用这个称呼','soft',id):btn('wishGo',a.go,'primary',id),
          n?btn('gardenItem',a.gift,'soft',id):'',btn('wishes','其他心愿','sub')),'wide-page');
    }
    function message(id,i){
      const a=G.paths[id],s=state();
      if(!a||i<0||i>=s.garden.pages[id])return;
      const sender=a.who==='邻居'?F.neighbor(s):a.who;
      show('wish-letter',a.title,'<div class="letter-paper">'+p(a.text[i])+'<address>'+sender+'</address></div>'+
        p([a.gift+(s.garden.layout.includes(id)?'已经放在花园里。':'收在木箱里。')+a.use,a.extra,'现在大家叫你「'+a.honor+'」。'][i])+
        controls(btn('gardenItem','去看看','primary',id),btn('wish','回信笺','soft',id),btn('wishes','其他心愿','sub')));
    }
    function layout(){
      const s=state(),g=s.garden;
      const goods=G.ids.filter(id=>g.pages[id]).map(id=>row(item(id),G.paths[id].gift,G.slotNames[g.layout.indexOf(id)]||'收在木箱里',
        btn('moveGift','换个位置','soft',id))).join('');
      show('layout','布置花园',(goods||p('木箱还是空的。翻一翻朋友们的心愿，歇脚或陪小狗玩一次，就有一把长椅。'))+
        controls(btn('wishes','各自的心愿','primary'),back(),btn('travel','去花园','soft','garden')),'wide-page');
    }
    function moveGift(id){
      const s=state(),g=s.garden;
      if(!G.ids.includes(id)||!g.pages[id])return;
      const spots=G.slotNames.map((slot,i)=>{
        const old=g.layout[i];
        return btn('setGift',item(old||'daisies')+'<span>'+slot+'<small>'+(old?G.paths[old].gift:'空地')+'</small></span>','tile',id+'-'+i,old===id);
      });
      show('moveGift','安放'+G.paths[id].gift,p('选个位置。有东西就互换，从箱里取出时，原先那件会收进箱里。')+
        '<div class="tiles">'+spots.join('')+'</div>'+controls(btn('layout','回到布置'),g.layout.includes(id)?btn('setGift','收进木箱','soft',id+'-box'):''),'wide-page');
    }
    function gardenItem(id){
      const s=state(),g=s.garden;
      if(!G.ids.includes(id)||!g.pages[id])return;
      const a=G.paths[id],slot=g.layout.indexOf(id);
      const acts={
        seat:()=>btn('sitUnder','和'+html(s.dog)+'坐坐','primary'),
        border:()=>btn('gardenGet',s.finds.includes('gardenFlower')?'明天再摘':'摘束花','primary',id,s.finds.includes('gardenFlower')),
        springPool:()=>btn('gardenGet','浇好菜畦','primary',id)+btn('fishBook','翻鱼册'),
        feast:()=>btn('tea',G.party(s)?'送大家回家':'请大家喝茶','primary',G.party(s)?'end':'start',!G.party(s)&&!G.guestsFree(s)),
        easel:()=>btn('photo','留张照片','primary')+btn('wild','访客画册'),
        lamppost:()=>btn('treeLights',lightsLabel(),'primary')+btn('quotes','看行情')+btn('travel','去镇上','soft','village')
      };
      show('gardenItem',a.gift,scenic(s,id,a.title,slot<0?'收在木箱里':G.slotNames[slot])+p(a.use+(g.pages[id]>1?a.extra:''))+
        (slot<0?'':s.place!=='garden'?controls(btn('visitGift','去花园看看','primary',id)):controls(acts[id]()))+
        (id==='feast'&&!G.party(s)?excuse(s):'')+(id==='lamppost'?lightsTime(s):'')+
        controls(btn('moveGift',slot<0?'摆出来':'换个位置','soft',id),btn('layout','其他布置','soft'),back()));
    }
    function wild(){
      const s=state(),seen=G.visitors(s),season=F.season(s.day),near=s.place==='garden';
      const visitors=G.wild.map(id=>{
        const days=s.garden[id];
        const pages=days.map((d,i)=>btn('sketchPage','<span>'+['夏','秋','冬','春'][i]+'</span>'+(d?'第 '+d+' 天':'未画'),'sketch season-'+i,id+'-'+i,!d)).join('');
        return '<div class="visitor">'+item(id)+'<div><b>'+(id==='hare'?'野兔':'小鹿')+'</b><div class="seasons-row">'+pages+'</div></div></div>'+
          (seen.includes(id)?controls(btn('observe','静静看看','soft',id),!days[season]?btn('sketch','画下来','primary',id):''):'');
      }).join('');
      const words=G.party(s)?'朋友们还在树下喝茶，等散席后再来。':s.garden.pages.easel>=2?'清晨五点到晚上八点半，它们结伴来吃草。':'清晨五点到下午四点一刻找野兔，再往后到晚上八点半找小鹿。';
      const next=s.minute<300||s.minute>=1230?300:s.garden.pages.easel<2&&s.minute<975?975:0;
      const notice=near&&!G.party(s)&&next?p((next===300?'清晨五点，草丛里又会有动静。':'小鹿在 16:15 左右过来。')+'离那时还有'+F.realTime(F.until(s,next))+'。'):'';
      show('wild','草叶后的耳朵',p(words)+visitors+notice+
        controls(!near?btn('visitWild','去山坡花园','primary'):G.party(s)?btn('tea','送朋友们回家','soft','end'):
          btn('wild','看看谁来了'),btn('wish','画架的心愿','soft','easel'),back()),'wide-page');
    }
    function sketchPage(id,i){
      const s=state(),day=s.garden[id]?.[i];if(!G.wild.includes(id)||!day)return;
      const words=id==='hare'?['耳尖被草穗搔了一下。它摇摇头，又把鼻子埋回草里。','一片落叶跟了它一路。它停下来，叶子也停了。','两排脚印拐进雪地里。回来时，多了一排梅花印。','草地好像动了一下。原来有只野兔探出头来。']:
        ['小鹿喝完水，鼻尖还挂着一粒亮晶晶的水珠。','一颗橡果落下来，树林里有两只耳朵同时转向了我。','它在雪地里站了一会儿。呼出来的白气比雪还轻。','刚冒芽的嫩叶只剩半片。那双眼睛正从树后看着我。'];
      const title=F.season(day)===i?date(day):['夏','秋','冬','春'][i]+' · 第 '+day+' 天';
      show('sketchPage',title,'<div class="wild-paint season-'+i+'">'+item(id+(i%2?'Nibble':''))+'</div>'+p(words[i])+controls(btn('wild','翻翻其他画'),btn('wish','画架的心愿','primary','easel')));
    }
    return {garden,plantTree,sowTree,treeBook,wishes,wish,layout,gardenItem,wild,bloom,
      toGarden(){here(garden)},ribbon(){here(ribbonPage)},flowerDay(){here(flowerDay)},appleDay(){here(appleDay)},readYear(){here(readYear)},
      newSign(){
        const g=state().garden;if(!g.planted)return;
        show('newSign','给木牌换个名字',field('新的园名','newName',html(g.name),10)+p('改园名不会动到种树那天写下的信。')+controls(back(),btn('signName','写好了','primary')));
        $('#newName').value=g.name;
      },
      signName(){
        const s=state();if(!s.garden.planted)return;
        s.garden.name=F.cleanName($('#newName').value,s.garden.name).trim();
        sync();here(()=>{close();S.lookAt(1380);flash('木牌上写着「'+s.garden.name+'」。')});
      },
      tieRibbon(color){if(G.tie(state(),color)){close();sync();S.lookAt(785);flash('树枝上系好了'+ribbon[color]+'的布带。')}},
      treePick(id){if(G.apple(state(),id==='share')){close();sync();S.lookAt(785);Nature.play('harvest');flash(id==='share'?'分了一颗，另一颗入库了。':'两颗苹果已入库。')}else flash('仓库放不下，苹果还在树上。')},
      treeLights(){here(()=>{
        const s=state();
        const i=s.garden.layout.indexOf('lamppost');
        S.lookAt(!s.garden.opened&&i>=0?G.slots[i][0]:795);view();
      })},
      wishGo(id){
        if(!G.ids.includes(id))return;
        const k=G.paths[id].where;
        if(k==='yard')travel(k);else actions()[k]();
      },
      getWish(id){
        const s=state();if(!G.read(s,id))return;
        if(s.place==='garden')S.gardenMoment('layout');
        sync();Nature.play('harvest');message(id,s.garden.pages[id]-1);
      },
      oldWish(key){const [id,i]=key.split('-');message(id,+i)},
      badge(id){const g=state().garden;if(g.pages[id]===3){g.badge=g.badge===id?'':id;sync();garden()}},
      visitGift(id){here(()=>gardenItem(id))},
      moveGift(id){here(()=>moveGift(id))},
      setGift(key){
        const [id,i]=key.split('-');if(!G.arrange(state(),id,i==='box'?-1:+i))return;
        close();S.gardenMoment('layout');sync();if(i!=='box')S.lookAt(G.slots[+i][0]);Nature.play('chop');flash(i==='box'?'收好了，想摆就再拿出来。':'摆好了。');
      },
      gardenGet(id){
        const result=G.collect(state(),id);if(!result){if(!Warehouse.free(state()))flash('仓库满了，腾出地方再来吧。');return}
        close();sync();Nature.play(id==='border'?'harvest':'water');
        flash(id==='border'?'采到一束雏菊。'+(state().garden.pages.border>1?'还有一包菜籽。':''):
          (result.n?'浇好 '+result.n+' 畦菜。':'地里都不缺水。')+(result.fresh?'找到一片薄荷。':''));
      },
      sitUnder(){if(state().place==='garden'&&state().garden.layout.includes('seat'))rest('garden')},
      tea(mode){
        if(!G.gather(state(),mode==='start'))return;
        close();S.gardenMoment(mode==='start'?'tea':'layout');sync();if(mode==='start')view();
        flash(mode==='start'?'茶刚沏好。离开花园时，大家就各自回家。':'茶杯收好了。草丛里又有了动静。',2800);
      },
      sketch(id){if(G.sketch(state(),id)){Nature.play('seed');sync();sketchPage(id,F.season(state().day))}},
      sketchPage(key){const [id,i]=key.split('-');sketchPage(id,+i)},
      visitWild(){here(wild)},
      observe(id){if(G.visitors(state()).includes(id)){view();S.lookAt(id==='hare'?617:1004)}}
    };
  }
  window.GardenBook={create};
})();
