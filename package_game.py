"""从白名单打包可分享的离线试玩版。没有网络和版本库写入操作。"""
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo

from serve import ROOT, FILES

VERSION = "1.4.0"
BUNDLE = ROOT / "交付" / f"晚风谷-风车与炉火-{VERSION}.zip"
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


def verify(path):
    expected = runtime_files()
    with ZipFile(path) as z:
        if z.namelist() != list(expected):
            raise ValueError("压缩包内容和交付清单不一致")
        for name, data in expected.items():
            if z.read(name) != data:
                raise ValueError(f"压缩包文件校验失败 {name}")
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def build():
    contents = runtime_files()
    BUNDLE.parent.mkdir(exist_ok=True)
    if BUNDLE.parent.resolve() != BUNDLE.parent:
        raise ValueError("交付目录不能是链接")
    tmp = BUNDLE.with_suffix(".zip.part")
    with ZipFile(tmp, "x") as z:
        for name, data in contents.items():
            item = ZipInfo(name, date_time=(2026, 12, 29, 0, 0, 0))
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            item.compress_type = ZIP_STORED if name.endswith((".webp", ".mp3", ".png")) else ZIP_DEFLATED
            z.writestr(item, data)
    digest = verify(tmp)
    tmp.replace(BUNDLE)
    print(f"{BUNDLE}　{BUNDLE.stat().st_size:,} 字节")
    print(f"运行文件 {len(FILES)} 个，另含试玩说明、手机入口、本机服务和相聚模块。压缩包逐字节校验通过。")
    print(f"SHA256  {digest}")


if __name__ == "__main__":
    build()
