# 咫台 · 紅線四幕

**DiaStage 网站预览**　·　2026 年 12 月 15 日　·　[网站代码 `436dabd`](https://github.com/Canoeliu917/DiaStage/tree/436dabd2a4fe4e5d0157620429fc7b4e913f55a5)

左边的人递出一封信，右边的人抬手示意止步。红线从信封牵到搜索框，再往下穿过三个舞台入口。四种新排版把纸签、批注和炭笔小画变成可点的检索入口。

| 选择 | 本地站点路径 | 浏览器截图 |
| --- | --- | --- |
| 悬线档案 | `/?art=archive` | [首页](red-thread-four-acts/archive-home.jpg) · [内页](red-thread-four-acts/archive-inside.jpg) · [手机](red-thread-four-acts/archive-phone.jpg) |
| 剧本眉批 | `/?art=notes` | [首页](red-thread-four-acts/notes-home.jpg) · [内页](red-thread-four-acts/notes-inside.jpg) · [手机](red-thread-four-acts/notes-phone.jpg) |
| 炭笔改稿 | `/?art=score` | [首页](red-thread-four-acts/score-home.jpg) · [内页](red-thread-four-acts/score-inside.jpg) · [手机](red-thread-four-acts/score-phone.jpg) |
| 纸上群像 | `/?art=company` | [首页](red-thread-four-acts/company-home.jpg) · [内页](red-thread-four-acts/company-inside.jpg) · [手机](red-thread-four-acts/company-phone.jpg) |
| 红线原版 | `/?art=original` | [首页](red-thread-four-acts/original-home.jpg) · [内页](red-thread-four-acts/original-inside.jpg) · [手机](red-thread-four-acts/original-phone.jpg) |

当前标签页会记住已选画风。没有保存选择时，首页默认进入悬线档案。切换后复制带 `art` 的网址，另一台设备可以复现同一画风和检索条件。表中的截图来自本分支的本地构建。

## 01　悬线档案 · 检索资料

九张纸签连接九个分类。点「剧场」查看检索结果，每条记录从来源开始读，展开后可查看适用说明。

![悬线档案桌面首页](red-thread-four-acts/archive-home.jpg)

## 02　剧本眉批 · 读台词

点「等一拍」把「停顿」填入搜索框。「他怕她读完」对应潜台词，「退半步，再转身」对应舞台调度。点击批注只填词，确认后再发起检索。

![剧本眉批桌面首页](red-thread-four-acts/notes-home.jpg)

## 03　炭笔改稿 · 选分类

桌面沿八道炭笔笔痕逐行选择，窄屏把分类分成上下两排。继续往下，可从剧本、照片或空白舞台开始置景。

![炭笔改稿桌面首页](red-thread-four-acts/score-home.jpg)

## 04　纸上群像 · 找动作

书、摄影机、幕布等八幅小画是检索入口。进入「人物关系」的「动作图谱」，从递出、止步、指认、反问四种动作，进入七组情境里的二十一场对戏。

![纸上群像桌面首页](red-thread-four-acts/company-home.jpg)

## 原版与排练

[红线原版](red-thread-four-acts/original-home.jpg)保留两位演员、搜索框和红线。v60 四份人物图通过文件指纹核对。人物关系页包含六组共 126 张练习卡和 500 张咫牌综合包卡片。E01 至 E12 使用已有对戏插画，E13 至 E21 用成对动作词和红线呈现，避免引用不存在的插画。

## 加载实测

以下是本机 Chrome 从空缓存打开首页时，资源请求的 `transferSize` 总和，单位为字节。未计入页面主文档。优化前的红线首页在两个宽度下分别传输 26,582,724 和 26,581,010 字节。

| 版本 | 1440 像素宽 | 390 像素宽 |
| --- | ---: | ---: |
| 悬线档案 | 4,258,002 | 4,256,282 |
| 剧本眉批 | 4,257,999 | 4,256,281 |
| 炭笔改稿 | 3,544,912 | 3,543,196 |
| 纸上群像 | 3,657,234 | 3,655,513 |
| 红线原版 | 2,650,541 | 2,648,820 |

三份图集从 4,647,810 字节缩到 2,613,246 字节，解码后逐像素一致。界面使用两份精简字库，罕见字按需调用完整字体。模拟脚本延迟时，五个版本的搜索框在首次显示后均未移动。

## 复核记录

- 生产构建和类型检查通过。构建仍提示投稿存储模块的动态路径会扩大文件追踪范围。
- 52 种窗口尺寸、5 个版本，共 260 个首页组合，未检出红线遮住文字。切换结果页画风时，16 条「剧场」结果和已展开的说明保留，检索请求数保持为 1。
- 桌面与手机各走完五版首页至人物关系的流程。检查进入练习、查看动作图谱、刷新、切换咫牌、后退和返回首页共 60 次，画风一致。
- 试建 8 × 6 × 4 米镜框式舞台，切到平面再返回三维，保存后从剧目库打开同一舞台。检索演示使用本地索引，未调用付费模型。
- 网站和舞台专项测试 438 项全部通过，共 17,436 次断言。测试提交 `959bcd9` 按现有 21 个模型核对 216 个源部件，并用当前对话接口复核预览、采用、撤销和重做。
- 在 `apps/editor` 运行 `bun test lib components`，共 1,761 项，通过 1,725 项，36 项未通过。专项测试包含在其中。36 项在原版 `3d2c165` 上也能复现，涉及检索和资料索引 32 项，另有 4 项涉及缺少服务配置时的提示、UUID 调用检查及两处数据迁移。
- 公开版本按[数据交接说明](diastage-repair-handoff-20261202.md)保留经过处理的资料。私有全文、扫描件与路径未随此版本发布。

## 本地运行

在该分支按[项目说明](../README.md)准备依赖和本地环境，使用仓库指定的 Bun 1.3.14。运行 `bun dev` 后，在本地站点使用表中的路径。查看角色动作图谱可直接进入 `/roles?mode=poses`。

此预览没有合入主分支或部署到生产站点。截图仅包含访客可见的界面。
