/** 宿主身份预留接口；阅读、翻页和本机记录不依赖身份。 */
let identity: unknown = null
let generation = 0
let controller: AbortController | undefined
let pending: Promise<unknown> | undefined
let snapshotKey: string | undefined

function mountRoot(): URL {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  if (url.pathname.endsWith('/index.html')) {
    url.pathname = url.pathname.slice(0, -'index.html'.length)
  } else if (!url.pathname.endsWith('/')) {
    url.pathname += '/'
  }
  return url
}

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue)
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>
    return Object.fromEntries(Object.keys(record).sort().map(key => [key, stableValue(record[key])]))
  }
  return value
}

/** 返回宿主 /_identity 的原始 JSON；失败时保持未确认状态。 */
export function refreshLessonIdentity(): Promise<unknown> {
  const version = ++generation
  controller?.abort()
  controller = new AbortController()
  identity = null
  const task = fetch(new URL('_identity', mountRoot()), {
    credentials: 'same-origin',
    cache: 'no-store',
    signal: controller.signal,
  }).then(async response => {
    if (!response.ok) throw new Error(`身份读取失败：${response.status}`)
    const value: unknown = await response.json()
    if (version !== generation) return null
    identity = value
    return value
  }).catch(() => {
    if (version === generation) identity = null
    return null
  }).finally(() => {
    if (version === generation) pending = undefined
  })
  pending = task
  return task
}

export async function getLessonIdentity(): Promise<unknown> {
  if (pending) await pending
  return identity
}

/** 只能由用户主动操作显式调用，不自动重试或打开登录框。 */
export function requestLessonLogin(): boolean {
  const frame = window.frameElement
  if (!frame) return false
  frame.dispatchEvent(new CustomEvent('rdfz:lesson-identity'))
  return true
}

// 先监听，再异步读取；身份变化不重载页面，也不触发主动登录事件。
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== window.location.origin) return
  const message: unknown = event.data
  if (!message || typeof message !== 'object') return
  if (!('type' in message) || message.type !== 'rdfz:lesson-identity-changed') return
  if (!('student' in message)) return
  const key = JSON.stringify(stableValue(message.student))
  if (key === snapshotKey) return
  snapshotKey = key
  void refreshLessonIdentity()
})

void refreshLessonIdentity()
