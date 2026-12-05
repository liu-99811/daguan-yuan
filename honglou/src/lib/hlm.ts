// 原文全文与回目的加载、解码。
//
// 数据来源：
//   public/data/hlm_text.b64  gzip 压缩后的 JSON：[{ h: 回次, v: '脂'|'程', t: 正文 }]
//   public/data/huimu.json    [{ h: 回次, n: 回目 }]
//
// 两者都随静态产物一起发布，页面不联网，也不经过任何后端。

export interface HlmChapter {
  h: number
  /** 底本：'脂' 为前八十回脂评本，'程' 为后四十回程本 */
  v?: string
  t: string
}

export interface HuiMu {
  h: number
  n: string
}

export interface HlmData {
  chapters: HlmChapter[]
  huimu: HuiMu[]
}

/**
 * 脂本与通行本的常用异体字 / 古今字。
 * 检索时一并匹配，否则搜「元霄」找不到「元宵」。
 */
const YITI: Record<string, string> = {
  宵: '霄',
  霄: '宵',
  顽: '玩',
  玩: '顽',
  捱: '挨',
  挨: '捱',
  妆: '粧',
  粧: '妆',
}

/** 把一个查询词展开成若干等价写法（含异体字）。 */
export function searchVariants(q: string): string[] {
  const out: string[] = [q]
  for (let i = 0; i < q.length; i++) {
    const m = YITI[q.charAt(i)]
    if (m) out.push(q.slice(0, i) + m + q.slice(i + 1))
  }
  const seen = new Set<string>()
  return out.filter((w) => {
    if (!w || seen.has(w)) return false
    seen.add(w)
    return true
  })
}

/** 静态资源地址：跟随 Vite 的 base，部署到子目录也不会 404。 */
function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path}`
}

async function gunzipBase64(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`读取 ${url} 失败（HTTP ${res.status}）`)

  const b64 = (await res.text()).replace(/\s+/g, '')
  const bin = atob(b64)
  const buf = new ArrayBuffer(bin.length)
  const u8 = new Uint8Array(buf)
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i)

  if (typeof DecompressionStream === 'undefined') {
    throw new Error('当前浏览器不支持解压，检索用不了（请换较新的 Chrome / Safari / Edge）')
  }

  const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).text()
}

let cache: Promise<HlmData> | null = null

/** 载入一百二十回原文；同一页面只解码一次。 */
export function loadHlm(): Promise<HlmData> {
  if (!cache) {
    cache = (async () => {
      const [text, huimuRes] = await Promise.all([
        gunzipBase64(assetUrl('data/hlm_text.b64')),
        fetch(assetUrl('data/huimu.json')),
      ])
      if (!huimuRes.ok) throw new Error(`读取回目失败（HTTP ${huimuRes.status}）`)

      const chapters = JSON.parse(text) as HlmChapter[]
      const huimu = (await huimuRes.json()) as HuiMu[]
      return { chapters, huimu }
    })().catch((err: unknown) => {
      cache = null
      throw err
    })
  }
  return cache
}

/** 把一段文本按检索词切成命中 / 未命中的片段，用于渲染 <mark>。 */
export interface TextPiece {
  text: string
  hit: boolean
}

export function splitByWords(text: string, words: string[]): TextPiece[] {
  const list = words.filter(Boolean)
  if (!list.length) return [{ text, hit: false }]

  const pattern = list
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length)
    .join('|')
  if (!pattern) return [{ text, hit: false }]

  const re = new RegExp(`(${pattern})`, 'g')
  const pieces: TextPiece[] = []
  let last = 0
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0
    if (at > last) pieces.push({ text: text.slice(last, at), hit: false })
    pieces.push({ text: m[0], hit: true })
    last = at + m[0].length
  }
  if (last < text.length) pieces.push({ text: text.slice(last), hit: false })
  return pieces.length ? pieces : [{ text, hit: false }]
}
