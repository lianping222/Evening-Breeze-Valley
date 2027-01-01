// 稀有伙伴的两条成长线。粮放入食槽时扣除，跨过午夜只消耗槽里的整份日粮。
(() => {
  'use strict';
  const F=window.Farm,capacity=7;
  const animals={
    rabbit:{name:'安哥拉长毛兔',nick:'雪球',side:'land',food:'carrot',qty:1,cost:6,product:'雪绒毛',key:'fluff',price:10,icon:'hare',
      fact:'它轻轻蹭过篱笆，木梳上留下一团软绒。'},
    quail:{name:'花羽鹌鹑',nick:'小麦',side:'land',food:'maize',qty:1,cost:8,product:'鹌鹑蛋',key:'speckle',price:14,icon:'egg',
      fact:'掀开麦秆，能看见一颗带褐色斑点的小蛋。'},
    peacock:{name:'蓝孔雀',nick:'青岚',side:'land',food:'maize',qty:2,cost:16,product:'孔雀翎',key:'plume',price:28,icon:'blossom',
      fact:'它在花丛里开了屏，石阶上落了一根蓝绿色的长翎。'},
    puffin:{name:'海鹦',nick:'橙子',side:'sea',food:'minnow',qty:1,cost:8,product:'海玻璃',key:'seaGlass',price:13,icon:'shell',
      fact:'它从礁石边叼来一块被海水磨圆的绿玻璃。'},
    otter:{name:'海獭',nick:'贝贝',side:'sea',food:'crayfish',qty:1,cost:13,product:'月光珠',key:'seaPearl',price:22,icon:'shell',
      fact:'它松开抱在胸口的贝壳，里面有一颗小珍珠。'},
    seal:{name:'小白海豹',nick:'雪团',side:'sea',food:'trout',qty:2,cost:22,product:'冰晶花',key:'iceBloom',price:36,icon:'shell',
      fact:'它从浮冰旁游回来，胡须上挂着一朵冰晶花。'}
  };
  const ids=Object.keys(animals),sides=['land','sea'];
  const empty=()=>({since:0,name:'',food:0,days:0,stock:0});
  const create=()=>Object.fromEntries(ids.map(id=>[id,empty()]));
  const allowed=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const group=side=>ids.filter(k=>!side||animals[k].side===side);
  const count=(s,side)=>group(side).filter(k=>s.rare[k].since).length;
  const headline=(s,side)=>{
    const list=group(side),total=count(s,side),n=list.reduce((n,k)=>n+s.rare[k].stock,0);
    return total+' / '+list.length+' 位伙伴 · '+(n?'产物 '+n+' 份':total===list.length?'看看食槽':'看看解锁条件');
  };
  function criteria(s,k){
    const a=s.rare;
    switch(k){
      case 'rabbit':return [['收菜',s.harvests,1]];
      case 'quail':return [['长毛兔已吃',a.rabbit.days,3,'餐'],['收菜',s.harvests,5]];
      case 'peacock':return [['鹌鹑已吃',a.quail.days,7,'餐'],['收菜',s.harvests,20]];
      case 'puffin':return [['发现潮池图鉴',Tide.count(s),1]];
      case 'otter':return [['海鹦已吃',a.puffin.days,3,'餐'],['收集航印',Sailing.count(s),1]];
      case 'seal':return [['海獭已吃',a.otter.days,7,'餐'],['收集航印',Sailing.count(s),3],['发现潮池图鉴',Tide.count(s),8]];
    }
  }
  const ready=(s,k)=>ids.includes(k)&&criteria(s,k).every(([,n,t])=>n>=t);
  function restore(raw,day){
    const out=create();
    function check(x){if(!x)throw Error('稀有伙伴的食槽或成长记录不完整。')}
    for(const k of ids){
      const a=raw?.[k];
      check(a&&allowed(a.since,day)&&allowed(a.food,capacity)&&allowed(a.days,day-a.since)&&allowed(a.stock,a.days));
      check(typeof a.name==='string'&&a.name===F.cleanName(a.name,''));
      if(!a.since)check(!a.name&&!a.food&&!a.days&&!a.stock);
      else check(a.name);
      out[k]={since:a.since,name:a.name,food:a.food,days:a.days,stock:a.stock};
    }
    for(const [k,prev,n] of [['quail','rabbit',3],['peacock','quail',7],['otter','puffin',3],['seal','otter',7]]){
      if(out[k].since)check(out[prev].days>=n&&out[k].since>=out[prev].since+n);
    }
    return out;
  }
  function adopt(s,k,name){
    if(!ready(s,k)||s.rare[k].since)return false;
    const p=s.rare[k],q=animals[k];
    p.since=s.day;p.name=F.cleanName(name,q.nick).trimEnd();
    F.note(s,'认识了'+q.name+'「'+p.name+'」。');
    return true;
  }
  function feed(s,k,n,buy=false){
    if(!ids.includes(k)||!Number.isInteger(n)||n<1)return false;
    const p=s.rare[k],q=animals[k];
    if(!p.since||p.food+n>capacity)return false;
    if(buy){
      if(s.coins<q.cost*n)return false;
      s.coins-=q.cost*n;window.Ledger?.observe(s);
    }else{
      if(F.available(s,q.food)<q.qty*n||!F.take(s,q.food,q.qty*n))return false;
    }
    p.food+=n;return true;
  }
  function morning(s,n){
    if(!Number.isSafeInteger(n)||n<1)return;
    const harvests=[];
    // 食槽上限为七餐。按进食先后分配仓位，离线多日与每天回来结果一致。
    for(let day=0;day<Math.min(n,capacity);day++)for(const k of ids){
      const a=s.rare[k],key=animals[k].key;
      if(!a.since||!a.food)continue;
      a.food--;a.days++;a.stock++;
      (harvests[day]??={})[key]=1;
      window.Warehouse?.received(s,{[key]:1});
    }
    return harvests;
  }
  function sell(s,k){
    if(!ids.includes(k)||!s.rare[k].stock)return 0;
    const p=s.rare[k],q=animals[k],n=p.stock;
    return F.settleSale(s,q.price*n,{[q.key]:n},()=>{
      window.Warehouse?.consume(s,q.key,n);p.stock=0;
    });
  }
  // 画面与路牌共用 1600 × 900 坐标。每只伙伴只在自己的家出现，缺粮也照常留在这里。
  // 图集裁框、落脚点和显示宽度。海獭漂在水面，点击范围覆盖浪头的起伏。
  const frames={
    rabbit:[10,21,481,432,558,669,91],quail:[566,90,386,378,365,714,67],
    peacock:[1035,6,496,477,1360,670,166],puffin:[61,528,380,465,772,409,54],
    otter:[504,610,500,308,1111,464,118],seal:[1028,592,503,354,1438,715,164]
  };
  let atlas;
  const loaded=()=>!!atlas?.naturalWidth;
  const present=(s,k)=>s.rare[k]?.since&&s.place===(animals[k].side==='land'?'yard':'coast');
  function point(k){
    const [,,w,h,x,y,width]=frames[k];
    return [x,y-width*h/w*.45];
  }
  function hit(s,x,y){
    if(!loaded()||s.place!=='yard'&&s.place!=='coast')return;
    return ids.find(k=>{
      if(!present(s,k))return false;
      const [u,v]=point(k),[,,w,h,,,size]=frames[k];
      return Math.abs(x-u)<size*.52&&Math.abs(y-v)<Math.max(37,size*h/w*.5);
    });
  }
  function paint(s,list,g,t,shade){
    if(s.place!=='yard'&&s.place!=='coast')return;
    for(const k of ids){
      if(!present(s,k))continue;
      if(!atlas){
        atlas=new Image();atlas.src=window.assetURL('assets/rare-animals.webp');
      }
      if(!loaded())return;
      const [left,top,w,h,x,y,width]=frames[k],height=h*width/w;
      list.push([y,()=>{
        const floats=k==='otter',drawY=y+(floats?Math.sin(t*2.5)*3:0);
        if(floats){
          Air.oval(g,x,drawY-10,68,10,'#185f7763');
          Air.ring(g,x,drawY-11,60+4*Math.sin(t*2),.48,.19);
          g.save();g.beginPath();g.rect(x-width*.6,drawY-height,width*1.2,height-12);g.clip();
        }else shade(x,y-3,width*.43,width*.09);
        g.drawImage(atlas,left,top,w,h,x-width*.5,drawY-height,width,height);
        if(floats){
          g.restore();Air.oval(g,x,drawY-12,48,2,'#f4fcf5b0');
          for(let i=0;i<3;i++)Air.oval(g,x-48+i*41,drawY-8+Math.sin(i+t)*3,10,1.3,'#edf8f2cc');
        }
      }]);
    }
  }
  const responses={
    rabbit:'把两只长耳朵放平，往你手心蹭了蹭。',
    quail:'抖抖翅膀，在你脚边卧成了一个毛球。',
    peacock:'转了个圈，慢慢展开一扇蓝绿色的尾羽。',
    puffin:'歪着脑袋，用橙色的喙轻碰你的指尖。',
    otter:'翻身仰泳，把最喜欢的贝壳举给你看。',
    seal:'用两只前鳍拍了拍水，溅了你一脸水花。'
  };
  const level=n=>n>=7?'形影不离':n>=3?'渐渐亲近':'刚刚相识';
  function actions(ui,state){
    const {btn,show,html,controls,flash,sync}=ui;
    let side='land';
    const face=k=>'<div class="rare-face face-'+k+'" role="img" aria-label="'+animals[k].name+'"></div>';
    const ration=q=>'<small>每餐用'+F.data[q.food].name+' × '+q.qty+'，得'+q.product+' × 1</small>';
    const stored=(s,id)=>s.warehouse.stock[id]||0;
    const storedProduct=(s,q)=>stored(s,q.key)?'<small>保管区另有 '+stored(s,q.key)+' 份，取出后可卖。</small>':'';
    const nextMeal=s=>'<small>谷里午夜开饭，现实中还要 <span data-next-meal>'+F.realTime(1440-s.minute)+'</span></small>';
    const progress=([text,n,t,unit])=>text+' '+Math.min(t,n)+' / '+t+(unit?' '+unit:'');
    function rare(to){
      const s=state();
      if(sides.includes(to))side=to;
      const tabs='<div class="tabs">'+sides.map((k,i)=>btn('rare',(i?'海岸':'陆地')+'　'+count(s,k)+' / 3',k===side?'on':'',k)).join('')+'</div>';
      const cards=group(side).map(k=>{
        const p=s.rare[k],q=animals[k],ok=ready(s,k);
        const goal=criteria(s,k).map(row=>{
          const met=row[1]>=row[2];
          return '<small class="'+(met?'met':'')+'">'+(met?'✓ ':'')+progress(row)+'</small>';
        }).join('');
        const note=p.since?'<small>'+level(p.days)+' · 已吃 '+p.days+' 餐</small><small>'+(p.food?'还剩 '+p.food+' 餐':'食槽空了，先歇一歇')+'</small><strong>'+q.product+' × '+p.stock+'</strong>'+storedProduct(s,q):goal;
        return '<article>'+face(k)+'<div><b>'+(p.since?html(p.name)+' · ':'')+q.name+'</b>'+note+ration(q)+'</div>'+
          btn('rareCare',p.since?'照料':ok?'领养':'看看',ok?'primary':'soft',k)+'</article>';
      }).join('');
      show('rare','稀有伙伴',tabs+nextMeal(s)+'<div class="rare-group">'+cards+'</div>'+
        '<p>每隔现实 8 小时吃一餐。没粮时伙伴会休息，亲密度和已有产物都会保留。</p>'+
        controls(side==='sea'?btn('coast','去海边'):btn('travel','去菜地','soft','yard'),btn('friends','伙伴和邻居')),'wide-page rare-page');
    }
    function rareCare(k){
      if(!ids.includes(k))return;
      const s=state(),p=s.rare[k],q=animals[k],owned=p.since>0;
      side=q.side;
      const picture=owned?btn('rarePet',face(k)+'<small>摸摸它</small>','rare-touch',k):face(k);
      const summary='<div class="rare-portrait" data-rare-id="'+k+'">'+picture+'<div><b>'+q.name+'</b><small class="rare-line" aria-live="polite">'+q.fact+'</small>'+
        ration(q)+'</div></div>';
      let body;
      if(!owned){
        const goal=criteria(s,k).map(progress).join('　');
        body='<p>'+goal+'</p>'+(ready(s,k)?
          '<label>给它取个名字 <input id="rareName" maxlength="10" value="'+q.nick+'"></label>'+controls(btn('rareAdopt','免费领养','primary',k)):
          controls(side==='land'?btn('travel','去菜地','soft','yard'):btn('coast','去看海吧')));
      }else{
        const left=capacity-p.food,have=F.available(s,q.food),meals=Math.min(left,Math.floor(have/q.qty)),buy=Math.min(left,Math.floor(s.coins/q.cost));
        const pack=(id,label,n,cls)=>btn(id,label,cls,k+'-'+n,!n);
        const portion=n=>'放 '+n+' 餐'+(q.qty>1?' · '+n*q.qty+' 份':'');
        body='<div class="rare-status"><b>'+level(p.days)+'</b>　相识于第 '+p.since+' 天 · 已吃 '+p.days+' 餐'+
          '<div class="rare-days" aria-hidden="true">'+Array.from({length:capacity},(_,i)=>'<i class="'+(i<p.food?'filled':'')+'"></i>').join('')+'</div>'+
          (p.food?'还剩 '+p.food+' 餐'+(left?'':' · 食槽已满'):'食槽空了，先歇一歇。')+nextMeal(s)+'</div>'+
          (left?'<p>可用'+F.data[q.food].name+' '+have+' 份，已扣除预留。手上有 '+s.coins+' 金币。</p>'+
          (stored(s,q.food)?'<small>保管区另有'+F.data[q.food].name+' '+stored(s,q.food)+' 份，取出后才能喂。</small>'+
            controls(btn('warehouseGroup','去仓库取粮','sub',Warehouse.catalog[q.food].group)):'')+
          controls(pack('rareFeed',portion(1),meals?1:0,'primary'),meals>1?pack('rareFeed',portion(meals),meals,'soft'):'')+
          controls(pack('rareBuy','买 1 餐 · '+q.cost+' 金币',buy?1:0,'soft'),buy>1?pack('rareBuy','买 '+buy+' 餐 · '+buy*q.cost+' 金币',buy,'soft'):''):'')+
          '<div class="rare-sale">'+q.product+' × '+p.stock+' · 每份底价 '+q.price+' 金币'+
          (p.stock?'<small>周转区 '+Warehouse.fresh(s,q.key)+' 份，伙伴身边 '+(p.stock-Warehouse.fresh(s,q.key))+' 份。仓满时留在这里。</small>':'')+
          storedProduct(s,q)+
          (p.stock?controls(btn('rareSell','全卖 · '+Haul.proceeds(s,p.stock*q.price)+' 金币','primary',k,!Haul.canSell(s)))+
            '<small>'+(Haul.left(s)?'今日还剩 '+Haul.left(s)+' 笔加成，这笔多得 '+Haul.bonus(s,p.stock*q.price)+' 金币。':'今天的加成已用完，按原价卖。')+'</small>':'')+'</div>';
      }
      show('rareCare',owned?p.name:'认识新伙伴',summary+body+controls(btn('rare','回伙伴册','sub',side)),'rare-page');
    }
    function done(k,msg){
      sync();rareCare(k);Nature.play('harvest');flash(msg);
    }
    function fill(id,buy){
      const [k,n]=id.split('-');
      if(feed(state(),k,+n,buy))done(k,'添了 '+n+' 餐的粮。');
      else rareCare(k);
    }
    return {rare,rareCare,rarePet(k){
      const s=state(),line=ui.$('.rare-line');
      if(!line||!ids.includes(k)||!s.rare[k].since)return;
      line.textContent=s.rare[k].name+responses[k];
      line.classList.add('rare-greeting');Nature.play('nibble');
      const el=ui.$('.rare-touch');
      if(el.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
        el.animate([{transform:'translateY(0)'},{transform:'translateY(-4px)'},{transform:'translateY(0)'}],360);
    },rareAdopt(k){
      if(adopt(state(),k,ui.$('#rareName')?.value))done(k,'记得给新伙伴添粮。');
    },rareFeed:id=>fill(id,false),rareBuy:id=>fill(id,true),rareSell(k){
      const n=sell(state(),k);
      if(n)done(k,'收到 '+n+' 枚金币。');else flash('这笔没卖成，产物还在。');
    }};
  }
  window.Rare={animals,ids,point,paint,hit,loaded,create,restore,ready,adopt,feed,morning,sell,count,headline,actions};
  window.Warehouse?.registerRare(window.Rare);
})();
