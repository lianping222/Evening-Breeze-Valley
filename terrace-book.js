// 山路上的六块地和山顶的小摊。播种、浇水和收获都用地块号与左右位置定位。
(() => {
  'use strict';
  const F=window.Farm,T=window.Terrace;
  const slotName=['左边','右边'];
  const names=['左上','上排中间','右上','左下','下排中间','右下'];
  const p=t=>'<p>'+t+'</p>';
  const note=t=>'<small class="terrace-note">'+t+'</small>';
  const grid=t=>'<div class="terrace-grid">'+t+'</div>';
  const timeLeft=n=>'现实'+F.realTime(n);
  const costText=pack=>Object.entries(pack).map(([k,n])=>Ranch.labels[k]+' × '+n).join('、');
  const stock=a=>T.ids.reduce((n,k)=>n+a[k],0);
  function create(ui,state){
    const {btn,item,controls,show,sync,travel,flash}=ui;
    const at=act=>state().place==='terrace'?act():travel('terrace',act);
    const page=(id,title,body)=>show(id,title,body,'wide-page terrace-page');
    const back=()=>btn('terrace','六块梯田','sub');
    const shop=()=>btn('terraceStore',item('hamper')+'山顶小摊');
    const tile=(act,key,pic,name,text,cls='',off=false)=>btn(act,
      item(pic)+'<span>'+name+'<small>'+text+'</small></span>','terrace-tile '+cls,key,off);
    const returning=i=>btn('field','回'+T.fields[i].name,'sub',i);
    const finish=(sound,act,msg)=>{
      window.Scene?.stop();sync();Nature.play(sound);act();if(msg)flash(msg,2300);
    };
    const summary=(pic,title,text)=>'<div class="terrace-lead">'+item(pic)+'<div><b>'+title+'</b><small>'+text+'</small></div></div>';
    function terrace(){
      const s=state(),a=s.terrace;
      if(s.place!=='terrace')return at(terrace);
      const soon=T.ripe(s),n=T.harvests(s);
      const cards=T.fields.map(({name},i)=>{
        const row=a.rows[i],open=T.opened(s,i),ready=row.filter(v=>v&&T.stage(s,v)===3).length;
        const next=i===a.open,why=!open?'尚未开垦':ready?'可收 '+ready+' 株':
          !row[0]&&!row[1]?'两处空地':!row[0]||!row[1]?'可再种一株':'正在长大';
        const pics=open?row.map(v=>v?item(v.id):'<i>＋</i>').join(''):item(T.ids[i]);
        return btn('field','<span class="terrace-pair">'+pics+'</span><b>'+name+'</b><small>'+
          (next?(T.canOpen(s,i)?'现在能开垦':'查看开垦条件'):why)+'</small>',
          'terrace-card'+(ready?' ripe':next?' next':open?'':' later'),i);
      }).join('');
      const line=!n&&!a.rows.flat().some(Boolean)?'从朝阳坡开始种向日葵。':
        (soon?soon+' 株成熟了':'种了 '+T.kinds(s)+' 种作物')+' · 采收 '+n+' 茬 · 余种 '+stock(a.seeds)+' 包';
      page('terrace','云上梯田',summary('sunflower',a.open===6?'从山脚种到了云顶':'已开垦 '+a.open+' / 6 块地',line)+
        '<div class="terrace-fields">'+cards+'</div>'+
        note('一块地能种两株。每次收获都留一包种子，晚些来收也无妨。')+
        controls(shop(),btn('terraceSeeds',item('seedBag')+'种子册'),btn('close','看看山景','sub')));
    }
    function clearing(s,i){
      const a=s.terrace,f=T.fields[i],next=i===a.open;
      const needs=[[T.harvests(s),f.harvests,'采收茬数'],[T.kinds(s),f.kinds,'收过的品种'],[s.coins,f.cost,'金币'],[F.available(s,'wood'),f.wood,'木料']];
      const lines=needs.map(([own,want,what])=>'<span class="'+(own>=want?'enough':'')+'">'+what+'<b>'+own+' / '+want+'</b></span>').join('');
      page('field','开垦'+f.name,summary(T.ids[i],names[i]+' · 两处空地','开好送一包'+T.crops[T.ids[i]].name+'种子，小摊也会开始卖。')+
        (!next?p('先修通往'+T.fields[a.open].name+'的山路，再顺着石阶往上开。'):'')+
        '<div class="terrace-needs">'+lines+'</div>'+note('只花金币和可用木料。采收记录一直算数，木料能在松影林捡到。')+
        controls(next?btn('terraceOpen','花 '+f.cost+' 金币和 '+f.wood+' 份木料开垦','primary',i,!T.canOpen(s,i)):
          btn('field','去'+T.fields[a.open].name,'primary',a.open))+
        controls(back(),btn('travel','去捡木料','sub','wood'),shop()));
    }
    function field(k){
      const i=Number(k),s=state();
      if(!Number.isInteger(i)||!T.fields[i])return;
      if(s.place!=='terrace')return at(()=>field(i));
      if(!T.opened(s,i))return clearing(s,i);
      const places=s.terrace.rows[i].map((v,j)=>{
        const key=i+':'+j;
        if(!v)return '<div class="terrace-bed"><b>'+slotName[j]+' · 空地</b>'+item('seedBag')+
          '<small>想在这儿种点什么？</small>'+btn('terraceChoose','挑种子','primary',key)+'</div>';
        const d=T.crops[v.id],left=T.left(s,v),ripe=!left,yieldCount=v.watered?3:2;
        const line=ripe?'可收 '+yieldCount+' 份，留种一包':'还差 '+timeLeft(left);
        const action=ripe?btn('terracePick','摘下来','primary',key):
          v.watered?'<span>已浇水 · 多收 1 份</span>':btn('terraceWater','浇水增产','soft',key);
        return '<div class="terrace-bed'+(ripe?' ripe':'')+'"><b>'+slotName[j]+' · '+d.name+'</b>'+item(v.id)+
          '<div class="terrace-bar"><i style="width:'+Math.floor(T.progress(s,v)*100)+'%"></i></div><small>'+line+'</small>'+action+'</div>';
      }).join('');
      page('field',T.fields[i].name,grid(places)+note('从播种那一刻起算，一个谷中日是现实 8 小时。浇一次水能多收一份，雨雪天播种自带水分。')+
        controls(back(),shop(),btn('close','去田里看看','sub')));
    }
    function terraceOpen(k){
      const i=+k;
      if(!T.unlock(state(),i))return;
      finish('chop',()=>field(i),'山路通了，收到一包'+T.crops[T.ids[i]].name+'种子。');
    }
    function terraceChoose(key){
      const [i,j]=key.split(':').map(Number),s=state();
      if(!T.opened(s,i)||T.plantAt(s,i,j)||!slotName[j])return;
      const cards=T.ids.map(id=>{
        const n=s.terrace.seeds[id],d=T.crops[id];
        return tile('terraceSow',key+':'+id,id,d.name,'现实 '+d.days*8+' 小时 · '+n+' 包',n?'':'muted',!n);
      }).join('');
      page('terraceChoose',T.fields[i].name+' · '+slotName[j],p('点有种子的作物，种在这块地上。')+grid(cards)+
        note('在松影林、草甸、溪桥和山坡花园散步，有时能捡到别处还买不到的种子。')+
        controls(returning(i),btn('terraceSeeds','看看种子册')));
    }
    function terraceSow(key){
      const [i,j,id]=key.split(':');
      if(T.sow(state(),+i,+j,id))finish('seed',()=>field(i),'种下了'+T.crops[id].name+'。');
    }
    function terraceWater(key){
      const [i,j]=key.split(':').map(Number);
      if(T.water(state(),i,j))finish('water',()=>field(i),'水渗进了泥土里。');
    }
    function terracePick(key){
      const [i,j]=key.split(':').map(Number),o=T.harvest(state(),i,j);
      if(o)finish('harvest',()=>field(i),T.crops[o.id].name+'入库 '+o.n+' 份，留种一包。');
      else ui.flash('仓库放不下，收成还在梯田。');
    }
    function shelf(seeds){
      const s=state(),a=s.terrace;
      if(s.place!=='terrace')return at(()=>shelf(seeds));
      const cards=T.ids.map((id,i)=>{
        const d=T.crops[id],n=seeds?a.seeds[id]:a.stock[id];
        const text=seeds?d.rarity+' · '+d.days+' 天 · '+n+' 包':n+' 份 · 底价 '+T.quote(s,id)+' 金币 / 份';
        return tile('terraceCrop',(seeds?'seed':'basket')+':'+id,id,d.name,text,!n?'muted':'');
      }).join('');
      const line=seeds?'上山散步时，记得看看脚下。':'卖给货郎，或换成城堡用的材料。';
      page(seeds?'terraceSeeds':'terraceStore',seeds?'山里的种子册':'山顶小摊',
        summary(seeds?'seedBag':'hamper',s.coins+' 金币 · '+(seeds?stock(a.seeds)+' 包种子':stock(a.stock)+' 份收成'),line)+
        grid(cards)+note(seeds?'每个品种第一次收获时，册子里都会多一句话。':'这里单独存放梯田收成，镇上卖整篓时不会动。收购价每天变，赶集日每份多 2 金币。')+
        controls(back(),seeds?shop():btn('terraceSeeds','去买种子'),btn('castle','我的城堡','sub')));
    }
    const terraceSeeds=()=>shelf(true),terraceStore=()=>shelf(false);
    function terraceCrop(key){
      const [tab,id]=key.split(':'),s=state(),a=s.terrace,seeds=tab==='seed';
      if(!T.ids.includes(id))return;
      const d=T.crops[id],i=T.ids.indexOf(id),n=a.stock[id],price=T.quote(s,id);
      let action;
      if(seeds){
        const buy=T.available(s,id)?btn('terraceBuy','买一包 · '+d.price+' 金币','primary',id,s.coins<d.price):
          btn('field','去看'+T.fields[i].name,'soft',i);
        action=p(T.available(s,id)?'手上有 '+s.coins+' 金币。':'开垦'+T.fields[i].name+'后能买到，散步时捡到的现在就能种。')+controls(buy);
      }else{
        action=p('今天每份底价 '+price+' 金币，手上还有 '+n+' 份。')+
          saleHint(s)+controls(btn('terraceSell','卖 1 份 · '+Haul.proceeds(s,price),'primary',id,!n||!Haul.canSell(s)),n>1?btn('terraceSell','卖完 · '+Haul.proceeds(s,n*price)+' 金币','soft',id+':all',!Haul.canSell(s)):'')+
          p('一份能换'+costText(d.trade)+'。')+controls(btn('terraceTrade','换 1 份，送去牧场','soft',id,!n));
      }
      const memory=a.first[id]?'<div class="terrace-memory">第 '+a.first[id]+' 天，第一次收获。'+d.text+'</div>':'';
      page('terraceCrop',d.name,summary(id,d.rarity+' · 生长 '+d.days+' 个谷中日（现实 '+d.days*8+' 小时）','种子 '+a.seeds[id]+' 包 · 收过 '+a.picked[id]+' 茬')+
        memory+action+controls(btn(seeds?'terraceSeeds':'terraceStore',seeds?'回种子册':'回小摊','sub'),back()));
    }
    function terraceBuy(id){
      if(T.buy(state(),id))finish('coins',()=>terraceCrop('seed:'+id),'买了一包'+T.crops[id].name+'种子。');
    }
    function terraceSell(key){
      const [id,all]=key.split(':'),s=state(),v=T.sell(s,id,all==='all'?s.terrace.stock[id]:1);
      if(v)finish('coins',()=>terraceCrop('basket:'+id),'收到 '+v+' 金币。');
    }
    function terraceTrade(id){
      if(T.trade(state(),id))finish('chop',()=>terraceCrop('basket:'+id),'送到牧场了。');
    }
    return {terrace,field,terraceOpen,terraceChoose,terraceSow,terraceWater,terracePick,
      terraceSeeds,terraceStore,terraceCrop,terraceBuy,terraceSell,terraceTrade};
  }
  window.TerraceBook={create};
})();
