// 船屋里的票夹和四段旧事。路线可随时离开，回到手记能从上一次找到的线索接着走。
(() => {
  'use strict';
  const F=window.Farm,L=window.Lake,S=window.Scene;
  const seasons=['夏','秋','冬','春'];
  const tickets=[
    ['萤火虫验票','neighbor','dog','我偷偷在船票上扎了几个眼儿。灯光穿过去，小亮点落到桌布上，金毛追着满桌跑。后来一只萤火虫飞进来，它就不追了。'],
    ['两个口袋','otto','apple','我穿了那件口袋特别多的旧外套。左边装着你给我的船票，右边是一把小苹果。走一步，咚一声。路过钟楼，连钟都没我的口袋忙。'],
    ['多烤一只','vera','honeyMilk','今天只烤了五只面包，可最后一个人走的时候，篮子里居然还剩一只。掰开才明白，大家都悄悄留下了一小半。'],
    ['水上的信','angler','float','浮漂轻轻一沉，我还没来得及抬手，一片新叶就先钓了上来。我把叶子压在船票里。你看看，它像不像一条刚解缆的小船？']
  ];
  const names=[['麦芽黄','栗子棕','樱桃木'],L.dishes.map(id=>Life.dishes[id].name),['熟杏黄','浅湖蓝','桃花粉'],['草甸午后','晴日溪桥','山坡薄暮']];
  const tasks=['给木栏上色','给薇拉摆盘','试一盏灯','缝一串彩旗'];
  const take=['钉好木栏','摆上长桌','挂好矮灯','系上彩旗'];
  const completed=['留了一截旧木头','趁热，坐下吃','灯离水面三尺','旗尾的小爪印'];
  const objects=['木栏','长桌','矮灯','彩旗'];
  const methodLabel=['用现有的材料','聊起旧日子','带金毛走一趟'];
  const seasonsView=['','-autumn','-winter','-spring'];
  const p=x=>'<p>'+x+'</p>';
  const mark=(shape,body)=>'<svg aria-hidden="true" viewBox="'+shape+'" fill="none" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
  const star=mark('0 0 28 28','<path d="M14 1Q15 12 26 14Q15 15 14 27Q13 15 2 14Q13 13 14 1" fill="currentColor"/><path d="M22 3v6m-3-3h6" stroke="currentColor" stroke-width="1.6"/>');
  function create(ui,state){
    const {btn,html,item,controls,show,close,flash,sync,travel,view}=ui;
    const back=()=>btn('lake','回到船屋','sub');
    const at=(place,action)=>state().place===place?(close(),action()):travel(place,action);
    const here=action=>at('lake',action);
    const next=()=>L.stage(state())-1;
    const nearby=id=>Valley.places[id].title;
    const name=(s,i)=>F.friend(s,L.jobs[i].who);
    const thumb=(act,id,pic,label,small,chosen=false)=>btn(act,pic+'<span>'+label+(small?'<small>'+small+'</small>':'')+'</span>','lake-pick'+(chosen?' chosen':''),id);
    const caption=x=>'<small class="lake-caption">'+x+'</small>';
    const letterCount=s=>s.lake.work.length+s.lake.nights.filter(Boolean).length;
    const quantity=(s,i,withCount=true)=>Object.entries(L.jobs[i].bring).map(([k,n])=>
      F.data[k].name+(withCount?' '+F.available(s,k)+'/'+n:' × '+n)).join('　');
    const current=(s,i)=>names[i][s.lake.work[i].choice];
    const when=d=>F.seasonName(d)+' · 第 '+d+' 天';
    function cover(s,title,note,pic=''){
      return '<div class="lake-cover" style="--shore:url(assets/lake'+seasonsView[F.season(s.day)]+'.webp)">'+
        (pic?item(pic):star)+'<div><b>'+title+'</b><small>'+note+'</small></div></div>';
    }
    function letter(s,text,person){
      return '<div class="letter-paper lake-note">'+p(text)+'<address>'+person+'</address></div>';
    }
    function footer(s){
      const n=L.unread(s),count=L.stars(s),on=s.place==='lake';
      return '<div class="lake-links">'+
        thumb('stargaze','',star,'去观星',count+' / 8 幅星图')+
        thumb('lakeMail','',item('mail'),'船屋票夹',n?n+' 封待拆':letterCount(s)+' / 8 份纪念')+
        thumb('lakeDecor','',item('lantern'),'湖边布置',s.lake.work.length?'换颜色与菜式':'重开船屋后添置')+
        (on?thumb('photo','',item('camera'),'拍张照片','留住这一刻'):thumb('travel','lake',item('atlas'),'去星镜湖','到岸边走走'))+
        '</div>'+controls(on&&s.lake.opened?btn('boatRide',item('boat')+'湖上泛舟'):'',btn('journal','山谷手记','sub'),btn('close','继续散步','sub'));
    }
    function lake(){
      const s=state(),a=s.lake,near=s.place==='lake',step=L.stage(s),i=step-1;
      const title=L.title(s);
      let body='';
      if(!step){
        body=cover(s,title,'星镜湖 · 一块歪歪斜斜的船牌','dog')+
          p('船牌上写着“末班船，晚饭后”。底下还有一行铅笔字，淡得快看不清了。'+html(s.dog)+'在门垫边使劲拱了拱。')+
          controls(btn('lakeDoor',near?'掀开门垫':'跟着'+html(s.dog)+'去找钥匙','primary'));
      }else if(step<5){
        const task=L.jobs[i],j=a.trail,done=L.ready(s,i,'walk'),enough=L.ready(s,i,'bring'),memory=L.ready(s,i,'memory');
        const label=done?'带线索回湖边':j?'接着散步':'和'+html(s.dog)+'去找找';
        body=cover(s,title,'第 '+['一','二','三','四'][i]+' 件事 · '+name(s,i)+'的纸条',task.tool)+
          '<div class="lake-request"><canvas data-character="'+Friends.kind(s,task.who)+'"></canvas>'+p('“'+task.request+'”')+'</div>'+
          '<div class="lake-choose">'+
          thumb(done?'lakeCraft':'lakeTrail',done?i+'-walk':i+'-'+j,item('dog'),label,done?'两处都找到了':nearby(task.steps[j][0])+' · '+(j+1)+' / 2',true)+
          thumb(enough?'lakeCraft':'lakeHint',i+'-bring',item(Object.keys(task.bring)[0]),enough?'我带了材料':'还差点材料',quantity(s,i))+
          thumb(memory?'lakeCraft':'lakeHint',i+'-memory',item('journal'),memory?'聊聊旧日子':'一起做过的事',memory?'有段回忆能帮上忙':task.memory)+
          '</div>'+caption('任选一种办法。散步和聊旧事都不花钱，也不用带材料。');
      }else{
        const days=a.nights.filter(Boolean).length;
        body=cover(s,title,'星镜湖 · '+(days?'收好了 '+days+' / 4 张四季船票':'这回，谁来坐第五把椅子？'),'feast');
        if(L.party(s)){
          const season=a.nights[F.season(a.host)]?F.season(a.host):a.nights.findIndex((d,k)=>d&&F.historicSeason(a.host,k));
          body+=p('长桌边的空位，原来是特意留给你的。'+html(s.dog)+'钻进桌子底下，把下巴搁在你脚背上。')+
            controls(btn('view','看一会儿','primary'),btn('lakeLetter','看看今晚的船票','soft',4+season),btn('lakeEnd','送大家回家'))+
            caption('点朋友能聊两句。离开湖边或到了清晨五点，晚会就散场。');
        }else{
          const text=step===5?'那行铅笔字终于看清了。“末班船要等齐五个人。掌勺的，修船的，钓鱼的，领路的，还有……最后来的人。”':
            days===4?'四张票排起来，背面的线刚好接在一起。再约一次吧。这回换你带路。':
            '每个季节和大家聚一回，能收到四张不同的船票。错过哪一季，下一年还能再来。';
          body+=p(text)+(near?invitation(s):controls(btn('lakeVisit','回湖边约大家','primary')))+
            (days?controls(btn('lakeMail','看看四季船票','sub')):'');
        }
      }
      show('lake','湖上有星光',body+footer(s),'wide-page lake-page');
    }
    function invitation(s){
      const block=L.blocker(s);
      if(block==='bridge')return p('大家在溪桥看灯，清晨五点散场。')+controls(btn('travel','去溪桥','soft','brook'));
      if(block==='dinner')return p(F.friend(s,s.guest)+'正在家里等你吃饭。')+controls(btn('cook','先回家开饭'));
      if(block==='visitor'||block==='angler'){
        const angler=block==='angler';
        return p(angler?'上午和老乔约好去钓鱼。':F.friend(s,Friends.visitor(s))+'捎了回礼，正在院子里。')+
          controls(btn('travel',angler?'去钓台':'去院子','soft',angler?'brook':'yard'))+
          caption('湖边 20:30 起可以邀约。离开场还有'+F.realTime(F.until(s,1230))+'。');
      }
      if(block==='daylight')return p('晚会从谷里 20:30 开到次日 05:00。<br>本地时间 · <span data-hours="lake">'+F.localWindow(s,'lake')+'</span>')+
        controls(btn('lake','再看看时间','soft'),btn('travel','去溪桥钓鱼','soft','brook'));
      return controls(btn('lakeParty','邀请大家来晚会','primary'))+
        caption('离开星镜湖或到了清晨五点，大家就各自回家。');
    }
    function lakeDoor(){
      here(()=>{
        const s=state();if(!L.open(s))return lake();
        S.stop();S.call();sync();Nature.play('door');
        show('lakeDoor','末班船，晚饭后',cover(s,'一把铜钥匙',html(s.dog)+'在门垫下找到了它','mail')+
          p('门开了。桌上四张旧纸条被一只搪瓷杯压着。杯口朝下，底下写着第五个人的名字。')+
          p('你正要把杯子翻过来，门外一阵咯吱声。先看看扶手吧。')+
          controls(btn('lake','读奥托的纸条','primary'),btn('close','看看船屋')),'wide-page lake-page');
      });
    }
    function lakeHint(key){
      const [n,method]=key.split('-'),i=+n,s=state(),task=L.jobs[i],bring=method==='bring';
      if(!task||i!==next())return;
      const hints=['松影林、白桦溪桥和草甸都有木料。','院里能收番茄，去鸡舍捡一颗鸡蛋。','溪桥边有薄荷和雏菊。','草甸有苹果和雏菊。'];
      const place=['wood','yard','brook','meadow'][i];
      const text=bring?quantity(s,i)+'。'+hints[i]+'留给晚饭的那份不算在内。':
        task.memory+'，或者和'+name(s,i)+'成了熟人，就能一起回忆这件事。以前做过的也算。';
      show('lakeHint',bring?'可以带去的材料':'聊起旧日子',p(text)+p('还没准备好也没关系。'+task.hint)+
          controls(bring?btn('travel','去'+nearby(place),'soft',place):btn('friend','去找'+name(s,i),'soft',task.who),
          i===3&&!bring?btn('stargaze','去观星'):'',back()),'lake-page');
    }
    function lakeTrail(key){
      const [i,j]=key.split('-').map(Number),a=state().lake,point=L.jobs[i]?.steps[j];
      if(i!==next()||j!==a.trail||!point)return;
      const [place,x,y]=point;
      at(place,()=>S.go(x,y,()=>{
        if(i!==next()||j!==state().lake.trail)return;
        S.call();
        const [,,,title,text,items]=point;
        const picks=items.map(id=>thumb('lakeTrace',key+'-'+id,item(id),F.data[id]?.name||({pan:'铁锅',axe:'斧头',rod:'钓竿',grain:'饲料',float:'浮漂',boot:'旧雨靴',lure:'拟饵',deer:'小鹿',chick:'小鸡',hare:'野兔'})[id])).join('');
        show('lakeClue',title,caption(nearby(place)+' · 第 '+(j+1)+' 处 / 共 2 处')+p(text)+
          '<div class="lake-choose lake-clue">'+picks+'</div>'+caption('点一下你想看的东西，不用带材料。')+
          controls(back(),btn('close','在这儿走走','sub')),'wide-page lake-page');
      }));
    }
    function lakeTrace(key){
      const [n,m,id]=key.split('-'),i=+n,j=+m,s=state(),point=L.jobs[i]?.steps[j];
      if(!point||i!==next()||s.lake.trail!==j)return;
      if(!L.trace(s,i,j,id)){flash(s.dog+'歪了歪头。再看看旁边那样？');return}
      Nature.play('harvest');sync();
      const following=L.jobs[i].steps[j+1];
      show('lakeFound','找到了',cover(s,point[3],html(s.dog)+'也过来闻了闻',id)+p(point[7])+
        controls(following?btn('lakeTrail','去'+following[3],'primary',i+'-'+(j+1)):btn('lakeCraft','带线索回湖边','primary',i+'-walk'),
          btn('close','稍后再去'))+caption('线索记在船屋的纸条上。翻开手记就能接着走。'),'wide-page lake-page');
    }
    function sample(i,j){
      if(i===1)return item(L.dishes[j]);
      if(i===0)return mark('0 0 86 60','<g transform="rotate(-9 43 30)"><rect x="5" y="17" width="76" height="30" fill="#6b402a" rx="4"/>'+
        '<rect x="5" y="13" width="76" height="30" rx="4" fill="'+L.woods[j]+'" stroke="#683a23" stroke-width="1.6"/>'+
        '<path d="M11 20q12-3 27 0t37 0M10 34q16-2 31 1t33 1M29 29q10-11 24 0Q43 38 29 29Z" stroke="#562e1a" stroke-opacity=".43" stroke-width="1.5"/>'+
        '<path d="M14 27h.1M72 27h.1" stroke="#54412f" stroke-width="4"/></g>');
      if(i===2)return mark('0 0 86 60','<circle cx="43" cy="30" r="29" fill="'+L.lights[j]+'" opacity=".19"/>'+
        '<path d="M36 17q0-18 7-15 7 0 7 15" stroke="#b69366" stroke-width="3"/><path d="M26 19h34l-4 30H30Z" fill="'+L.lights[j]+'" stroke="#714632" stroke-width="2"/>'+
        '<path d="M22 20 35 9h16l13 11ZM30 48h26l5 7H25Z" fill="#855535" stroke="#61371f" stroke-width="1.6"/><path d="M43 23q1 11 11 11-10 0-11 11-1-11-11-11 10 0 11-11" fill="#fffcea"/>');
      return mark('0 0 86 60','<path d="M2 9Q43 32 84 9" stroke="#745433" stroke-width="2"/>'+
        L.pennants[j].map((c,k)=>'<path d="M-11 0H11L0 30Z" fill="'+c+'" stroke="#795332" stroke-width="1" transform="translate('+(17+26*k)+' '+(k===1?20:16)+') rotate('+(18-k*18)+')"/>').join(''));
    }
    function lakeCraft(key){
      const [n,method,look]=key.split('-'),i=+n,s=state(),job=L.jobs[i],change=method==='change';
      if(!job||!(change?s.lake.work[i]:L.ready(s,i,method)))return;
      if(s.place!=='lake'){here(()=>lakeCraft(key));return}
      const selected=look===undefined?(s.lake.work[i]?.choice||0):+look;
      if(!names[i][selected])return;
      const choices=names[i].map((label,j)=>thumb('lakeCraft',i+'-'+method+'-'+j,sample(i,j),label,'',selected===j)).join('');
      const act=change?'换成这一款':take[i];
      const info=change?'以后还可以再换。不花钱，也不用带材料。':method==='bring'?'这次带上 '+quantity(s,i,false)+'，保管区和晚饭留菜不动。':
        methodLabel[L.methods.indexOf(method)]+'。不花钱，不用带材料。';
      show('lakeCraft',tasks[i],p(['挑一罐木蜡油，给新木板刷一层。','薇拉到门口了。第一盘，想端什么给她？','灯罩有三种颜色。挑一盏，天黑时就能看见它。','挑三块喜欢的布，把爪印缝在末尾。'][i])+
        '<div class="lake-choose lake-clue lake-sample part-'+i+'">'+choices+'</div>'+caption(info)+
        controls(btn('lakeFinish',act,'primary',i+'-'+method+'-'+selected),change?btn('lakeDecor','回到布置','sub'):back()),'wide-page lake-page');
    }
    function lakeFinish(key){
      const [n,method,j]=key.split('-'),i=+n,s=state(),change=method==='change';
      if(!(change?L.change(s,i,+j):L.finish(s,i,method,+j)))return;
      S.stop();sync();Nature.play(['chop','harvest','bell','seed'][i]);
      if(change){close();flash(objects[i]+'换好了。');return}
      show('lakeDone',completed[i],cover(s,objects[i]+' · '+current(s,i),name(s,i)+'把回信夹在了票夹里。',i===1?L.dish(s):L.jobs[i].tool)+
        p(['扶手接好了。旁边那块旧木头比新漆还亮。','桌子摆稳了。薇拉唇边粘着一小粒面包屑。','灯挂好了。太阳下山后，光会落在湖面上。',html(s.dog)+'抖了抖爪子。最后一面小旗扬起来了。'][i])+
        controls(btn('lakeLetter','拆开回信','primary',i),btn('lake',i===3?'去约晚会':'接着读纸条'),btn('close','看看湖边','sub')),'wide-page lake-page');
    }
    function lakeDecor(){
      const s=state(),a=s.lake;
      const goods=a.work.map((w,i)=>thumb('lakeCraft',i+'-change',sample(i,w.choice),objects[i],current(s,i))).join('');
      show('lakeDecor','湖边布置',(goods?p('选一样想换的。换好以后，回湖边看看。')+'<div class="lake-links lake-looks">'+goods+'</div>':
        p('打开船屋，读一读桌上的纸条。每帮一个人办完一件事，岸边就会多一样东西。'))+
        controls(back(),btn('travel','去星镜湖','soft','lake')),'wide-page lake-page');
    }
    function lakeMail(){
      const s=state(),a=s.lake;
      const letters=L.jobs.map((job,i)=>{
        const opened=a.read.includes(i);
        return btn('lakeLetter',item(opened?job.tool:'mail')+'<span>'+name(s,i)+'<small>'+(a.work[i]?opened?completed[i]:'新回信':'还没寄出')+'</small></span>',
          'lake-pick'+(a.work[i]&&!opened?' chosen':''),i,!a.work[i]);
      }).join('');
      const slips=a.nights.map((day,i)=>btn('lakeLetter','<b>'+seasons[i]+'</b><small>'+(day?a.read.includes(i)?'第 '+day+' 天':'新票根':'未登船')+'</small>',
        'lake-slip slip-'+i,4+i,!day)).join('');
      const all=a.nights.every(Boolean);
      show('lakeMail','船屋票夹','<div class="lake-links">'+letters+'</div><h3>四季的末班船</h3>'+
        '<div class="lake-tickets">'+slips+'</div>'+
        (all?controls(btn('lakeRoad','把四张票翻过来','primary')):p('每一季的第一场星光晚会，都会有人送你一张船票。'))+
        controls(back()),'wide-page lake-page');
    }
    function lakeLetter(key){
      const i=+key,s=state();
      if(!Number.isInteger(i)||i<0||i>7||!L.date(s,i))return;
      if(L.read(s,i))sync();
      const [title,from,pic,words]=i<4?[completed[i],L.jobs[i].who,L.jobs[i].tool,'']:tickets[i-4];
      const task=L.jobs[i],method=s.lake.work[i]?.method;
      const line=words||(method==='friend'?'我还记得第一次和你打招呼的那天。':task.method[L.methods.indexOf(method)])+task.reply;
      const day=L.date(s,i),stamp=i>=4&&F.season(day)!==i-4?'第 '+day+' 天':when(day);
      show('lakeLetter',title,cover(s,i<4?'来自'+F.friend(s,from):seasons[i-4]+'天的船票',stamp,pic)+
        letter(s,line,F.friend(s,from))+
        controls(btn('lake',i<4&&next()===i+1?i===3?'去约晚会':'读下一张纸条':'回到船屋','primary'),btn('lakeMail','其他回信')),'wide-page lake-page');
    }
    function lakeRoad(){
      const s=state();if(!s.lake.nights.every(Boolean))return;
      const route='<div class="lake-route">'+mark('0 0 440 110',
        '<path d="M38 48Q87 10 110 38C150 94 157 95 220 56S304 9 330 63Q351 109 404 47" stroke="#fbd278" stroke-width="3" stroke-dasharray="4 6"/>'+
        '<path d="M110 0v110M220 0v110M330 0v110" stroke="#ddd5a2" stroke-dasharray="3 7"/>'+
        '<path d="M141 13v16M133 21h16M291 75v20M281 85h20M403 14v9M398 18h10" stroke="#f5db99" stroke-width="2"/>')+
        ['lantern','wood','apple','house'].map(k=>item(k)).join('')+'</div>';
      show('lakeRoad','末班船到家了',route+
        p('夏天那盏灯，秋天的木栏，冬天下过雪的苹果树。春天这张票上，画的是你家的门廊。')+
        letter(s,'还记得杯底那个名字吗？是你呀，'+html(s.name)+'。下回晚饭后，我们来接你。别忘了带上'+html(s.dog)+'。','同船的四个人')+
        controls(btn('lakeMail','把票收好'),btn('travel','回家看看','primary','yard')),'wide-page lake-page');
    }
    function lakeParty(){
      const s=state();if(s.place!=='lake'||L.stage(s)<5||L.party(s)||L.blocker(s))return;
      close();S.go(795,687,()=>{
        if(!L.gather(s)){lake();return}
        S.stop();S.fit();S.call();sync();view();Nature.play('bell');
        flash('点点灯火漂到了湖心。'+s.dog+'守在你身边。',3500);
      });
    }
    return {lake,lakeDoor,lakeHint,lakeTrail,lakeTrace,lakeCraft,lakeFinish,lakeDecor,lakeMail,lakeLetter,lakeRoad,lakeParty,
      lakeVisit(){here(lake)},
      lakeEnd(){if(L.end(state())){close();sync();flash('长桌收拾好了。湖边的灯还亮着。')}}
    };
  }
  window.LakeBook={create};
})();
