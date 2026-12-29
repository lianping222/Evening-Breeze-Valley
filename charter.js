// 星穗庆典。每一页列出可核对的生活记录，交付只取未预留的货物。
(() => {
'use strict';
const F=Farm,R=Ranch,T=Terrace,M=Workshop;
const stages=[
  ['摆第一张摊','basket','在磨坊外摆张桌子，给赶路的人留顿早饭。',{egg:2,tomato:1},
    '桌边放了三把椅子，最矮的那把，刚好够一只金毛把下巴搁上去。'],
  ['铺好田间路','wagon','麦子要过磅了。先把车辙最深的那段路铺平。',{wheat:3,wood:4,brick:3},
    '车轮碾过新路，头一次没把牛奶洒在半道上。路旁多了一辆装麦穗的小车。'],
  ['缝一面街旗','cloth','镇上的人各送来一块布。最后一针，留给你。',{cloth:2,sunflower:4,flour:5},
    '风把第一面街旗吹开了。从钟楼上望去，颜色正像一小片晴天。'],
  ['开一间花铺','rose','花铺里的长凳，留给每一个走累了的人。',{sachet:3,jam:2,cheese:4,beam:6},
    '织布坊送来坐垫，薇拉在椅背上系了一大把薰衣草。牧场门口，玫瑰开了。'],
  ['修好城门','tower','让远方来的人隔着山坡就能看见两座门楼。',{stone:32,brick:26,beam:18,cloth:6,rose:4},
    '石匠爬下梯子，让你第一个走过门洞。身后一串轻快的爪印，比你先一步到了。'],
  ['星穗庆典','pennant','麦田、山坡和工坊街，合起来办一场全谷的丰收宴。',{lotus:4,bun:12,cheese:10,jam:6,sachet:5,cloth:8,wheat:48},
    '第一张摊子还在。原来放三把椅子的地方，今天坐满了整条街。天一黑，就放烟花吧。']
];
const title=s=>stages[s.charter.length]?.[0]||'星穗之城';
function goals(s,i){
  const pens=n=>R.ids.filter(k=>R.level(s,k)>=n).length;
  const houses=R.castle(s).filter(Boolean).length;
  const done=M.total(s);
  switch(i){
    case 0:return [['收菜',s.harvests,1,'travel','yard']];
    case 1:return [['收过麦子',Wheat.cuts(s),1,'wheat'],['有动物住处',pens(1),1,'ranch'],['送出订单',done,1,'orderBoard']];
    case 2:return [['风车磨坊',Number(M.built(s,'windmill')),1,'castle'],['开放梯田',s.terrace.open,2,'terrace'],['送出订单',done,6,'orderBoard']];
    case 3:return [['二级圈舍',pens(2),3,'ranch'],['城堡建筑',houses,3,'castle'],['送出订单',done,16,'orderBoard']];
    case 4:return [['城堡建筑',houses,6,'castle'],['开荒麦垄',Wheat.open(s),6,'wheat'],['送出订单',done,32,'orderBoard']];
    case 5:return [['三级圈舍',pens(3),6,'ranch'],['开遍工坊街',M.buildings.filter(k=>M.built(s,k)).length,M.buildings.length,'workshop'],
      ['梯田收过的品种',T.kinds(s),6,'terrace'],['不同的订单',Object.values(s.workshop.delivered).filter(Boolean).length,12,'orderBoard'],['送出订单',done,64,'orderBoard']];
    default:return [];
  }
}
const qualified=(s,i)=>goals(s,i).every(([,v,n])=>v>=n);
function validate(raw,s){
  if(!Array.isArray(raw)||raw.length>stages.length||!raw.every((d,i)=>Number.isSafeInteger(d)&&
    d>=(i?raw[i-1]:1)&&d<=s.day&&qualified(s,i)))throw Error('开拓册上的纪念日不完整。');
  return raw.slice();
}
const ready=(s,i)=>i===s.charter.length&&!!stages[i]&&qualified(s,i)&&M.afford(s,stages[i][3]);
function deliver(s,i){
  if(!Number.isInteger(i)||!ready(s,i)||!M.pay(s,stages[i][3]))return false;
  s.charter.push(s.day);F.note(s,'开拓册 · '+stages[i][0]+'。'+stages[i][4]);
  return true;
}
function create(ui,state,all){
  const {show,item,controls,btn,travel,sync,view,flash}=ui;
  const link=(act,id)=>btn(act,'去看看','sub',id);
  function charter(page){
    const s=state(),done=s.charter.length;
    const i=page!==''&&Number.isInteger(+page)&&stages[+page]?+page:Math.min(done,stages.length-1);
    const [label,k,body,cost,text]=stages[i],past=done>i;
    const steps=stages.map((v,j)=>btn('charter',j<done?'✓ '+(j+1):j+1,'soft'+(j===i?' active':''),j)).join('');
    const meter=([key,v,n,act,id])=>'<div class="charter-line"><span>'+key+'</span><progress value="'+v+'" max="'+n+'"></progress><b>'+v+' / '+n+'</b>'+(v>=n?'✓':link(act,id))+'</div>';
    const supplies=Object.entries(cost).map(([id,n])=>{
      const v=M.amount(s,id),name=M.labels[id]||T.crops[id]?.name;
      const act=T.ids.includes(id)?'terrace':id==='wheat'?'wheat':M.products.includes(id)||id==='flour'?'workshop':
        R.resources.includes(id)?'ranchStock':'travel';
      return meter([item(id)+name,v,n,act,id==='wood'?'wood':'yard']);
    }).join('');
    const next=btn('charter','翻到下一页','primary',i+1);
    show('charter','星穗开拓册 · '+done+' / 6',
      '<div class="trip-role chapters">'+steps+'</div><div class="strip">'+item(k)+'<div><b>'+label+'</b><small>'+
      (past?'第 '+s.charter[i]+' 天 · 已完成':body)+'</small></div></div>'+
      (past?'<div class="note"><p>'+text+'</p></div>':'<h3>准备好这些事</h3>'+goals(s,i).map(meter).join('')+
      '<h3>要带去牧场的东西</h3>'+supplies+'<p>只在确认交付时收下上面这些东西。厨房预留的食材会留在家里。</p>')+
      controls(btn('ways','生活路线','sub'),past?(i===5?btn('fireworks','看庆典烟花','primary'):next):
        i>done?btn('charter','先去做「'+title(s)+'」','primary',done):btn('bringCharter',ready(s,i)?'带去牧场交付':'还差一点','primary',i,!ready(s,i)))+
      (!past&&i<5?controls(btn('charter','看看后面的目标','sub',i+1)):''),
      'wide-page');
  }
  function bringCharter(id){
    const s=state(),i=+id;
    if(!ready(s,i))return charter();
    if(s.place!=='ranch')return travel('ranch',()=>bringCharter(id));
    const v=stages[i],items=Object.entries(v[3]).map(([k,n])=>(M.labels[k]||T.crops[k]?.name)+' × '+n).join('、');
    show('bringCharter',v[0],'<p>这一次送出'+items+'。物品会用在镇上的工程里。</p>'+
      controls(btn('charter','再等等'),btn('giveCharter','确认交付','primary',i)));
  }
  function fireworks(){
    const s=state();if(s.charter.length<6)return;
    if(s.place!=='ranch')return travel('ranch',fireworks);
    if(Countryside.street)Countryside.toggle();
    Scene.stop();[s.x,s.y]=[800,635];Scene.fit();
    if(s.minute>=300&&s.minute<1220){flash('烟花在 20:20 后升空，离那时还有'+F.realTime(1220-s.minute)+'。',3600);return}
    sync();view();Countryside.celebrate();Nature.play('bell');flash('站在城门下，抬头看。',1850);
  }
  return {charter,bringCharter,fireworks,giveCharter(id){
    const s=state(),i=+id;if(deliver(s,i)){Nature.play('bell');sync()}
    charter(i);
  }};
}
window.Charter={create,stages,title,goals,ready,deliver,validate};
})();
