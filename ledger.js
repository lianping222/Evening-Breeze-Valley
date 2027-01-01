// 经营账本。金币按实际余额变化登记，领到手的物品另记数量，报价只用于估算。
(() => {
  'use strict';
  const F=window.Farm,R=window.Ranch;
  const prices={wood:24,stone:30,brick:36,beam:48};
  const keys=Object.keys(prices),limit=100000000;
  const valid=n=>Number.isSafeInteger(n)&&n>=0;
  const zero=()=>Object.fromEntries(keys.map(k=>[k,0]));
  const fresh=(day,balance)=>({day,open:balance,balance,income:0,spent:0,sales:0,expanded:0,wages:0,imports:0,duckOrder:false,
    sold:{},gathered:{},made:zero()});
  const create=()=>({pages:[fresh(1,20)],local:zero()});
  const start=s=>{s.ledger={pages:[fresh(s.day,s.coins)],local:zero()}};
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('经营账本缺了一页。')};
    check(raw&&raw.local&&Array.isArray(raw.pages)&&raw.pages.length&&raw.pages.length<=14);
    const out={pages:[],local:zero()};
    for(const k of keys){
      check(valid(raw.local[k])&&raw.local[k]<=limit*2);out.local[k]=raw.local[k];
    }
    for(const p of raw.pages){
      check(p&&valid(p.day)&&p.day>0&&p.day<=s.day&&(!out.pages.length||p.day<out.pages.at(-1).day));
      const q=fresh(p.day,0);
      for(const k of ['open','balance','income','spent','sales','expanded','wages','imports']){
        check(valid(p[k]));q[k]=p[k];
      }
      check(typeof p.duckOrder==='boolean');q.duckOrder=p.duckOrder;
      check(q.balance===q.open+q.income-q.spent&&q.balance<=limit);
      for(const k of ['sold','gathered','made']){
        check(p[k]&&typeof p[k]==='object'&&!Array.isArray(p[k]));
        for(const [id,n] of Object.entries(p[k])){
          check(valid(n)&&(k==='made'?keys.includes(id):Object.hasOwn(Workshop.labels,id)));
          q[k][id]=n;
        }
      }
      out.pages.push(q);
    }
    return out;
  }
  function observe(s){
    const a=s.ledger;if(!a?.pages)return;
    if(a.pages[0].day!==s.day){a.pages.unshift(fresh(s.day,a.pages[0].balance));a.pages.length=Math.min(14,a.pages.length)}
    const p=a.pages[0],diff=s.coins-p.balance;
    if(diff>0)p.income+=diff;
    if(diff<0)p.spent-=diff;
    p.balance=s.coins;
    // 把仓库和背篓视为同一处材料来源。记账按自产先用，不因来回搬动增发额度。
    for(const k of keys)a.local[k]=Math.min(a.local[k],(k==='wood'?s.bag.wood:s.ranch.stock[k])+(s.warehouse.stock[k]||0));
    return p;
  }
  function turnDay(s,n,harvests=[]){
    const current=observe(s);
    if(!current)return;
    const a=s.ledger;
    for(let i=Math.max(1,n-13);i<=n;i++){
      const page=fresh(s.day+i,s.coins);
      // 离线期间每个午夜都有自己的收获，只写进对应日期的账页。
      if(harvests[i-1])page.gathered=harvests[i-1];
      a.pages.unshift(page);
    }
    a.pages.length=Math.min(14,a.pages.length);
  }
  function order(s){
    const p=s.ledger.pages[0];
    if(p.day!==s.day||p.duckOrder||F.available(s,'duckEgg')<3||s.bag.flour>limit-2||s.bag.milk>limit-2)return false;
    if(!F.take(s,'duckEgg',3))return false;
    p.duckOrder=true;s.bag.flour+=2;s.bag.milk+=2;
    F.note(s,'给薇拉送了三枚鸭蛋，她把做蛋挞的鲜奶和面粉送到了门口。');
    return true;
  }
  function sale(s,k,n,v){
    const p=observe(s);if(!p)return;
    p.sales+=v;
    if(n&&Object.hasOwn(Workshop.labels,k))p.sold[k]=(p.sold[k]||0)+n;
  }
  function harvest(s,items){
    const p=observe(s);if(!p)return;
    for(const [k,n] of Object.entries(items))if(n&&Object.hasOwn(Workshop.labels,k))p.gathered[k]=(p.gathered[k]||0)+n;
  }
  function produce(s,k,n){
    const p=observe(s);if(!p||!keys.includes(k)||!n)return;
    p.made[k]+=n;s.ledger.local[k]+=n;
    F.addOnce(s.flags,'works-'+k);
    if(keys.every(id=>s.flags.includes('works-'+id)))F.record(s,'worksPride','木料、石料、红砖、房梁，山脚下的四间工场都出货了。');
  }
  function wages(s,n){const p=observe(s);if(p)p.wages+=n}
  function expansion(s,k,n,cost,local){
    const p=observe(s);if(!p)return;
    p.expanded+=cost.coins||0;
    if(local)F.record(s,'localPen','牧场的'+R.animals[k].house+'扩建了。自己采的木料，终于也派上了用场。');
  }
  function buy(s,k,n){
    if(s.place!=='village'||!keys.includes(k)||![1,5,10].includes(n))return false;
    const price=n*prices[k],box=k==='wood'?s.bag:s.ranch.stock;
    if(s.coins<price||box[k]+n>limit)return false;
    observe(s);s.coins-=price;box[k]+=n;
    const p=observe(s);if(p)p.imports+=price;
    return true;
  }
  function book(ui,state){
    const {show,btn,controls,item,travel,sync,flash}=ui;
    const words=pack=>Object.entries(pack).filter(([,n])=>n).map(([k,n])=>Workshop.labels[k]+' × '+n).join('、')||'还没有';
    const metric=(title,value)=>'<span>'+title+'<b>'+value+'</b></span>';
    const detail=(title,value)=>'<div class="ledger-detail"><b>'+title+'</b><span>'+value+'</span></div>';
    function ledger(index){
      const s=state();observe(s);
      const pages=s.ledger.pages,i=Math.min(pages.length-1,Math.max(0,+index||0)),p=pages[i];
      const margin=p.income-p.spent,worth=keys.reduce((n,k)=>n+p.made[k]*prices[k],0);
      const prev=pages[i+1],diff=prev?margin-(prev.income-prev.spent):0;
      const head=controls(btn('ledger','前一天','soft',i+1,i+1>=pages.length),
        '<b>第 '+p.day+' 天 · '+F.seasonName(p.day)+'</b>',btn('ledger','后一天','soft',i-1,i===0));
      show('ledger','经营账本',head+
        '<div class="ledger-grid">'+metric('期初',p.open)+metric('进账','+'+p.income)+metric('支出','−'+p.spent)+
        metric('结余变化',(margin>0?'+':'')+margin)+'</div>'+
        '<p>手头 '+p.balance+' 金币'+(prev?'，比前一天的净增额'+(!diff?'相同':(diff>0?'多 ':'少 ')+Math.abs(diff)):'')+'。</p>'+
        detail('卖货收入',p.sales+' 金币 · '+words(p.sold))+detail('实际收获',words(p.gathered))+
        detail('山麓出料',words(p.made))+detail('支出明细','圈舍 '+p.expanded+' · 工钱 '+p.wages+' · 补料 '+p.imports+' · 其他 '+Math.max(0,p.spent-p.expanded-p.wages-p.imports))+
        '<p>这批自产建材若从镇上买，要花 '+worth+' 金币。这个数仅供比价，没算进收入。账本保留最近 14 个谷中日。</p>'+
        controls(btn('outlook','明日打算','primary'),btn('works','领建材'),btn('materialShop','去补货'),btn('hopes','我的计划')),'wide-page');
    }
    let qty=1;
    function materialShop(size){
      const s=state();if(s.place!=='village')return travel('village',()=>materialShop(size));
      if([1,5,10].includes(+size))qty=+size;
      const rows=keys.map(k=>{
        const price=prices[k]*qty,id=Works.ids.find(j=>Works.plans[j].product===k);
        return '<div class="row">'+item(k)+'<div class="desc">'+Workshop.labels[k]+' · 有 '+Workshop.amount(s,k)+' 份<small>每份 '+prices[k]+' 金币</small>'+
          btn('worksSite','去'+Works.plans[id].name,'sub',id)+'</div>'+btn('orderMaterial',price+' 金币','primary',k,s.coins<price)+'</div>';
      }).join('');
      show('materialShop','钟楼建材铺 · '+s.coins+' 金币','<p>从山上送来，价格高。急用时补几份就好。买料不占卖货加成。</p>'+
        controls(...[1,5,10].map(n=>btn('materialShop',n+' 份',qty===n?'primary':'soft',n)))+rows+
        controls(btn('works','回工场'),btn('ledger','查账本')),'wide-page');
    }
    function orderMaterial(k){
      if(!keys.includes(k))return;
      show('orderMaterial','确定补货吗？','<p>'+qty+' 份'+Workshop.labels[k]+'，要付 '+qty*prices[k]+' 金币。交货后还剩 '+(state().coins-qty*prices[k])+' 金币。</p>'+
        controls(btn('materialShop','再想一想'),btn('buyMaterial','确认购买','primary',k)));
    }
    return {ledger,materialShop,orderMaterial,buyMaterial(k){
      if(!buy(state(),k,qty))return flash('这笔补货没有成功，钱还在。');
      sync();materialShop(qty);Nature.play('coins');flash('收到 '+qty+' 份'+Workshop.labels[k]+'。');
    }};
  }
  window.Ledger={prices,order,create,start,validate,observe,turnDay,sale,harvest,produce,wages,expansion,buy,book};
})();
