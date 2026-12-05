import { useCallback, useEffect, useMemo, useState } from 'react'
import { FATE, PANCI_PAGES } from '@/data/panci'
import type { FateEntry, PanciPage } from '@/types/domain'

/** 目录页（isIndex）单独作为「册首」，不参与翻页。 */
const PAGES: readonly PanciPage[] = PANCI_PAGES.filter((p) => !p.isIndex)
const INDEX_PAGE: PanciPage | undefined = PANCI_PAGES.find((p) => p.isIndex)

/** 一页判词可能对应一到两个人（钗黛合一），把能查到的命运三联都取出来。 */
function fatesOf(page: PanciPage): { who: string; fate: FateEntry }[] {
  const names = page.chars.length ? [...page.chars] : page.who.split(/[·、]/).map((s) => s.trim())
  const out: { who: string; fate: FateEntry }[] = []
  for (const name of names) {
    const fate = FATE[name] as FateEntry | undefined
    if (fate) out.push({ who: name, fate })
  }
  return out
}

/** 一诗三证：判词之外的曲文与结局。 */
function FateBlock({ who, fate }: { who: string; fate: FateEntry }) {
  return (
    <section className="mt-6 border-t border-ink/10 pt-4">
      <h3 className="mb-3 flex items-center gap-2 text-[13px] tracking-[0.2em] text-seal">
        <span className="seal-badge h-5 w-5 text-[11px]">證</span>
        {who} · 一诗三证
      </h3>

      <p className="mb-4 text-[12.5px] leading-relaxed text-ink-soft">{fate.yu}</p>

      {fate.qu.map((q) => (
        <figure key={q.n} className="mb-4 border-l-2 border-seal/25 pl-3">
          <figcaption className="mb-1 text-[11px] tracking-[0.18em] text-ink-mute">{q.n}</figcaption>
          <blockquote className="whitespace-pre-line text-[13px] leading-[1.9] text-ink">
            {q.t}
          </blockquote>
        </figure>
      ))}

      <ul className="mb-4 space-y-2">
        {fate.end.map((e) => (
          <li key={e.h + e.t} className="text-[12.5px] leading-relaxed text-ink-soft">
            <span className="mr-2 rounded bg-seal/10 px-1.5 py-0.5 text-[11px] text-seal">{e.h}</span>
            <span className="text-ink">{e.t}</span>
            <span className="mx-1 text-ink-faint">—</span>
            {e.x}
          </li>
        ))}
      </ul>

      <p className="rounded bg-paper-light/70 p-3 text-[12.5px] leading-relaxed text-ink-soft">
        {fate.hook}
      </p>
    </section>
  )
}

function PageCard({ page, onOpen }: { page: PanciPage; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className="group flex flex-col overflow-hidden rounded-sm border border-ink/15 bg-paper-light/80
                 text-left shadow-sm transition hover:border-seal/40 hover:shadow-md"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-paper-dark/20">
        {page.img ? (
          <img
            src={page.img}
            alt={page.who}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-2xl text-ink-faint">
            {page.glyph ?? '冊'}
          </div>
        )}
      </div>
      <div className="p-2.5">
        <div className="text-[11px] tracking-[0.15em] text-ink-mute">{page.no}</div>
        <div className="mt-0.5 text-[13px] tracking-[0.1em] text-ink">{page.who}</div>
      </div>
    </button>
  )
}

/**
 * 太虚幻境 · 判词册。
 *
 * 数据全部来自 `src/data/panci.ts`（16 页 + 一诗三证），
 * 交互是「目录 → 单页 → 翻页」，键盘 ←/→ 可翻，Esc 回目录。
 */
export function PanciView() {
  const [idx, setIdx] = useState<number | null>(null)

  const page = idx === null ? null : PAGES[idx]
  const fates = useMemo(() => (page ? fatesOf(page) : []), [page])

  const go = useCallback((next: number | null) => {
    setIdx((cur) => {
      if (next === null) return null
      const max = PAGES.length - 1
      if (next < 0 || next > max) return cur
      return next
    })
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (idx === null) return
      if (e.key === 'ArrowLeft') go(idx - 1)
      else if (e.key === 'ArrowRight') go(idx + 1)
      else if (e.key === 'Escape') go(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [idx, go])

  if (page) {
    return (
      <div className="h-full overflow-y-auto overscroll-contain px-4 py-4">
        <div className="mx-auto max-w-3xl">
          <header className="mb-3 flex items-center justify-between">
            <button onClick={() => go(null)} className="hud-btn">
              ‹ 判词册
            </button>
            <span className="text-[11px] tracking-[0.2em] text-ink-mute">
              {page.no} · {idx! + 1}/{PAGES.length}
            </span>
          </header>

          <article className="rounded-sm border border-ink/15 bg-paper-light/85 px-4 py-5 shadow-[0_10px_30px_rgba(60,40,15,.10)] sm:px-7 sm:py-7">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] tracking-[0.25em] text-ink-mute">{page.no}</div>
                <h2 className="mt-1 text-lg tracking-[0.18em] text-ink">{page.who}</h2>
              </div>
              <span className="seal-badge h-8 w-8 text-sm">判</span>
            </div>

            {page.img && (
              <img
                src={page.img}
                alt={`${page.who} · 册页`}
                className="mb-4 w-full rounded-sm border border-ink/10"
              />
            )}

            <dl className="space-y-3">
              <div>
                <dt className="mb-1 text-[11px] tracking-[0.2em] text-seal">畫</dt>
                <dd className="text-[12.5px] leading-relaxed text-ink-soft">{page.hua}</dd>
              </div>
              <div>
                <dt className="mb-1 text-[11px] tracking-[0.2em] text-seal">詞</dt>
                <dd className="whitespace-pre-line text-[14px] leading-[2] tracking-[0.12em] text-ink">
                  {page.ci}
                </dd>
              </div>
              {page.shi && (
                <div>
                  <dt className="mb-1 text-[11px] tracking-[0.2em] text-seal">釋</dt>
                  <dd className="text-[12.5px] leading-relaxed text-ink-soft">{page.shi}</dd>
                </div>
              )}
            </dl>

            {fates.map(({ who, fate }) => (
              <FateBlock key={who} who={who} fate={fate} />
            ))}
          </article>

          <nav className="mt-4 flex items-center justify-between pb-6">
            <button
              onClick={() => go(idx! - 1)}
              disabled={idx === 0}
              className="hud-btn disabled:opacity-30"
            >
              ‹ 上一页
            </button>
            <button
              onClick={() => go(idx! + 1)}
              disabled={idx === PAGES.length - 1}
              className="hud-btn disabled:opacity-30"
            >
              下一页 ›
            </button>
          </nav>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto overscroll-contain px-4 py-4">
      <div className="mx-auto max-w-3xl">
        <header className="mb-4 flex items-center gap-3">
          <span className="seal-badge h-7 w-7 text-sm">冊</span>
          <div>
            <h1 className="text-base tracking-[0.3em] text-ink">太虚幻境 · 判词</h1>
            <p className="mt-0.5 text-[11px] tracking-[0.18em] text-ink-mute">
              第五回 · 宝玉在薄命司翻开的三橱册子
            </p>
          </div>
        </header>

        {INDEX_PAGE && (
          <p className="mb-4 rounded-sm border border-ink/10 bg-paper-light/60 p-3 text-[12.5px] leading-relaxed text-ink-soft">
            {INDEX_PAGE.hua}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 pb-8 sm:grid-cols-3 md:grid-cols-4">
          {PAGES.map((p, i) => (
            <PageCard key={p.no + p.who} page={p} onOpen={() => setIdx(i)} />
          ))}
        </div>
      </div>
    </div>
  )
}
