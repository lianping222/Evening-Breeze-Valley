"""两个隔离的浏览器通过同一个临时回环服务相聚。只记录测试画面，不输出邀请地址或个人凭据。"""
import json
import re
import threading
from browser import serve, Game, QA, sync_playwright


def connect(browser, url, engine, width, height, role, label):
    ctx = browser.new_context(viewport={"width": width, "height": height}, is_mobile=width < 1000,
                              has_touch=width < 1000, accept_downloads=True)
    messages = []
    ctx.on("request", lambda r: messages.append(r.post_data_json) if r.url.endswith("/meet") else None)
    game = Game(ctx, url, engine, width, width < 1000)
    game.start(role)
    if "#meet=" in url:
        game.raw("#meetQuick:visible")
    else:
        game.click("friends")
        game.click("meet", "")
    game.page("meet")
    game.p.fill("#meetName", label)
    assert not messages, "只有明确点击新建或加入按钮才能发出联机请求"
    return game, messages


def watch(game, other):
    # 只在测试上下文统计实际画进场景的另一名玩家和纸船灯。
    game.p.evaluate("""other=>{
      const draw=Actors.draw, pic=Produce.draw;
      window.seen={peer:0, boats:0};
      Actors.draw=(g,kind,...args)=>{
        if(g.canvas.id==='yard'&&other===kind)seen.peer++;
        return draw(g,kind,...args);
      };
      Produce.draw=(g,kind,...args)=>{
        if(g.canvas.id==='yard'&&kind==='paperBoat')seen.boats++;
        return pic(g,kind,...args);
      };
    }""", other)


def join(game, button):
    game.raw('[data-join="' + button + '"]')


def play(url, edge, webkit):
    a, posts_a = connect(edge, url, "edge", 1366, 768, "girl", "小满")
    join(a, "create")
    a.p.wait_for_selector("#meetLink")
    link = a.p.input_value("#meetLink")
    assert re.fullmatch(re.escape(url) + r"#meet=[a-f0-9]{32}", link)
    b, posts_b = connect(webkit, link, "webkit", 390, 844, "boy", "苔米")
    join(b, "join")
    for game in (a, b):
        game.p.wait_for_selector(".meet-person:nth-child(2)")
        game.fit()
        assert "小满" in game.p.inner_text(".meet-roster") and "苔米" in game.p.inner_text(".meet-roster")
        game.p.screenshot(path=QA / (game.prefix+"meet.png"), mask=[game.p.locator("#meetLink")])
        join(game, "lake")
        game.until("s.place==='lake'")
        game.p.wait_for_selector("#modal", state="hidden")
    watch(a, "boy")
    watch(b, "girl")
    for game in (a, b):
        game.p.wait_for_function("seen.peer>1")
    a.raw("#meetQuick")
    join(a, "say-heart")
    b.raw("#meetQuick")
    b.p.wait_for_function("document.querySelector('.meet-roster').innerText.includes('送颗心')")
    join(b, "say-lamp")
    a.p.wait_for_function("seen.boats>0")
    assert not a.p.locator(".meet-stars").count()
    a.raw("#meetQuick")
    join(a, "say-lamp")
    for game in (a, b):
        game.p.wait_for_selector("#meetQuick.meet-stars:visible")
        game.p.wait_for_function("seen.boats>2")
        game.shot("meet-sky", 600)
    a.raw("#meetQuick")
    a.click("photo")
    a.page("photo")
    a.raw('[data-pc="moon"]')
    a.p.fill(".pc-caption input", "你放的那盏灯，刚好漂到我身边。")
    a.p.wait_for_selector('[data-pc="keep"]:enabled')
    with a.p.expect_download() as photo:
        a.raw("a.download")
    img = QA / "相聚留影.jpg"
    photo.value.save_as(img)
    assert img.read_bytes().startswith(b"\xff\xd8")
    a.raw('[data-pc="keep"]')
    a.p.wait_for_function("document.querySelector('[data-pc=keep]').textContent==='已入册'")
    a.raw('[data-pc="album"]')
    a.page("album")
    a.raw('[data-pc="lake"]')
    a.raw('[data-pc="print0"]')
    a.page("postcardView")
    a.p.wait_for_selector("a.download:visible")
    assert "你放的那盏灯" not in json.dumps(a.state(), ensure_ascii=False)
    a.raw('[data-pc="delete"]')
    a.raw('[data-pc="cancel"]')
    a.raw('[data-pc="delete"]')
    a.raw('[data-pc="remove"]')
    a.p.wait_for_selector(".pc-empty:visible")
    a.click("close")
    a.click("view")
    assert a.p.locator("#meetQuick").is_hidden()
    a.click("leaveView")
    a.raw("#meetQuick")
    join(a, "leave")
    b.raw("#meetQuick")
    b.p.wait_for_function("document.querySelectorAll('.meet-person').length===1")
    join(b, "leave")
    for game, requests in ((a, posts_a), (b, posts_b)):
        text = json.dumps(game.state(), ensure_ascii=False)
        assert link.split("=")[1] not in text
        assert not game.errors
        assert any(r["op"] == "step" for r in requests)
        for data in requests:
            assert not set(data) - {"op", "token", "room", "player"}
            if data.get("token"):
                assert data["token"] not in text and data["token"] not in link
            if "player" in data:
                assert set(data["player"]) == {"name", "role", "x", "y", "place", "dir", "pose", "mood", "seq"}
        game.p.context.close()
    print("同源邀请、确认入场、移动到星镜湖、看到对方、表情、两盏灯、流星、合影、入册、移除和离场通过")


if __name__ == "__main__":
    with serve.ValleyServer(("127.0.0.1", 0), serve.Game) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as pw:
                first = pw.chromium.launch(channel="msedge", headless=True)
                second = pw.webkit.launch(headless=True)
                try:
                    play("http://127.0.0.1:%s/" % server.server_port, first, second)
                finally:
                    first.close()
                    second.close()
        finally:
            server.shutdown()
            thread.join()
