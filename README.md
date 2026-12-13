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

首页把 404 个项目和 [126 条可直接播放的案例](https://nantian721.github.io/nantian-video-skills/#prompt-motion?play=inline) 放在同一套视频分类里。点封面看原片、复制提示词，点书签进入同一份待选清单。点击「技能项目」可以单看原来的项目。

- [产品 UI × Claude](https://nantian721.github.io/nantian-video-skills/#prompt-motion?tag=product-ui&model=claude&play=inline) 有 54 条可直接播放的案例，可以先试试[一颗圆点的 UI 变形](https://nantian721.github.io/nantian-video-skills/#prompt-motion/twoclipping-5cba86)。
- [全部 246 条案例](https://nantian721.github.io/nantian-video-skills/#prompt-motion) 可按播放方式、11 个主题、模型、提示词或 Skill 筛选。另有 120 条只提供单条原站观看入口，可以在映选查看提示词和收藏。
- **复制提示词**　每条都有映选编写的中文参考，可作为改写起点。本地版可按需读取 241 条案例的作者原文，在线版有 144 条提供开源库收录的公开提示词。两份文字可能不同。5 条仅提供技能的案例没有作者原提示词。
- [关联技能](https://nantian721.github.io/nantian-video-skills/#prompt-motion?type=skill) 包含 6 个核对过技能文件的入口，其中 1 条同时有作者提示词。
- **收藏与导出**　可保存一条案例或一组筛选。把单条 Prompt Motion 链接粘贴到搜索框，可以定位已收录的案例。书签保存在当前浏览器，导出文件包含来源链接及中文参考。

直接播放的案例按作者、发布日期、内容与画幅匹配 [公开作品索引](https://github.com/yihui-dev/awesome-opus5-5-videos) 和 [Skillry](https://skillry.dev/ai-videos/opus-5-5) 标注的作者原片。匹配可能有误，详情中保留出处供核对。影片和作者原文未打包进 Skill。使用前请查看 [Prompt Motion 使用说明](https://prompt-motion.com/acceptable-use)和[条款](https://prompt-motion.com/terms)。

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
| 查看可直接播放的产品界面案例 | `python3 scripts/gallery.py --open --type prompt-motion --tag product-ui --model claude --play inline` |
| 列出已核对的关联技能 | `python3 scripts/gallery.py --json --type prompt-motion --kind skill` |
| 直接打开单个案例 | `python3 scripts/gallery.py --open --type prompt-motion --entry twoclipping-5cba86` |
| 查看全部筛选条件 | `python3 scripts/gallery.py --help` |

索引、检索和原项目缩略图可离线使用。新案例的封面、预览与外部提示词需要联网。悬停或播放会向样片原站请求媒体，网络、源链接、浏览器解码能力都可能影响结果。遇到无法播放的样片，可在详情查看项目主页和来源。若已有按索引中 `asset` 命名的样片缓存，用 `--media-dir` 指向该目录，脚本仅使用与索引中 SHA-256 匹配的文件。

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

原目录中有 404 个提供内嵌预览的项目，去重后有 337 条视频和 142 张动图。「动图」和「同题实测」筛选会包含同时提供项目视频的条目。另有 15 个项目放在「站外观看」，未收录的项目可在右上角「收录说明」查询。目录中也有工具、框架和多技能仓库，样片只反映原作者或测试者展示的效果。

## 来源与维护

由 [南天 · nantian721](https://github.com/nantian721) 整理开发。项目索引参考 [GPT-code-video-skills](https://github.com/zhenbai123/GPT-code-video-skills/tree/ef323efe68a14e215307f067cc45782fcab9a279) 和 [awesome-claude-video-skills](https://github.com/zhuyansen/awesome-claude-video-skills/tree/259a1fff92d29811d8ef2d34554f4e1b6c0a5c39)。同题实测来自 [Agent Skills Hub](https://agentskillshub.top/best/claude-video-skills/)。

样片及其画面归各自权利人所有。仓库保留来源链接和用于识别项目的低分辨率预览图，不打包原视频。项目原许可、目录出处和前端依赖见[第三方说明](THIRD_PARTY_NOTICES.md)。如需更正归属、报告失效链接、补充案例或移除预览，请[提交 Issue](https://github.com/nantian721/nantian-video-skills/issues)，附上项目名称和原始链接。

修改前端后运行 `npm ci` 和 `npm run build`。运行 `python3 -m unittest discover -s tests` 可离线检查目录、筛选和本地网页服务。
