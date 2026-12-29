# 🎉 元旦新年快乐 · 2027

一个纯静态、零依赖的元旦新年祝福页面，包含：

- 🎆 **烟花动画**：Canvas 粒子烟花，自动绽放，点击任意处手动发射。
- ❄️ **星空与雪花**：动态闪烁星空 + 飘落雪花背景。
- ⏳ **实时倒计时**：距离 2027 元旦的倒计时（天/时/分/秒）。
- 💬 **祝福语打字机**：多句新年祝福自动轮播，点击按钮切换并放烟花。
- 📱 **响应式**：适配手机、平板与桌面，支持 `prefers-reduced-motion`。

## 目录结构

```
.
├── index.html            # 页面结构
├── assets/
│   ├── css/style.css     # 视觉样式与动画
│   └── js/main.js        # 烟花 / 倒计时 / 祝福语逻辑
└── README.md
```

## 本地预览

直接用浏览器打开 `index.html` 即可；或启动一个静态服务器：

```bash
# Python
python3 -m http.server 8080

# Node（需安装）
npx serve .
```

然后访问 <http://localhost:8080>。

## 部署

本项目为纯静态页面，可部署到任意静态托管：

- **GitCode / AtomGit Pages**：在仓库设置中开启 Pages，选择 `main` 分支根目录即可。
- **GitHub Pages / Gitee Pages / Vercel / Netlify**：直接导入仓库，无需构建命令。

## 自定义

- 修改年份：编辑 `assets/js/main.js` 顶部的 `TARGET_YEAR`。
- 修改祝福语：编辑 `assets/js/main.js` 中的 `WISHES` 数组。
- 修改配色：编辑 `assets/css/style.css` 顶部的 CSS 变量（`--gold-*`、`--bg-*`）。

## 自动化部署（AtomGit Action）

`.gitcode/workflows/deploy-pages.yml`：当 `main` 分支收到 push（或手动触发）时，流水线会校验根目录 `index.html`，并自动把站点内容发布到 `gh-pages` 分支，供 AtomGit Pages 托管。

> 说明：AtomGit Action 目前为内测功能，需在「项目设置 → 基础设置 → Actions 权限控制」中开启，并按提示申请流水线内测名额后方可运行。
