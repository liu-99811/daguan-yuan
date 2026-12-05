import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loadHlm, searchVariants, splitByWords, type HlmChapter, type HlmData, type HuiMu } from '@/lib/hlm'

type Tab = 'find' | 'hui'

interface Hit {
  h: number
  kind: 'hui' | 'body'
  /** 底本标记：脂 / 程 */
  v: string
  w: string
  /** 回目命中时的回目全文与偏移 */
  n?: string
  p?: number
  /** 正文命中时的章节下标与偏移 */
  ci?: number
  i?: number
}

const MAX_HITS = 60
const MAX_HUI_HITS = 12
const PER_CHAPTER = 2
const SNIPPET_PAD = 46

function versionOf(c: HlmChapter | undefined, h: number): string {
  return c?.v ?? (h > 80 ? '程' : '脂')
}

/** 章节标题：第 N 回 + 回目 + 底本 */
function chapterTitle(hm: HuiMu | undefined, c: HlmChapter | undefined, h: number): string {
  return (
    `第${h}回` +
    (hm ? `　${hm.n}` : '') +
    (versionOf(c, h) === '程' ? '　·　程本' : '　·　脂评本')
  )
}

interface ReaderProps {
  h: number
  data: HlmData
  words: string[]
  onClose: () => void
  onGo: (h: number) => void
}

/** 单回阅读器：整回正文，命中处标黄，可前后翻。 */
function ChapterReader({ h, data, words, onClose, onGo }: ReaderProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const chapter = data.chapters.find((c) => c.h === h)
  const huimu = data.huimu.find((x) => x.h === h)

  useEffect(() => {
    const mark = bodyRef.current?.querySelector('mark')
    if (mark) {
      window.setTimeout(() => mark.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80)
    }
  }, [h, words])

  if (!chapter) {
    return (
      <div className="p-6 text-center text-[13px] text-ink-mute">这一回没有正文</div>
    )
  }

  const paragraphs = chapter.t.split(/\n+/).filter((p) => p.trim())

  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-center gap-2 border-b border-ink/10 bg-paper-light/80 px-3 py-2">
        <button onClick={onClose} className="hud-btn">
          ‹ 返回
        </button>
        <h2 className="min-w-0 flex-1 truncate text-[12px] tracking-[0.12em] text-ink-soft">
          {chapterTitle(huimu, chapter, h)}
        </h2>
      </header>

      <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        <div className="mx-auto max-w-2xl">
          {paragraphs.map((p, i) => (
            <p key={i} className="mb-3 text-[13.5px] leading-[2] tracking-[0.04em] text-ink">
              {splitByWords(p, words).map((piece, j) =>
                piece.hit ? (
                  <mark key={j} className="rounded-sm bg-seal/15 px-0.5 text-seal-dark">
                    {piece.text}
                  </mark>
                ) : (
                  <span key={j}>{piece.text}</span>
                ),
              )}
            </p>
          ))}

          <nav className="flex items-center justify-between border-t border-ink/10 py-5">
            {h > 1 ? (
              <button onClick={() => onGo(h - 1)} className="hud-btn">
                ‹ 第{h - 1}回
              </button>
            ) : (
              <span />
            )}
            {h < 120 ? (
              <button onClick={() => onGo(h + 1)} className="hud-btn">
                第{h + 1}回 ›
              </button>
            ) : (
              <span />
            )}
          </nav>
        </div>
      </div>
    </div>
  )
}

/**
 * 全书检索。
 *
 * 对应旧版 `app.js` 的「全书检索」：
 * 先匹配回目（「焚稿」「锦衣军」这类词只出现在回目里），再匹配正文，
 * 每回最多两条、总共最多 60 条，异体字一并匹配。
 * 数据在首次打开时才解码，避免拖慢首屏。
 */
export function SearchView() {
  const [tab, setTab] = useState<Tab>('find')
  /** 输入框里的原始文本 */
  const [raw, setRaw] = useState('')
  /** 实际参与检索的文本：120 回全文约 4 MB，逐字扫描必须防抖 */
  const [q, setQ] = useState('')
  const [data, setData] = useState<HlmData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reader, setReader] = useState<{ h: number; words: string[] } | null>(null)

  // 与旧版一致的 160ms 防抖
  useEffect(() => {
    if (raw.trim().length < 2) {
      setQ(raw)
      return
    }
    const timer = window.setTimeout(() => setQ(raw), 160)
    return () => window.clearTimeout(timer)
  }, [raw])

  useEffect(() => {
    let alive = true
    setLoading(true)
    loadHlm()
      .then((d) => {
        if (alive) {
          setData(d)
          setError(null)
        }
      })
      .catch((err: unknown) => {
        if (alive) setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const words = useMemo(() => (q.trim().length >= 2 ? searchVariants(q.trim()) : []), [q])

  const hits = useMemo<Hit[]>(() => {
    if (!data || !words.length) return []
    const out: Hit[] = []
    const huimuHits: Hit[] = []

    for (const x of data.huimu) {
      if (huimuHits.length >= MAX_HUI_HITS) break
      for (const w of words) {
        const p = x.n.indexOf(w)
        if (p >= 0) {
          const c = data.chapters.find((ch) => ch.h === x.h)
          huimuHits.push({ h: x.h, kind: 'hui', v: versionOf(c, x.h), w, n: x.n, p })
          break
        }
      }
    }

    for (let ci = 0; ci < data.chapters.length && out.length < MAX_HITS - huimuHits.length; ci++) {
      const c = data.chapters[ci]
      let used = 0
      for (const w of words) {
        let i = 0
        while (used < PER_CHAPTER && out.length < MAX_HITS - huimuHits.length) {
          i = c.t.indexOf(w, i)
          if (i < 0) break
          out.push({ h: c.h, kind: 'body', v: versionOf(c, c.h), w, ci, i })
          i += w.length
          used++
        }
      }
    }

    return [...huimuHits, ...out]
  }, [data, words])

  const touched = useMemo(() => new Set(hits.map((x) => x.h)).size, [hits])

  const openChapter = useCallback(
    (h: number) => {
      setReader({ h, words: tab === 'find' ? words : [] })
    },
    [tab, words],
  )

  const goChapter = useCallback((h: number) => {
    setReader((cur) => (cur ? { h, words: cur.words } : cur))
  }, [])

  const tip = useMemo(() => {
    if (loading) return '正在载入一百二十回原文…'
    if (error) return error
    if (tab === 'hui') return '共 120 回 · 回目依通行本 · 第 81 回起正文为程本'
    if (!q.trim()) return '输入两字以上检索 · 前八十回脂评本，后四十回程本'
    if (q.trim().length < 2) return '至少输入两个字'
    if (!hits.length) return `没有找到「${q.trim()}」`
    const parts = [`找到 ${hits.length} 处 · 涉及 ${touched} 回`]
    const huiCount = hits.filter((x) => x.kind === 'hui').length
    if (huiCount) parts.push(`含 ${huiCount} 条回目`)
    if (hits.length >= MAX_HITS) parts.push(`只列前 ${MAX_HITS}`)
    if (words.length > 1) parts.push('已含异体字')
    return parts.join(' · ')
  }, [loading, error, tab, q, hits, touched, words.length])

  if (reader) {
    return (
      <ChapterReader
        h={reader.h}
        data={data ?? { chapters: [], huimu: [] }}
        words={reader.words}
        onClose={() => setReader(null)}
        onGo={goChapter}
      />
    )
  }

  return (
    <div className="flex h-full flex-col">
      <header className="shrink-0 border-b border-ink/10 bg-paper-light/80 px-3 py-2">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <span className="seal-badge h-6 w-6 text-[12px]">檢</span>
          <input
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="搜原文或回目：茄鲞 / 你放心 / 焚稿"
            autoComplete="off"
            disabled={tab === 'hui' || !!error}
            className="min-w-0 flex-1 rounded-sm border border-ink/15 bg-paper-light px-2.5 py-1.5
                       text-[13px] text-ink placeholder:text-ink-faint focus:border-seal/50 focus:outline-none
                       disabled:opacity-50"
          />
        </div>

        <div className="mx-auto mt-2 flex max-w-2xl gap-2">
          {(
            [
              ['find', '检索原文'],
              ['hui', '一百二十回回目'],
            ] as [Tab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-sm px-2.5 py-1 text-[11px] tracking-[0.16em] transition ${
                tab === key
                  ? 'bg-seal text-paper-light'
                  : 'border border-ink/15 text-ink-mute hover:border-seal/40'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <p className="mx-auto mt-2 max-w-2xl text-[11px] tracking-[0.08em] text-ink-mute">{tip}</p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
        <div className="mx-auto max-w-2xl">
          {tab === 'hui' ? (
            <ul className="divide-y divide-ink/5">
              {(data?.huimu ?? []).map((x) => {
                const c = data?.chapters.find((ch) => ch.h === x.h)
                return (
                  <li key={x.h}>
                    <button
                      onClick={() => openChapter(x.h)}
                      className="flex w-full items-baseline gap-2 py-2 text-left hover:bg-paper-light/70"
                    >
                      <span className="shrink-0 text-[11px] tracking-[0.1em] text-seal">第{x.h}回</span>
                      {versionOf(c, x.h) === '程' && <span className="chip">程</span>}
                      <span className="text-[12.5px] leading-relaxed text-ink-soft">{x.n}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <ul className="space-y-1">
              {hits.map((x, k) => {
                const body =
                  x.kind === 'hui'
                    ? splitByWords(x.n ?? '', [x.w])
                    : snippet(data?.chapters[x.ci ?? 0]?.t ?? '', x.i ?? 0, x.w)

                return (
                  <li key={`${x.h}-${k}`}>
                    <button
                      onClick={() => openChapter(x.h)}
                      className="flex w-full items-baseline gap-2 rounded-sm px-1 py-1.5 text-left
                                 hover:bg-paper-light/80"
                    >
                      <span className="shrink-0 text-[11px] tracking-[0.1em] text-seal">第{x.h}回</span>
                      {x.v === '程' && <span className="chip">程</span>}
                      {x.kind === 'hui' && <span className="chip">回目</span>}
                      <span className="text-[12.5px] leading-relaxed text-ink-soft">
                        {body.map((piece, j) =>
                          piece.hit ? (
                            <mark key={j} className="bg-seal/15 px-0.5 text-seal-dark">
                              {piece.text}
                            </mark>
                          ) : (
                            <span key={j}>{piece.text}</span>
                          ),
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

/** 正文命中的上下文片段，前后各留 SNIPPET_PAD 字。 */
function snippet(text: string, at: number, w: string) {
  const from = Math.max(0, at - SNIPPET_PAD)
  const to = Math.min(text.length, at + w.length + SNIPPET_PAD)
  const head = from > 0 ? '…' : ''
  const tail = to < text.length ? '…' : ''
  const core = text.slice(from, to)
  const local = at - from
  return [
    { text: head, hit: false },
    ...splitByWords(core.slice(0, local), []),
    ...splitByWords(core.slice(local, local + w.length), [w]),
    ...splitByWords(core.slice(local + w.length), []),
    { text: tail, hit: false },
  ]
}
