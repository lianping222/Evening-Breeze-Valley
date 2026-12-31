"""离线试玩取景。仅在隔离测试页放入材料，使用游戏自己的雇工、排产、走动和绘图。"""
from base64 import b64decode
from subprocess import Popen, PIPE, run
import sys

import imageio_ffmpeg
from browser import session, QA, ROOT


FPS=48
SHOTS=[
    ("wood",4.3,1.92,414,443),
    ("joint",5.8,1,0,0),
    ("kiln",4.2,1.92,1188,470),
    ("street",4.6,1.51,531,440),
    ("mill",4.1,1.62,508,466),
    ("dusk",3.4,1.22,680,471),
    ("rain",3.7,1.68,490,403)
]
STAGE="""async name=>{
  const F=Farm,S=Scene,s=F.create('girl','小禾','六一');
  const street=['street','mill'].includes(name),yard=['dusk','rain'].includes(name);
  const place=yard?'yard':street?'ranch':'works',x=yard?507:street?1310:name==='wood'?1250:310;
  F.travel(s,place,x,yard?624:735);s.coins=9000;s.carry=false;
  F.advance(s,(name==='dusk'?1090:name==='rain'?750:845)-s.minute);
  if(name==='rain'){s.weather='rain';s.plots[2].watered=true}
  for(const k of ['wood','maize','egg','flour','berry','strawberry','apple','milk','honey','daisies'])s.bag[k]=180;
  for(const k of Ranch.resources)s.ranch.stock[k]=150;
  Ledger.start(s);
  if(place==='works'){
    for(const k of Works.ids){
      if(!Works.level(s,k)&&!Works.build(s,k))throw Error('工场未开启 '+k);
      if(!Works.hire(s,k,3))throw Error('未请到工人 '+k);
    }
    F.advance(s,116);
  }
  if(street){
    for(const k of ['dairy','loom','bakery','patisserie','pavilion','fountain','pergola']){
      s.bag.shell=6;s.workshop.stock.cloth=9;s.terrace.picked.rose=1;s.terrace.first.rose=1;s.terrace.stock.rose=3;
      if(!Workshop.build(s,k))throw Error('店铺未开 '+k);
    }
    if(name==='mill'&&!Ranch.build(s,'windmill',0))throw Error('磨坊没开');
    for(const k of ['flour','cheese','cloth','bun','shortcake'])if(!Workshop.start(s,k))throw Error('没有开工 '+k);
  }
  const title=document.querySelector('#title'),canvas=document.querySelector('#yard');
  title.hidden=true;document.getElementById('world').hidden=false;
  document.getElementById('hud').hidden=true;
  if(!await Air.prepare(s))throw Error('场景加载失败');
  S.setState(s);
  if(street){Countryside.toggle();S.refresh()}
  S.quiet(true);
  const zero={x:0,y:0};
  S.update(0,zero);S.draw();
  const original=JSON.stringify(s);
  // 直接在成片分辨率上重绘同一时刻的两处工位，便于观察两侧手肘和握把。
  const pair=document.createElement('canvas'),ctx=pair.getContext('2d');
  pair.width=1280;pair.height=720;
  let time=4.3;
  window.shoot=([z,x,y,dt])=>{
    if(name==='joint'){
      time+=dt;
      for(const [i,cx] of [123,688].entries()){
        ctx.save();ctx.beginPath();ctx.rect(i*640,0,640,720);ctx.clip();
        ctx.translate(i*640+320,360);ctx.scale(2.72,2.72);ctx.translate(-cx,-426);
        const list=[];
        ctx.drawImage(Air.imageFor(s),0,0,1600,900);
        Countryside.paint(s,list,ctx,time,true,()=>{});
        list.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]());
        Countryside.light(s,ctx,time,false);ctx.restore();
      }
      ctx.fillStyle='#ffefc9';ctx.fillRect(638,0,4,720);
      if(JSON.stringify(s)!==original)throw Error('近景改变了试玩档');
      return pair.toDataURL('image/jpeg',.94).split(',')[1];
    }
    S.update(dt,zero);
    S.magnify(z,innerWidth/2,innerHeight/2);
    const [a,b,w,h]=S.position;
    S.pan((a+w/2-x)*innerWidth/w,(b+h/2-y)*innerHeight/h);
    S.draw();
    if(JSON.stringify(s)!==original)throw Error('绘图改动了试玩档');
    return canvas.toDataURL('image/jpeg',.94).split(',')[1];
  };
  for(let i=0;i<5;i++){await new Promise(r=>setTimeout(r,120));S.draw()}
  return [canvas.width,canvas.height];
}"""


def main(stills):
    out=ROOT/"交付"/"晚风谷-1.6.1-工坊的一天.mp4"
    tmp=QA/"workday161.mp4"
    encoder=imageio_ffmpeg.get_ffmpeg_exe()
    with session("edge",1280,720) as g:
        args=[encoder,"-y","-nostdin","-loglevel","error","-f","image2pipe","-framerate",str(FPS),
              "-vcodec","mjpeg","-i","pipe:0","-an","-pix_fmt","yuv420p","-c:v","libx264","-preset","fast",
              "-threads","3","-crf","18","-movflags","+faststart",str(tmp)]
        record=None if stills else Popen(args,stdin=PIPE)
        total=0
        try:
            for name,seconds,zoom,x,y in SHOTS:
                assert g.p.evaluate(STAGE,name)==[1280,720]
                frames=round(seconds*FPS)
                for i in ([0,1,2] if stills else range(frames)):
                    u=.5 if stills else i/(frames-1)
                    data=b64decode(g.p.evaluate("args=>shoot(args)",[zoom,x+36*(u-.5),y,.16 if stills else 1/FPS]))
                    if record:record.stdin.write(data)
                    if i==(1 if stills else frames//2):(QA/("workday161-"+name+".jpg")).write_bytes(data)
                    total+=1
                print(name,total,flush=True)
        finally:
            if record:record.stdin.close();record.wait()
        if record:
            assert record.returncode==0
            run([encoder,"-v","error","-xerror","-i",str(tmp),"-f","null","-"],check=True)
            assert not g.errors
            tmp.replace(out)
            print(out,round(total/FPS,2),out.stat().st_size)


if __name__=="__main__":main("--stills" in sys.argv)
