// 退潮后，三片礁洼都能慢慢逛。每圈的四个落点各记一位，跨天、旋屏都不重抽。
(() => {
  'use strict';
  const F=window.Farm;
  const pools=['暖沙洼','海草湾','月牙礁'];
  const pages=[
    ['朝霞扇贝','壳里的细沙冲干净了，留下一道道粉红色的褶。'],
    ['橙海星','有一条腕短了一截，末端刚长出一颗小尖。'],
    ['招潮蟹','把大钳子举过头顶，朝礁石那边打个招呼。'],
    ['小丑鱼','在海葵里露个脸，眨眼又钻了回去。'],
    ['青瓷螺','空壳摸起来凉凉的，旋纹里藏着一圈薄荷绿。'],
    ['小章鱼','从石缝里伸出一条腕，轻轻拉了一下你的手指。'],
    ['蓝纹海兔','背着两枚小耳朵，慢吞吞地爬过一片海藻。'],
    ['海马','尾巴绕着一根细海草，随着水流荡秋千。'],
    ['月白宝螺','翻到背面，有一条像月牙一样的细缝。空的。'],
    ['紫海胆','背上顶着一小片海草，像戴了顶遮阳帽。'],
    ['海月水母','伞边一收一放，水里开出了一朵粉色的花。'],
    ['寄居蟹','一只小钳子探了出来。原来这间小屋有人住。']
  ];
  const create=()=>({pool:0,rounds:[0,0,0],marks:[0,0,0],bell:0,best:0});
  const index=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
  const seen=(t,i)=>t.rounds[i>>2]>0||!!(t.marks[i>>2]&(1<<(i%4)));
  const shells=t=>pools.filter((_,p)=>seen(t,p*4)).length;
  const count=s=>s.tide?pages.filter((_,i)=>seen(s.tide,i)).length:0;
  const chime=s=>s.tide?.bell===1;
  function restore(raw){
    if(raw===undefined)return create();
    const three=(a,n)=>Array.isArray(a)&&a.length===3&&pools.every((_,i)=>index(a[i],n));
    if(!index(raw?.pool,3)||!three(raw.rounds,1000001)||!three(raw.marks,16)||
      !index(raw.bell,3)||raw.bell&&shells(raw)!==3||!index(raw.best,1000001)||
      raw.best&&(raw.best<6||count({tide:raw})<12))throw Error('赶海手册里有一页看不清了。');
    return {pool:raw.pool,rounds:raw.rounds.slice(),marks:raw.marks.slice(),bell:raw.bell,best:raw.best};
  }
  function find(s,i){
    const t=s.tide,p=t.pool;
    if(!index(i,12)||(i>>2)!==p||t.marks[p]&(1<<(i%4)))return false;
    const first=!seen(t,i);
    t.marks[p]|=1<<(i%4);
    if(first&&count(s)===12)F.note(s,'十二张潮池小画都收齐了。最后遇到的是'+pages[i][0]+'。');
    return true;
  }
  function again(s){
    const t=s.tide,p=t.pool;
    if(t.marks[p]!==15)return false;
    t.rounds[p]=Math.min(1000000,t.rounds[p]+1);t.marks[p]=0;
    return true;
  }
  function hang(s){
    const t=s.tide;
    if(shells(t)<3)return false;
    if(!t.bell)F.note(s,'把三片海滩的贝壳串在一起。小院起风的时候，也听得见海了。');
    t.bell=t.bell===1?2:1;
    return true;
  }
  function shuffle(a,r){
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(r()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  // 配对只在打开手册时临时摆牌，不限时。两张不同的牌留到下一次点击才扣下。
  function deal(s,r=Math.random){
    if(count(s)<12)return null;
    const six=shuffle(pages.map((_,i)=>i),r).slice(0,6);
    return {deck:shuffle(six.concat(six),r),pair:[],matched:[],turns:0};
  }
  function flip(s,game,i){
    if(!game||!index(i,12)||game.matched.includes(i)||game.pair.length===1&&game.pair[0]===i)return false;
    if(game.pair.length===2)game.pair=[];
    game.pair.push(i);
    if(game.pair.length===1)return true;
    game.turns++;
    if(game.deck[game.pair[0]]===game.deck[i]){
      game.matched.push(...game.pair);game.pair=[];
      if(game.matched.length===12&&game.turns<(s.tide.best||1000001))s.tide.best=game.turns;
    }
    return true;
  }
  // 潮池手绘小像。壳、活物和图鉴用同一套轮廓。
  const repeat=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('');
  const turn=(n,body)=>repeat(n,j=>'<g transform="rotate('+j*360/n+')">'+body+'</g>');
  const eyes=(x,y)=>[-x,x].map(k=>'<circle cx="'+k+'" cy="'+y+'" r="2.7" fill="#422b32" stroke="none"/><circle cx="'+(k-1)+'" cy="'+(y-1)+'" r=".95" fill="white" stroke="none"/>').join('');
  const ink=[
    '<path d="M-24 30L-19 7H19L24 30L0 26Z" fill="#e88f76"/><path d="M0 29Q-43 5-37-12Q-36-20-28-20Q-26-31-16-29Q-10-37 0-33Q12-37 16-29Q27-30 29-20Q39-18 37-9Q37 5 0 29Z" fill="#ffc29e"/>'+
      repeat(5,j=>'<path transform="rotate('+(j-2)*16+' 0 29)" d="M0 28Q-3-8-6-26Q0-33 6-26Q1-4 0 28" fill="#f08873" stroke="#fff0ba" stroke-width="2.6"/>')+
      '<path d="M-33-2Q0-22 33-2M-24 11Q0 0 24 11" stroke="#ffedd1" opacity=".8" fill="none"/>',
    turn(5,'<path d="M-17-13Q-9-14-5-35Q0-48 6-32Q9-16 17-13L0 4Z" fill="#f58147" stroke="none"/><path d="M-14-17Q-8-19-4-36Q0-45 5-33Q8-19 14-17" fill="none"/><path d="M0-33V-7" stroke="#ffe5a0" stroke-width="4" stroke-dasharray="1 7"/>')+
      '<circle r="6" fill="#ffcf6f" stroke="#fff0b6"/>',
    '<path d="M-16 0L-30 3L-36 10M-18 7L-30 15L-31 23M-16 16L-23 20L-25 28M16 0L30 3L36 10M18 7L30 15L31 23M16 16L23 20L25 28" stroke-width="4" stroke="#9f4736" fill="none"/>'+
      '<path d="M-18 1Q-48-4-34-31L-27-19L-18-30Q-7-18-24-10L-9 0M16 0Q42-5 34-22L29-14L23-21Q14-11 25-7L14-2" fill="#f0533e"/><ellipse cy="8" rx="22" ry="15" fill="#ff9361"/><path d="M-12 16Q0 23 12 16" stroke="#ffd59a" fill="none" stroke-width="5"/><g fill="#fff8dc"><circle cx="-9" cy="-6" r="6"/><circle cx="9" cy="-6" r="6"/></g>'+eyes(9,-6),
    '<path d="M-16-11Q-8-34 15-18L18-7M-12 10Q6 35 17 12M17 0L39-15Q46 4 38 15Z" fill="#fb8a28" stroke-width="3.3"/><path d="M-39 1Q-24-31 12-14L27 0Q4 19-19 17Q-35 13-39 1Z" fill="#ff8934"/>'+
      '<path d="M-19-15Q-9-1-17 17L-8 17Q3 0-10-18ZM3-17Q13 0 4 12L12 9Q21 0 12-14Z" fill="#fffbea"/><circle cx="-26" cy="-3" r="5" fill="#ffefc3"/><circle cx="-26" cy="-3" r="2.5"/>',
    '<path d="M-31 8Q-35-20-11-31Q16-43 32-16Q49 20 16 32Q0 37-7 24L-28 35L-24 20Z" fill="#88d8cc"/><path d="M-23 18C-55-36 36-56 32-4S-29 30-17-5S28-17 17 3Q8 18-1 4Q-7-10 7-6" stroke="#417f76" stroke-width="6" fill="none"/><path d="M-23 11Q-35-23-2-27M-16 8Q-5 22 12 15" stroke="#fff2c5" stroke-width="5" fill="none"/>',
    '<path d="M-18 0C-44-6-30 25-41 11Q-40 38-17 14Q-21 39-35 26Q-27 44-8 25Q-1 44 8 25Q26 43 34 26Q19 37 18 14Q42 37 40 11C30 25 41-7 18 0C47-50-49-49-18 0Z" fill="#ed806d"/><path d="M-18-19Q-11-31 3-28" fill="none" stroke="#ffcc9f" stroke-width="6"/><ellipse rx="5" ry="6" cy="7" fill="#ffc694"/><circle cy="7" r="2"/>'+eyes(12,-5),
    '<path d="M-14-2L-31-18L-26-1L-40-8L-30 14L-35 20L-9 18M14-2L31-18L26-1L40-8L30 14L35 20L9 18" fill="#80cfef"/><path d="M-13-14Q-33-44-16-33L-6-18H6L16-33Q33-44 13-14Q30 13 0 36Q-30 13-13-14Z" fill="#fffbdf"/><path d="M0 8L0 25M-10 6L-7 17M10 6L7 17" stroke-width="5" stroke="#319dca"/>'+eyes(8,-6),
    '<path d="M9-11L26-8L23-2L31 2L23 15L9 8" fill="#ffa942"/><path d="M-30-15L-18-23Q-17-37-1-33L1-40L7-33L13-39L14-29Q30-23 13-8Q-5 4 14 16Q26 32 6 39Q-14 42-16 29Q-14 17-4 23Q-10 31 1 29C11 21-32 15-14-14L-28-9Z" fill="#ffc655"/><path d="M-9-7Q-15 10 4 19" fill="none" stroke="#fff3bc" stroke-width="6"/><circle cx="-6" cy="-24" r="3"/>',
    '<g transform="rotate(26)"><path d="M0-36C36-41 39 30 7 34Q0 32-4 36C-37 32-38-41 0-36Z" fill="#fffbe9"/><path d="M1-35Q15-22 1-3Q-10 16 5 32" stroke="#d3a584" stroke-width="5" fill="none"/><path d="M-6-28H11M-3-20H15M-3-12H14M-8-4H10M-12 4H6M-13 12H5M-11 20H7M-6 28H10" stroke="#e7c1a4"/><path d="M-15-17Q-25 0-14 17" stroke="#eadbe6" stroke-width="5" fill="none"/></g>',
    turn(21,'<path d="M-4-10L0-40L5-17L6-34L10-15" fill="#714789" stroke="#482c5b"/>')+'<circle r="23" fill="#714789" stroke="none"/>'+turn(7,'<circle cy="-16" r="3" fill="#d7a3ce" stroke="none"/><circle cy="-8" r="1.8" fill="#f3d9b7" stroke="none"/>'),
    repeat(5,j=>'<path transform="translate('+(j-2)*11+' 0)" d="M0-2C15 16-13 17 2 '+(j%2?28:37)+'" stroke="#f9cfc4" stroke-width="4" fill="none"/>')+
      '<path d="M-34 0C-34-46 34-46 34 0Q25 10 17 2Q9 10 0 2Q-9 10-17 2Q-25 10-34 0Z" fill="#ffadb9" stroke="#c26b86"/><path d="M-25-12Q-13-34 5-25M-16-9L-14-13M16-9L14-13M0-11V-17" stroke="#ffebda" stroke-width="5" fill="none"/>',
    '<path d="M-2 16L21 27L18 19L38 24L26 4L36-3L31-18L26-11L22-18Q11-4 22 0L5 6" fill="#fe9a57"/><path d="M-35 11Q-21-35 1-27Q23-21 13 15L-11 24Z" fill="#f3bf89"/><path d="M-31 5Q-20 17-15 17Q-30-6-9-14Q7-24 5-4Q0 10-6-1" stroke="#ad6149" stroke-width="4" fill="none"/><g transform="translate(6 8)"><ellipse rx="14" ry="11" fill="#ff9762"/>'+eyes(6,-3)+'</g>'
  ];
  const picture=i=>'<svg viewBox="-46 -46 92 92" aria-hidden="true" stroke="#734134" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">'+ink[i]+'</svg>';

  function random(seed){
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  const tau=2*Math.PI;
  const {min,max,sin,cos}=Math;
  const colours=[
    ['#eac690','#0c6d82','#4ac8c2','#b2e8c6','#67555b','#bf916d','#578939'],
    ['#dfc88f','#145b61','#47b598','#ace1ad','#354751','#9c9871','#417b38'],
    ['#dbbfaa','#193d74','#468eaf','#96e8df','#3d374e','#918697','#156563']
  ];
  function paint(canvas,p){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const d=min(2,window.devicePixelRatio||1,Math.sqrt(2400000/w/h));
    canvas.width=Math.ceil(w*d);canvas.height=Math.ceil(h*d);
    const c=canvas.getContext('2d',{alpha:false}),r=random(1578+p),u=Math.sqrt(w*h/600000);
    c.setTransform(d,0,0,d,0,0);c.lineCap='round';c.lineJoin='round';
    const [sand,deep,sea,lagoon,slate,rock,leaf]=colours[p];
    function dot(x,y,dx,dy,colour,angle=0){
      c.beginPath();c.ellipse(x,y,dx,dy,angle,0,tau);c.fillStyle=colour;c.fill();
    }
    function fade(x,y,X,Y,stops){
      const g=c.createLinearGradient(x,y,X,Y);
      stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));
      return g;
    }
    c.fillStyle=fade(0,h,w,0,[sand,'#ffeaaf',sand]);
    c.fillRect(0,0,w,h);
    for(let j=0;j<2400;j++)dot(w*r(),h*r(),u*r()*3,u*r()*2,j%2?'#fff3d0ac':'#a567514e');
    const shore=a=>1+.06*cos(a*5+1+p)+.025*sin(a*4+p)+.033*sin(a*11)+.017*cos(a*18-p)+.008*sin(a*39);
    const edge=(a,k)=>[w*(.5+.493*cos(a)*k*shore(a)),h*(.512+.515*sin(a)*k*shore(a))];
    function ring(k,fill){
      c.beginPath();
      for(let i=0;i<540;i++)c.lineTo(...edge(i*tau/540,k));
      c.closePath();c.fillStyle=fill;c.fill();
    }
    ring(1.03,'#b5917288');ring(1.012,'#ffffdd');
    ring(1,fade(w*.09,h*.18,w*.9,h*.9,[lagoon,sea,deep,sea]));
    c.save();c.clip();
    const g=c.createRadialGradient(0,0,.14,0,0,1);
    g.addColorStop(0,'#00103600');g.addColorStop(.76,'#00254518');g.addColorStop(.946,'#b8ffdb69');g.addColorStop(1,'#eff9d7ab');
    c.save();c.translate(w/2,h/2);c.scale(w/2,h/2);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    // 水面折射，两层错开的网纹下能看见细沙、卵石和海草。
    for(let i=0;i<550;i++){
      const x=w*r(),y=h*r(),a=r()*28*u;
      dot(x,y,a,a*.45,i%3?'#0039400a':'#ecfbc514',-.4);
    }
    for(let i=0;i<42;i++){
      const x=w*r(),y=h*r(),a=15*u;
      for(let j=0;j<9;j++){
        const X=x+(r()-.5)*a*4,Y=y+(r()-.5)*a*3,R=a*(.14+.6*r());
        dot(X,Y+2*u,R,.7*R,'#16435136');
        dot(X,Y,R,.67*R,j%3?'#14576442':'#dcf5cd49');
      }
    }
    for(let j=0;j<120;j++){
      const [x,y]=edge(r()*tau,.8+r()*.2),a=r()*65*u;
      c.save();c.translate(x,y);c.rotate(Math.atan2(h/2-y,w/2-x)+r()-.5);
      for(let k=0;k<5;k++){
        const l=(.55+r())*a;
        c.rotate(.26);c.beginPath();c.moveTo(0,0);
        c.bezierCurveTo(l*.22,-l*.42,l*.72,.21*l,l,-.12*l);
        c.bezierCurveTo(.7*l,.38*l,.31*l,-l*.16,0,0);
        c.fillStyle=k%2?'#16666180':'#b9e49361';c.fill();
      }
      c.restore();
    }
    for(let k=0;k<2;k++){
      const size=u*(k?51:77);
      let row;
      for(let y=-2*size;y<h+2*size;y+=size*.71){
        const line=[];
        for(let x=-1.5*size;x<w+2*size;x+=size){
          const a=x+size*(r()-.5),b=y+.61*size*(r()-.5),j=line.length;
          line.push([a,b]);
          for(const v of [line[j-1],row?.[j]])if(v){
            c.beginPath();c.moveTo(a,b);
            c.quadraticCurveTo((v[0]+a)/2+(.5-r())*size*.77,(v[1]+b)/2+(.5-r())*size*.7,...v);
            c.strokeStyle=r()>.6?'#c0fcf52a':'#e7ffb815';c.lineWidth=(k?2:3)*u;c.stroke();
          }
        }
        row=line;
      }
    }
    for(let i=0;i<580;i++){
      const x=r()*w,y=r()*h;
      dot(x,y,u*(1+17*r()**4),u*(r()+.33),i%4?'#ddfff069':'#124a5b48',-.11);
    }
    c.restore();
    for(let j=0;j<1200;j++){
      const [x,y]=edge(tau*r(),.94+r()*.09),a=r()*r()*6*u;
      dot(x,y,a,a*.8,'#ffffecaf');
    }
    function stone(x,y,a){
      c.save();c.translate(x,y);c.rotate(r()-.5);c.scale(a,a*.83);
      dot(0,.39,1.25,.96,'#22373f5c');
      dot(0,.69,1.07,.68,'#dcffeca8');
      c.beginPath();c.moveTo(-.95,-.3);c.lineTo(-.61,-.86);c.lineTo(.25,-1);c.lineTo(.85,-.54);
      c.lineTo(1,.36);c.lineTo(.58,.76);c.lineTo(-.32,1);c.lineTo(-1,.35);c.closePath();
      c.fillStyle=fade(0,-1,0,1,[rock,slate]);c.fill();c.clip();
      c.beginPath();c.moveTo(-1,-.22);c.lineTo(.14,.35);c.lineTo(.89,-.28);c.lineTo(.49,-1.5);c.lineTo(-1,-1.3);
      c.fillStyle=rock;c.fill();c.beginPath();c.moveTo(-.95,-.25);c.lineTo(-.57,-.8);c.lineTo(.29,-.94);
      c.strokeStyle='#ffefb896';c.lineWidth=.13;c.stroke();
      for(let i=0;i<29;i++)dot(r()*2-1,r()*2-1,r()*.1,r()*.08,i%2?'#ffd8af4b':'#290e2f47');
      c.restore();
    }
    for(let j=0;j<18;j++){
      const a=tau*j/18;
      if(sin(a*3+p)>.36)continue;
      for(let i=0;i<9;i++){
        const [x,y]=edge(a+(r()-.5)*.38,.93+.15*r());
        stone(x,y,(13+64*r()**3)*u);
      }
      for(let i=0;i<4;i++){
        const [x,y]=edge(a+(r()-.5)*.27,.93+.13*r());
        for(let k=0;k<14;k++){
          const angle=r()*tau,l=u*(6+r()*15);
          dot(x+cos(angle)*l,y+sin(angle)*l,l,l*.32,k%2?leaf:'#aeb457',angle);
        }
        dot(x,y,4*u,4*u,'#f7c166');
      }
    }
  }

  const ripple='<b></b><b></b><b></b>';
  const sparkle='<svg viewBox="-48 -48 96 96" aria-hidden="true"><path d="M0-41Q2-3 28 0Q2 1 0 42Q-2 2-28 0Q-2-2 0-41" fill="#fff9bd"/><path d="M24-33L26-26L31-24L26-22L24-15L22-22L17-24L22-26Z" fill="white"/></svg>';
  const button=(id,label)=>'<button data-tide="'+id+'">'+label+'</button>';
  const body='<div class="tide-window"><canvas aria-hidden="true"></canvas><div class="tide-light" aria-hidden="true"></div>'+
    '<div class="tide-coast"><div class="tide-head"><span>潮池赶海</span>'+button('book','赶海手册')+button('chime','贝壳风铃')+'</div>'+
    '<div class="tide-shore"></div><div class="tide-bottom"><div class="tide-story"><div aria-live="polite"></div>'+
    button('keep','')+button('again','再找一圈')+'</div><nav aria-label="选择潮池">'+
    pools.map((a,p)=>'<button data-pool="'+p+'">'+a+'</button>').join('')+'</nav></div></div>'+
    '<div class="tide-album" hidden><div class="tide-leaf"><div class="tide-caption"></div><div class="tide-cards"></div>'+
    '<div class="tide-end"><div aria-live="polite"></div>'+button('deal','贝壳翻翻乐')+button('back','回潮池')+'</div></div></div></div>';
  function open(s,{show,save}){
    const t=s.tide??=create();
    show('tide','潮池赶海',body,'tide-page');
    const panel=document.querySelector('#panel'),$=q=>panel.querySelector(q);
    const root=$('.tide-window'),shore=$('.tide-shore'),coast=$('.tide-coast'),book=$('.tide-album'),cards=$('.tide-cards');
    const story=$('.tide-story div'),end=$('.tide-end div'),cmd=k=>$('[data-tide="'+k+'"]');
    const sound=id=>window.Nature?.play(id);
    let looking=-1,game=null;
    function display(msg=''){
      const p=t.pool,n=shells(t),done=t.marks[p]===15;
      const r=random(27+t.rounds[p]*739+p*311);
      const spots=shuffle([[27,27],[68,24],[32,74],[73,68]],r);
      shore.innerHTML=spots.map(([x,y],j)=>{
        const i=4*p+j,known=!!(t.marks[p]&(1<<j)),active=i===looking;
        const name=active||known?pages[i][0]:j?'冒泡的地方':'沙里的闪光';
        const style='left:'+(x+r()*6-3)+'%;top:'+(y+r()*8-4)+'%;--delay:-'+r()*4+'s';
        return '<button data-find="'+i+'" aria-label="'+name+(known?'，已经画过了':'')+'" aria-pressed="'+active+'" class="'+
          (active?'uncovered':known?'sketched':j?'bubbles':'glint')+'" style="'+style+'"><span>'+picture(i)+'</span>'+
          (active||known?'':'<i>'+(j?ripple:sparkle)+'</i>')+'</button>';
      }).join('');
      cmd('book').textContent='手册 '+count(s)+'/12';
      cmd('chime').textContent=t.bell===1?'摘下风铃':t.bell===2?'挂上风铃':n===3?'串风铃':'风铃 '+n+'/3';
      cmd('chime').classList.toggle('ready',n===3&&!t.bell);
      const active=looking!==-1,known=active&&!!(t.marks[p]&(1<<(looking%4)));
      cmd('keep').hidden=!active;cmd('again').hidden=active||!done;
      cmd('keep').textContent=known?'看好了':looking%4?'放回潮池':'收进贝壳盒';
      story.innerHTML=active?'<b>'+pages[looking][0]+'</b>'+pages[looking][1]:
        msg||(!t.bell&&n===3?'三枚空壳都在了，点上面串风铃。':done?count(s)===12?'小画收齐了，翻开手册玩翻翻乐吧。':'这一洼看完了，去旁边走走吧。':
          '点水泡看小动物，点闪光捡空贝壳。');
      root.querySelectorAll('[data-pool]').forEach((el,j)=>{
        el.setAttribute('aria-current',String(j===p));
        el.innerHTML=pools[j]+(seen(t,j*4)?picture(j*4):'');
      });
    }
    function gallery(isGame){
      coast.hidden=true;book.hidden=false;
      game=isGame?deal(s):null;
      $('.tide-caption').textContent=game?'贝壳翻翻乐':'潮池手册　·　'+count(s)+' / 12';
      cmd('back').textContent=game?'回手册':'回潮池';
      cmd('deal').hidden=count(s)<12;
      cmd('deal').textContent=game?'重新发牌':'贝壳翻翻乐';
      cards.classList.toggle('pairs',!!game);
      if(game)faces();
      else{
        cards.innerHTML=pages.map(([name],i)=>'<div>'+(seen(t,i)?picture(i)+name:
          '<span>?</span>'+pools[i>>2])+'</div>').join('');
        end.textContent=count(s)<12?'收齐十二幅小画，就能玩贝壳翻翻乐了。':
          t.best?'翻翻乐最好成绩　'+t.best+' 轮':'一天的海风，都装进这本册子了。';
      }
    }
    function faces(){
      const {deck,pair,matched,turns}=game;
      const complete=matched.length===12;
      cards.innerHTML=deck.map((a,i)=>{
        const hit=matched.includes(i),on=hit||pair.includes(i);
        return '<button data-flip="'+i+'" aria-label="第 '+(i+1)+' 张，'+(on?pages[a][0]:'翻开')+'" '+(hit?'disabled':'')+'>'+
          (on?picture(a):'<span>?</span>')+'</button>';
      }).join('');
      end.textContent=complete?'配齐了！这次 '+turns+' 轮，最好 '+t.best+' 轮。':
        !turns?'翻两张一样的小画，看看几轮能配齐。':
        '第 '+turns+' 轮　·　配成 '+matched.length/2+' / 6 对';
    }
    function back(){
      if(game){gallery(false);cmd('deal').focus();return}
      book.hidden=true;coast.hidden=false;cmd('book').focus();
    }
    function key(e){
      if(e.key==='Escape'&&!book.hidden){e.stopPropagation();e.preventDefault();back()}
    }
    function click(e){
      const el=e.target.closest('button');
      if(!el||!root.contains(el))return;
      const focus=target=>{if(e.detail===0)target?.focus({preventScroll:true})};
      const {pool,find:id,flip:card,tide}=el.dataset;
      if(card!==undefined){
        if(!flip(s,game,+card))return;
        faces();
        const done=game.matched.length===12;
        if(done)save();
        sound(done?'bell':'nibble');
        focus(done?cmd('deal'):cards.children[+card].disabled?cards.querySelector('button:enabled'):cards.children[+card]);
        return;
      }
      if(tide==='back'){back();return}
      if(tide==='book'||tide==='deal'){
        gallery(tide==='deal');focus(game?cards.firstElementChild:cmd('back'));return;
      }
      if(pool!==undefined){
        t.pool=+pool;looking=-1;
        paint($('canvas'),t.pool);display();save();sound('nibble');return;
      }
      if(id!==undefined){
        looking=+id;display();sound('nibble');focus(cmd('keep'));return;
      }
      if(tide==='keep'){
        const old=looking,fresh=find(s,old);
        looking=-1;display(fresh&&old%4&&t.marks[t.pool]!==15?'画好了。'+pages[old][0]+'还住在这里。':'');
        if(fresh){save();sound(old%4?'nibble':'bell')}
        focus(shore.querySelector('.glint,.bubbles')||cmd('again'));
      }else if(tide==='again'){
        if(!again(s))return;
        display('浪花又送来了几位老朋友。');save();sound('nibble');focus(shore.firstElementChild);
      }else if(tide==='chime'){
        looking=-1;
        if(!hang(s)){
          display('还缺'+pools.filter((_,p)=>!seen(t,p*4)).join('、')+'的空壳，找找水里的闪光吧。');return;
        }
        display(chime(s)?'贝壳风铃挂到小院里了。':'风铃收进了贝壳盒，想挂时再取出来。');
        save();sound('bell');
      }
    }
    const resize=new ResizeObserver(()=>paint($('canvas'),t.pool));
    const cleanup=new MutationObserver(()=>{
      if(root.isConnected)return;
      resize.disconnect();cleanup.disconnect();panel.removeEventListener('keydown',key);panel.removeEventListener('click',click);
    });
    root.querySelector('.tide-light').innerHTML=repeat(24,i=>'<b style="left:'+(9+i*19.43%82)+'%;top:'+(13+i*12.41%74)+'%;animation-delay:-'+i*.73+'s"></b>');
    display();resize.observe(root);cleanup.observe(panel,{childList:true});
    panel.addEventListener('click',click);panel.addEventListener('keydown',key);
  }
  window.Tide={create,restore,open,chime,count,find,again,hang,deal,flip,pools,pages};
})();
