# honglou · 大观园 水墨卧游

《红楼梦》大观园的可视化网页，本目录是**正式版本**的源码工程。

> **状态：核心已就位。** 统一入口有三块——园（十一处院落）、册（太虚判词十六页 + 一诗三证）、检（一百二十回全文检索）。
> 仓库根目录的 `index.html` 是旧版免构建成品，留着作对照，两者互不影响。

---

## 技术栈

| 层 | 选择 | 说明 |
| --- | --- | --- |
| 构建 | Vite 5 | 纯静态，无 SSR 需求 |
| 框架 | React 18 | |
| 语言 | TypeScript 5（`strict`） | |
| 样式 | Tailwind 3 + 少量自定义 CSS | 水墨风格大量自定义，Tailwind 主要管布局 |
| 包管理 | pnpm 9 | 与仓库根目录共用一份 lockfile |
| 质量 | ESLint 9（flat config）+ Prettier | |

**不引入 UI 组件库。** Ant Design / MUI 这类组件库的视觉语言与水墨风格直接冲突，组件自己写。

## 快速开始

本目录是 pnpm workspace 成员，**依赖与构建命令都在仓库根目录执行**：

```bash
# 在仓库根目录（不是本目录）
pnpm install --frozen-lockfile
pnpm run dev        # 本地开发，默认 http://localhost:5173
pnpm run build      # 产物输出到根目录的 dist/
pnpm run typecheck  # tsc 类型检查
pnpm run lint       # ESLint
```

单独在本目录跑 `vite` 也能用，但 pnpm 会向上找到 workspace 根，lockfile 只有根目录那一份。

`dist/` 里的引用全是相对路径（`base: './'`），整个目录可以直接放到任意子目录下部署。

## 目录

```
honglou/
├── public/
│   ├── assets/            198 张插图（原图，运行时不内联）
│   └── data/              全文原文（hlm_text.b64）、回目（huimu.json）
├── src/
│   ├── main.tsx           入口
│   ├── App.tsx            统一入口：园 / 册 / 检
│   ├── views/             MapView、GardenView、PanciView、SearchView
│   ├── lib/               原文加载、解码与检索
│   ├── data/              内容数据（类型化，从旧版 app.js 抽出）
│   ├── types/             领域类型
│   └── styles/app.css     Tailwind 入口 + 宣纸纹理
├── docs/LEGACY-MODULES.md 旧版功能清单与迁移对照
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── postcss.config.js
```

## 三块入口

| 视图 | 文件 | 数据 |
| --- | --- | --- |
| 园 · 大观园 | `views/MapView.tsx` + `views/GardenView.tsx` | `data/scenes.ts`（11 处院落、平面图坐标、三层景深图） |
| 册 · 太虚判词 | `views/PanciView.tsx` | `data/panci.ts`（16 页 + 一诗三证） |
| 检 · 原文检索 | `views/SearchView.tsx` + `lib/hlm.ts` | `public/data/hlm_text.b64`、`huimu.json` |

检索的行为照旧版：先匹配回目，再匹配正文（每回最多两条、总计最多 60 条），异体字（如「元霄 / 元宵」）一并匹配，点击命中可阅读整回并前后翻。

## 数据从哪来

| 内容 | 位置 | 形式 |
| --- | --- | --- |
| 十一处院落 | `src/data/scenes.ts` | 类型化常量，含平面图坐标、四层图路径、匾额楹联 |
| 人物小传 | `src/data/characters.ts` | |
| 太虚幻境判词 | `src/data/panci.ts` | 16 页 + 一诗三证 |
| 内景与物件 | `src/data/rooms.ts` | 含热点坐标 |
| 占花名 / 灯谜 | `src/data/games.ts` | |
| 原文全文 | `public/data/hlm_text.b64` | gzip 后 base64，供检索 |
| 插图 | `public/assets/` | 198 张 webp / jpg |

**没有数据库，没有后端，没有 API。** 全部是静态资源，页面不联网。

## 迁移进度

- [x] 工程骨架（Vite / React / TS / Tailwind / pnpm）
- [x] 数据层：院落、人物、判词、内景、小游戏数据从 `app.js` 抽出并类型化
- [x] 全园地图（十一处热点）
- [x] 单处院落（三层视差 + 匾额楹联）
- [x] 统一入口（园 / 册 / 检 三个视图共用一条顶栏）
- [x] 太虚幻境判词册（16 页 + 一诗三证）
- [x] 全书检索（一百二十回 + 回目 + 异体字 + 整回阅读）
- [ ] 视差漫游的完整交互（推近、入内、路径行走）
- [ ] 趣 / 学 两栏十几个小模块
- [ ] 反馈面板

完整对照见 [docs/LEGACY-MODULES.md](docs/LEGACY-MODULES.md)。

## 关于旧版

根目录的 `index.html`（约 13 MB）、`src/`、`人物图集/`、`build.py` 是改造前的成品，保持原样。旧版里的游览解锁、错题与反馈存在浏览器 localStorage（`hlm_uv`、`hlm_wrong`、`hlm_tear`），新版沿用同一组键名，不会清空已有记录。

## 说明

- 插图由 AI 生成，是水墨意象，**不是考据复原**
- 原文底本为脂评汇校本（前八十回）与程本（后四十回），与课本可能有个别字句差异
