'use client'

import { ArrowLeftRight, ChevronDown, PencilLine, RefreshCw, Shuffle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { type Dimension, dimensions } from './dimensions'
import cues from './pose-cues.json'
import { Duet } from './duet'
import styles from './training.module.css'
import deck from './training-deck.json'

const phases = [
  ['text', '读牌'],
  ['require', '上台要求'],
  ['review', '复盘观察'],
] as const
const families: Record<string, string> = {
  A: '物件出了错',
  B: '临时变动',
  C: '意外失控',
  D: '误会核实',
  E: '临别挽留',
  F: '失误补救',
  G: '机会分配',
}
type Card = (typeof deck.emotion)[number] & { family?: string }
type Hand = Record<Dimension, Card>
const pools: Record<Dimension, Card[]> = deck

function choices(dimension: Dimension, family?: string) {
  return pools[dimension].filter((card) => !card.family || card.family === family)
}

function parseHand(value?: string | null, previous?: Hand) {
  if (!value) return
  const ids = value.split(',')
  const event = deck.event.find((card) => card.id === ids[0])
  if (!event || (ids.length !== 6 && ids.length !== 1)) return

  const hand = {} as Hand
  for (const [index, [dimension]] of dimensions.entries()) {
    const available = choices(dimension, event.family)
    const id = ids[index] ?? previous?.[dimension].id
    const card = available.find((item) => item.id === id) ?? (ids.length === 1 && available[0])
    if (!card) return
    hand[dimension] = card
  }
  return hand
}

const sample = parseHand('E01,S01,G01,R01,P12,M10')!

function remember(hand: Hand, dimension: Dimension) {
  const ids = dimensions.map(([key]) => hand[key].id).join(',')
  const url = new URL(window.location.href)
  if (url.searchParams.get('hand') !== ids || (url.searchParams.get('dimension') ?? 'event') !== dimension) {
    url.searchParams.set('dimension', dimension)
    url.searchParams.set('hand', ids)
    window.history.replaceState(null, '', url)
  }
  try {
    sessionStorage.setItem('dia-cast-training', ids)
    sessionStorage.setItem('dia-duet', hand.event.id)
  } catch {
    // The URL still carries the complete hand when browser storage is unavailable.
  }
}

function pick<T>(pool: T[]) {
  return pool[Math.floor(Math.random() * pool.length)]!
}

export function Training({
  initialHand,
  initialDimension,
}: {
  initialHand?: string
  initialDimension: Dimension
}) {
  const [visible, setVisible] = useState(initialDimension)
  const [hand, setHand] = useState(() => parseHand(initialHand, sample) ?? sample)
  const [phase, setPhase] = useState<(typeof phases)[number][0]>('text')
  const [actors, setActors] = useState(['', ''])
  const [swapped, setSwapped] = useState(false)
  const [notice, setNotice] = useState('')
  const { event, goal, opponent } = hand
  const pose = hand[visible]
  const cue = cues[pose.id as keyof typeof cues]

  useEffect(() => {
    let saved: Hand | undefined
    try {
      saved = parseHand(sessionStorage.getItem('dia-cast-training'))
    } catch {
      // A shared hand is also usable in a private session.
    }
    const requested = initialHand || new URLSearchParams(window.location.search).get('hand')
    const next = requested ? parseHand(requested, saved ?? sample) : (saved ?? sample)
    if (!next) setNotice('手牌编号或情境组不匹配，已打开示范局。')
    setVisible(initialDimension)
    setHand(next ?? sample)
    remember(next ?? sample, initialDimension)
  }, [initialHand, initialDimension])

  function show(key: Dimension) {
    setVisible(key)
    remember(hand, key)
  }

  function deal(next: Hand, message: string, key: Dimension = visible) {
    setVisible(key)
    setHand(next)
    setNotice(message)
    remember(next, key)
  }

  function draw() {
    const first = pick(deck.event.filter((card) => card.id !== event.id))
    const next = { ...hand, event: first }
    for (const [key] of dimensions) {
      if (key !== 'event') next[key] = pick(choices(key, first.family))
    }
    setPhase('text')
    deal(next, `新一局，${first.title}。`)
  }

  function redraw(key: Dimension, label: string, id?: string) {
    const available = choices(key, event.family)
    const card = id
      ? available.find((item) => item.id === id)
      : pick(available.filter((item) => item.id !== hand[key].id))
    if (!card) return
    deal({ ...hand, [key]: card }, `${label}已换为「${card.title}」。`, key)
  }

  return (
    <section className={styles.training} aria-label="六维对戏">
      <header className={styles.header}>
        <h2>
          <small>{families[event.family!]}</small>
          {event.title}
        </h2>
        <div className={styles.actions}>
          <button type="button" onClick={() => deal(sample, '已恢复示范局。')}>
            示范局
          </button>
          <button type="button" className={styles.draw} onClick={draw}>
            <Shuffle size={16} aria-hidden="true" /> 再抽一局
          </button>
        </div>
      </header>

      <div className={styles.columns}>
        <div>
          <figure className={styles.figure}>
            <Duet id={pose.id} alt={cue} />
            <figcaption aria-live="polite">
              {cue}
            </figcaption>
            <div className={styles.views} role="group" aria-label="动作参考">
              {dimensions.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={key === visible}
                  onClick={() => show(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </figure>
          <div className={styles.bridge}>
            <button
              type="button"
              aria-pressed={swapped}
              onClick={() => {
                setSwapped(!swapped)
                setNotice('两位演员已交换任务，手牌不变。')
              }}
            >
              <ArrowLeftRight size={15} aria-hidden="true" /> 换位试演
            </button>
          </div>
          <ol className={styles.partners} aria-label="本轮人物关系">
            {[goal, opponent].map((card, side) => {
              const actor = swapped ? 1 - side : side
              const role = side ? '右侧对手' : '左侧主角'
              return (
                <li key={role}>
                  <label>
                    <span>{side ? '对手' : '主角'}</span>
                    <input
                      aria-label={`${role}的称呼`}
                      maxLength={16}
                      value={actors[actor]}
                      placeholder={`演员${actor ? '乙' : '甲'}的称呼`}
                      onChange={(e) => {
                        const next = [...actors]
                        next[actor] = e.target.value
                        setActors(next)
                      }}
                    />
                    <PencilLine size={14} aria-hidden="true" />
                  </label>
                  <h3>{card.title}</h3>
                  <p>{phase === 'text' ? card.require : card.text}</p>
                </li>
              )
            })}
          </ol>
        </div>

        <div className={styles.hand}>
          <div className={styles.reader}>
            <h3>六维手牌</h3>
            <div role="group" aria-label="读牌方式">
              {phases.map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={phase === mode}
                  onClick={() => setPhase(mode)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <p>沿用事件卡的情境和道具，再借用其他卡的动作、目标和关系。</p>
          <ol>
            {dimensions.map(([key, label]) => (
              <li key={key} data-card={hand[key].id}>
                <div className={styles.row}>
                  <span className={styles.number}>{hand[key].id}</span>
                  <label>
                    <span>{label}</span>
                    <select
                      value={hand[key].id}
                      aria-label={`选择${label}`}
                      onChange={(e) => redraw(key, label, e.target.value)}
                    >
                      {choices(key, event.family).map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={14} aria-hidden="true" />
                  </label>
                  <button
                    type="button"
                    aria-label={`换一张${label}`}
                    onClick={() => redraw(key, label)}
                  >
                    <RefreshCw size={13} aria-hidden="true" /> 换牌
                  </button>
                </div>
                <p>{hand[key][phase]}</p>
              </li>
            ))}
          </ol>
          <p className={styles.note}>
            {phase === 'text' && '前四张在同组内换牌，表演和情绪可独立换牌。'}
            {phase === 'require' && '以时空卡的时限为准。等触发情绪的事发生，再调整行动。'}
            {phase === 'review' && `先回答「${hand.practice.title}」的复盘问题，再换一张重演。`}
          </p>
        </div>
      </div>
      <span role="status" className="sr-only">
        {notice}
      </span>
    </section>
  )
}
