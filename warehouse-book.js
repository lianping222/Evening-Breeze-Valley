// 仓库账本跟着玩家走。每次打开、存取或扩建后都从游戏当前状态重新读数。
(() => {
  'use strict';
  const W=window.Warehouse,R=window.Ranch,F=window.Farm;
  const p=x=>'<p>'+x+'</p>';
  const small=x=>'<small>'+x+'</small>';
  function create(ui,state){
    const {$,btn,html,item,show,flash,sync,controls}=ui;
    const page=(name,title,body)=>show(name,title,body,'wide-page warehouse-page');
    const back=()=>btn('warehouse','仓库账本','sub');
    const groups={...W.groups,all:{name:'全部物品',icon:'creel',where:'背篓和各处存放的东西'}};
    const sum=(s,k,n)=>W.list(k).reduce((a,id)=>a+n(s,id),0);
    const stored=(s,id)=>s.warehouse.stock[id];
    const badge=key=>W.groups[W.catalog[key].group].name;
    const count=(n,way)=>n?(way==='in'?'存入 ':'取出 ')+n+' 份':'';
    const fill=s=>'<div class="store-track"><i style="width:'+W.used(s)*100/W.capacity(s)+'%"></i></div>';
    function banner(s){
      const left=W.free(s),name=W.level(s)===5?html(s.ranch.name)+' · '+W.title(s):W.title(s);
      return '<div class="store-banner">'+item(W.icon(s))+'<div><b>'+name+'</b>'+small('已存 '+W.used(s)+' / '+W.capacity(s)+' 份 · '+(left?'还能放 '+left+' 份':'装满了'))+fill(s)+'</div></div>';
    }
    const action=(act,label,id='',off=false)=>btn(act,label,'primary',id,off);
    const note=(x)=>'<div class="store-note">'+x+'</div>';
    function warehouse(){
      const s=state(),a=s.warehouse,target=a.auto;
      const tabs=Object.entries(groups).map(([k,g])=>{
        const n=sum(s,k,stored),available=sum(s,k,W.available);
        return btn('warehouseGroup',item(g.icon)+'<span>'+g.name+small('在库 '+n+' · 可存 '+available)+'</span>',
          'store-bin'+(n?' filled':''),k);
      }).join('');
      const intro=target?'自动入库 · 留 '+target+' 份':'自动入库 · 关';
      page('warehouse','我的仓库',banner(s)+controls(btn('warehouseAuto',intro),action('warehousePlan',W.next(s)?'扩建仓库':'看五级仓库'))+
        '<div class="store-bins">'+tabs+'</div>'+
        note('随时可以存取。存进来的东西不会被卖掉，做饭、开工和喂养前记得先取出。')+
        controls(btn('bag',item('creel')+'背篓'),btn('castle',item('hall')+'我的城堡'),btn('close','继续散步','sub')));
    }
    function warehouseGroup(key){
      if(!Object.hasOwn(groups,key))return;
      const s=state(),g=groups[key],stock=s.warehouse.stock;
      const ids=W.list(key).filter(k=>stock[k]||W.available(s,k)||W.kept(s,k));
      const out=sum(s,key,(a,k)=>W.maximum(a,k,'out')),incoming=sum(s,key,W.available);
      const n=Math.min(incoming,W.free(s)),where='可存 '+incoming+' 份 · 在库 '+sum(s,key,stored)+' 份 · 空位 '+W.free(s);
      const table=ids.map(k=>{
        const c=W.catalog[k],held=W.kept(s,k),q=W.available(s,k);
        const name=c.name+(held?small('另留晚饭 '+held+' 份'):'');
        return btn('warehousePick',item(c.icon)+'<span>'+name+'</span><b>'+q+'</b><b>'+stock[k]+'</b><i aria-hidden="true">›</i>',
          'store-row',key+':'+k,!q&&!stock[k]);
      }).join('');
      const more=key==='seeds'?'菜籽和梯田种子分开存。麦坡每垄留的麦种会一直留在地头。':
        key==='materials'?'草甸和牧场的羊毛分开记账，取出后各自送回原处。':key==='grain'?'已放进食槽的口粮不会动。':
        key==='all'?'按清单从上往下存。晚饭留菜和已备的口粮都不会动。':'取出后送回'+g.where+'。留给晚饭的食材不动。';
      page('warehouseGroup',g.name,note(where)+
        (table?controls(action('warehouseBulk',n?'存入 '+n+' 份':incoming?'仓库已满':'都存好了',key+':in',!n),
          btn('warehouseBulk',out?'取出 '+out+' 份':'没有库存','soft',key+':out',!out))+
          (incoming>n?note('仓库放不下全部，只存得下的那部分。其余留在原处。'):'')+
          '<div class="store-sheet"><div class="store-row store-columns"><span>点一行选数量</span><b>可用</b><b>在库</b></div>'+table+'</div>':
          '<div class="store-empty">'+item(g.icon)+p('这里还空着。等有了收成，再把想留的那份存起来。')+'</div>')+
        note(more)+controls(back(),!W.free(s)&&W.next(s)?btn('warehousePlan','扩建仓库'):'',btn('bag','看背篓','sub')));
    }
    function warehouseBulk(key){
      const [group,way]=key.split(':'),s=state();
      if(!Object.hasOwn(groups,group))return;
      const n=W.bulk(s,group,way);
      if(!n)return;
      sync();Nature.play(way==='in'?'door':'harvest');warehouseGroup(group);flash(count(n,way)+'。');
    }
    const entry=key=>{
      const [group,id]=key.split(':');
      return Object.hasOwn(groups,group)&&W.list(group).includes(id)?{group,id}:null;
    };
    function warehousePick(key){
      const q=entry(key);if(!q)return;
      const {group,id}=q,s=state(),c=W.catalog[id],held=W.kept(s,id);
      const input=W.maximum(s,id,'in'),out=W.maximum(s,id,'out'),max=Math.max(input,out);
      if(!max&&!W.available(s,id)&&!stored(s,id))return warehouseGroup(group);
      const number='<div class="store-step">'+btn('warehouseQty','−','soft',key+':-1')+
        '<input id="storeCount" type="number" min="1" max="'+Math.max(1,max)+'" step="1" inputmode="numeric" value="1" aria-label="存取份数">'+
        btn('warehouseQty','＋','soft',key+':1')+'</div>';
      const choose=controls(btn('warehouseQty','可存 '+input,'soft',key+':in',!input),btn('warehouseQty','可取 '+out,'soft',key+':out',!out));
      page('warehousePick',c.name,'<div class="store-single"><div>身上可用<b>'+W.available(s,id)+'</b></div>'+item(c.icon)+'<div>仓库里<b>'+stored(s,id)+'</b></div></div>'+
        note(badge(id)+' · 仓库还空 '+W.free(s)+' 份'+(held?' · 另留晚饭 '+held+' 份':''))+
        number+choose+controls(action('warehouseMove','存入',key+':in',!input),btn('warehouseMove','取出','soft',key+':out',!out))+
        '<div id="storeTip" role="status" class="store-note"></div>'+
        controls(btn('warehouseGroup','返回'+groups[group].name,'sub',group),back()));
      const field=$('#storeCount');
      field.addEventListener('input',()=>showLimit(key));
      showLimit(key);
    }
    function showLimit(key){
      const q=entry(key),field=$('#storeCount');if(!q||!field)return;
      const s=state(),n=field.valueAsNumber,input=W.maximum(s,q.id,'in'),out=W.maximum(s,q.id,'out');
      const ok=n>0&&Number.isSafeInteger(n);
      const box=$('#panel'),actions=box.querySelectorAll('[data-act="warehouseMove"]');
      actions[0].disabled=!ok||n>input;actions[1].disabled=!ok||n>out;
      $('#storeTip').textContent=!ok?'请填一个正整数。':n>Math.max(input,out)?'这个数量放不下或不够取。':
        s.warehouse.auto&&out?'手动取出的货物会留在身上，不会马上送回仓库。':'可以填份数，也能点“可存”或“可取”选最大数量。';
    }
    function warehouseQty(key){
      const q=entry(key),field=$('#storeCount');if(!q||!field)return;
      const op=key.split(':')[2],s=state();
      if(op==='in'||op==='out')field.value=W.maximum(s,q.id,op);
      else if(op==='1'||op==='-1')field.value=Math.max(1,Math.min(+field.max,Math.trunc(field.valueAsNumber||0)+Number(op)));
      showLimit(key);
    }
    function warehouseMove(key){
      const q=entry(key),field=$('#storeCount');if(!q||!field)return;
      const s=state(),way=key.split(':')[2],n=W.move(s,q.id,way,field.valueAsNumber);
      if(!n){showLimit(key);return}
      sync();Nature.play(way==='in'?'door':'harvest');warehouseGroup(q.group);
      flash(count(n,way)+W.catalog[q.id].name+'。');
    }
    function warehouseAuto(){
      const s=state(),n=s.warehouse.auto;
      const choices=W.options.map(v=>btn('warehouseMode',v?'留 '+v+' 份':'关闭',n===v?'primary':'soft',v,n===v)).join('');
      page('warehouseAuto','自动入库',banner(s)+p('背篓里带着 '+W.carried(s)+' 份。'+(n?'当前留 '+n+' 份，多出来的收成自动送进仓库。':'现在由你自己整理背篓。'))+
        '<div class="store-modes">'+choices+'</div>'+
        '<div class="note">'+p('选好份数就会整理一次。仓库装满时，剩下的照常带在身上。')+
        p('只整理普通背篓。已装车的货、手动选的货单、晚饭留菜、种子和单独存放的材料都不动。')+
        p('手动取出的东西能一直带去赶集。用掉后才会腾出位置，重新选份数会重新整理。关闭后，已经入库的东西仍在仓库。')+'</div>'+
        controls(back(),btn('warehouseGroup','查看库存','soft','all')));
    }
    function warehouseMode(key){
      const s=state();if(!W.setAuto(s,+key))return;
      const n=W.tidy(s);sync();warehouseAuto();
      flash(n?'这次自动存好 '+n+' 份。':s.warehouse.auto?'选好了。背篓里剩下的都在。':'以后可以自己慢慢整理。');
    }
    function warehousePlan(){
      const s=state(),level=W.level(s),next=W.next(s),hall=W.needsHall(s);
      const strip='<div class="store-levels">'+W.tiers.map((a,i)=>
        '<div class="'+(i<level?'done':i===level?'next':'')+'">'+item(a.icon)+'<b>'+a.name+'</b>'+small(a.size+' 份')+'</div>').join('')+'</div>';
      const cost=next?Object.entries(next.cost).map(([k,n])=>{
        const have=R.amount(s,k),held=k==='coins'?0:stored(s,k)+(k==='wool'?stored(s,'fleece'):0);
        const d=have<n;
        return '<div class="'+(d?'short':'')+'">'+item(k==='coins'?'coin':k)+'<span>'+R.labels[k]+small(have+' / '+n+(d&&held?' · 库里有 '+held:''))+'</span></div>';
      }).join(''):'';
      const help=hall?controls(btn('castlePlan','还差一座主楼，去看图纸','soft','hall')):'';
      const detail=next?p('下一间是'+next.name+'，能多放 '+(next.size-W.capacity(s))+' 份。'+next.text)+
        '<div class="store-cost">'+cost+'</div>'+note('可用 / 需要。只用身上的余料，仓库里存的不会自动扣。')+
        help+controls(action('warehouseBuild','动手扩建','',!W.canUpgrade(s)),btn('warehouseGroup','从仓库取料','soft','materials')):
        banner(s)+p(W.tier(s).text)+controls(btn('travel','去看看粮仓','soft','ranch'));
      page('warehousePlan','从木箱到粮仓',strip+detail+controls(back(),btn('ranchStock','去找建材','sub'),btn('toMarket','去卖收成','sub','sell')));
    }
    function warehouseBuild(){
      const s=state();if(!W.upgrade(s))return;
      sync();Nature.play('chop');
      page('warehouseBuilt','新仓库盖好了',banner(s)+p(W.tier(s).text)+controls(action('warehouse','整理东西'),btn('travel','去牧场看看','soft','ranch')));
    }
    return {warehouse,warehouseGroup,warehouseBulk,warehousePick,warehouseQty,warehouseMove,
      warehouseAuto,warehouseMode,warehousePlan,warehouseBuild};
  }
  window.WarehouseBook={create};
})();
