// 麦坡的手记。两列三排和地里的方向一致，每条垄可以单独播种、照料和收割。
(() => {
  'use strict';
  const W=window.Wheat,F=window.Farm;
  const sides=['左后','右后','左中','右中','左前','右前'];
  const titles=['荒地','歇土','空垄','青苗','抽穗','金黄'];
  const p=t=>'<p>'+t+'</p>';
  const wait=n=>'现实'+F.realTime(n);
  // 小图上草色随实际长势变化。空地、整地、出苗、抽穗和成熟各有独立轮廓。
  function patch(phase){
    let strokes='';
    for(let i=0;i<6;i++){
      const x=10+i*11,y=32+(i%2)*4,h=phase===1?11:17+((i*3)%5);
      strokes+='<path d="M'+(x-7)+' '+y+'l10 -4" stroke="#b38054" stroke-width="3"/>';
      if(phase<=0&&phase!==-2)continue;
      const sprout=phase===1||phase===-2;
      const veg=phase===3?'#b66f18':phase===-2?'#807141':'#658044';
      strokes+='<path d="M'+x+' '+y+'q0 -6 3 -'+h+'m-3 '+(h-6)+'q-1 -5 -5 -7m6 5l6 -5" stroke="'+veg+'" stroke-width="2"/>';
      if(!sprout)strokes+='<ellipse cx="'+(x+4)+'" cy="'+(y-h)+'" rx="3.1" ry="6" transform="rotate(25 '+(x+4)+' '+(y-h)+')" fill="'+(phase===3?'#f5b833':'#b2b353')+'"/>';
    }
    return '<svg class="wheat-icon" aria-hidden="true" viewBox="0 0 78 44" fill="none" stroke-linecap="round">'+
      '<path d="M2 35L15 25L72 25L76 36Q37 48 2 35" fill="'+(phase===-2?'#d2be81':phase===-1?'#c8ab75':'#daac72')+'"/>'+strokes+'</svg>';
  }
  function create(ui,state){
    const {show,btn,item,controls,sync,travel,flash}=ui;
    const here=act=>state().place==='wheat'?act():travel('wheat',act);
    const page=(id,title,body)=>show(id,title,body,'wide-page wheat-page');
    const back=()=>btn('wheat','回到麦坡','sub');
    const mill=()=>btn('mill',item('handmill')+'去磨坊');
    const market=()=>btn('wheatStore',item('wheat')+'麦仓');
    const header=(title,line,pic='wheat')=>'<div class="wheat-head">'+item(pic)+'<div><b>'+title+'</b><small>'+line+'</small></div></div>';
    const act=(sound,showPage,msg)=>{
      window.Scene?.stop();sync();Nature.play(sound);showPage();if(msg)flash(msg,2400);
    };
    function wheat(){
      const s=state();
      if(s.place!=='wheat')return here(wheat);
      const n=W.open(s),ready=W.golden(s),a=s.wheat;
      const title=n?'已开 '+n+' / 6 垄 · 割过 '+W.cuts(s)+' 茬':'从晨光垄开始';
      const line=!n?'清草、松土，第一垄不花钱。':(ready?ready+' 垄已金黄 · ':'')+'麦粒 '+a.grain+' 份 · 留种 '+a.seed+' 袋';
      const plots=W.rows.map(({name},i)=>{
        const phase=W.stage(s,i),left=W.remaining(s,i);
        const text=phase===3?'麦熟了 · 去收割':phase>0?titles[phase+2]+' · '+wait(left):
          phase===0?'空垄 · 去播种':phase===-1?left?'歇土 · '+wait(left):'可以翻土了':W.canClear(s,i)?'去清草':'尚未开垦';
        return btn('furrow',patch(phase)+'<span><b>'+name+'</b><small>'+text+'</small></span>',
          'wheat-patch '+(phase===3?'golden':phase===-2&&n!==i?'wild':phase>=1?'growing':''),i);
      }).join('');
      page('wheat','金穗麦坡',header(title,line)+'<div class="wheat-fields">'+plots+'</div>'+
        p('每垄留一条小路。走进麦田听听风，等一坡麦浪都变成金色。')+
        controls(market(),mill(),btn('close','去麦田走走','sub')));
    }
    function furrow(k){
      const i=+k,s=state();
      if(!Number.isInteger(i)||!W.rows[i])return;
      if(s.place!=='wheat')return here(()=>furrow(i));
      const f=W.rows[i],a=s.wheat,q=a.plots[i],phase=W.stage(s,i);
      let body='';
      if(phase<0){
        const next=W.open(s),count=W.cuts(s),left=W.remaining(s,i),wood=F.available(s,'wood');
        const line=phase===-2?i===next?'先拔掉草根，让泥土晒一晒。':'沿着山路一垄一垄往上开。':
          left?'让新土歇一歇，再过 '+wait(left)+'就能翻土。':'泥土松了，可以理出第一道沟了。';
        const cost=!i?p('奥托把旧锄头靠在篱笆边，旁边还有一袋麦种。两样都送给你。'):
          '<div class="wheat-price">'+[['割麦',count,f.cuts,'茬'],['金币',s.coins,f.cost,''],['木料',wood,f.wood,'']].map(([name,n,want,unit])=>
            '<span class="'+(n>=want?'ok':'')+'">'+name+'<b>'+n+' / '+want+unit+'</b></span>').join('')+'</div>'+
          p('清草不花钱。新土歇 '+f.hours+' 个谷中小时后才能翻土，翻土才扣金币和木料。木料能在松影林捡到。');
        const tap=phase===-1?btn('wheatTill',i?'付工钱，翻好这垄地':'翻土开第一垄','primary',i,!W.canTill(s,i)):
          next===i?btn('wheatClear','拔草清垄','primary',i,!W.canClear(s,i)):btn('furrow','去'+W.rows[next].name,'primary',next);
        body=header(sides[i]+' · '+titles[phase+2],line,'axe')+cost+controls(tap)+
          (i?controls(btn('travel','去捡木料','sub','wood'),market()):'');
      }else if(!phase){
        const choices=Object.entries(W.types).map(([id,d])=>btn('wheatSow',patch(id==='early'?1:3)+
          '<b>'+d.name+'</b><small>'+d.days+' 个谷中日 · 至少 '+d.yield+' 份</small>','wheat-choice',i+':'+id)).join('');
        body=header('留种 '+a.seed+' 袋','播一袋，收割时再留一袋。早熟麦和长穗麦共用麦种。')+
          p('选好就播下。从播种那一刻起算，一个谷中日是现实 8 小时。')+
          '<div class="wheat-fields">'+choices+'</div>';
      }else{
        const plant=q.plant,d=W.types[plant.id],left=W.remaining(s,i),n=W.yieldCount(plant);
        const line=phase===3?'这垄能收 '+n+' 份麦粒，另留一袋种子。':
          '还要 '+wait(left)+'成熟。现在预计能收 '+n+' 份麦粒。';
        const tended=phase===1?plant.weed:plant.tie;
        const action=phase===3?btn('wheatReap','弯腰割麦','primary',i):
          btn('wheatTend',phase===1?plant.weed?'拔过草了':'拔草 · 多收 1 份':plant.tie?'扶过麦穗了':'扶穗 · 多收 1 份','primary',i,tended);
        const status=phase===3?'麦芒在太阳下闪着光。不急着收，整片金色能一直留在山坡上。':
          (phase===1?'再过 '+wait(left-d.days*720)+'抽穗。':'穗子沉甸甸的，麦秆弯下了腰。')+'青苗时拔草，抽穗后扶穗，各能多收一份。没来得及也有收成。';
        body=header(d.name+' · '+titles[phase+2],line)+
          '<div class="wheat-phases">'+[1,2,3].map(n=>'<span class="'+(phase===n?'current':'')+'">'+patch(n)+titles[n+2]+'</span>').join('')+'</div>'+
          p(status)+controls(action,btn('close','看麦浪','soft'));
      }
      page('furrow',f.name,body+controls(back(),mill()));
    }
    function wheatStore(){
      const s=state(),a=s.wheat,n=a.grain,price=W.quote(s);
      page('wheatStore','山坡上的麦仓',header('麦粒 '+n+' 份 · 留种 '+a.seed+' 袋','收过 '+a.brought+' 份，今天每份底价 '+price+' 金币。')+
        p('种子单独装袋。卖光麦粒也能接着种，带去磨坊还能做面粉和饲料。')+
        saleHint(s)+controls(btn('wheatSell','卖 1 份 · '+Haul.proceeds(s,price),'soft','1',!n||!Haul.canSell(s)),n>1?btn('wheatSell','卖完 · '+Haul.proceeds(s,n*price)+' 金币','soft','all',!Haul.canSell(s)):'')+
        controls(back(),mill()));
    }
    function wheatSell(id){
      const s=state(),v=W.sell(s,id==='all'?s.wheat.grain:1);
      if(v)act('coins',wheatStore,'收下了 '+v+' 金币。');
    }
    function wheatClear(i){
      if(W.clear(state(),+i))act('seed',()=>furrow(i),'草清干净了。');
    }
    function wheatTill(i){
      if(W.till(state(),+i))act('chop',()=>furrow(i),'新垄翻好了，还有一袋麦种。');
    }
    function wheatSow(key){
      const [i,id]=key.split(':');
      if(W.sow(state(),+i,id))act('seed',()=>furrow(i),'播下了'+W.types[id].name+'。');
    }
    function wheatTend(i){
      if(W.tend(state(),+i))act('seed',()=>furrow(i),'这垄会多收一份。');
    }
    function wheatReap(i){
      const n=W.reap(state(),+i);
      if(n)act('harvest',wheat,'麦粒入库 '+n+' 份，留种一袋。');
      else if(W.stage(state(),+i)===3)ui.flash('仓库放不下这一垄，麦子还在地里。');
    }
    return {wheat,furrow,wheatStore,wheatSell,wheatClear,wheatTill,wheatSow,wheatTend,wheatReap};
  }
  window.WheatBook={create};
})();
