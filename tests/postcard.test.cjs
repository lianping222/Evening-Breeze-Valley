// node --test tests/postcard.test.cjs。浏览器中的画布导出、IndexedDB 和文件入口另测。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['farm','air','world'])require('../'+name+'.js');
const P=require('../postcard.js');

test('照片上的自动落款只写地点、时钟和天气，原存档不携带相册内容',()=>{
  const s={day:16,place:'cottage',weather:'rain',minute:394,name:'玩家名字',dog:'狗狗名字',
    garden:{letter:'写给自己的信'},bag:{tomato:20}};
  const before=JSON.stringify(s),c=P.imprint(s);
  assert.deepEqual(c,{day:16,place:'cottage',clock:'06:34',sky:'小雪'});
  assert.equal(P.name(c),'晚风谷-窗边小屋-第16天-0634.jpg');
  assert.ok(!P.idea(s).includes(s.name));
  assert.equal(JSON.stringify(s),before);
  assert.ok(P.known({...c,id:2}));
  for(const invalid of [{day:-1},{place:'constructor'},{id:'2'},{sky:'<>'},{clock:'<>'}]){
    assert.ok(!P.known({...c,id:2,...invalid}));
  }
  assert.deepEqual(Object.keys(Postcard).sort(),['album','open']);
});

test('相册按取景地筛选，删除末页最后一张后回到上一页',()=>{
  const records=Array.from({length:14},(_,i)=>({id:14-i,place:i%2?'cottage':'yard'}));
  const {rows,pages}=P.sheet(records,'',1);
  assert.equal(pages,3);assert.deepEqual(rows.map(c=>c.id),[8,7,6,5,4,3]);
  assert.deepEqual(P.sheet(records,'yard',1).rows.map(c=>c.id),[2]);
  const next=P.sheet(records.slice(0,12),'yard',1);
  assert.equal(next.index,0);assert.equal(next.pages,1);
  assert.equal(P.sheet([],'',1).index,0);
});

test('每处风景有单独的邮戳，长句优先沿着标点换行，不截断表情',()=>{
  for(const place of Object.keys(Valley.places)){
    assert.ok(P.drawings[place],place);
    for(const minute of [410,1080,1350]){
      const line=P.idea({place,minute,weather:'sun',day:1});
      assert.ok(line.length>0&&line.length<=28);
      assert.equal(P.lineBreak(line).join(''),line);
    }
  }
  assert.deepEqual(P.lineBreak('把窗户推开一点，听得见院子里的动静。'),['把窗户推开一点，','听得见院子里的动静。']);
  assert.deepEqual(P.lineBreak('一颗星🌟落在湖里'),['一颗星🌟','落在湖里']);
});

test('按文件头识别截图，相册不加载外链或 HTML 文档',()=>{
  assert.equal(P.imageType([255,216,255]),'image/jpeg');
  assert.equal(P.imageType([137,80,78,71,13,10,26,10]),'image/png');
  assert.equal(P.imageType(Buffer.from('RIFF1234WEBP')),'image/webp');
  assert.equal(P.imageType(Buffer.from('<html>')),'');
  assert.equal(P.jpeg('https://example.com/photo.jpg'),false);
  assert.equal(P.jpeg('data:text/html,hello'),false);
});
