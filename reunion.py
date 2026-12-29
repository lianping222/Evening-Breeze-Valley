"""可信家庭局域网中的短时会面。每台试玩服务器各自保管房间，不写文件，不接收游戏存档。"""
from ipaddress import IPv4Address, IPv4Network
import json
import re
import secrets
import threading
import time

PLACES = ("cottage", "yard", "meadow", "brook", "wood", "village", "garden", "lake", "ranch", "terrace", "wheat", "kingdom", "throne", "works", "coast")
MOODS = ("", "hi", "heart", "star", "come", "cheer", "lamp")
POSES = ("walk", "idle", "work", "sit")
NETWORKS = tuple(IPv4Network(ip) for ip in ("127.0.0.1/32", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"))
CAPACITY = 6
MAX_ROOMS = 24
MAX_BODY = 2048
IDLE = 15
LANTERN_LIFE = 30
SHOWER = 15


class MeetingError(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


def player_info(raw):
    # 字段逐项提取，客户端给出的额外内容、凭据和 id 都不能出现在其他人画面上。
    if not isinstance(raw, dict):
        raise MeetingError(400, "没有收到人物的位置。")
    name, role, place = raw.get("name"), raw.get("role"), raw.get("place")
    x, y, direction = raw.get("x"), raw.get("y"), raw.get("dir")
    pose, mood, seq = raw.get("pose"), raw.get("mood"), raw.get("seq")
    if (not isinstance(name, str) or not 1 <= len(name) <= 10 or not name.strip()
            or re.search(r"[<>\x00-\x1f\x7f-\x9f\ud800-\udfff\u202a-\u202e\u2066-\u2069]", name)):
        raise MeetingError(400, "请用一到十个字的游戏昵称。")
    if (role not in ("boy", "girl") or place not in PLACES or pose not in POSES or mood not in MOODS
            or type(x) not in (int, float) or not 0 <= x <= 1600
            or type(y) not in (int, float) or not 0 <= y <= 900
            or type(direction) is not int or direction not in (-1, 1)
            or type(seq) is not int or not 0 <= seq <= 10_000_000):
        raise MeetingError(400, "没看清你的位置和动作，请重试。")
    return dict(name=name.strip(), role=role, place=place, x=x, y=y, dir=direction, pose=pose, mood=mood, seq=seq)


class Rooms:
    """一把锁保护入场、离场、灯和快照。读取网络、编解码和发送都放在锁外。"""
    def __init__(self, clock=time.monotonic):
        self.clock = clock
        self.lock = threading.Lock()
        self.rooms = {}
        self.traffic = {}

    def allow(self, ip):
        # 六台设备共用同一路由地址时，每秒约 24 次。给短促的触摸、进出房间留些余量。
        with self.lock:
            now = self.clock()
            if ip not in self.traffic and len(self.traffic) >= 256:
                return False
            last, credits = self.traffic.get(ip, (now, 64))
            credits = min(64, credits + (now - last) * 32)
            if credits < 1:
                return False
            self.traffic[ip] = (now, credits - 1)
            return True

    def sweep(self):
        with self.lock:
            now = self.clock()
            self._expire(now)
            self.traffic = {ip: state for ip, state in self.traffic.items() if now - state[0] < 5}

    def _expire(self, now):
        for code, room in list(self.rooms.items()):
            visitors = room["visitors"]
            for key, (seen, _) in list(visitors.items()):
                if now - seen >= IDLE:
                    del visitors[key]
            if not visitors:
                del self.rooms[code]
                continue
            room["lights"] = {who: light for who, light in room["lights"].items()
                              if now - light[0] < LANTERN_LIFE}

    def meet(self, body):
        if not isinstance(body, dict) or body.get("op") not in ("create", "join", "step", "leave"):
            raise MeetingError(400, "没认出这次请求。")
        op, code, token = body["op"], body.get("room"), body.get("token")
        player = player_info(body.get("player")) if op != "leave" else None
        with self.lock:
            now = self.clock()
            self._expire(now)
            if op == "create":
                if len(self.rooms) >= MAX_ROOMS:
                    raise MeetingError(503, "这里的房间已经满了，稍等一会儿再来吧。")
                code = secrets.token_hex(16)
                self.rooms[code] = {"visitors": {}, "lights": {}, "until": 0}
            if not isinstance(code, str) or code not in self.rooms:
                raise MeetingError(404, "这次相聚已经结束，或邀请地址不完整。")
            room = self.rooms[code]
            visitors, lights = room["visitors"], room["lights"]
            if op in ("create", "join"):
                if len(visitors) >= CAPACITY:
                    raise MeetingError(409, "大家都到齐了，这里最多能坐六个人。")
                token, uid, last = secrets.token_hex(16), secrets.token_hex(6), -1
            else:
                if not isinstance(token, str) or token not in visitors:
                    raise MeetingError(401, "你离开了一会儿，请重新加入。")
                previous = visitors[token][1]
                uid, last = previous["id"], previous["seq"]
            if op == "leave":
                del visitors[token]
                if not visitors:
                    del self.rooms[code]
            elif player["seq"] >= last:
                player["id"] = uid
                visitors[token] = now, player
                # 每次新动作只点一盏。站在原地保持动作或重复发送心跳都不会延长流星雨。
                if player["place"] == "lake" and player["mood"] == "lamp" and player["seq"] > last:
                    lights.pop(uid, None)
                    lights[uid] = now, player["x"]
                    if len(lights) > CAPACITY:
                        del lights[next(iter(lights))]
                    if len(lights) >= 2:
                        room["until"] = now + SHOWER
            return dict(room=code, token=token, id=uid, players=[p.copy() for _, p in visitors.values()],
                        shower=max(0, round((room["until"] - now) * 1000)),
                        lanterns=[dict(id=who, x=x, age=int((now - lit) * 1000))
                                  for who, (lit, x) in lights.items()])


def same_origin(game):
    """只接受访问本机实际监听地址的同源网页。没有代理转发或任意域名入口。"""
    ip, port = game.connection.getsockname()[:2]
    try:
        for address in (game.client_address[0], ip):
            if not any(IPv4Address(address) in net for net in NETWORKS):
                return False
    except ValueError:
        return False
    names = (ip, "localhost") if ip == "127.0.0.1" else (ip,)
    allowed = {f"{name}:{port}" for name in names}
    if port == 80:
        allowed.update(names)
    h = game.headers
    host = h.get("Host")
    return (host in allowed and h.get_all("Host") == [host] and h.get_all("Origin") == ["http://" + host]
            and h.get("Sec-Fetch-Site", "same-origin") == "same-origin")


def parse(game):
    headers = game.headers
    lengths = headers.get_all("Content-Length", [])
    if (len(lengths) != 1 or "Transfer-Encoding" in headers or "Content-Encoding" in headers
            or not re.fullmatch(r"[0-9]{1,9}", lengths[0])):
        raise MeetingError(400, "没有收到完整的消息。")
    length = int(lengths[0])
    game.connection.settimeout(3)
    # Windows 关闭有未读请求体的连接时可能重置响应。在解码前有界读取，过长只检查多出的一个字节。
    data = game.rfile.read(min(length, MAX_BODY + 1))
    if length > MAX_BODY:
        raise MeetingError(413, "这条消息太长了。")
    if len(data) != length:
        raise MeetingError(400, "没有收到完整的消息。")
    if game.path != "/meet":
        raise MeetingError(404, "没有这个入口。")
    if not same_origin(game):
        raise MeetingError(403, "请从本机试玩窗口显示的网址打开游戏。")
    if not game.server.rooms.allow(game.client_address[0]):
        raise MeetingError(429, "刚刚的动作有点多，请稍等一下。")
    if headers.get_content_type() != "application/json":
        raise MeetingError(415, "请使用游戏里的相聚入口。")
    try:
        return json.loads(data.decode("utf-8"))
    except (ValueError, RecursionError):
        raise MeetingError(400, "消息格式不对，请重新进入。") from None


def handle(game):
    game.close_connection = True
    try:
        try:
            answer = game.server.rooms.meet(parse(game))
            status = 200
        except MeetingError as error:
            status, answer = error.code, {"error": str(error)}
        except TimeoutError:
            status, answer = 408, {"error": "消息等了太久，请重试。"}
        data = json.dumps(answer, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        game.send_response(status)
        game.send_header("Content-Type", "application/json; charset=utf-8")
        game.send_header("Content-Length", str(len(data)))
        game.send_header("Cache-Control", "no-store")
        game.send_header("X-Content-Type-Options", "nosniff")
        game.send_header("Connection", "close")
        game.end_headers()
        game.wfile.write(data)
    except OSError:
        # 手机在回应送出前离开页面。留给下一轮心跳或过期清理。
        pass
