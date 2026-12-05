# 大观园 · 水墨卧游

一座能走进去的《红楼梦》。纯静态，无后端、无数据库、不联网。

### 👉 网址：https://liu-99811.github.io/daguan-yuan/

---

## 这是什么

把书里的大观园做成可以漫游的网页：

- **园**：一张大观园平面图，十一个热点对应十一处院落；点进去是三层景深的院落，移动鼠标有前后。
- **册**：太虚幻境判词十六页，一页一图一文；每页下面接「一诗三证」——判词、红楼梦曲、结局三证。
- **检**：一百二十回全文检索，先查回目再查正文，异体字一并匹配，命中处可点开整回阅读。

十一处院落：沁芳亭、潇湘馆、怡红院、蘅芜苑、秋爽斋、稻香村、栊翠庵、紫菱洲、暖香坞、藕香榭、省亲别墅。

---

## 两种产物

仓库里同时存在两套东西，互不影响：

| 版本 | 怎么构建 | 产物 | 说明 |
| --- | --- | --- | --- |
| **新版本**（Vite + React，推荐） | `pnpm run build` | `dist/` | 工程化、可部署到任意子目录 |
| 旧版单文件 | `python3 build.py` | 根目录 `index.html`（约 13 MB） | 免构建成品，双击即开、断网可用，保留作对照 |

---

## 构建新版

环境：Node.js ≥ 20、pnpm 9。仓库根目录已提交 `package.json` 与 `pnpm-lock.yaml`，`honglou/` 作为 pnpm workspace 的成员一并安装。

```bash
pnpm install --frozen-lockfile   # 按 lockfile 安装依赖（根目录）
pnpm run build                   # 类型检查 + 打包
```

**产物目录：`dist/`**

```
dist/
├── index.html          入口
├── assets/             JS、CSS 与 198 张插图（副本来自 honglou/public/assets）
└── data/               全文原文 hlm_text.b64、回目 huimu.json
```

`vite.config.ts` 里 `base: './'`，产物里的引用全是相对路径，因此 **`dist/` 整个目录放到任何子目录下都能直接打开**，例如 `/daguan-yuan/`，无需改配置。

其他命令：

```bash
pnpm run dev          # 本地开发，http://localhost:5173
pnpm run typecheck    # 只做 TypeScript 检查
pnpm run preview      # 预览已构建的 dist/
```

---

## 仓库结构

```
├── package.json         根：workspace 与构建脚本
├── pnpm-lock.yaml       根：唯一 lockfile
├── pnpm-workspace.yaml  声明 honglou/ 为 workspace 成员
├── dist/                新版构建产物（不入库）
├── honglou/             新版源码（Vite + React + TS + Tailwind）
│   ├── public/assets/   198 张插图
│   ├── public/data/     全文与回目
│   └── src/
│       ├── App.tsx      统一入口：园 / 册 / 检
│       ├── views/       MapView、GardenView、PanciView、SearchView
│       ├── data/        院落、人物、判词、内景、小游戏数据
│       └── lib/         原文加载与检索
├── src/                 旧版源码（app.js / knowledge.js / feedback.js）
├── 人物图集/            人物立绘
├── build.py             旧版单文件打包脚本
├── index.html           旧版构建产物
└── docs/                改动指南
```

---

## 浏览器里的记录

游览解锁、错题与反馈都只存在**当前浏览器的 localStorage**（`hlm_uv`、`hlm_wrong`、`hlm_tear`），不会上传到任何服务器。新旧两版共用同一组键名，换到新版不会丢掉已有的记录；清空浏览器数据等于重置。

---

## 说明

- 插图由 AI 生成，是水墨意象，**不是考据复原**
- 原文底本为脂评汇校本（前八十回）与程本（后四十回），**与课本可能有个别字句差异**，引用前请对照纸质书
- 改内容见 [docs/EDITING.md](docs/EDITING.md)（旧版）与 [honglou/README.md](honglou/README.md)（新版）
