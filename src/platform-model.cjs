'use strict';

// 服务端业务请求中传入该请求的 runtimeServices；当前静态课件不调用此函数。
async function completeLessonText(runtimeServices, messages, options = {}) {
  const result = await runtimeServices.chatCompletion({
    messages,
    maxTokens: options.maxTokens,
    timeoutMs: options.timeoutMs,
    signal: options.signal
  });
  return result.content;
}

module.exports = { completeLessonText };
