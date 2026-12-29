"""python -B tests/reunion.py。只在临时回环端口和内存中测试，不启动局域网分享。"""
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPConnection
import json
from pathlib import Path
import sys
import threading
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import reunion
import serve


def person(**changes):
    return dict(dict(name="禾苗", role="girl", place="lake", x=812.25, y=621, dir=-1,
                     pose="idle", mood="", seq=0), **changes)


def step(response, **changes):
    return dict(op="step", room=response["room"], token=response["token"], player=person(**changes))


class Meetings(unittest.TestCase):
    def setUp(self):
        self.now = 0
        self.rooms = reunion.Rooms(lambda: self.now)
        self.meet = self.rooms.meet
        self.first = self.meet(dict(op="create", player=person()))
        self.code = self.first["room"]

    def join(self, **changes):
        return self.meet(dict(op="join", room=self.code, player=person(**changes)))

    def error(self, status, request):
        with self.assertRaises(reunion.MeetingError) as e:
            self.meet(request)
        self.assertEqual(e.exception.code, status)

    def test_private_fields(self):
        other = self.join(name="小满", dog="小犬", token="不可见", garden={"letter": "留给自己的话"})
        self.assertRegex(self.code, r"^[0-9a-f]{32}$")
        self.assertRegex(other["token"], r"^[0-9a-f]{32}$")
        self.assertEqual(len({other["token"], self.first["token"], self.code}), 3)
        self.assertNotEqual(other["id"], self.first["id"])
        reply = self.meet(step(self.first, place="ranch", pose="walk"))
        self.assertEqual(len(reply["players"]), 2)
        self.assertEqual(reply["players"][0]["place"], "ranch")
        self.assertEqual(set(reply["players"][1]), set(person()) | {"id"})
        for secret in (other["token"], "小犬", "留给自己的话", "不可见"):
            self.assertNotIn(secret, json.dumps(reply, ensure_ascii=False))
        separate = self.meet(dict(op="create", player=person()))
        self.error(401, dict(step(other), room=separate["room"]))
        self.error(401, dict(step(other), token=other["id"]))
        self.error(401, dict(step(other), op="leave", token=""))

    def test_lights(self):
        a, b = self.first, self.join(name="小满")
        self.assertFalse(self.meet(step(a, mood="lamp", seq=1, place="yard"))["lanterns"])
        self.assertFalse(self.meet(step(a, mood="lamp", seq=1))["lanterns"])
        light = self.meet(step(a, x=653, mood="lamp", seq=2))
        self.assertEqual(light["shower"], 0)
        self.assertEqual(light["lanterns"], [dict(id=a["id"], x=653, age=0)])
        self.now = 4
        repeated = self.meet(step(a, x=734, mood="lamp", seq=2))
        self.assertEqual(repeated["lanterns"], [dict(id=a["id"], x=653, age=4000)])
        self.assertEqual(self.meet(step(a, x=790, mood="lamp", seq=3))["shower"], 0)
        self.now = 7
        self.assertEqual(self.meet(step(b, mood="lamp", seq=1))["shower"], 15000)
        self.now = 11.125
        same = self.meet(step(b, mood="lamp", seq=1))
        self.assertEqual(same["shower"], 10875)
        self.assertEqual(len(same["lanterns"]), 2)
        self.assertEqual(self.meet(step(a, mood="lamp", seq=2))["players"][0]["seq"], 3)
        self.now = 22
        self.assertEqual(self.meet(step(b, seq=2))["shower"], 0)
        self.now = 34
        one = self.meet(step(b, seq=2))
        self.assertEqual(one["lanterns"], [dict(id=b["id"], x=812.25, age=27000)])
        self.now = 37
        self.assertFalse(self.meet(step(b, seq=2))["lanterns"])

    def test_expiry(self):
        b = self.join()
        self.now = 14
        self.meet(step(b))
        self.now = 15
        self.error(401, step(self.first))
        self.assertEqual(len(self.meet(step(b))["players"]), 1)
        self.assertFalse(self.meet(dict(step(b), op="leave"))["players"])
        self.error(404, step(b))
        other = self.meet(dict(op="create", player=person()))
        self.now += 15
        self.rooms.sweep()
        self.assertFalse(self.rooms.rooms)
        self.error(404, step(other))

    def test_six_at_once(self):
        def arrive(_):
            try:
                return self.join()
            except reunion.MeetingError as e:
                return e.code
        with ThreadPoolExecutor(max_workers=10) as workers:
            result = list(workers.map(arrive, range(10)))
        self.assertEqual(result.count(409), 5)
        self.assertEqual(len(self.meet(step(self.first))["players"]), 6)
        self.meet(dict(step(self.first), op="leave"))
        self.assertEqual(len(self.join()["players"]), 6)

    def test_limits(self):
        for _ in range(reunion.MAX_ROOMS - 1):
            self.meet(dict(op="create", player=person()))
        self.error(503, dict(op="create", player=person()))
        self.assertTrue(all(self.rooms.allow("127.0.0.1") for _ in range(64)))
        self.assertFalse(self.rooms.allow("127.0.0.1"))
        self.now += 1
        self.assertTrue(self.rooms.allow("127.0.0.1"))
        self.now += 20
        self.rooms.sweep()
        self.assertFalse(self.rooms.rooms)
        self.assertFalse(self.rooms.traffic)

    def test_bad_player(self):
        for k, v in (("name", " " * 4), ("name", "<b>"), ("name", "长" * 11), ("name", "\udfff"),
                     ("x", float("nan")), ("x", True), ("y", 901), ("x", -1), ("seq", 1.5),
                     ("seq", 10_000_001), ("dir", 0), ("role", "cat"), ("pose", "run"),
                     ("mood", "unknown"), ("place", "field")):
            self.error(400, step(self.first, **{k: v}))
        for body in (None, {}, [], dict(op="create", player=[]), dict(op="unknown")):
            self.error(400, body)
        self.assertEqual(len(self.meet(step(self.first))["players"]), 1)


class LocalServer(unittest.TestCase):
    def setUp(self):
        self.server = serve.ValleyServer(("127.0.0.1", 0), serve.Game)
        self.host = "127.0.0.1:" + str(self.server.server_port)
        self.thread = threading.Thread(target=self.server.serve_forever, args=(.02,), daemon=True)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.thread.join()
        self.server.server_close()

    def request(self, body, code=200, path="/meet", **changes):
        headers = {"Origin": "http://" + self.host, "Content-Type": "application/json"}
        headers.update(changes)
        conn = HTTPConnection("127.0.0.1", self.server.server_port, timeout=3)
        try:
            data = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False).encode()
            conn.request("POST", path, data, headers)
            response = conn.getresponse()
            self.assertEqual(response.status, code)
            self.assertEqual(response.headers.get_content_type(), "application/json")
            self.assertEqual(response.headers.get("Cache-Control"), "no-store")
            self.assertIsNone(response.headers.get("Access-Control-Allow-Origin"))
            reply = json.loads(response.read())
            if code != 200:
                self.assertEqual(set(reply), {"error"})
                self.assertTrue(reply["error"])
            return reply
        finally:
            conn.close()

    def test_two_players(self):
        a = self.request(dict(op="create", player=person()))
        b = self.request(dict(op="join", room=a["room"], player=person(name="米粒")))
        self.request(step(a, mood="lamp", seq=1))
        party = self.request(step(b, mood="lamp", seq=1))
        self.assertEqual(len(party["players"]), 2)
        self.assertEqual(len(party["lanterns"]), 2)
        self.assertEqual(party["shower"], 15000)
        self.request(dict(op="leave", room=a["room"], token=a["token"]))
        self.request(step(a), 401)
        self.assertEqual(len(self.request(step(b, seq=2))["players"]), 1)

    def test_headers_and_body(self):
        body = dict(op="create", player=person())
        self.request(body, 403, Origin="null")
        self.request(body, 403, Origin="http://example.invalid", Host="example.invalid")
        self.request(body, 403, **{"Sec-Fetch-Site": "cross-site"})
        self.request(body, 415, **{"Content-Type": "text/plain"})
        self.request(body, 404, path="/game")
        self.request(b"x" * (reunion.MAX_BODY + 1), 413)
        self.request(b"\xff", 400)
        self.request(b"{", 400)
        self.request(dict(op="join", room={}, player=person()), 404)
        self.request(body, 200, **{"Content-Type": "application/json;charset=UTF-8"})
        self.assertEqual(len(self.server.rooms.rooms), 1)


if __name__ == "__main__":
    unittest.main(verbosity=2)
