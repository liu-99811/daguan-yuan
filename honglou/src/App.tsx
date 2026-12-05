import { useEffect, useState } from 'react'
import type { Scene } from '@/types/domain'
import { MapView } from '@/views/MapView'
import { GardenView } from '@/views/GardenView'
import { PanciView } from '@/views/PanciView'
import { SearchView } from '@/views/SearchView'

type ViewKey = 'garden' | 'panci' | 'search'

const TABS: { key: ViewKey; seal: string; title: string }[] = [
  { key: 'garden', seal: '園', title: '大观园' },
  { key: 'panci', seal: '冊', title: '太虚判词' },
  { key: 'search', seal: '檢', title: '原文检索' },
]

function isViewKey(v: string): v is ViewKey {
  return v === 'garden' || v === 'panci' || v === 'search'
}

/** 支持用 `#panci` / `#search` 直接打开某一块，方便把链接发到具体页面。 */
function initialView(): ViewKey {
  const h = window.location.hash.replace(/^#/, '')
  return isViewKey(h) ? h : 'garden'
}

/**
 * 顶层入口：一座园子、一册判词、一部原文。
 *
 * `scene` 挂在顶层，切走再切回来还停在原来那处院落；
 * 判词与检索按需渲染，首屏只加载地图。
 */
export default function App() {
  const [view, setView] = useState<ViewKey>(initialView)
  const [scene, setScene] = useState<Scene | null>(null)

  useEffect(() => {
    const url = view === 'garden' ? window.location.pathname : `#${view}`
    window.history.replaceState(null, '', url)
  }, [view])

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-paper">
      <header className="z-40 flex shrink-0 items-center gap-2 border-b border-ink/10 bg-paper-light/85 px-3 py-1.5 backdrop-blur">
        <span className="seal-badge h-5 w-5 text-[11px]">園</span>
        <h1 className="mr-1 hidden text-[12px] tracking-[0.3em] text-ink sm:block">大观园 · 臥遊</h1>

        <nav className="ml-auto flex items-center gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setView(t.key)}
              title={t.title}
              className={`flex items-center gap-1.5 rounded-sm px-2 py-1 text-[11px] tracking-[0.16em] transition ${
                view === t.key
                  ? 'bg-seal text-paper-light'
                  : 'text-ink-mute hover:bg-paper-light hover:text-ink-soft'
              }`}
            >
              <span className="text-[13px] leading-none">{t.seal}</span>
              <span className="hidden sm:inline">{t.title}</span>
            </button>
          ))}
        </nav>
      </header>

      <main className="relative min-h-0 flex-1 overflow-hidden">
        {view === 'garden' &&
          (scene ? (
            <GardenView scene={scene} onBack={() => setScene(null)} />
          ) : (
            <MapView onEnter={setScene} />
          ))}
        {view === 'panci' && <PanciView />}
        {view === 'search' && <SearchView />}
      </main>
    </div>
  )
}
