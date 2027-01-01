"""从白名单打包可分享的离线试玩版。没有网络和版本库写入操作。"""
import argparse
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo

from serve import ROOT, FILES

VERSION = "1.6.2"
BUNDLE = ROOT / "交付" / f"晚风谷-去看海吧-{VERSION}.zip"
DROP = ROOT / "交付" / f"晚风谷-花生壳Drop-{VERSION}.zip"
FOLDER = "晚风谷/"
CONTENTS = (*FILES, "serve.py", "reunion.py", "手机试玩.cmd", "试玩说明.txt")


def runtime_files():
    """检查入口和程序引用，禁止夹带目录树、存档、临时文件和工作区外的链接。"""
    if len(set(CONTENTS)) != len(CONTENTS):
        raise ValueError("交付清单包含重复路径")
    result = {}
    for name in CONTENTS:
        path = ROOT / name
        if path.resolve() != path or not path.resolve().is_relative_to(ROOT):
            raise ValueError(f"路径不在游戏目录中 {name}")
        data = path.read_bytes()
        if not data:
            raise ValueError(f"空文件 {name}")
        result[FOLDER + name] = data
    manifest = json.loads(result[FOLDER + "manifest.webmanifest"])
    refs = [icon["src"] for icon in manifest["icons"]]
    refs += re.findall(r'(?:src|href)="([^"#]+)"', result[FOLDER + "index.html"].decode())
    for name in refs:
        if name not in FILES:
            raise ValueError(f"页面引用的文件不在试玩清单里 {name}")
    return result


def web_script(data):
    """发布副本跳过整行注释和缩进。含模板字符串、续行或块注释的模块整体保留。"""
    if b"`" in data or b"/*" in data or re.search(rb"\\\r?\n", data):
        return data
    # 保留原换行，避免把两个独立语句拼成一条。
    return re.sub(rb"(?m)^[ \t]*(?://[^\r\n]*)?", b"", data)


def site_files(drop=False):
    """公开站只用入口和一份脚本即可开局。源码和 ZIP 仍可用原来的分文件方式运行。"""
    raw = {name[len(FOLDER):]: data for name, data in runtime_files().items() if name[len(FOLDER):] in FILES}
    index = raw["index.html"].decode()
    styles = re.findall(r'<link rel="stylesheet" href="([^"]+)">', index)
    scripts = re.findall(r'<script defer src="([^"]+)"></script>', index)
    assert scripts[0] == "first-view.js" and scripts[-1] == "app.js"
    assert set(styles + scripts) == {k for k in FILES if k.endswith((".css", ".js"))} - {"sw.js"}
    css = "\n".join(raw[k].decode() for k in styles)
    if "</style" in css.lower():
        raise ValueError("样式包含提前结束标记")
    program = b"\n;\n".join(web_script(raw[k]) for k in scripts[1:])
    name = "valley-" + hashlib.sha256(program).hexdigest()[:12] + ".js"
    # 首屏预览放进 HTML，无需等待图集下载。脚本先排队，手机浏览器可同时接收两份文件。
    first, last = index.index('<link rel="stylesheet"'), index.index("</head>")
    index = index[:first] + f'<script defer src="{name}"></script>\n<style>\n{css}\n</style>\n' + index[last:]
    index = index.replace("Opening.start()</script>", "Opening.start()</script>\n<script>\n" + raw["first-view.js"].decode() + "</script>")
    # 同源的备用入口避开上一版已缓存的旧首页，继续读取同一份本地存档。
    if drop:
        index = index.replace("manifest.webmanifest", "manifest.json")
    site = {"index.html": index.encode(), name: program, "play.html": index.encode()}
    site.update((k, raw[k]) for k in FILES if k.startswith("assets/") or k == "manifest.webmanifest")
    if drop:
        site["manifest.json"] = site.pop("manifest.webmanifest")
    # 合并后以实际站点清单为准。保留原本的离线校验、分批安装和旧版切换规则。
    worker = raw["sw.js"].decode()
    first, last = worker.index("const scenes="), worker.index("const urls=")
    urls = ["./"] + ["./" + k for k in site]
    hashes = {k: hashlib.sha256(data).hexdigest() for k, data in site.items() if k.startswith("assets/")}
    core = {k: hashlib.sha256(data).hexdigest() for k, data in site.items() if k not in hashes}
    core[""] = core["index.html"]
    manifest = "const files=" + json.dumps(urls, separators=(",", ":")) + ";\n"
    manifest += "self.assetHashes=" + json.dumps(hashes, separators=(",", ":")) + ";\n"
    manifest += "self.coreHashes=" + json.dumps(core, separators=(",", ":")) + ";\n"
    worker = worker[:first] + manifest + worker[last:]
    site["sw.js"] = worker.encode()
    site[".nojekyll"] = b""
    return site


def drop_files():
    """沿用国内静态站的入口和清单文件名。只打包，不连接托管服务。"""
    site = site_files(drop=True)
    del site[".nojekyll"]
    suffix = b"-'+self.registration.scope;"
    if site["sw.js"].count(suffix) != 1:
        raise ValueError("请核对国内版的离线缓存名")
    site["sw.js"] = site["sw.js"].replace(suffix, b"-drop" + suffix)
    return site


def verify(path, expected=None):
    if expected is None:
        expected = runtime_files()
    with ZipFile(path) as z:
        if z.namelist() != list(expected):
            raise ValueError("压缩包内容和交付清单不一致")
        for name, data in expected.items():
            if z.read(name) != data:
                raise ValueError(f"压缩包文件校验失败 {name}")
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def build(drop=False):
    contents = drop_files() if drop else runtime_files()
    target = DROP if drop else BUNDLE
    target.parent.mkdir(exist_ok=True)
    if target.parent.resolve() != target.parent:
        raise ValueError("交付目录不能是链接")
    tmp = target.with_suffix(".zip.part")
    with ZipFile(tmp, "x") as z:
        for name, data in contents.items():
            item = ZipInfo(name, date_time=(2026, 12, 29, 0, 0, 0))
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            item.compress_type = ZIP_STORED if name.endswith((".webp", ".mp3", ".png")) else ZIP_DEFLATED
            z.writestr(item, data)
    digest = verify(tmp, contents)
    tmp.replace(target)
    print(f"{target}　{target.stat().st_size:,} 字节")
    if drop:
        print(f"静态站文件 {len(contents)} 个，逐字节校验通过。未上传。")
    else:
        print(f"运行文件 {len(FILES)} 个，另含试玩说明、手机入口、本机服务和相聚模块。压缩包逐字节校验通过。")
    print(f"SHA256  {digest}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--drop", action="store_true", help="生成花生壳 Drop 静态站包")
    build(parser.parse_args().drop)
