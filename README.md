# 拾光手账 — 个人日常记录与自我介绍网站

> 🌐 **在线访问入口：[点击直接进入网站 → https://mgc455.github.io/daily/](https://mgc455.github.io/daily/)**

这是一个**零服务器、零构建步骤、直接托管在 GitHub Pages** 上的个人数字手账网站。

- **别人只能看**：访客打开网页即可浏览你的自我介绍、公开的每日记录、热力图与阶段复盘，看不到任何编辑入口，也无法修改任何数据。
- **只有你自己能在线编辑**：点击右上角「🔒 主人登录」，输入你的 GitHub Fine-grained Token 验证仓库写入权限后，直接在网页端新增、编辑、删除内容，并自动 commit 保存回你的 GitHub 仓库。
- **私密日记真加密**：支持勾选「🔒 私密加密」，正文会在浏览器端使用 **AES-256-GCM + PBKDF2** 加密后再存入 `data/vault.json`。即使仓库本身是公开的（免费 GitHub Pages），别人也完全无法解密查看你的私密记录。

---

## 核心功能一览

1. **主页 · 关于我**：个人简介、印章/头像、状态标签、座右铭、深耕领域、成长时间轴、精选日记，支持网页端一键修改。
2. **每日记录**：
   - 近一年 GitHub 风格活跃热力图（点击日期格可快速筛选当天日记）
   - 心情分布统计、精力值（1–5）、连续打卡天数、累计字数
   - 分屏 Markdown 写作台（支持实时预览、快捷工具栏、**本地图片直传仓库 `assets/uploads/`**、`Ctrl+S` 保存）
   - 公开 / 私密加密双模式
3. **阶段总结（周总结 / 月复盘 / 年度回顾）**：内置复盘模板、四维自评打分条（成长 / 健康 / 心态 / 产出），支持「一键插入近期日记提要」。
4. **此刻 · 目标与心头好**：记录近期聚焦方向、习惯/目标进度条，以及最近在读的书、音乐和生活小习惯。
5. **深浅色主题切换 & 一键备份**：支持「暖米白宣纸」与「深夜书房」双主题；登录后可随时导出全站数据为 Markdown 或 JSON。

---

## 3 分钟部署到 GitHub Pages

### 第一步：推送代码到 GitHub
在 GitHub 新建一个仓库（例如 `daily_git` 或 `<你的用户名>.github.io`），将本项目全部文件推送到 `main` 分支：

```bash
git init
git add .
git commit -m "init: launch personal journal"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

### 第二步：开启 GitHub Pages
1. 进入你的 GitHub 仓库 → **Settings** → 左侧栏 **Pages**。
2. **Source** 选择 **Deploy from a branch**。
3. **Branch** 选择 `main` 分支、根目录 `/ (root)`，点击 **Save**。
4. 等待约 1 分钟，即可通过 `https://<你的用户名>.github.io/<仓库名>/` 访问！

### 第三步：生成仅限本仓库的专属登录 Token（只给自己用）
1. 打开 GitHub 右上角头像 → **Settings** → 最下方 **Developer settings** → **Personal access tokens** → **Fine-grained tokens**。
2. 点击 **Generate new token**。
3. **Repository access** 选择 **Only select repositories**，只勾选你这个日记仓库。
4. 在 **Permissions** 下点击 **`+ Add permissions`**，搜索并勾选 **Contents**，把右侧权限改为 **Read and write**（GitHub 自动附带的 `Metadata: Read-only` 保持默认即可）。
5. 点击生成，复制 Token。回到你的网页点击「🔒 主人登录」，填入用户名、仓库名和 Token 即可开始在网页端直接写作！

> **安全说明**：Token 与私密日记解锁口令仅保存在你当前浏览器的 `localStorage` 中，绝不会写入仓库代码；GitHub 服务端也会严格校验 Token 权限，因此除了你本人以外，任何人都无法向仓库写入或篡改内容。

---

## 本地试运行

如果想先在本地电脑体验完整读写流程（无需先配 GitHub）：
1. 在项目目录运行任意静态服务器（例如 `python -m http.server 8080` 或 VS Code Live Server），访问 `http://localhost:8080`。
2. 点击右上角「🔒 主人登录」→ 点击「**本地试写模式（先体验）**」，即可立刻体验写日记、加密私密日记、编辑自我介绍和阶段复盘的全部功能。
