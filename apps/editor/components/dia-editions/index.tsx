'use client'

import type { SearchCategory } from '@/lib/diamotif-search/catalog'
import { Gesture } from './animated-marks'
import { Players } from './players'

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

export function ResultMark({ category }: { category: SearchCategory }) {
  const mark = marks.find(([id]) => id === category)
  if (!mark) return null
  return (
    <strong className="dia-result-mark" data-stamp={mark[2]}>
      <Gesture key={mark[2]} stamp={mark[2]} />
      {mark[1]}
    </strong>
  )
}

export function EditionScene({ pick }: { pick: (category: SearchCategory) => void }) {
  return (
    <aside className="dia-scene" aria-label="戏剧检索快捷入口">
      <div className="dia-ensemble">
        {marks.map(([id, name, stamp]) => (
          <button key={id} type="button" data-stamp={stamp} onClick={() => pick(id)}>
            <Gesture stamp={stamp} />
            <span>{name}</span>
          </button>
        ))}
      </div>
    </aside>
  )
}

export function Rehearsal({ blackout, onToggle }: { blackout: boolean; onToggle: () => void }) {
  const cue = blackout ? '开灯，回到日场' : '关灯，切到夜场'
  return (
    <div className="dia-rehearsal-stage">
      <svg
        id="dia-rehearsal"
        className="dia-rehearsal"
        viewBox="0 0 1000 198"
        role="group"
        aria-label="四人小剧场，喊话、斜拉、立景、落笔"
      >
        <Players />
      </svg>
      <button type="button" className="dia-rehearsal-switch" onClick={onToggle} aria-pressed={blackout}
        title={cue} aria-label={cue} aria-controls="dia-rehearsal" />
    </div>
  )
}
