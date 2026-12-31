"""晚风谷的可选局域网入口。只提供游戏运行时文件，不提供工程目录和存档。"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from ipaddress import IPv4Address, IPv4Network
from urllib.parse import urlsplit
import re
import reunion
import socket
import sys

ROOT = Path(__file__).resolve().parent
# 新资源必须同时列在离线交付清单和服务端白名单内。绝不枚举整个源码目录。
SCENES = ("cottage", "yard", "village", "wood", "meadow", "brook", "fishing-dock", "fishing-bridge", "fishing-pool",
          "garden", "lake", "ranch", "terrace", "wheat", "kingdom", "works")
ART = ("cover", "cover-phone", "liuyi", "actors-animals", "actors-people", "locals", "farmyard", "seated",
       "tackle", "homestead", "pantry", "dishes", "produce", "kit", "granary", "keepsake-summer",
       "keepsake-autumn", "keepsake-winter", "keepsake-spring", "coats-winter", "coats-rain",
       "coats-villagers", "coats-seated", "orchard", "garden-kit", "pasture", "visitors", "lake-kit",
       "barn", "castle", "timber", "valley-map", "storehouses", "caravan", "throne", "regalia", "cakes",
       "coast", "coast-winter", "balcony", "rare", "rare-animals",
    "worksites", "craftspeople", "kings-home", "new-tools", "duck-eggs",
       "plants", "street", "products", "companions", "river", "harvest")
FILES = (
    "index.html", "first-view.js", "app.js", "farm.js", "scene.js", "nature.js", "produce.js", "actors.js", "air.js", "world.js",
    "life.js", "homestead.js", "friends.js", "pasture.js", "garden.js", "fishing.js", "angling-view.js",
    "panels.js", "garden-book.js", "style.css", "valley.css", "fishing.css", "garden.css", "sw.js",
    "lake.js", "ranch.js", "terrace.js", "wheat.js", "wheat-book.js", "wheat.css", "workshop.js",
    "stargaze.js", "postcard.js", "reunion.js", "countryside.js", "visiting.js", "rush.js", "rush.css",
    "charter.js", "warehouse.js", "warehouse-book.js", "warehouse.css", "haul.js", "haul.css", "hopes.js",
    "king-guide.js", "king-guide.css", "king-visit.js", "king-visit.css", "management.css", "outlook.js",
    "rare.js", "rare.css", "coast.js", "coast.css", "tide.js", "tide.css", "sailing.js", "sailing.css", "hunting.js", "hunting.css",
    "works.js", "works.css", "ledger.js", "gear.js", "gear.css",
    "hopes.css", "tiers.js", "tiers-book.js", "tiers.css", "caravan.js", "caravan.css", "puzzle.js",
    "puzzle.css", "crown.js", "skyline.js", "yearbook.js", "yearbook.css", "homecoming.js", "homecoming.css",
    "requests.js", "trail.js", "trail.css", "lake-book.js", "ranch-book.js", "terrace-book.js",
    "workshop-book.js", "lake.css", "ranch.css", "terrace.css", "workshop.css", "stargaze.css",
    "postcard.css", "reunion.css", "countryside.css", "manifest.webmanifest", "assets/icon.png",
    "assets/cluck.mp3", "assets/greeting.mp3", "assets/rooster.mp3", "assets/snuffle.mp3",
    *(f"assets/{k}.webp" for k in ART),
    *(f"assets/{k}{season}.webp" for season in ("", "-autumn", "-winter", "-spring") for k in SCENES),
)
PUBLIC = {"/" + name: name for name in FILES}
PUBLIC["/"] = "index.html"
MIME = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8", ".png": "image/png", ".webp": "image/webp",
        ".mp3": "audio/mpeg", ".webmanifest": "application/manifest+json"}
PRIVATE = tuple(IPv4Network(x) for x in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"))

def private_ip(ip):
    return any(IPv4Address(ip) in net for net in PRIVATE)

class ValleyServer(ThreadingHTTPServer):
    # 封面第一次加载和离线缓存可能同时请求资源。为手机、平板和电脑留够排队空间。
    request_queue_size = 64

    def __init__(self, *args, **kwargs):
        self.rooms = reunion.Rooms()
        super().__init__(*args, **kwargs)

    def service_actions(self):
        self.rooms.sweep()


class Game(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def do_POST(self):
        reunion.handle(self)
    def do_HEAD(self):
        self.do_GET()
    def do_GET(self):
        if not (self.client_address[0]=="127.0.0.1" or private_ip(self.client_address[0])):
            return self.send_error(403)
        file = PUBLIC.get(urlsplit(self.path).path)
        if not file:
            return self.send_error(404)
        asset = ROOT / file
        if not asset.is_file() or not asset.resolve().is_relative_to(ROOT):
            return self.send_error(404)
        length = asset.stat().st_size
        first, last = 0, length - 1
        # 手机 Safari 常先取几个字节探测音效，然后从任意位置播放。
        segment = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", "")) if asset.suffix == ".mp3" else None
        if segment:
            first = int(segment[1])
            if segment[2]:
                last = min(last, int(segment[2]))
            if first > last:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{length}")
                self.end_headers()
                return
        self.send_response(206 if segment else 200)
        if asset.suffix == ".mp3":
            self.send_header("Accept-Ranges", "bytes")
        if segment:
            self.send_header("Content-Range", f"bytes {first}-{last}/{length}")
        self.send_header("Content-Type", MIME[asset.suffix])
        self.send_header("Content-Length", str(last - first + 1))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if self.command == "GET":
            try:
                with asset.open("rb") as handle:
                    handle.seek(first)
                    self.wfile.write(handle.read(last - first + 1))
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass

def choose_ip():
    ips = list(dict.fromkeys(a[4][0] for a in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)
                            if private_ip(a[4][0])))
    if not ips:
        sys.exit("没有找到局域网地址。请先把电脑和手机连到同一家庭 Wi-Fi。")
    if len(ips)==1:
        return ips[0]
    print("检测到多个地址，请选与手机同一 Wi-Fi 的电脑地址。")
    for i, ip in enumerate(ips, 1):
        print(f"  {i}. {ip}")
    while True:
        n=input("输入地址前的序号（回车选第一个） ").strip() or "1"
        if n.isdigit() and 1<=int(n)<=len(ips):
            return ips[int(n)-1]

if __name__=="__main__":
    try:
        addr="127.0.0.1" if "--local" in sys.argv else choose_ip()
        with ValleyServer((addr,6161),Game) as server:
            print("\n  晚风谷 · 手机试玩\n")
            print(f"  http://{addr}:6161/\n")
            print("  在同一家庭网络的手机上用 Safari 打开上面的地址。")
            print("  这个窗口开着时，同一网络上的其他人也能访问游戏。")
            print("  手机和电脑各自保存进度。换地址前记得导出存档。")
            print("  按 Ctrl+C 或关闭窗口，即可停止分享。\n", flush=True)
            server.serve_forever()
    except KeyboardInterrupt:
        pass
    except OSError as e:
        sys.exit(f"启动失败，请检查 6161 端口是否已被占用。{e}")
