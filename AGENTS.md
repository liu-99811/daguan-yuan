<!-- RDFZ lesson integration -->
# 红楼梦第三回课件接入说明

本次保留 class 模式，采用纯静态 Vite 构建，schoolData=true、bridge=false、useRuntime=false。没有新增服务、登录按钮、账号、教师界面或结果页面。

## 入口与发布

仓库实际入口为 index.html → src/main.tsx → src/App.tsx → src/views/ReaderView.tsx。唯一 HTML 引用未编译 TSX，仓库没有提交 dist 成品，因此不能免构建发布。

使用 package.json 现有 build 脚本：先进行 TypeScript 检查，再由 Vite 输出 dist。配置从 NEXT_PUBLIC_BASE_PATH 读取课件挂载基址并规范为目录形式；未提供时使用根路径。依赖和锁文件保持不变。

public/data/script.json、public/assets/frames 和 public/music 由 Vite 原样复制。剧本读取、帧图地址和背景音乐均使用 import.meta.env.BASE_URL，因此支持无尾斜杠的课件入口。现有页面没有跨页跳转或教师导航。身份端点另按当前文档位置解析，保留适用的教师挂载前缀。

pack:single 和 quiz 是另一个单文件产物工作流，本次未选择，也未修改。其小测 localStorage 记录属于本机记录，不构成平台身份业务，不宣称同步。

## 身份与主动登录预留入口

src/lib/lessonIdentity.ts 随真实入口导入。模块先安装消息监听，再异步读取当前课件挂载根下的 _identity。身份读取失败不阻塞 App 初始化、轻触开始、键盘翻页或音乐操作。

模块仅接收来自 window.parent 且 origin 与当前页面相同的 rdfz:lesson-identity-changed 消息；按字段值去重。首次快照及身份变化、切换班级或退出会取消旧请求、清空缓存并重新读取身份，旧请求迟到结果会被丢弃。模块不重载 iframe，不自动打开登录框。

未来新增确实需要身份的主动业务，可显式使用以下接口：

```ts
import {
  requestLessonLogin,
  getLessonIdentity,
  refreshLessonIdentity,
} from './lib/lessonIdentity'

// 放在用户主动点击处理器中；每次操作仅调用一次。
requestLessonLogin()

// 读取当前确认结果；返回 /_identity 的原始 JSON，失败为 null。
const identity = await getLessonIdentity()

// 需要重新确认时调用，不会打开身份选择框。
const confirmed = await refreshLessonIdentity()
```

当前教学没有按身份提交或权限操作，因此没有调用 requestLessonLogin。未来业务应按宿主实际身份响应结构判断状态，身份未确认时停止本次受保护操作，让用户确认后重新操作；不要把整个页面初始化放入登录回调。新增身份关联缓存时，应在身份变化时同步取消请求并清理旧数据。

身份快照及浏览器缓存不能作为服务端授权依据。未来新增提交、个人记录或教师业务时，应增加服务端桥接，每个请求使用 context.student 或 context.teacher 校验权限，并在确认身份后使用 context.dataScope.dataRoot 保存业务数据。

## 模型预留入口

实际教学入口及其依赖没有模型请求，也没有供应商 Key 配置。server/platformModel.mjs 是独立服务端示例，不被前端导入，不进入 dist，也不发布到浏览器；当前没有模型请求。

未来启用模型业务需改为 service 配方，在服务入口导入官方 rdfz-runtime/server.cjs 并调用 startLessonApplication，将 SDK 打包或复制至发布后服务入口能够解析的位置。以下示例仅应置于已鉴权的有效业务请求内：

```js
import { completeLessonModel } from './platformModel.mjs'

const content = await completeLessonModel(
  runtimeServices,
  [{ role: 'user', content: '请解释这一句原著。' }],
  { maxTokens: 800, signal: request.signal },
)
return Response.json({ content })
```

函数接收当前请求的 runtimeServices 和消息，调用 chatCompletion 并读取结果 content，不指定供应商模型名或 temperature。图像消息使用 {type:'image',image:{data,mimeType}}。不得把 runtimeServices 缓存给后台任务或在响应结束后继续调用。

## 核对范围

已只读核对 package.json、Vite 配置、TypeScript 配置、HTML 与 React 入口、阅读器、剧本加载、帧图和音轨地址，以及单文件和小测工具中的导航、存储和请求调用点。没有执行仓库脚本、安装依赖、修改工作区或运行构建；构建与浏览器交互仍需由候选执行环境验收。
