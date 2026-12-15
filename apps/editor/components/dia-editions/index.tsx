'use client'

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
} from 'react'
import type { SearchCategory } from '@/lib/diamotif-search/catalog'
import { type Edition, editions } from './settings'

const EditionContext = createContext<{ art: Edition; select: (id: Edition) => void }>({
  art: 'original',
  select: () => {},
})

export function EditionProvider({ children }: { children: ReactNode }) {
  const [art, setArt] = useState<Edition>('original')
  const apply = useCallback((id: Edition) => {
    const root = document.documentElement
    if (id === 'original') delete root.dataset.diaArt
    else root.dataset.diaArt = id
    setArt(id)
    try {
      sessionStorage.setItem('dia-art', id)
    } catch {
      // The URL still selects the edition when storage is disabled.
    }
  }, [])

  useLayoutEffect(() => {
    function restore() {
      const requested = new URLSearchParams(location.search).get('art')
      let saved = null
      try {
        saved = sessionStorage.getItem('dia-art')
      } catch {
        // Private tabs can block storage.
      }
      apply(editions.find(([id]) => id === (requested || saved))?.[0] ?? 'archive')
    }
    restore()
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [apply])

  function select(id: Edition) {
    const url = new URL(location.href)
    url.searchParams.set('art', id)
    window.history.replaceState(null, '', url)
    apply(id)
  }

  return <EditionContext.Provider value={{ art, select }}>{children}</EditionContext.Provider>
}

export function EditionPicker() {
  const { art, select } = useContext(EditionContext)
  return (
    <div className="dia-editions" role="group" aria-label="咫台首页画风">
      {editions.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={art === id} onClick={() => select(id)}>
          {name}
        </button>
      ))}
    </div>
  )
}

const slips = [
  ['scripts', '剧本', '剧作原文', 'chair', 11, 17, -5],
  ['venues', '剧场', '舞台空间', 'type', 27, 14, 3],
  ['people', '演职人员', '台前与幕后', 'hands', 49, 16, -2],
  ['knowledge', '戏剧知识', '词条与出处', 'lily', 72, 14, 4],
  ['events', '演出', '演出日程', 'bird', 89, 16, -4],
  ['festivals', '戏剧节', '节展单元', 'type', 16, 70, 4],
  ['videos', '演出影像', '完整演出', 'hands', 34, 69, -3],
  ['admissions', '招生', '院校简章', 'bird', 64, 70, 3],
  ['opportunities', '招募', '剧组与剧场', 'type', 84, 71, -4],
] as const

type Pick = (category: SearchCategory) => void

function Archive({ pick }: { pick: Pick }) {
  return (
    <div className="dia-wall">
      <svg aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none">
        <path d="M100 916 Q99 766 110 170 C147 346 234 319 270 140 Q348 408 490 160 Q589 374 720 140 C741 342 889 369 890 160 Q890 876 840 710 C818 953 658 919 640 700 Q510 975 340 690 Q238 1003 160 700 C126 689 98 268 110 170" />
        <path d="M107 170 Q85 489 160 700 Q201 901 212 566 M275 140 Q283 292 310 222 M490 160 Q490 317 460 289 M720 140 Q714 458 768 247 M890 160 Q951 743 840 710 L859 957 M340 690 Q320 831 332 887 M640 700 Q651 882 729 760" />
      </svg>
      {slips.map(([id, name, sub, stamp, x, y, turn], i) => (
        <button
          key={id}
          type="button"
          className="dia-slip"
          data-stamp={stamp}
          style={{ left: `${x}%`, top: `${y}%`, rotate: `${turn}deg` }}
          onClick={() => pick(id)}
          aria-label={`检索${name}`}
        >
          <i aria-hidden="true" />
          <span>
            <small>
              0{i + 1} / {sub}
            </small>
            {name}
          </span>
        </button>
      ))}
    </div>
  )
}

const marginalia = [
  ['停顿', '等一拍。'],
  ['潜台词', '他怕她读完。'],
  ['舞台调度', '退半步，再转身。'],
] as const

function Notes({ cue }: { cue: (term: string) => void }) {
  return (
    <div className="dia-manuscript">
      <div className="dia-leaf" aria-hidden="true" />
      <div className="dia-fragment">
        <small>第一场　门槛</small>
        <p>
          〔午后。门边一把空椅。〕
          <br />
          甲　有人托我带封信。
          <br />
          乙　先别进来。
        </p>
        <p>
          〔甲等了一会儿。〕
          <br />
          甲　你不拆开看看吗？
          <br />
          乙　你想让我现在读？
          <br />
          甲　我可以等。
        </p>
        <p>
          〔乙伸出手，又收了回去。〕
          <br />
          甲　那我先走了。
          <br />
          乙　把信留下。
        </p>
        <p>
          〔甲向门外退了半步。〕
          <br />
          　　门没有关。
        </p>
      </div>
      <div className="dia-margins">
        {marginalia.map(([term, note]) => (
          <button
            type="button"
            key={term}
            onClick={() => cue(term)}
            aria-label={`填入检索词${term}`}
          >
            <span>{note}</span>
            <em>{term} ↗</em>
          </button>
        ))}
      </div>
    </div>
  )
}

const marks = [
  ['scripts', '剧本', 'chair'],
  ['videos', '演出影像', 'camera'],
  ['knowledge', '戏剧知识', 'idea'],
  ['events', '演出', 'curtain'],
  ['opportunities', '招募', 'horn'],
  ['admissions', '院校招生', 'plane'],
  ['venues', '剧场', 'light'],
  ['festivals', '戏剧节', 'flag'],
] as const

export function EditionScene({ pick, cue }: { pick: Pick; cue: (term: string) => void }) {
  const { art } = useContext(EditionContext)
  if (art === 'original') return null
  return (
    <aside className="dia-scene" aria-label="戏剧检索快捷入口">
      {art === 'archive' ? (
        <Archive pick={pick} />
      ) : art === 'notes' ? (
        <Notes cue={cue} />
      ) : (
        <div className={art === 'score' ? 'dia-marks' : 'dia-ensemble'}>
          {marks.map(([id, name, stamp], i) => (
            <button key={id} type="button" data-stamp={stamp} onClick={() => pick(id)}>
              <i aria-hidden="true" />
              {art === 'score' && <small aria-hidden="true">0{i + 1}</small>}
              <span>{name}</span>
            </button>
          ))}
        </div>
      )}
    </aside>
  )
}
