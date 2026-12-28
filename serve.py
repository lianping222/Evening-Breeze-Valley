"""晚风谷的可选局域网入口。只提供游戏运行时文件，不提供工程目录和存档。"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from ipaddress import IPv4Address, IPv4Network
from urllib.parse import urlsplit
import socket
import sys

ROOT = Path(__file__).resolve().parent
FILES = ("index.html", "app.js", "farm.js", "scene.js", "nature.js", "produce.js", "actors.js",
         "style.css", "sw.js", "manifest.webmanifest", "assets/yard.png", "assets/cover.png",
         "assets/actors-people.png", "assets/actors-animals.png", "assets/produce.png", "assets/liuyi.png")
PUBLIC = {"/" + name: name for name in FILES}
PUBLIC["/"] = "index.html"
MIME = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8", ".png": "image/png", ".webmanifest": "application/manifest+json"}
PRIVATE = tuple(IPv4Network(x) for x in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"))

def private_ip(ip):
    return any(IPv4Address(ip) in net for net in PRIVATE)

class Game(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass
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
        self.send_response(200)
        self.send_header("Content-Type", MIME[asset.suffix])
        self.send_header("Content-Length", str(asset.stat().st_size))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if self.command == "GET":
            try:
                self.wfile.write(asset.read_bytes())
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
        with ThreadingHTTPServer((addr,6161),Game) as server:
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