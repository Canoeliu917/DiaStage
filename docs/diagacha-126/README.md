# DiaGacha 126 · 舞台线稿 v2.6

咫台 DiaStage　／　2026-12-17　／　独立设计分支

[六种练习](../../apps/editor/app/roles) · [原画图集](../../apps/editor/public/visual/ink-stage/atlas.svg) · [逐卡道具与动作](audit.csv) · [缩图布景复核](space.csv) · [自评与检查](checks.md)

![蛋糕、侧台、温室、试演、乐器库与邮局的动作练习](preview.png)

## 课堂使用

打开 `/roles?mode=poses` 可看图谱、换维度、选卡并带入练习。单张先读卡底的一句动作。多张合练沿用事件卡的情境和道具，从其余五张借用动作、关系或情绪。

[下载本分支源码](https://github.com/Canoeliu917/DiaStage/archive/refs/heads/design/diagacha-126-v2.6.zip) 后，在解压后的仓库根目录运行 `python docs/diagacha-126/build.py`，用 Python 3 标准库生成可断网使用的 `DiaGacha-126-v2.6.html`。开启「遮题试演」后，学生可先看画演一遍，再点开题目与排练提示。

## 布景修订

E03 用拱顶与牢门交代锁的位置，G11 的玻璃屋架把视线引向两盆花，M08 用帷幕和前排座椅拉开进深。红线在每张画里都有具体动作，书包只在 G01 出现。

![城堡地牢、育苗温室与剧场留座区的新旧稿](compare.png)

## 版本边界

从 [7b0bf5f](https://github.com/Canoeliu917/DiaStage/commit/7b0bf5fbae1d0bd515281bc8eb068ad3125a2153) 分出，保留既有图号、路径和原有分支。人物图见 [ink-stage](../../apps/editor/public/visual/ink-stage)，首页灯、字标和红线动效源件分放在 [stage](stage)，供新版首页联调，未替换此基线的首页。此分支用于设计复核，未部署。
