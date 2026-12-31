// 运行 node --test tests/produce.test.cjs。手动决定每张图的返回顺序，不依赖机器网速。
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function page(){
  const images=[],canvases=[],timers=new Map(),events={};
  let time=1000,seq=0;
  class Image{
    constructor(){this.naturalWidth=0;images.push(this)}
    finish(ok=true){
      this.naturalWidth=ok?1600:0;
      (ok?this.onload:this.onerror)();
      assert.equal(this.onload,null);assert.equal(this.onerror,null);
    }
  }
  function canvas(item){
    const draws=[],g={
      createLinearGradient(){return {addColorStop(){}}},
      save(){},restore(){},scale(){},rotate(){},translate(){},clip(){},moveTo(){},lineTo(){},
      beginPath(){},closePath(){},quadraticCurveTo(){},arc(){},ellipse(){},stroke(){},fill(){g.fills++},fills:0,
      drawImage(img,...args){draws.push([img.src,...args])}
    };
    const c={dataset:{item},isConnected:true,getContext:()=>g,g,draws};
    canvases.push(c);return c;
  }
  const env=vm.createContext({
    Image,Date:{now:()=>time},assetURL:file=>'local/'+file,
    Path2D:class{constructor(d){assert.ok(d&&!d.includes('NaN'))}},
    document:{querySelectorAll:()=>canvases.filter(c=>c.isConnected),createElement:()=>canvas()},
    Actors:{draw(g,id){g.actor=id}},
    addEventListener(k,fn){assert.ok(!events[k]);events[k]=fn},
    setTimeout(fn,delay){timers.set(++seq,{fn,delay});return seq},
    clearTimeout(n){timers.delete(n)}
  });
  env.window=env;
  for(const name of ['farm','life','pasture','produce']){
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8'),env);
  }
  function tick(){
    assert.equal(timers.size,1);
    const [id,{fn,delay}]=timers.entries().next().value;
    time+=delay;timers.delete(id);fn();
  }
  return {P:env.Produce,images,canvas,canvases,tick,timers,online:()=>events.online(),wait:n=>time+=n};
}

test('海鲜与撒网投入画面和背篓时复用手绘小图，离线不等外部图集',()=>{
  const {P,images,canvas,canvases}=page(),c=canvas();
  const goods=['pomfret','prawn','blueCrab','castNet'];
  for(const key of goods){
    P.picture(c,key);
    assert.ok(canvases.at(-1).g.fills>3);
    P.draw(c.g,key,3,60,74,100,60);
    const [,x,y,w,h]=c.draws.at(-1);
    assert.ok(w>0&&h>0&&Math.abs(x+w/2-60)<1e-6&&Math.abs(y+h-74)<1e-6);
  }
  assert.equal(images.length,0);assert.equal(c.draws.length,8);
  P.creel(c.g,0,0,110,goods.slice(0,3));
  assert.equal(canvases.length,5);assert.equal(c.draws.length,11);
  assert.deepEqual(images.map(a=>a.src),['local/assets/homestead.webp']);
});

test('首屏登记图集时无请求，ready 当即完成，首次使用同一图集只发一次请求',async()=>{
  const {P,images,canvas}=page();
  let ready=false;P.ready.then(()=>{ready=true});await Promise.resolve();
  assert.equal(ready,true);assert.equal(images.length,0);
  const c=canvas('tomato'),route=canvas(),scene=canvas();
  P.draw(scene.g,'constructor',0,0,0,100);P.draw(scene.g,'carrot',4,0,0,100);
  P.draw(scene.g,'carrot',0,0,0,0);assert.equal(images.length,0);
  route.isConnected=false;P.picture(route,'carrot');route.isConnected=true;
  c.dataset.size='440';P.picture(c);P.picture(c);
  assert.equal(c.width,440);assert.ok(c.g.fills>0);assert.equal(c.draws.length,0);
  for(let i=0;i<100;i++)P.draw(scene.g,'tomato',0,80,75,100);
  assert.equal(images.length,1);assert.equal(images[0].src,'local/assets/produce.webp');
  images[0].finish();
  assert.equal(route.draws.length,1);assert.deepEqual(route.draws[0].slice(1,5),[876,298,229,251]);
  assert.equal(c.draws.length,1);assert.deepEqual(c.draws[0].slice(1,5),[905,72,170,183]);
  assert.equal(scene.draws.length,0);
  P.draw(scene.g,'tomato',0,80,75,100);
  assert.deepEqual(scene.draws[0].slice(1,5),[45,113,190,123]);assert.equal(images.length,1);
});

test('图集乱序返回不会覆盖已经复用的画布，断开的节点不补画，牧场九张切片按需共用',()=>{
  const {P,images,canvas}=page();
  const c=canvas('tomato'),d=canvas('coin'),e=canvas('egg'),f=canvas();
  P.picture(c);P.picture(d);P.picture(e);P.picture(f,'carrot');
  c.dataset.item='cat';P.picture(c);d.isConnected=false;e.dataset.item='mint';P.picture(f,'dog');
  const cat=canvas();P.picture(cat,'cow');P.picture(cat,'sheepEat');
  assert.equal(images.length,2);assert.equal(images[1].src,'local/assets/pasture.webp');
  images[1].finish();images[0].finish();
  assert.equal(c.draws.length,1);assert.deepEqual(c.draws[0].slice(1,5),[55,694,410,310]);
  assert.equal(cat.draws.length,1);assert.deepEqual(cat.draws[0].slice(1,5),[564,404,399,265]);
  assert.equal(d.draws.length,0);assert.equal(e.draws.length,0);
  assert.equal(f.g.actor,'dog');assert.equal(f.draws.length,0);
  for(const id of ['cow','cowEat','cowRest','sheep','sheepEat','sheepRest','cat','catWash','catRest']){
    P.draw(cat.g,id,3,2,8,30);
  }
  assert.equal(cat.draws.length,10);assert.equal(images.length,2);
});

test('背篓与货物分开加载，共用已请求的切片，加载后按原顺序盖回篓沿',()=>{
  const {P,images,canvas}=page(),c=canvas();
  const render=()=>P.creel(c.g,20,30,90,['egg','carrot','milk']);
  render();render();
  const names=['homestead','produce','pantry'].map(n=>'local/assets/'+n+'.webp');
  assert.deepEqual(images.map(i=>i.src),names);
  images.forEach(i=>i.finish());render();
  assert.deepEqual(c.draws.map(a=>a[0]),[names[0],names[1],names[1],names[2],names[0]]);
});

test('连续失败只重试两次，逐帧调用不触发请求风暴，网络恢复后自动补画仍在用的图标',()=>{
  const {P,images,canvas,tick,timers,online}=page(),c=canvas('apple'),d=canvas('milk');
  P.picture(c);P.picture(d);
  for(let i=0;i<3;i++){
    images[i].finish(false);
    for(let j=0;j<100;j++)P.draw(c.g,'milk',3,2,2,50);
    assert.equal(images.length,i+1);
    if(i<2)tick();
  }
  assert.equal(timers.size,0);assert.ok(c.g.fills);assert.equal(c.draws.length,0);
  d.isConnected=false;online();online();assert.equal(images.length,4);
  images[3].finish();assert.equal(c.draws.length,1);assert.equal(d.draws.length,0);
  online();assert.equal(images.length,4);
});

test('断线重连会取消之前的定时重试，普通失败可自动恢复，未触发联网事件时也能重新打开',()=>{
  const {P,images,canvas,tick,timers,online,wait}=page(),c=canvas('pan');
  P.picture(c);images[0].finish(false);online();assert.equal(timers.size,0);
  images[1].finish(false);tick();images[2].finish();assert.equal(c.draws.length,1);
  const d=canvas('pigHouse');P.picture(d);
  for(let n=3;n<6;n++){images[n].finish(false);if(n<5)tick()}
  wait(30001);const e=canvas();e.isConnected=false;P.picture(e,'henHouse');e.isConnected=true;
  images[6].finish();assert.equal(d.draws.length,1);assert.equal(e.draws.length,1);
});
