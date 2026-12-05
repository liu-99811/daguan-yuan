<!-- RDFZ lesson integration -->

# 课件接入说明

仓库有两种静态产物：根目录 `index.html` 是旧版免构建单文件成品，`dist/` 是新版（`honglou/` 的 Vite + React 工程）的构建产物。新版在仓库根目录用 `pnpm install --frozen-lockfile && pnpm run build` 生成，`honglou/` 是 pnpm workspace 成员。两种产物都没有账号、教师提交、后端数据或模型调用；游览解锁、错题和反馈保存在当前浏览器的 localStorage（键名 `hlm_uv`、`hlm_wrong`、`hlm_tear`），不作为已同步的班级数据，改版时不得更名或清空这些键。

`rdfz-login.js` 是供未来身份业务使用的浏览器模块，当前页面不加载它，因此浏览和本机记录不会触发登录。新增需要学生身份的主动操作时，可在该操作的事件处理器中使用：

```js
import { requireLessonStudent, getLessonStudent, confirmLessonStudent } from './rdfz-login.js';

button.addEventListener('click', async () => {
  const student = await requireLessonStudent();
  if (!student) return;
  // 在这里继续需要身份的操作。
});

const current = await getLessonStudent();
const refreshed = await confirmLessonStudent();
```

模块先监听宿主身份快照，再从当前课件挂载根的 `/_identity` 读取确认身份；身份变化时丢弃旧请求结果并重新确认。`requireLessonStudent()` 仅在用户主动操作且没有已确认身份时派发宿主登录事件。未来新增按身份提交的业务，须由服务端按每次请求的 `context.student` 或 `context.teacher` 校验权限，不能信任浏览器传入的用户 ID。

仓库当前没有模型业务。`src/platform-model.cjs` 是旧版源码里的服务端示例，不随静态页面发布：未来增加服务端桥接后，在有效业务请求中调用 `completeLessonText(runtimeServices, messages)`，并使用返回的文本；`runtimeServices` 应来自该次请求，不能留给响应结束后的任务使用。
