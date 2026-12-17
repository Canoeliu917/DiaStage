import Image from 'next/image'
import Link from 'next/link'
import { Atlas } from './atlas'
import { dimensions } from './dimensions'
import styles from './page.module.css'
import { Repertory } from './repertory'
import { Training } from './training'

export const metadata = { title: 'DiaGacha · 咫台 DiaStage' }

const versions = [
  ['training', '六维练习', '/roles'],
  ['company', '综合包', '/roles?mode=company'],
  ['poses', '动作图谱', '/roles?mode=poses'],
] as const

const studies = [
  [
    'offer',
    '递出',
    '前脚承重，胸口还留一只手',
    '毛线从贴胸的手绕到递信的手腕',
    '请对方接住，也允许对方不接。',
  ],
  [
    'hold',
    '止步',
    '手掌先停，肩和腰再后撤',
    '抬掌挡住来信，另一手扶稳门框',
    '给出边界，视线仍留在对方身上。',
  ],
  [
    'point',
    '指认',
    '膝盖抬起，指尖先越过重心',
    '一手收住线，另一手指明方向',
    '把问题指给对方，等他回应。',
  ],
  [
    'answer',
    '反问',
    '身体下沉，翻掌，另一手支撑',
    '翻掌放线，经过胸针，收在杖头',
    '站稳之后，给对方一个解释的机会。',
  ],
] as const

export default async function Roles({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; hand?: string; dimension?: string }>
}) {
  const { mode, hand, dimension } = await searchParams
  const selected = dimensions.find(([key]) => key === dimension)?.[0] ?? 'event'
  const current = versions.find(([key]) => key === mode)?.[0] ?? 'training'
  return (
    <main className={`dia-roles ${styles.page}`}>
      <header className={styles.top}>
        <Link href="/" className={styles.brand} aria-label="咫台首页">
          DiaStage <span>咫台</span>
        </Link>
        <h1>DiaGacha</h1>
        <nav aria-label="DiaGacha 视图">
          {versions.map(([key, name, path]) => (
            <Link key={key} href={path} aria-current={key === current ? 'page' : undefined}>
              {name}
            </Link>
          ))}
        </nav>
      </header>
      {current === 'poses' ? (
        <>
          <Atlas key={selected} dimension={selected} />
          <details className={styles.plates}>
            <summary>历史参考 · v60 动作原稿（封存）</summary>
            <p>看重心、看手，再看那根线牵动了什么。每种动作都可以由不同的人来演。</p>
            <div className={styles.studies}>
              {studies.map(([key, title, posture, yarn, beat], i) => (
                <article key={key} className={styles.study}>
                  <header>
                    <b>0{i + 1}</b>
                    <h3>{title}</h3>
                    <small>{key.toUpperCase()}</small>
                  </header>
                  <div className={styles.figure}>
                    <Image src={`/visual/ink-stage/v60/${key}.webp`} alt={posture} unoptimized fill />
                    <i
                      aria-hidden="true"
                      style={{ backgroundImage: `url(/visual/ink-stage/wool.svg#${key})` }}
                    />
                  </div>
                  <p>
                    <em>①</em>
                    {posture}
                  </p>
                  <p>
                    <em>②</em>
                    {yarn}
                  </p>
                  <footer>{beat}</footer>
                </article>
              ))}
            </div>
          </details>
        </>
      ) : current === 'company' ? (
        <Repertory initialHand={typeof hand === 'string' ? hand : undefined} />
      ) : (
        <Training initialDimension={selected} initialHand={typeof hand === 'string' ? hand : undefined} />
      )}
    </main>
  )
}
