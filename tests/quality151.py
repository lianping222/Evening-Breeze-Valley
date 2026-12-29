"""在发布版上扣住原画，确认已进谷后能原地换回完整清晰度。"""
import sys
import threading
from pathlib import Path
from urllib.parse import urlsplit
from browser import Game, serve
from offline import browser, game_server
from package_game import site_files

site=site_files()
class Preview(serve.Game):
    full=threading.Event()

    def do_GET(self):
        key=urlsplit(self.path).path.strip('/') or 'index.html'
        if key not in site:return self.send_error(404)
        if key.endswith('.webp'):self.full.wait(30)
        data=site[key]
        self.send_response(200)
        self.send_header("Content-Type",serve.MIME[Path(key).suffix])
        self.send_header("Content-Length",str(len(data)))
        self.end_headers()
        try:self.wfile.write(data)
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass


def play(engine):
    with game_server(Preview) as url,browser(engine,service_workers="block") as ctx:
        ctx.add_init_script("""(()=>{
          const old=CanvasRenderingContext2D.prototype.drawImage;
          window.painted=new Set();
          CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
            if(this.canvas.id==='yard'&&img.src){
              if(img.src.startsWith('data:'))painted.add('preview-'+img.naturalWidth);
              else painted.add(img.src.split('/').pop());
            }
            return old.call(this,img,...args);
          };
        })()""")
        try:
            g=Game(ctx,url,engine,844,True)
            p=g.p
            g.start()
            p.wait_for_function("['preview-576','preview-432','preview-416'].every(k=>painted.has(k))")
            g.shot('151-before')
            before=g.state()
            Preview.full.set()
            p.wait_for_function("['cottage.webp','actors-people.webp','actors-animals.webp'].every(k=>painted.has(k))")
            g.shot('151-after')
            after=g.state()
            for key in ('name','dog','day','place','coins','rare','bag','plots'):
                assert after[key]==before[key],key
            print(engine,'未刷新页面，小屋、人物和金毛从预览切换到原图，角色、库存和进度未变',flush=True)
            assert not g.errors,g.errors
        finally:
            Preview.full.set()


if __name__=='__main__':
    play(sys.argv[1] if len(sys.argv)>1 else 'webkit')
