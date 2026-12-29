"""用各版正式程序在空白浏览器里创建测试档，核对跨版本保留项。没有玩家数据。"""
import hashlib
import json
import sys
from zipfile import ZipFile

from browser import ROOT, serve


ARCHIVES={
    "1.1.0":("晚风谷-溪桥来信-1.1.0.zip","84a17b0f7a9564d78f237ec32dfdc4eae6c34637ca0a81e177a4a7f191dc5a5e"),
    "1.2.0":("晚风谷-等一树花开-1.2.0.zip","d26dd3af8c892753a5314dd1d2a08a3c4243d69c4c74851424d9f3b455857c41"),
    "1.3.0":("晚风谷-湖上有星光-1.3.0.zip","8b4f1571f8541b96139465e3afd254cb1e5100990d8113a619256107352b1912"),
}


def archive(version):
    name,digest=ARCHIVES[version]
    for folder in (ROOT/"交付",ROOT/"交付"/"回退"):
        bundle=folder/name
        if not bundle.is_file():continue
        assert hashlib.sha256(bundle.read_bytes()).hexdigest()==digest, f"{name} 与发布时的 SHA-256 不一致"
        with ZipFile(bundle) as z:
            return {"/"+k[len("晚风谷/"):]:z.read(k) for k in z.namelist()
                    if k.startswith("晚风谷/") and k.endswith(tuple(serve.MIME))}
    raise FileNotFoundError(name)


def seed_13(page):
    # 存档结构完全由旧网页创建。只在样例内预置材料，再调用 1.3 的正式接口建造、喂养和收取。
    return page.evaluate("""()=>{
      const F=Farm,R=Ranch,s=F.create('boy','阿禾','杏子');
      const ok=(x,label)=>{if(!x)throw Error('旧程序没能创建样例 · '+label)};
      const go=k=>ok(F.travel(s,k,790,640),k);
      ok(s.v===4&&F.key==='evening-breeze.valley.save.4','版本');
      const stamp=Date.now()-7200000;
      Crown.clock(s,stamp-5*86400000);
      s.coins=30000;s.harvests=6;
      for(const id of F.ids)s.bag[id]=120;
      s.bag.wood=500;
      for(const k of R.resources)s.ranch.stock[k]=150;
      go('yard');ok(F.clearField(s,'yard'),'第四畦');
      go('garden');ok(Garden.plant(s,'老院子','明年一起回来看。'),'种树');
      go('village');
      for(const k of ['cat','cow','sheep'])ok(Pasture.buy(s,k),k);
      go('ranch');ok(Crown.build(s,0),'王城测绘图');
      for(const k of R.ids){
        for(let i=0;i<3;i++)ok(R.upgrade(s,k),k+' 升级');
        for(let i=0;i<5;i++){
          const a=R.adopt(s,k,R.animals[k].name+'·'+(i+1));ok(a,k+' 领养');
          if(!i)ok(R.feed(s,a.id),k+' 加餐');
        }
      }
      ok(R.name(s,'山风旧堡'),'城堡名');
      F.advance(s,12*1440);
      for(const k of R.ids)ok(R.collect(s,R.herd(s,k)[0].id),k+' 旧产物');
      F.advance(s,7*1440);
      go('meadow');ok(F.build(s),'旧猪窝');ok(F.bringPig(s),'常住猪');
      ok(Pasture.collect(s,'sheep'),'草甸羊毛');
      go('village');ok(F.adopt(s,false)&&F.adopt(s,false),'旧鸡舍母鸡');
      F.advance(s,1440);ok(F.adopt(s,true),'常住雏鸡');
      F.advance(s,1440+548);go('ranch');
      for(const k of R.ids){
        ok(R.collect(s,R.herd(s,k)[1].id),k+' 当日产物');
        const a=R.adopt(s,k,'新'+R.animals[k].name);ok(a,k+' 第六只');
        ok(R.feed(s,a.id),k+' 今日加餐');
      }
      s.granary.stock=8;
      ok(F.feed(s,'hen','maize')&&F.feed(s,'pig','carrot'),'旧食槽加餐');
      ok(F.setAside(s,'hen','maize')&&F.setAside(s,'hen','grain')&&F.setAside(s,'pig','carrot'),'旧食槽备粮');
      s.bag.egg=16;ok(Warehouse.move(s,'egg','in',3)===3,'鸡蛋入库');
      ok(Warehouse.move(s,'wood','in',9)===9,'木料入库');
      ok(Warehouse.move(s,'fleece','in',1)===1,'羊毛入库');
      ok(Warehouse.move(s,'seed-tomato','in',1)===1,'种子入库');
      ok(F.reserve(s,'carrot',6)&&F.reserve(s,'egg',2),'留菜');
      s.seeds.carrot=7;s.rodDay.dock=2;s.coins=264;s.decor=3;
      s.plots[1]={id:'carrot',age:11,watered:true};
      s.flags.push('timber','bridgeLights');s.keepsakes=[7,15,0,0];
      s.recipes=['pie'];s.meals=1;s.bonds.vera=12;s.fishBest.sunfish=21;
      s.casts=5;s.fishCount=3;s.fishToday=2;s.released=1;s.escapes=2;s.weather='sun';
      s.fishingBook=[
        {id:'sunfish',day:22,cm:21,g:102,spot:'dock',kept:true},
        {id:'sunfish',day:22,cm:18,g:84,spot:'dock',kept:false},
        {id:'sunfish',day:21,cm:19,g:90,spot:'bridge',kept:true}
      ];
      s.stamp=stamp;Crown.clock(s,stamp);
      const original=F.validate(JSON.parse(JSON.stringify(s)));
      ok(R.ids.every(k=>R.herd(original,k).length===R.capacity(original,k)),'各圈舍住满');
      ok(original.day===22&&original.hens===4&&original.chicks[0]===2&&original.pig===3,'常住小动物');
      const json=JSON.stringify(original);
      localStorage.setItem(F.key,json);localStorage.setItem(F.key+'.audio','0');
      for(const k of [F.legacyKey,F.previousKey,F.gardenKey]){
        localStorage.setItem(k,'{"v":1}');localStorage.setItem(k+'.audio','1');
      }
      return json;
    }""")


def verify_13(page,legacy,after):
    before=json.loads(legacy)
    assert before["v"]==4 and after["v"]==5
    assert before["crown"]["seen"]-before["crown"]["start"]==5*86400000
    assert after["crown"]["start"]==before["crown"]["start"]
    assert after["crown"]["parts"]==before["crown"]["parts"]==[0]
    assert after["crown"]["seen"]>=before["crown"]["seen"]+7200000
    assert 359<after["minute"]-before["minute"]<380, "补算应为真实离开约两小时"
    assert after["plots"][1]["age"]==120 and after["plots"][1]["watered"]
    assert before["rodDay"]=={"dock":2,"bridge":0,"pool":0}
    assert after["rodDay"]=={"dock":1,"bridge":0,"pool":0}
    assert after["piers"]=={"dock":1,"bridge":1,"pool":1}
    assert after["gear"]=={"can":1,"sickle":1,"rod":1}
    assert after["bag"]["duckEgg"]==after["kept"]["duckEgg"]==0
    assert after["warehouse"]["stock"]["duckEgg"]==after["warehouse"]["carry"]["duckEgg"]==0
    assert after["ledger"]["pages"][0]["balance"]==264
    assert not any(after["ledger"]["local"].values())
    assert after["ranch"]["residentNames"]==page.evaluate("Ranch.create().residentNames")
    assert all(a["first"]==0 for a in after["ranch"]["animals"])
    # 所有旧字段逐一比较，显式排除会随两小时离线自然变化的项目。新字段不能覆盖或吞掉旧物资。
    def retained(old,new,path=""):
        if isinstance(old,dict):
            for k,v in old.items():
                name=f"{path}.{k}" if path else k
                if name in ("v","stamp","minute","crown.seen","x","y","rodDay"):continue
                assert k in new,name
                retained(v,new[k],name)
        elif isinstance(old,list):
            assert len(old)==len(new),path
            for i,v in enumerate(old):retained(v,new[i],f"{path}[{i}]")
        else:
            if path.startswith("plots[") and path.endswith(".age"):
                assert new>=old,path
            else:assert old==new,(path,old,new)
    retained(before,after)
    assert page.evaluate("""s=>{
      const R=Ranch;
      const names=s.ranch.animals.map(a=>a.name);
      return R.total(s)===42&&R.herd(s,'hen').length===6&&R.herd(s,'pig').length===6&&
        R.family(s,'hen').length===11&&R.family(s,'pig').length===7&&
        R.eggCount(s)===s.eggs+12&&R.pigCount(s)===1+s.granary.found+12&&
        R.residents(s,'hen').at(-1).remaining===2&&R.residents(s,'pig')[0].remaining===1&&
        R.ids.every(k=>R.level(s,k)===3&&R.herd(s,k).length===6)&&
        new Set(names).size===36&&R.herd(s,'hen')[0].last===13&&R.herd(s,'pig')[1].last===22&&
        R.herd(s,'pig').at(-1).fed===22&&R.available(s,R.herd(s,'pig')[1])===0&&
        R.available(s,R.herd(s,'hen')[0])===3&&Works.ready(s)===0&&
        Works.level(s,'lumberyard')===1&&Works.ids.slice(1).every(k=>!Works.level(s,k))&&
        Math.abs(s.works.lumberyard.at-((s.day-1)*1440+s.minute))<3&&
        Gear.ids.every(k=>Gear.level(s,k)===1)&&Farm.validate(s).v===5;
    }""",after)


if __name__=="__main__":
    from offline import upgrade
    upgrade(sys.argv[1] if len(sys.argv)>1 else "edge",interrupted=True,from_13=True)
