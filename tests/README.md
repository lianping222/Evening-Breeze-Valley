# 晚风谷的本地检查

## 跑起来

直接打开根目录的 `index.html` 就可以玩。需要本机网页时，运行 `python -B serve.py --local`。本机服务只在回环地址的 6161 端口提供 `serve.FILES` 列出的游戏文件及同源 `POST /meet`。双击「手机试玩.cmd」才会选择家庭网络的地址。

以下命令从仓库根目录执行。规则测试使用 Node.js 的内置测试器。浏览器测试使用单独的 Playwright 浏览器上下文，测试数据和画面留在忽略的 `.qa` 目录，不读取真实玩家的存档。

```powershell
node --test tests/*.test.cjs
python -B tests/reunion.py

# 在隔离的 Python 环境中安装测试依赖。edge 用本机 Edge，webkit 需要另装引擎。
python -m pip install playwright
python -m playwright install webkit
python -B tests/play.py edge 1366 768 file
python -B tests/story.py webkit 390 844
python -B tests/angling.py webkit 844 390
python -B tests/seasons.py edge 1366 768 file
python -B tests/manor.py webkit 320 568
python -B tests/landscapes.py webkit 812 375
python -B tests/roost.py webkit 390 844
python -B tests/feeding.py webkit 390 844
python -B tests/garden.py webkit 390 844
python -B tests/pasture.py edge 1366 768 file
python -B tests/touch.py 390 844
python -B tests/screensizes.py webkit
python -B tests/resilience.py webkit
python -B tests/firstvisit.py webkit
python -B tests/offline.py edge --upgrade --interrupt
python -B tests/offline.py webkit --upgrade --from-1.2 --interrupt
python -B tests/offline.py webkit --upgrade --interrupt
# 有本地 1.1.0 原版 ZIP 时再跑这一项
python -B tests/offline.py webkit --upgrade-only --from-1.1 --interrupt
python -B tests/daily.py webkit 390 844
python -B tests/meet.py
python -B tests/royalty.py edge 1366 768 file --day
python -B tests/plan.py webkit 320 568
python -B tests/lake.py webkit 844 390
python -B tests/ranch.py edge 390 844
python -B tests/hillside.py edge 1366 768 file
python -B tests/tiers.py webkit 390 844
python -B tests/warehouse.py webkit 844 390
python -B tests/haul.py edge 1366 768 file
python -B tests/caravan.py webkit 390 844
python -B tests/yearbook.py webkit 390 844
python -B tests/trail.py webkit 320 568
python -B tests/homecoming.py edge 1366 768 file
python -B tests/puzzle.py webkit 844 390
python -B tests/rush.py edge 1366 768 file
python -B package_game.py
python -B tests/portable.py
python -B tests/works.py edge 1366 768 file
python -B tests/gear.py webkit 390 844
python -B tests/management.py edge 1366 768 file
python -B tests/king-visit.py webkit 390 844
python -B tests/king-guide.py edge 1366 768 file
python -B tests/startup.py webkit --file
python -B tests/slowlink.py webkit
python -B tests/update151.py edge
python -B tests/comfort.py edge 320 568
python -B tests/comfort.py webkit 390 844
python -B tests/returning.py webkit 390 844
python -B tests/workers.py edge
python -B tests/workers.py webkit
python -B tests/resume.py webkit
python -B tests/update151.py edge --from-1.6.0
python -B tests/stockroom.py webkit 390 844
python -B tests/routes.py edge 1024 768
python -B tests/seanet.py webkit 844 390
python -B tests/skyline.py webkit 1024 768
python -B tests/update151.py webkit --from-1.5.1
python -B package_game.py --drop
python -B tests/update151.py webkit --drop
python -B tests/update151.py webkit --drop --from-1.6.0
python -B tests/update151.py webkit --drop --from-160b
python -B tests/update151.py edge --from-160b
python -B tests/update151.py webkit --from-1.6.1 --persistent
python -B tests/update151.py webkit --drop --from-1.6.1 --persistent
python -B tests/fish_orders.py webkit 1024 768
python -B tests/order_paths.py edge 320 568
python -B tests/ranch_meals.py webkit 1024 768
python -B tests/pasture_days.py webkit 390 844
python -B tests/companions.py edge
python -B tests/coast.py edge 1366 768 file
python -B tests/coast.py webkit 390 844
python -B tests/tide.py webkit 390 844
python -B tests/hunting.py edge 1366 768 file
python -B tests/offline.py edge --upgrade-only --interrupt --from-1.4
python -B tests/offline.py webkit --upgrade-only --interrupt --from-1.3
python -B tests/estate.py
python -B tests/preview.py all --estate
```

从 `play.py` 到 `pasture.py` 的参数依次是引擎、宽度和高度。宽度不超过 1024 时按触屏操作。最后加 `file` 会从本地文件启动，否则在回环地址临时分配端口。可以互换横竖屏和浏览器进行检查。测试期间不要同时修改运行脚本。跑 WebKit 时建议一次跑一项，以免几套浏览器争用显卡和处理器。

| 脚本 | 检查内容 |
| --- | --- |
| years.test.cjs | 从新档出发过四年，每六天休一天。验证庄园、点灯、存档来回读写和离开 800 天最多补算 365 天 |
| play.py | 起床、照料动物、种收、过桥、预留食材、卖菜、添置、过夜和导入导出 |
| story.py | 邻居交易、回礼、约饭、约钓、放流、点灯和次日夜景 |
| angling.py | 空竿、试饵、真咬口、收放线、鱼册和意外物品。部分竿次固定随机输入以复现稀有情况 |
| seasons.py | 按新历走完 30 个谷中日，四季画片解锁、查看原图、跨年和重载 |
| manor.py | 八件家当、三次装点、四畦新地、小猪、连做两道菜和小屏按钮 |
| landscapes.py | 王城外十二处地点、四季的衣着与天气、缩放、键盘和旋转屏幕 |
| garden.py | 从手记和松影林进花园，种树写信，访客、花期、茶会、五章、六条心愿、移动摆设、木牌改名和凌晨看灯。用游戏时钟推进测试存档，另设有旧成绩的样例 |
| pasture.py | 接回牛羊、领养橘猫、加餐和挤奶的顺序、预留食材、剪毛、卖羊毛和重载 |
| feeding.py | 播种和收获甜玉米、亲手喂养、储粮和撤回、钟楼买粮、自主觅食、预留食材、合并收取菌子 |
| roost.py | 点小鸡、谷粒、鸡群逐只回窝、雪夜添粮、捡蛋、松露和第二天清晨出窝 |
| touch.py | Edge 触摸模拟，包括双指缩放、拖动、持续按压和松开钓线 |
| screensizes.py | 七种窗口大小，模拟安全区、长名字和六位数余额，检查横竖屏封面与操作区 |
| firstvisit.py | 第一次打开网页缺一张图，在手册重试，重新打开能找到已种的玉米，并离线读取四段动物音效 |
| resilience.py | 资源缺失后重试、导入中断、两个窗口冲突、坏档和存储空间不足 |
| offline.py | 逐个核对网页白名单、离线资源、缺图重试、带参数的分享链接和分段音效。加 `--upgrade` 从本机 v1.0.0 标签复现旧网页升级，连用 `--interrupt` 验证最后一批缺图时旧版仍可离线重开，随后恢复联网再升级 |
| coast.py、rare.test.cjs | 新档出海、三段航程、冬景、两条稀有伙伴解锁路线、存粮、断粮、补喂、预留和销售限额 |
| tide.py、hunting.py | 赶海与风铃、图鉴和翻牌、足迹和风向、相机、野炊、每日猎获上限 |
| portable.py | 重新核对清单，解压到临时路径，断网游玩、种树、领猫、麦坡、船屋、订单、王城手记与仓库 |
| living.test.cjs、requests.test.cjs | 由三畦到扩地、全谷前五笔共享加成、留菜、跨年计时、蛋糕与鱼单 |
| management.test.cjs、haul.test.cjs | 新档开到五畦、换大背篓、一天三轮收卖 150 份、拆单和第六笔原价成交 |
| stockroom.py、store-production.test.cjs | 自动入库、整畦保护、批次和仓位、保管、取出、赶集和做饭 |
| fleet.test.cjs、seanet.py | 升级船和网、三站收网、满仓回船、离线重开、跨日重撒、入账与出售 |
| routes.py、skyline.py | 按用途选地点、回上一站、王城各工序及湖畔远景 |
| returning.py、workers.py | 按下看仓位、滑走取消、回来问候和清单，四工场与五个工坊工位的动作、停复工和减少动态 |
| resume.py | 站点首装时断网再损坏一份已存素材，从山谷手册重试后逐个检查内容和存档 |
| kingdom.test.cjs | 三种新档策略，检验王城的 30 日门槛、所有条件、重复交付与满级修缮 |
| royalty.py | 从前一项专注路线的最后一毫秒取档，通过标准输出传给浏览器，实测开城、进大厅、换色、宴会及重新打开 |
| plan.py、tiers.py、warehouse.py、haul.py | 计划合并、材料总缺口、五级仓库、装车、销售加成及升级 |
| caravan.py、trail.py、puzzle.py、rush.py | 商队分段选择、寻宝、十二张水路图、六关赶集挑战 |
| hillside.py、ranch.py、lake.py、daily.py、yearbook.py | 牧场、湖边、麦田、梯田、工坊、每日委托、旅伴与节庆 |
| meet.py、homecoming.py | 两个隔离浏览器通过同源回环服务相聚、放灯、合影、离开与重进时的收获提示 |

复测 1.1 升级需要保留原始的 `交付/回退/晚风谷-溪桥来信-1.1.0.zip`，脚本也兼容原来直接放在 `交付` 的位置。ZIP 不随 Git 分发。1.0 升级改用本地标签 `v1.0.0`。

这些测试覆盖桌面浏览器和手机视口模拟。iPhone 实机仍需单独检查 Safari 地址栏和安全区、键盘、双指缩放、按住收线、锁屏回来后的声音、导出到「文件」和从「文件」读入。真实 Wi-Fi 和公开页面也需分别验收。

本版见[1.6.2 鱼单与牧场核对](1.6.2-鱼单与牧场核对.md)。此前记录见[1.6.1 工坊与日常核对](1.6.1-工坊与日常核对.md)、[1.6.0 本地试玩核对](1.6.0-本地试玩核对.md)、[1.5.2 日常操作核对](1.5.2-日常操作核对.md)、[1.5.1 首屏优化](1.5.1-首屏优化.md)、[《去看海吧》](1.5.0-本地试玩核对.md)、[《风车与炉火》](1.4.0-本地试玩核对.md)、[《湖上有星光》](1.3.0-本地试玩核对.md)、[《等一树花开》](1.2.0-本地试玩核对.md)和[《溪桥来信》](1.1.0-本地试玩核对.md)。

## 更新和交付

- 调整开局原图后用 `tests/first-view.ps1 -Encoder <ffmpeg.exe 路径>` 重新制作 `first-view.js`。核对开局清晰度、图集坐标和脚本体积。只更新其他玩法不必重新生成。
- `tests/startup.py` 对照 faebde1 的独立文件，`tests/slowlink.py` 测网站构建。用 `tests/update151.py` 从 e8c8022、72d5d7f 或 cb51a68 测同源升级。加 `--drop` 时，从「交付」或「交付/回退」读取对应版本国内站 ZIP，与新包在本机子路径上模拟切换，不上传。测试只使用临时存档。
- `python -B tests/workday.py` 在回环地址给演示档配好生产材料，用游戏画布录制工人、黄昏和雨天。需要 imageio-ffmpeg。加 `--stills` 只在 .qa 存取景图。
- `coast.js` 连接渡口、海景旅店和观景。`tide.js`、`sailing.js` 和 `hunting.js` 处理三种活动。`rare.js` 只在跨日时消耗已放入的粮。1.4 原包在 `交付/回退`，旧键为 `.5`。
- `python -B tests/seaside-preview.py all` 从隔离存档录制海边短片。
- `works.js` 管建筑生产、雇佣与分段结算。`ledger.js` 和 `outlook.js` 管日账、建材补货与现货试算。`gear.js` 管三种工具，`fishing.js` 对钓位容量和带走数单独计数。
- `king-visit.js` 生成无法作为玩家存档读取的参观数据。`king-guide.js` 处理对照与回家路线。`tests/estate.py` 从实际画布取 15 个景，输出 `tests/screens/国王的家.jpg`，游戏内使用转码后的 `assets/kings-home.webp`。
- `python -B tests/preview.py all --estate` 用国王的家演示数据制作《风车与炉火》试玩短片。中间文件放在 `.qa/reel/estate`。
- 复测 1.3 升级会用到 `交付/回退/晚风谷-湖上有星光-1.3.0.zip`。`tests/migration.py` 先查验原包哈希，再用旧版创建新的测试角色。

- `farm.js` 管时间、耕作、行情与存档。`life.js`、`homestead.js`、`friends.js` 和 `fishing.js` 管各项日常规则。
- `garden.js` 管树龄、访客和心愿。`garden-book.js` 和 `garden.css` 管花园手记，`pasture.js` 管奶牛、绵羊、橘猫和羊毛交易。
- `world.js` 管路线与点击范围。`air.js`、`scene.js`、`actors.js`、`produce.js`、`angling-view.js` 和 `nature.js` 管场景、动作、钓鱼和声音。`app.js` 和 `panels.js` 连接交互、存档与菜单。
- 增删资源时同步核对 `serve.py` 和 `sw.js` 两份清单。运行文件变更后更换缓存版本，重新运行离线和升级测试。HTTPS 或本机回环地址首次完整缓存后才能断网重开。新版缓存准备好后，关闭该入口的旧标签页再重新打开。
- `python -B package_game.py` 生成并校验离线包。内容限于运行文件、试玩说明、手机入口、本机服务与相聚模块。项目原画、存档、测试数据及短片均不打包。
- GitHub Pages 使用独立的 `gh-pages` 分支，网页文件由 `package_game.site_files()` 从 `serve.FILES` 生成，包含 `.nojekyll` 和同源直达页 `play.html`。网页合并脚本、内联样式与开局图，按实际路径生成离线清单。每次更新运行文件需更换缓存名，发布前在回环地址测试合并产物。开发分支和主分支上的修改不会直接改变试玩网页。以上命令不提交、不推送、不发布。
- 可选的 `tests/preview.py` 使用 Edge 和 `imageio-ffmpeg`，从测试存档调用实际场景、喂养与钓鱼绘制，取景时隐藏界面，固定一次咬口，再用游戏里的声音剪成短片。运行 `python -B tests/preview.py all` 可重新生成。中间文件在 `.qa/reel`，成片在 `交付`。
- `python -B tests/preview.py all --garden` 另拍《山坡上的一年》。想单独看取景，可用 `python -B tests/preview.py poster --garden`。三版短片分别保存。
- `python -B tests/preview.py all --lake` 录《从麦坡到城堡》。王城镜头读无注资模拟的开门前存档，宴会桌上的蛋糕和其他场景使用演示物资。演示存档、原画和测试快捷方式不在游戏交付包中。
- 浏览器的 `g.elapse` 和 `g.tomorrow` 只在隔离测试页面推进 `Date.now()`，经过 `pagehide` 和 `pageshow` 进入正常的离线补算。部分页面测试另外使用预置夹具。正式版的时间按钮不提供任何跳时操作。
