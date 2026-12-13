# 南天映选 · Nantian Video Skills

**先看样片，再挑视频 Skill。** 找定格动画、产品广告或信息动效时，直接看不同项目做出来的效果，喜欢的加进待选清单。

[打开在线样片库](https://nantian721.github.io/nantian-video-skills/) · [只看项目视频](https://nantian721.github.io/nantian-video-skills/#video) · [对比 16 份同题实测](https://nantian721.github.io/nantian-video-skills/#bench) · [Prompt Motion 案例](https://nantian721.github.io/nantian-video-skills/#prompt-motion) · [下载本地版](https://github.com/nantian721/nantian-video-skills/archive/refs/heads/main.zip)

[![南天映选桌面版，按分类浏览样片](images/gallery.png)](https://nantian721.github.io/nantian-video-skills/)

## 从一个风格开始

搜「定格动画」，可以同时找到故事动画分类的 [lemo-animi](https://nantian721.github.io/nantian-video-skills/#project-77) 和讲解科普分类的 [pasteup](https://nantian721.github.io/nantian-video-skills/#project-584)。前者可以切换黏土、纸艺、羊毛毡等八种材质，后者展示了用复古印刷网点做爵士乐简史的效果。

- **浏览**　按十个类别筛选，电脑上悬停预览，手机点封面播放。可以隐藏看过的项目。
- **比较**　打开「同题实测」，看 16 个项目怎样处理相同文案的 15 秒应用宣传片。
- **挑选**　点书签加入待选清单，导出 Markdown，保留每个项目和样片的原始链接。浏览和收藏不会安装任何候选，也不会调用视频生成服务。
- **快捷键**　按 `/` 搜索。预览时用 `←` `→` 切换项目、`S` 收藏、`Esc` 关闭。聚焦视频时优先使用播放器快捷键。

## 在映选中浏览 Prompt Motion

在顶部点 [Prompt Motion](https://nantian721.github.io/nantian-video-skills/#prompt-motion)，默认打开「产品界面 × Claude」。切换 11 个主题，按模型、提示词或 Skill 筛选。在原站视图里点开案例，可以看视频、展开提示词并使用原站的 Copy。

- [界面状态变形](https://nantian721.github.io/nantian-video-skills/#prompt-motion/twoclipping-5cba86) 展示如何用一段提示词控制多个 UI 状态。
- [关联技能](https://nantian721.github.io/nantian-video-skills/#prompt-motion/lexnlin-f9b3bd8) 包含 6 个逐一核对过技能文件的入口。你可以在同一页看案例，并打开对应的 SKILL.md。在样片库首页搜索 `html-demo` 或 `product-film` 也能找到它们。
- **收藏筛选** 保存映选上方的条件。在嵌入页里切换作品不会改变外层收藏对象。要单独收藏某条作品，把案例卡片拖进顶部输入框或粘贴案例链接，打开后点收藏。自行添加的案例可起一个容易记住的名称，和原来的技能一起导出。
- 原站提供实时页面。原站访问受限或嵌入不可用时，可点「原站」在新窗口查看。记录只保存在本机浏览器。

[原站](https://prompt-motion.com/)的影片、提示词和模板均由原站提供，未打包进 Skill。使用前请参看其[使用说明](https://prompt-motion.com/acceptable-use)和[条款](https://prompt-motion.com/terms)。这些独立入口不计入下方的 662 个项目。

## 安装为 Skill

把下面这段发给能安装 Skill 的编程助手。

```text
请从 https://github.com/nantian721/nantian-video-skills 安装根目录的 nantian-video-skills Skill。
只安装样片库。打开样片库，帮我找定格动画的案例，等我选好再决定安装哪些项目。
```

也可以将仓库放入助手的技能目录，保留根目录 [SKILL.md](SKILL.md)、`agents/`、`scripts/` 和 `docs/` 的相对位置。安装后可这样用。

```text
用 $nantian-video-skills 找出有真实视频案例的产品宣传工具，给我样片和项目链接。
```

## 直接在电脑上运行

在线版用浏览器即可。本地版需要 Python 3.9 或更新版本，使用 Python 标准库，网页已构建好。Windows 解压后双击 `open.cmd`，其他系统可以在仓库目录运行以下命令。

```bash
python3 scripts/gallery.py --open
```

服务只监听本机，默认地址为 [127.0.0.1:7627](http://127.0.0.1:7627/)。如果端口被占用，以终端打印的地址为准。按 Ctrl+C 关闭。收藏和已看记录保存在当前浏览器的当前站点，换设备、切换在线版和本地版前请先导出清单。

| 想做什么 | 在仓库目录运行 |
| --- | --- |
| 跨类别找定格动画 | `python3 scripts/gallery.py --list --search 定格动画` |
| 筛选产品宣传视频 | `python3 scripts/gallery.py --open --type video --category promo` |
| 打开某个案例 | `python3 scripts/gallery.py --open --project 77` |
| 取同题实测的来源链接 | `python3 scripts/gallery.py --json --type bench` |
| 查看原站产品界面案例 | `python3 scripts/gallery.py --open --type prompt-motion --tag product-ui --model claude` |
| 列出已核对的关联技能 | `python3 scripts/gallery.py --json --type prompt-motion --kind skill` |
| 直接打开单个案例 | `python3 scripts/gallery.py --open --type prompt-motion --entry twoclipping-5cba86` |
| 查看全部筛选条件 | `python3 scripts/gallery.py --help` |

索引、检索和缩略图可离线使用。悬停或播放会向样片原站请求媒体，网络、源链接、浏览器解码能力都可能影响结果。遇到无法播放的样片，可在详情查看项目主页和来源。若已有按索引中 `asset` 命名的样片缓存，用 `--media-dir` 指向该目录，脚本仅使用与索引中 SHA-256 匹配的文件。

## 收录了哪些项目

首版以 2026 年 12 月 11 日的目录为基础，样片核对至 12 月 13 日。下表每个项目只计一次。

| 项目公开材料中找到的内容 | 项目数 |
| --- | ---: |
| 有视频，包括成片、效果片段和工具操作演示 | 275 |
| 仅有动图 | 125 |
| 仅找到第三方同题实测 | 4 |
| 可跳转原平台观看 | 15 |
| 暂未核实到动态样片 | 243 |
| **核对总数** | **662** |

首页展示 404 个有内嵌预览的项目，去重后有 337 条视频和 142 张动图。「动图」和「同题实测」筛选会包含同时提供项目视频的条目。另有 15 个项目放在「站外观看」，未收录的项目可在右上角「收录说明」查询。目录中也有工具、框架和多技能仓库，样片只反映原作者或测试者展示的效果。

## 来源与维护

由 [南天 · nantian721](https://github.com/nantian721) 整理开发。项目索引参考 [GPT-code-video-skills](https://github.com/zhenbai123/GPT-code-video-skills/tree/ef323efe68a14e215307f067cc45782fcab9a279) 和 [awesome-claude-video-skills](https://github.com/zhuyansen/awesome-claude-video-skills/tree/259a1fff92d29811d8ef2d34554f4e1b6c0a5c39)。同题实测来自 [Agent Skills Hub](https://agentskillshub.top/best/claude-video-skills/)。

样片及其画面归各自权利人所有。仓库保留来源链接和用于识别项目的低分辨率预览图，不打包原视频。项目原许可、目录出处和前端依赖见[第三方说明](THIRD_PARTY_NOTICES.md)。如需更正归属、报告失效链接、补充案例或移除预览，请[提交 Issue](https://github.com/nantian721/nantian-video-skills/issues)，附上项目名称和原始链接。

修改前端后运行 `npm ci` 和 `npm run build`。运行 `python3 -m unittest discover -s tests` 可离线检查目录、筛选和本地网页服务。
