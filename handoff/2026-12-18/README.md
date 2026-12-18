# 咫台 DiaStage · 2026 年 12 月 18 日

## 直接打开

[下载离线包](https://github.com/Canoeliu917/DiaStage/raw/refs/heads/design/diastage-20261218/DiaStage-Offline.zip)，全部解压后双击根目录的 `START.html`。已克隆完整分支时可直接打开根目录同名文件。

点「自创角色卡」即可制作角色。入口页还收录 24 件配饰、DiaGacha 126 幕、开门动效、首页预览及红蓝黑作品选。离线版的咫台标志返回入口页。浏览器里保存的个人草稿只留在本机。

## 在另一台电脑继续开发

准备 Git、Node.js 22.18 以上版本（建议 24）和 Bun 1.3.14。在新目录的上一级打开终端，执行以下命令。

```sh
git clone --single-branch -b design/diastage-20261218 https://github.com/Canoeliu917/DiaStage.git DiaStage-1218
cd DiaStage-1218
bun install --frozen-lockfile
bunx turbo run build --filter="editor^..."
cd apps/editor
bun run dev --webpack --hostname 127.0.0.1 --port 4826
```

保持终端运行，打开 [角色编辑页](http://127.0.0.1:4826/roles/create) 或 [咫台首页](http://127.0.0.1:4826/)。角色源码位于 `apps/editor/app/roles/create/`。本分支不包含个人环境配置和密钥。

## 重新生成离线文件

安装依赖后在仓库根目录执行 `node handoff/2026-12-18/build-role.cjs` 更新本目录的 `role.html`。运行 `node handoff/2026-12-18/accessory-sheet.cjs` 更新配饰图谱和线稿包，打包需要 Python。根目录的离线压缩包保留 12 月 18 日版本，不会随源码自动更新。
