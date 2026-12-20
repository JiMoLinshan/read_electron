# 小说阅读器（开发骨架）

这是一个基于 **Electron Forge + Vite + Vue 3 + TypeScript** 的本地小说阅读器骨架。

目前完成的是工程骨架和界面外壳：Vue 已经接管渲染进程，书架页和阅读页之间可以切换，阅读页里的主题与字号调整是可交互的本地状态；**还没有接入真实的书籍导入、章节解析和进度存储**。

## UI 设计稿

完整桌面端设计稿与实现规范在 [`design/`](design/README.md)：

- 设计总览：[design/exports/00-overview.png](design/exports/00-overview.png)
- 书架页、阅读页（目录 / 设置 / 夜读）与导入弹窗：`design/exports/01-*.png` 至 `05-*.png`
- 设计源文件与逐页标注：`design/overview.html`、`design/screens/`、[design/README.md](design/README.md)

> 设计稿是接下来界面改版的目标，当前应用代码尚未按稿实现。

## 环境要求

- Node.js `>= 22.12.0`
- npm

## 常用命令

```bash
npm install
npm start          # 启动开发环境
npm run typecheck  # vue-tsc 类型检查
npm run package    # 构建并生成 out/ 下的免安装应用目录
npm run make       # 在当前操作系统上生成安装包
```

开发时（`npm start`）会自动打开 DevTools，窗口内可用 `F12` 或 `Ctrl+Shift+I` 切换。如果不想自动打开，可以这样启动：

```powershell
$env:ELECTRON_OPEN_DEVTOOLS = '0'
npm start
```

```bash
ELECTRON_OPEN_DEVTOOLS=0 npm start
```

Linux 的 `.deb` / `.rpm` 安装包需要在装有对应打包工具的 Linux 环境中生成；Windows 的 Squirrel 安装包在 Windows 上生成。

## 目录结构

```text
.
├─ index.html                 Vite 渲染入口页面
├─ forge.config.mts           Electron Forge 配置
├─ vite.main.config.mts       主进程 Vite 配置
├─ vite.preload.config.mts    preload Vite 配置
├─ vite.renderer.config.mts   渲染进程 Vite 配置（加载 Vue 插件）
├─ tsconfig.json
└─ src/
   ├─ main.ts                 Electron 主进程，注册窗口与 IPC
   ├─ preload.ts              通过 contextBridge 暴露 window.desktop
   ├─ renderer.ts             Vue 应用入口
   ├─ shared/
   │  └─ api.ts               IPC 通道名与主进程 / preload 共享类型
   └─ renderer/
      ├─ App.vue              顶栏、导航与页面切换
      ├─ env.d.ts             window.desktop 的全局类型声明
      ├─ styles/main.css      全局样式变量与基础样式
      └─ views/
         ├─ BookshelfView.vue 书架骨架
         └─ ReaderView.vue    阅读页骨架（示例文本，非真实书籍）
```

## 当前 IPC 示例

主进程 `src/main.ts` 注册了 `desktop:get-app-info`，preload 把它包装成 `window.desktop.getAppInfo()`，渲染进程在 `App.vue` 中调用并显示 Electron 版本。整条链路都有 TypeScript 类型约束。

继续添加新能力时，按这个顺序改：

1. 在 `src/shared/api.ts` 里增加通道名、请求 / 返回类型和 `DesktopApi` 方法。
2. 在 `src/main.ts` 里用 `ipcMain.handle(...)` 实现对应处理。
3. 在 `src/preload.ts` 里实现 `DesktopApi` 的新方法。
4. 在 Vue 组件里调用 `window.desktop.xxx()`。

## 下一步

- 导入本地 TXT，识别 UTF-8 / GBK 等编码
- 按章节切分并生成目录
- 书架列表与 SQLite 存储
- 保存每本书的阅读进度
- 支持 EPUB

`src/renderer/views/ReaderView.vue` 中的文字是用于展示排版的示例内容，不是真实书籍数据。
