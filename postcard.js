// 《晚风谷》旅途相册。按下快门时只取画布和谷里的时间地点，照片与进度分开存放。
(() => {
'use strict';
const F=window.Farm,W=window.Valley,limit=36,pageSize=6;
const paper={
  wheat:['麦田','#fff8e3','#f6e5c3','#65442e','#a34432','#be8f45'],
  fern:['春枝','#fbffed','#e0edd5','#284d43','#357560','#a8904e'],
  moon:['星河','#253959','#14233c','#ffebc5','#f3ca7d','#9eacc9'],
  bare:['原片']
};
const drawings={
  coast:'M-13 14L-9 -7H9L13 14M-13 -8H13M-8 -8V-19H8V-8M-12 -19L0 -27L12 -19M-25 -20L-16 -15M16 -15L25 -20M-30 17q5 -5 10 0t10 0t10 0t10 0t10 0t10 0M-20 24q5 -5 10 0t10 0t10 0t10 0',
  works:'M-26 22V-7L-8 -22 10 -7V22ZM-32 -3L-8 -24 16 -3M-14 22V3H-3V22M16 22V-17H25V22M13 -17H28V-23H13ZM-32 23H32',
  cottage:'M-32 -1L0 -26 32 -1M-24 -6V23H24V-6M-7 23V4H7V23M14 -15V-23H22V-9M-19 -1H-12V6H-19Z',
  yard:'M0 25V5M0 18Q-23 18 -23 6Q-7 5 0 18Q9 3 22 6Q20 17 0 18M-4 4Q-22 -3 -14 -22L-5 -14L0 -24L6 -14L16 -22Q21 -3 4 4Z',
  brook:'M-34 9Q0 -32 34 9M-32 16Q0 -23 32 16M-24 -1V-12M-12 -9V-18M0 -11V-21M12 -9V-18M24 -1V-12M-28 -9Q0 -33 28 -9M-19 21q5 -4 10 0t10 0t10 0t10 0',
  village:'M-17 23V-9H17V23M-22 -9L0 -26 22 -9ZM0 -26V-32M0 -4a9 9 0 1 0 0 18a9 9 0 1 0 0 -18M0 0V5L5 7M-24 23H24',
  wood:'M-24 17L-11 -2H-20L-8 -17H-14L-3 -30L8 -17H2L14 -2H6L18 17ZM-3 17V25M16 9L22 0H16L25 -10L34 0H29L37 12H19M25 12V21',
  meadow:'M-27 15Q-40 -4 -22 -9Q-17 -23 -2 -15Q12 -26 20 -11Q35 -10 32 2Q31 16 17 14Q5 23 -4 15Q-16 23 -27 15M-19 18V26M16 16V25M-19 0Q-11 -14 -1 -1Q0 13 -9 13Q-20 12 -19 0M-14 2h1M-7 2h1',
  garden:'M-7 23H6L3 6Q14 13 19 2Q32 -1 23 -12Q26 -24 12 -22Q0 -34 -11 -22Q-26 -23 -23 -10Q-35 -4 -24 6Q-17 11 -4 6ZM0 7V-10M0 2L-11 -7M0 -2L12 -12M-21 24H21',
  ranch:'M-25 24H25M-17 24L-10 -6H10L17 24M-4 24V13H4V24M0 -6L-21 -21L-16 -27L0 -6L21 -21L26 -16L0 -6L-20 11L-25 5L0 -6L19 12L24 6Z',
  terrace:'M-29 4Q-19 -14 -8 -6Q8 -33 30 -5M-28 10Q-11 5 -2 5H15Q27 5 29 0M-26 18Q-16 12 1 12H16Q25 12 32 7M-17 24Q-9 19 2 19H19Q25 19 29 15M-18 -16L-12 -22L-5 -18',
  wheat:'M0 26V-11Q-10 -18 0 -30Q10 -18 0 -11M0 1Q-16 -2 -18 -18Q-4 -15 0 1Q16 -2 18 -18Q4 -15 0 1M0 16Q-18 14 -21 -3Q-6 0 0 16Q18 14 21 -3Q6 0 0 16',
  kingdom:'M-29 24V-7H-15V1H15V-7H29V24H-29M-32 -7L-22 -22L-12 -7M12 -7L22 -22L32 -7M-8 1V-15H8V1M-10 -15L0 -30L10 -15M-6 24V15Q0 5 6 15V24M-22 2V9M22 2V9',
  throne:'M-29 -10L-10 1L0 -19L10 1L29 -10L23 16H-23ZM-22 23H22M-29 -12a3 3 0 1 0 0 -6a3 3 0 1 0 0 6M0 -20a3 3 0 1 0 0 -6a3 3 0 1 0 0 6M29 -12a3 3 0 1 0 0 -6a3 3 0 1 0 0 6',
  lake:'M-27 7L26 7L15 18H-16ZM-4 7V-25L-23 1H-4M3 -19L22 1H3ZM-31 23H-18M-9 25H11M20 22H30M22 -14v-11M17 -20h10'
};
const descriptions={
  coast:'把鞋子提在手里，等海水漫过脚背。',
  works:'山风吹过锯台，袖口沾了一点松木香。',
  cottage:'把窗户推开一点，听得见院子里的动静。',
  yard:'这一畦长得真好，留两颗给晚饭吧。',
  brook:'过桥的时候，我停下来看了会儿水。',
  village:'走到钟楼下，才想起来忘了买什么。',
  wood:'脚底下铺满了松针，走起路来轻轻的。',
  meadow:'风从草坡上吹过来，带着青草味。',
  garden:'沿着石墙走了一圈，才舍得回家。',
  ranch:'走到山坡这头，还听得见那边的牛铃。',
  terrace:'云在脚边，梯田一层一层通向山谷。',
  wheat:'风一过，麦田里也有了波浪。',
  kingdom:'站在城门下，还能看见远处那间小屋。',
  throne:'给老朋友留了座，长桌上摆着新烤的面包。',
  lake:'水边的光一晃一晃，像谁在抖开一匹绸子。'
};
function imprint(s){
  return {place:s.place,day:s.day,clock:F.clock(s),sky:F.skyName(s)};
}
function idea(s){
  if(F.snow(s))return s.place==='cottage'?'窗外在下雪，屋里暖烘烘的。':'脚印后面，还有一串小爪印。';
  if(s.weather==='rain')return s.place==='cottage'?'还不急着出门，再听一会儿雨。':'雨把山谷洗了一遍。';
  if(F.night(s)>.55)return s.place==='lake'?'今晚的星星，天上一半，水里一半。':'回家的路上，还有灯亮着。';
  if(F.dusk(s))return '晚饭可以再等一小会儿。';
  return descriptions[s.place]||'从晚风谷，寄一张风景给你。';
}
const title=card=>W.places[card.place].title;
const when=c=>F.seasonName(c.day)+' · 第 '+c.day+' 天　'+c.clock+' · '+c.sky;
const name=c=>'晚风谷-'+title(c)+'-第'+c.day+'天-'+c.clock.replace(':','')+'.jpg';
const jpeg=data=>typeof data==='string'&&data.startsWith('data:image/jpeg;base64,');
function imageType(bytes){
  // 部分本地入口不给 WebP 填 MIME 类型，先看文件头，再交给浏览器解码。
  if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
  if([137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'image/png';
  const header=String.fromCharCode(...bytes);
  if(header.startsWith('RIFF')&&header.slice(8,12)==='WEBP')return 'image/webp';
  return '';
}
function lineBreak(text){
  const chars=Array.from(text),half=Math.ceil(chars.length/2);
  for(let d=0;d<=Math.min(3,half-1);d++)for(const i of [half-d,half+d]){
    if(i<chars.length&&/[，。！？、,!? ]/.test(chars[i-1]))return [chars.slice(0,i).join(''),chars.slice(i).join('')];
  }
  return [chars.slice(0,half).join(''),chars.slice(half).join('')];
}
function sheet(records,place,page){
  const all=place?records.filter(c=>c.place===place):records;
  const pages=Math.max(1,Math.ceil(all.length/pageSize)),index=Math.max(0,Math.min(page,pages-1));
  return {all,pages,index,rows:all.slice(index*pageSize,(index+1)*pageSize)};
}

// 纸和印章都按千分尺绘制。照片始终保持取景比例，不裁掉边缘的小动物。
function stamp(ctx,c,x,y,r,ink){
  ctx.save();ctx.translate(x,y);ctx.rotate(-.13);ctx.scale(r/76,r/76);
  ctx.strokeStyle=ctx.fillStyle=ink;ctx.lineWidth=2.6;ctx.lineCap=ctx.lineJoin='round';
  const ring=n=>{ctx.beginPath();ctx.arc(0,0,n,0,Math.PI*2);ctx.stroke()};
  ring(75);ctx.setLineDash([2,5]);ctx.lineWidth=1.7;ring(69);ctx.setLineDash([]);
  ctx.textAlign='center';ctx.font='bold 17px serif';ctx.fillText('晚 风 谷',0,-37);
  ctx.font='bold 19px serif';ctx.fillText(title(c),0,51,87);
  ctx.lineWidth=3;ctx.stroke(new Path2D(drawings[c.place]||drawings.lake));
  for(const a of [-1,1]){
    ctx.beginPath();ctx.arc(51*a,5,3.3,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=.52;ctx.lineWidth=2.2;
  for(const y of [-5,5,15]){
    ctx.beginPath();ctx.moveTo(-132,y);
    ctx.bezierCurveTo(-100,y-17,-88,y+15,-63,y);ctx.stroke();
  }
  ctx.restore();
}
function sprig(ctx,style,x,y){
  ctx.save();ctx.translate(x,y);ctx.rotate(-.4);ctx.lineWidth=3;ctx.lineCap='round';
  if(style==='moon'){
    ctx.fillStyle='#f6cc78';ctx.beginPath();ctx.arc(0,-16,22,.5,4.6);
    ctx.arc(10,-22,19,4.09,1.12,true);ctx.fill();
    for(const [u,v,r] of [[-24,-46,5],[20,-46,8],[29,-24,4],[-21,10,7],[7,22,4]]){
      ctx.save();ctx.translate(u,v);ctx.scale(r,r);
      ctx.fill(new Path2D('M0 -1 Q.09 -.06 .78 0 Q.09 .12 0 1 Q-.1 .08 -.78 0 Q-.1 -.08 0 -1'));ctx.restore();
    }
  }else{
    const fern=style==='fern';
    ctx.strokeStyle=fern?'#557e58':'#ac7839';
    ctx.stroke(new Path2D('M-3 39Q5 13 0 -44'));
    for(let i=0;i<7;i++){
      ctx.save();ctx.translate(1,22-i*9);ctx.rotate((i%2?1:-1)*(fern?1:.62));
      ctx.fillStyle=(fern?['#869854','#5a865f']:['#d3a04d','#b48232'])[i%2];
      ctx.fill(new Path2D('M0 0Q-13 -12 0 -27Q11 -9 0 0'));ctx.restore();
    }
    if(fern)for(const x of [-7,6,18]){
      ctx.fillStyle=x<0?'#ab5648':'#cc7354';ctx.beginPath();ctx.arc(x,x-45,6,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}
function decorate(out,source,c,style,text){
  const w=source.width,h=source.height;
  if(style==='bare'){
    out.width=w;out.height=h;out.getContext('2d').drawImage(source,0,0);return;
  }
  const [,base,edge,ink,red,trim]=paper[style];
  const tall=w<h,photo=930*h/w,bottom=photo+35,foot=tall?240:188,height=bottom+foot;
  const scale=Math.min(1.95,2140/height,Math.max(1,w/930));
  out.width=Math.round(1000*scale);out.height=Math.round(height*scale);
  const ctx=out.getContext('2d');
  ctx.scale(scale,scale);
  const wash=ctx.createLinearGradient(0,0,960,height);
  wash.addColorStop(0,edge);wash.addColorStop(.53,base);wash.addColorStop(1,edge);
  ctx.fillStyle=wash;ctx.fillRect(0,0,1000,height);
  ctx.strokeStyle=trim;ctx.lineWidth=2;ctx.strokeRect(15,15,970,height-30);
  ctx.setLineDash([2,6]);ctx.lineWidth=1.4;ctx.strokeRect(21,21,958,height-42);ctx.setLineDash([]);
  ctx.shadowColor='#29150060';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
  ctx.drawImage(source,35,35,930,photo);ctx.shadowColor='transparent';
  ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.strokeRect(35,35,930,photo);
  const mid=bottom+foot*.45;
  stamp(ctx,c,866,mid+2,tall?94:74,red);
  sprig(ctx,style,85,mid+7);
  ctx.fillStyle=ink;ctx.textAlign='left';
  ctx.font='bold '+(tall?34:26)+'px Georgia, serif';
  ctx.fillText(title(c)+'　'+when(c),143,mid-(tall?37:29),561);
  ctx.strokeStyle=trim;ctx.beginPath();ctx.moveTo(142,mid-12);ctx.lineTo(702,mid-12);ctx.stroke();
  ctx.font=(tall?43:36)+'px STKaiti, KaiTi, "Kaiti SC", serif';
  const lines=ctx.measureText(text).width>572?lineBreak(text):[text];
  lines.forEach((line,i)=>ctx.fillText(line,141,mid+(lines.length===1?46:28)+i*(tall?45:37),570));
}

// 小图与大图一起提交。翻页只读缩略图，写入前在同一笔事务内检查容量，满了不覆盖。
function store(mode,action){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('evening-breeze.valley.postcards',1);
    let blocked=false;
    req.onblocked=()=>{blocked=true;reject(Error('blocked'))};
    req.onerror=()=>reject(req.error);
    req.onupgradeneeded=()=>{
      req.result.createObjectStore('cards',{keyPath:'id',autoIncrement:true});
      req.result.createObjectStore('prints');
    };
    req.onsuccess=()=>{
      const db=req.result;
      if(blocked){db.close();return}
      try{
        const tx=db.transaction(['cards','prints'],mode);
        let result;
        tx.onabort=()=>reject(tx.error);
        tx.oncomplete=()=>resolve(result);
        action(tx.objectStore('cards'),tx.objectStore('prints'),value=>result=value);
      }catch(e){reject(e)}
      finally{db.close()}
    };
  });
}
function add(card,print){
  return store('readwrite',(cards,prints,finish)=>{
    const count=cards.count();
    count.onsuccess=()=>{
      if(count.result>=limit){finish(false);return}
      const entry=cards.add(card);
      entry.onsuccess=()=>{prints.add(print,entry.result);finish(true)};
    };
  });
}
const remove=id=>store('readwrite',(cards,prints)=>{cards.delete(id);prints.delete(id)});
const read=id=>store('readonly',(cards,prints,finish)=>{
  const req=id?prints.get(id):cards.getAll();
  req.onsuccess=()=>finish(req.result);
});
const known=c=>c&&Number.isSafeInteger(c.id)&&c.id>0&&Number.isSafeInteger(c.day)&&c.day>0&&
  typeof c.place==='string'&&Object.hasOwn(W.places,c.place)&&typeof c.clock==='string'&&
  /^\d\d:\d\d$/.test(c.clock)&&['小雪','小雨','星夜','晴'].includes(c.sky);
const $=q=>document.querySelector('#panel '+q);
const button=(id,label,cls='soft')=>'<button data-pc="'+id+'" class="'+cls+'">'+label+'</button>';
const download='<a class="primary download" hidden>保存图片</a>';
const preview='<button class="pc-print" aria-label="放大照片" aria-expanded="false"><canvas></canvas><img hidden alt="山谷留影"></button>';
const note='<small class="pc-note">相册只在本机，同一入口的玩家共用。导出存档不带照片，请单独保存喜欢的图片。</small>';
function enlarge(el){
  const zoom=()=>{
    const on=el.classList.toggle('pc-large');
    el.setAttribute('aria-expanded',String(on));el.setAttribute('aria-label',on?'轻点返回':'放大照片');
    for(const child of el.closest('#panel').querySelectorAll('.pc-tools,.close'))child.inert=on;
    el.focus({preventScroll:true});
  };
  el.onclick=zoom;
  el.onkeydown=e=>{
    if(e.key==='Escape'&&el.classList.contains('pc-large')){e.stopPropagation();zoom()}
  };
}
function readyImage(root,card,data){
  const a=root.querySelector('a'),img=root.querySelector('img');
  img.src=data;img.hidden=false;
  a.download=name(card);a.href=data;a.hidden=false;
  root.querySelector('canvas').hidden=true;
}
function copy(img,max){
  const frame=document.createElement('canvas'),w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
  const ratio=Math.min(1,max/Math.max(w,h));
  frame.width=Math.max(1,Math.round(w*ratio));frame.height=Math.max(1,Math.round(h*ratio));
  frame.getContext('2d').drawImage(img,0,0,frame.width,frame.height);
  return frame;
}
function open(g){
  const c=imprint(g.s),live=Scene.snapshot(true);
  let source=copy(live?.getContext?live:document.querySelector('#yard'),2140);
  let style=F.night(g.s)>.55?'moon':F.season(c.day)===3?'fern':'wheat';
  const themes=Object.entries(paper).map(([id,[label]])=>button(id,label,'pc-paper '+id)).join('');
  g.show('photo','寄一张晚风谷的明信片','<div class="pc-editor">'+preview+
    '<div class="pc-tools"><b>'+title(c)+'</b><small>'+when(c)+'</small>'+
    '<div class="pc-papers" role="group" aria-label="选择相纸">'+themes+'</div>'+
    '<label class="pc-caption"><input maxlength="28" placeholder="想留句话吗？" aria-label="明信片寄语，最多 28 个字" autocomplete="off"></label>'+
    '<div class="pc-actions">'+download+button('keep','收进相册')+'</div>'+
    '<div class="pc-file" hidden>点照片放大后截屏。也能用游戏截图制作，不会上传。'+
    '<input type="file" hidden accept="image/png,image/jpeg,image/webp">'+button('choose','选取本机截图')+'</div>'+
    '<small role="status"></small>'+button('album','翻开相册','sub')+note+'</div></div>','pc-page');
  const root=$('.pc-editor'),out=$('.pc-print canvas'),keep=$('[data-pc=keep]'),file=$('.pc-file'),status=$('[role=status]');
  const caption=$('.pc-caption input'),options=[...root.querySelectorAll('.pc-paper')];
  const a=root.querySelector('a'),pic=out.parentNode;
  caption.value=idea(g.s);
  enlarge(pic);
  let timer,saving=false;
  function draw(){
    if(!root.isConnected)return;
    clearTimeout(timer);timer=0;status.textContent='';
    caption.disabled=style==='bare';
    for(const b of options)b.setAttribute('aria-pressed',String(b.dataset.pc===style));
    decorate(out,source,c,style,caption.value.trim());
    let data;
    try{data=out.toDataURL('image/jpeg',.94)}catch{}
    if(jpeg(data)){
      readyImage(root,c,data);
      file.hidden=true;keep.hidden=false;a.inert=keep.disabled=false;keep.textContent='收进相册';
    }else{
      out.hidden=false;file.hidden=false;pic.querySelector('img').hidden=true;
      keep.hidden=a.hidden=true;
    }
  }
  for(const b of options)b.onclick=()=>{style=b.dataset.pc;draw()};
  caption.oninput=()=>{
    // 按键连发时不逐字编码整张 JPEG，也不让人下载到上一句。
    clearTimeout(timer);a.inert=keep.disabled=true;timer=setTimeout(draw,120);
  };
  caption.onchange=()=>{if(timer)draw()};
  keep.onclick=async()=>{
    if(saving||keep.disabled||!jpeg(a.href))return;
    saving=true;keep.disabled=true;keep.textContent='正在收好…';
    for(const b of options)b.disabled=true;
    caption.disabled=true;
    try{
      const thumb=copy(out,360).toDataURL('image/jpeg',.81);
      const ok=await add({...c,thumb},a.href);
      keep.textContent=ok?'已入册':'相册已满';
      status.textContent=ok?'收好了。点照片可以放大看。':'相册能放 '+limit+' 张，先保存图片，腾出位置再来吧。';
    }catch{
      keep.disabled=false;keep.textContent='再试一次';status.textContent='浏览器没能收好这张，请点「保存图片」单独留一份。';
    }finally{
      saving=false;caption.disabled=style==='bare';
      for(const b of options)b.disabled=false;
    }
  };
  const input=file.querySelector('input'),choose=$('[data-pc=choose]');
  choose.onclick=()=>input.click();
  input.onchange=async()=>{
    const f=input.files[0];input.value='';
    if(!f)return;
    let url;
    choose.disabled=true;
    try{
      const type=imageType(new Uint8Array(await f.slice(0,12).arrayBuffer()));
      if(!type||f.size>16*1024*1024){
        status.textContent='请选 16 MB 以内的 JPG、PNG 或 WebP 截图。';return;
      }
      url=URL.createObjectURL(f.slice(0,f.size,type));
      const img=new Image();
      img.src=url;await img.decode();
      if(!root.isConnected)return;
      if(img.naturalWidth>img.naturalHeight*4||img.naturalHeight>img.naturalWidth*4)throw Error();
      source=copy(img,2140);draw();
    }catch{status.textContent='没能读到完整画面，请再选一张游戏截图。'}
    finally{if(url)URL.revokeObjectURL(url);choose.disabled=false}
  };
  $('[data-pc=album]').onclick=()=>album(g);
  draw();
}
async function album(g,filter='',page=0){
  g.show('album','旅途相册','<div class="pc-album" role="status">正在翻相册…</div>'+
    '<div class="pc-actions">'+button('back','回到手记')+button('shoot','拍张照片','primary')+'</div>'+note,'pc-page pc-book');
  const root=$('.pc-album');
  $('[data-pc=shoot]').onclick=()=>open(g);
  $('[data-pc=back]').onclick=()=>g.journal();
  let records;
  try{records=(await read()).filter(known).reverse()}
  catch{root.textContent='暂时打不开相册。拍照时仍可以单独保存图片或截屏。';return}
  if(!root.isConnected)return;
  if(!records.length){
    root.innerHTML='<div class="pc-empty">'+g.item('camera')+'<b>第一张想拍哪里？</b>拍张照片，选好相纸，写上几句话，再点「收进相册」。</div>';
    Produce.picture(root.querySelector('canvas'));return;
  }
  const places=[...new Set(records.map(c=>c.place))];
  if(!places.includes(filter))filter='';
  const {all,pages,index,rows}=sheet(records,filter,page);
  const tabs=['',...places].map(k=>{
    const seal='<svg viewBox="-42 -42 84 84" fill="none" stroke="currentColor" stroke-width="4" aria-hidden="true">'+
      '<circle r="39"/><path d="'+drawings[k]+'"/></svg>';
    return button(k||'all',k?seal+title({place:k}):'全部',filter===k?'on':'');
  }).join('');
  root.innerHTML='<small>收集了 '+places.length+' 枚邮戳　·　相册 '+records.length+' / '+limit+'</small>'+
    '<div class="tabs">'+tabs+'</div><div class="pc-grid">'+rows.map((c,i)=>
      button('print'+i,'<img alt=""><span>'+title(c)+'<small>'+F.seasonName(c.day)+' · 第 '+c.day+' 天</small></span>','pc-entry')).join('')+
    '</div>'+(pages>1?'<div class="pc-actions">'+button('newer','前页','sub')+(index+1)+' / '+pages+button('older','后页','sub')+'</div>':'');
  for(const b of root.querySelectorAll('.tabs button'))b.onclick=()=>album(g,b.dataset.pc==='all'?'':b.dataset.pc);
  root.querySelectorAll('.pc-entry').forEach((b,i)=>{
    const c=rows[i];if(jpeg(c.thumb))b.querySelector('img').src=c.thumb;
    b.onclick=()=>view(g,all,filter,index*pageSize+i);
  });
  if(pages>1){
    const prev=$('[data-pc=newer]'),next=$('[data-pc=older]');
    prev.disabled=index===0;next.disabled=index===pages-1;
    prev.onclick=()=>album(g,filter,index-1);next.onclick=()=>album(g,filter,index+1);
  }
}
async function view(g,records,filter,index){
  const c=records[index],back=()=>album(g,filter,Math.floor(index/pageSize));
  g.show('postcardView',title(c),'<div class="pc-editor">'+preview+'<div class="pc-tools"><small>'+when(c)+'</small>'+
    '<div class="pc-actions">'+button('prev','上一张','sub')+(index+1)+' / '+records.length+button('next','下一张','sub')+'</div>'+
    '<div class="pc-actions">'+download+button('back','回相册')+'</div>'+
    '<small role="status">正在翻照片…</small>'+button('delete','从相册移除','sub')+
    '<div class="pc-delete" hidden>只会移除相册里的这张照片，移除后不能找回。'+
    '<div class="pc-actions">'+button('cancel','留着')+button('remove','确认移除','soft pc-remove')+'</div></div></div></div>','pc-page');
  const root=$('.pc-editor'),status=$('[role=status]'),pic=$('.pc-print'),prev=$('[data-pc=prev]'),next=$('[data-pc=next]');
  pic.disabled=true;
  prev.disabled=!index;next.disabled=index===records.length-1;
  prev.onclick=()=>view(g,records,filter,index-1);next.onclick=()=>view(g,records,filter,index+1);
  $('[data-pc=back]').onclick=back;
  const removeBtn=$('[data-pc=delete]'),confirm=$('.pc-delete'),yes=$('[data-pc=remove]');
  removeBtn.onclick=()=>{removeBtn.hidden=true;confirm.hidden=false;$('[data-pc=cancel]').focus()};
  $('[data-pc=cancel]').onclick=()=>{removeBtn.hidden=false;confirm.hidden=true;removeBtn.focus()};
  yes.onclick=async()=>{
    yes.disabled=true;
    try{await remove(c.id);if(root.isConnected)back()}
    catch{status.textContent='移除失败，请稍后再试。';yes.disabled=false}
  };
  try{
    const data=await read(c.id);
    if(!root.isConnected)return;
    if(!jpeg(data))throw Error();
    readyImage(root,c,data);pic.disabled=false;enlarge(pic);status.textContent='点照片放大，也可以长按保存。';
  }catch{status.textContent='暂时没找到这张照片，请回到相册重新打开。'}
}
window.Postcard={open,album};
if(typeof module!=='undefined'&&module.exports)module.exports={imprint,idea,sheet,name,jpeg,paper,drawings,decorate,imageType,lineBreak,known};
})();
