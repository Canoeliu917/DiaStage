'use client'

import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react'
import Link from 'next/link'
import { useRef, useState } from 'react'
import styles from './atlas.module.css'
import { type Dimension, dimensions } from './dimensions'
import { Duet } from './duet'
import cues from './pose-cues.json'
import deck from './training-deck.json'

const cue = (id: string) => cues[id as keyof typeof cues]

export function Atlas({ dimension }: { dimension: Dimension }) {
  const viewer = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(0)
  const plates = deck[dimension]
  const current = plates[index]!
  const hand = dimensions.map(([key]) => deck[key][index]!.id).join(',')
  const turn = (delta: number) => setIndex((i) => (i + delta + plates.length) % plates.length)

  return (
    <section className={styles.atlas} aria-labelledby="atlas-heading">
      <header>
        <h2 id="atlas-heading">动作图谱</h2>
        <p>六个维度，126 幅动作小稿。选一幅，试演同一瞬间的两种意图。</p>
      </header>
      <nav aria-label="动作维度">
        {dimensions.map(([key, title]) => (
          <Link
            key={key}
            href={`/roles?mode=poses&dimension=${key}`}
            aria-current={dimension === key ? 'page' : undefined}
            scroll={false}
          >
            {title}
          </Link>
        ))}
      </nav>
      <ol className={styles.grid}>
        {plates.map(({ id, title }, i) => (
          <li key={id}>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`${id} ${title}，查看动作`}
              onClick={() => {
                setIndex(i)
                viewer.current?.showModal()
              }}
            >
              <Duet id={id} alt={cue(id)} />
              <strong>
                <small>{id}</small>
                {title}
                <ArrowUpRight size={17} aria-hidden />
              </strong>
              <span>{cue(id)}</span>
            </button>
          </li>
        ))}
      </ol>
      <dialog
        ref={viewer}
        aria-labelledby="study-title"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') turn(-1)
          if (e.key === 'ArrowRight') turn(1)
        }}
      >
        <button
          type="button"
          className={styles.close}
          aria-label="关闭动作稿"
          onClick={() => viewer.current?.close()}
        >
          <X size={22} aria-hidden />
        </button>
        <article aria-live="polite">
          <h3 id="study-title">
            <small>{current.id}</small>
            {current.title}
          </h3>
          <Duet key={current.id} id={current.id} alt={cue(current.id)} />
          <p className={styles.direction}>{cue(current.id)}</p>
          <details key={`notes-${current.id}`}>
            <summary>排练提示</summary>
            <p><b>{current.where}</b> · {current.pair}</p>
            <p>{current.text}</p>
            <p><b>道具</b>{current.lead}</p>
            <p><b>再演</b>{current.require}</p>
            <p><b>观察</b>{current.review}</p>
          </details>
        </article>
        <footer>
          <button type="button" onClick={() => turn(-1)}><ArrowLeft size={16} />上一幅</button>
          <Link prefetch={false} href={`/roles?dimension=${dimension}&hand=${hand}`}>
            带入练习<ArrowUpRight size={16} />
          </Link>
          <button type="button" onClick={() => turn(1)}>下一幅<ArrowRight size={16} /></button>
        </footer>
      </dialog>
    </section>
  )
}
