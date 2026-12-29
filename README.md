# 🎉 元旦新年快乐 · 2027

一个纯静态、零依赖的元旦新年祝福页面，包含：

- 🎆 **烟花动画**：Canvas 粒子烟花，自动绽放，点击任意处手动发射。
- ❄️ **星空与雪花**：动态闪烁星空 + 飘落雪花背景。
- ⏳ **实时倒计时**：距离 2027 元旦的倒计时（天/时/分/秒），跨年后自动切换庆祝模式。
- 💬 **祝福语打字机**：多句新年祝福自动轮播，点击按钮切换并放烟花。
- 🔊 **音效与背景音乐**：Web Audio 合成，烟花的爆炸声与《新年好》旋律，可一键开关，无需任何音频文件。
- 🏮 **许愿孔明灯**：写下新年心愿，化作孔明灯升空，并保存在本地（localStorage）。
- 🗒️ **心愿墙**：查看/清空自己放飞过的所有心愿。
- 🔗 **一键分享**：支持系统分享（Web Share）或复制祝福与链接。
- 📲 **PWA**：可「添加到主屏幕」，Service Worker 离线缓存，断网也能打开。
- 📱 **响应式**：适配手机、平板与桌面，支持 `prefers-reduced-motion`。

## 目录结构

```
.
├── index.html              # 页面结构
├── manifest.webmanifest    # PWA 清单
├── service-worker.js       # 离线缓存
├── assets/
│   ├── css/style.css       # 视觉样式与动画
│   ├── js/main.js          # 烟花 / 倒计时 / 祝福语 / 音效 / 许愿 / 分享
│   └── icon.svg            # 应用图标
└── README.md
```

## 本地预览

直接用浏览器打开 `index.html` 即可；或启动一个静态服务器（PWA / Service Worker 需要 HTTP 环境）：

```bash
# Python
python3 -m http.server 8080

# Node（需安装）
npx serve .
```

然后访问 <http://localhost:8080>。

## 部署

本项目为纯静态页面，可部署到任意静态托管：

- **AtomGit Pages / GitCode Pages**：在仓库设置中开启 Pages，选择 `main`（或 `gh-pages`）分支根目录即可。
- **GitHub Pages / Gitee Pages / Vercel / Netlify**：直接导入仓库，无需构建命令。

## 自定义

- 修改年份：编辑 `assets/js/main.js` 顶部的 `TARGET_YEAR`。
- 修改祝福语：编辑 `assets/js/main.js` 中的 `WISHES` 数组。
- 修改配色：编辑 `assets/css/style.css` 顶部的 CSS 变量（`--gold-*`、`--bg-*`）。
- 修改背景音乐：编辑 `assets/js/main.js` 中 `Sound` 模块的 `MELODY` 频率数组。

## 自动化部署（AtomGit Action）

`.gitcode/workflows/deploy-pages.yml`：当 `main` 分支收到 push（或手动触发）时，流水线会校验根目录 `index.html`，并自动把站点内容发布到 `gh-pages` 分支，供 AtomGit Pages 托管。

> 说明：AtomGit Action 目前为内测功能，需在「项目设置 → 基础设置 → Actions 权限控制」中开启，并按提示申请流水线内测名额后方可运行。

## 新年留言 · 多人一起聊（GitHub + Cloudflare）

页面右下角工具栏的「留言」图标可打开多人留言面板：消息保存在 GitHub 仓库的 Issue 评论中，通过 `cloudflare-worker/` 里的 Cloudflare Worker 转发，**GitHub Token 只存在 Cloudflare 的 Secret**，前端不含任何密钥。

- 读取：`GET https://hhuijk.us.ci/api/messages`（公开可读，页面每 10 秒轮询）
- 发送：`POST https://hhuijk.us.ci/api/messages`（前端自动调用；若服务端设置了 `POST_PASSCODE` 需在面板填写口令）
- 未部署 Worker 时，留言面板会提示「服务暂不可用」，不影响其它功能。

部署方法见 [`cloudflare-worker/README.md`](cloudflare-worker/README.md)。
