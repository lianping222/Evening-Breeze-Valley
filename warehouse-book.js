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
    const loose=(s,id)=>W.available(s,id)+W.kept(s,id)-W.fresh(s,id);
    const movable=(s,id)=>Math.min(W.fresh(s,id),W.available(s,id));
    const badge=key=>W.groups[W.catalog[key].group].name;
    const market=s=>btn('toMarket',s.place==='village'?'回摊位':'去赶集','primary','sell');
    const sail=s=>window.Sailing?.moored(s)?action('sailing','回到帆船'):'';
    const receipt=(s,n,way,name='')=>(way==='in'?'已保管 ':'已取出 ')+n+' 份'+name+'。仓库还空 '+W.free(s)+' 份。';
    function banner(s){
      const left=W.free(s),name=W.level(s)===5?html(s.ranch.name)+' · '+W.title(s):W.title(s);
      const size=W.capacity(s),used=W.used(s),fresh=W.fresh(s),safe=used-fresh;
      const fill='<div class="store-track"><i style="width:'+fresh*100/size+'%"></i><i style="width:'+safe*100/size+'%"></i></div>';
      return '<div class="store-banner">'+item(W.icon(s))+'<div><b>'+name+'</b>'+
        small('已存 '+used+' / '+size+' 份 · '+(left?'还能放 '+left+' 份':'仓库已满'))+fill+
        '<div class="store-legend"><span>周转区 '+fresh+'</span><span>保管区 '+safe+'</span></div></div></div>';
    }
    const action=(act,label,id='',off=false)=>btn(act,label,'primary',id,off);
    const note=(x)=>'<div class="store-note">'+x+'</div>';
    function warehouse(){
      const s=state();
      const tabs=Object.entries(groups).map(([k,g])=>{
        const n=sum(s,k,W.stored),fresh=sum(s,k,W.fresh),outside=sum(s,k,loose);
        const line=n?'周转 '+fresh+' · 保管 '+(n-fresh):outside?'手上 '+outside+' 份':'暂无库存';
        return btn('warehouseGroup',item(g.icon)+'<span>'+g.name+small(line)+'</span>',
          'store-bin'+(n?' filled':''),k);
      }).join('');
      const full=W.free(s)?'':'<div class="store-full">放不下的收成还在原处。取出或卖掉一些，再回来收吧。</div>';
      page('warehouse','我的仓库',banner(s)+full+
        controls(sail(s),market(s),btn('warehousePlan',W.next(s)?'扩建仓库':'仓库等级'),btn('warehouseAuto','整理散货'))+
        note('收成自动进周转区，赶集、做饭和开工都能用。想留的放进保管区，取出前谁也不动。')+
        '<div class="store-bins">'+tabs+'</div>'+
        controls(btn('bag',item('creel')+'背篓'),btn('castle',item('hall')+'我的城堡'),btn('close','继续散步','sub')));
    }
    function warehouseGroup(key){
      if(!Object.hasOwn(groups,key))return;
      const s=state(),g=groups[key],stock=s.warehouse.stock;
      const ids=W.list(key).filter(k=>W.stored(s,k)||W.available(s,k)||W.kept(s,k));
      const out=sum(s,key,(a,k)=>W.maximum(a,k,'out')),incoming=sum(s,key,W.available);
      // 周转区转保管不占新位置。只有手上的散货共用剩下的空位。
      const n=Math.min(incoming,sum(s,key,movable)+W.free(s)),fresh=sum(s,key,W.fresh);
      const where='周转区 '+fresh+' · 保管区 '+(sum(s,key,W.stored)-fresh)+' · 全仓空位 '+W.free(s);
      const table=ids.map(k=>{
        const c=W.catalog[k],held=W.kept(s,k);
        const name=c.name+(held?small('其中留菜 '+held+' 份'):'');
        return btn('warehousePick',item(c.icon)+'<span>'+name+'</span><b>'+loose(s,k)+'</b><b>'+W.fresh(s,k)+'</b><b>'+stock[k]+'</b><i aria-hidden="true">›</i>',
          'store-row',key+':'+k,!W.stored(s,k)&&!W.available(s,k));
      }).join('');
      const more=key==='seeds'?'菜籽和梯田种子分开存。麦坡每垄留的麦种会一直留在地头。':
        key==='materials'?'草甸和牧场的羊毛分开记账，取出后各自送回原处。':key==='grain'?'已放进食槽的口粮不会动。':
        key==='all'?'按清单从上往下整理。手动取出不会取消留菜。':'取出后送回'+g.where+'。厨房留菜仍会留给晚饭。';
      page('warehouseGroup',g.name,note(where)+
        (table?controls(action('warehouseBulk',n?'保管 '+n+' 份':incoming?'仓库已满':'暂无可保管物品',key+':in',!n),
          btn('warehouseBulk',out?'取出 '+out+' 份':'暂无可取物品','soft',key+':out',!out))+
          note('保管起来的东西不会被卖掉或用掉。取出时先取保管区，再取周转区。')+
          (incoming>n?note('空位不够，剩下的 '+(incoming-n)+' 份仍留在手上。'):'')+
          '<div class="store-sheet"><div class="store-row store-columns"><span>点一行选数量</span><b>手上</b><b>周转</b><b>保管</b></div>'+table+'</div>':
          '<div class="store-empty">'+item(g.icon)+p('这里还空着。')+'</div>')+
        note(more)+controls(back(),!W.free(s)&&W.next(s)?btn('warehousePlan','扩建仓库'):'',sail(s),market(s)));
    }
    function warehouseBulk(key){
      const [group,way]=key.split(':'),s=state();
      if(!Object.hasOwn(groups,group))return;
      const n=W.bulk(s,group,way);
      if(!n)return;
      sync();Nature.play(way==='in'?'door':'harvest');warehouseGroup(group);flash(receipt(s,n,way));
    }
    const entry=key=>{
      const [group,id]=key.split(':');
      return Object.hasOwn(groups,group)&&W.list(group).includes(id)?{group,id}:null;
    };
    function warehousePick(key){
      const q=entry(key);if(!q)return;
      const {group,id}=q,s=state(),c=W.catalog[id],held=W.kept(s,id);
      const input=W.maximum(s,id,'in'),out=W.maximum(s,id,'out'),max=Math.max(input,out);
      if(!max&&!W.available(s,id)&&!W.stored(s,id))return warehouseGroup(group);
      const number='<div class="store-step">'+btn('warehouseQty','−','soft',key+':-1')+
        '<input id="storeCount" type="number" min="1" max="'+Math.max(1,max)+'" step="1" inputmode="numeric" value="1" aria-label="存取份数">'+
        btn('warehouseQty','＋','soft',key+':1')+'</div>';
      const choose=controls(btn('warehouseQty','可保管 '+input,'soft',key+':in',!input),btn('warehouseQty','可取 '+out,'soft',key+':out',!out));
      page('warehousePick',c.name,'<div class="store-single">'+item(c.icon)+'<div>手上<b>'+loose(s,id)+'</b></div>'+
        '<div>周转区<b>'+W.fresh(s,id)+'</b></div><div>保管区<b>'+s.warehouse.stock[id]+'</b></div></div>'+
        note(badge(id)+' · 仓库还空 '+W.free(s)+' 份'+(held?' · 其中留菜 '+held+' 份':''))+
        number+choose+controls(action('warehouseMove','保管',key+':in',!input),btn('warehouseMove','取出','soft',key+':out',!out))+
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
      const extra=Math.max(0,n-movable(s,q.id)),safe=s.warehouse.stock[q.id];
      const into=extra?'保管这批要用 '+extra+' 个空位。':'从周转区转入保管区，不多占空位。';
      const from=n>safe&&safe?'取出时先取保管区的 '+safe+' 份，其余从周转区拿。':
        '从'+(safe?'保管区':'周转区')+'取出可腾出 '+n+' 个空位。';
      $('#storeTip').textContent=!ok?'请填一个正整数。':!input&&!out?'仓库已满，先取出一些其他物品。':
        n>Math.max(input,out)?'这个数量放不下或不够取。':(n<=input?into:'')+(n<=out?from:'');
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
      flash(receipt(s,n,way,W.catalog[q.id].name));
    }
    function warehouseAuto(){
      const s=state(),n=s.warehouse.auto;
      const choices=W.options.map(v=>btn('warehouseMode',v?'留 '+v+' 份':'关闭',n===v?'primary':'soft',v,n===v)).join('');
      page('warehouseAuto','整理散货',banner(s)+p('每次收获都会自动入库。这里只管手边的散货。')+
        '<div class="store-modes">'+choices+'</div>'+
        '<div class="note">'+p(n?'手边留 '+n+' 份，多出的散货送进保管区。':'已关闭散货整理。新收成仍会进周转区。')+
        p('选好份数就会整理一次。已装车的货、手动挑好的货、厨房留菜和种子都不动。')+
        p('手动取出的东西会留在身上，重新选份数时再整理。仓库装不下的散货仍在手边。')+'</div>'+
        controls(back(),btn('warehouseGroup','查看库存','soft','all')));
    }
    function warehouseMode(key){
      const s=state();if(!W.setAuto(s,+key))return;
      const n=W.tidy(s);sync();warehouseAuto();
      flash(n?'这次保管了 '+n+' 份散货。':s.warehouse.auto?'已选好手边要留的份数。':'散货整理已关闭。收成照常入库。');
    }
    function warehousePlan(){
      const s=state(),level=W.level(s),next=W.next(s),hall=W.needsHall(s);
      const strip='<div class="store-levels">'+W.tiers.map((a,i)=>
        '<div class="'+(i<level?'done':i===level?'next':'')+'">'+item(a.icon)+'<b>'+a.name+'</b>'+small(a.size+' 份')+'</div>').join('')+'</div>';
      const cost=next?Object.entries(next.cost).map(([k,n])=>{
        const have=R.amount(s,k),held=k==='coins'?0:s.warehouse.stock[k]+(k==='wool'?s.warehouse.stock.fleece:0);
        const d=have<n;
        return '<div class="'+(d?'short':'')+'">'+item(k==='coins'?'coin':k)+'<span>'+R.labels[k]+small(have+' / '+n+(d&&held?' · 保管区 '+held:''))+'</span></div>';
      }).join(''):'';
      const help=hall?controls(btn('castlePlan','还差一座主楼，去看图纸','soft','hall')):'';
      const detail=next?p('下一间是'+next.name+'，能多放 '+(next.size-W.capacity(s))+' 份。'+next.text)+
        '<div class="store-cost">'+cost+'</div>'+note('可用 / 需要。周转区的材料可以直接用，保管区的要先取出。')+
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
