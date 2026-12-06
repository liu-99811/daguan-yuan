/** 服务端预留示例：仅在有效业务请求内传入当前 runtimeServices。 */
export async function completeLessonModel(runtimeServices, messages, options = {}) {
  const { maxTokens, timeoutMs, signal } = options
  const result = await runtimeServices.chatCompletion({
    messages,
    maxTokens,
    timeoutMs,
    signal,
  })
  return result.content
}
