import { ArrowUpRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { Duet } from './duet'
import styles from './page.module.css'
import { Repertory } from './repertory'
import { Training } from './training'
import deck from './training-deck.json'

export const metadata = { title: '人物关系 · 咫台 DiaStage' }

const versions = [
  ['training', '六维练习', '/roles'],
  ['company', '咫牌综合包', '/roles?mode=company'],
  ['poses', '动作图谱', '/roles?mode=poses'],
] as const

const studies = [
  [
    'offer',
    '递出',
    '前脚承重，胸口还留一只手',
    '信封向前，衣角向后',
    '请对方接住，也允许对方不接。',
  ],
  [
    'hold',
    '止步',
    '手掌先停，肩和腰再后撤',
    '从腰结放出一粗两细的弧线',
    '给出边界，视线仍留在对方身上。',
  ],
  [
    'point',
    '指认',
    '膝盖抬起，指尖先越过重心',
    '肩头收紧，两道斜线归向衣角',
    '把问题指给对方，等他回应。',
  ],
  [
    'answer',
    '反问',
    '身体下沉，翻掌，另一手支撑',
    '红杖落地，托住身体的偏移',
    '站稳之后，给对方一个解释的机会。',
  ],
] as const
const groups = ['失物认领', '临时换位', '共同交付', '误会核实', '临别挽留', '失误补救', '机会分配']
const gestures = [
  '指出细节 · 暂缓交还',
  '翻看内侧 · 对照凭据',
  '递出编号 · 俯身辨认',
  '抬脚欲过 · 示意稍候',
  '收步等待 · 标出顺位',
  '撑凳调整 · 提醒时限',
  '跪下系幕 · 扶稳框架',
  '指向实物 · 摊开清单',
  '托起模型 · 提醒交接',
  '对表 · 出示记录',
  '侧耳听取 · 补述条件',
  '确认一处 · 追问另一处',
  '挽留 · 转身欲走',
  '改指去向 · 护住包裹',
  '请求约定 · 犹豫回身',
  '挪动椅子 · 指回原位',
  '俯身查找 · 试探接头',
  '递出标记 · 扶住座面',
  '同时伸手 · 临界停顿',
  '呈交材料 · 近看条款',
  '放下凭条 · 举起记录',
]

function Plates() {
  return (
    <section className={styles.plates}>
      <h2>一根线，四种动作</h2>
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
      <h2>七组情境，二十一场对戏</h2>
      <p>选一场对戏，带着双方的任务去排练。换一个条件，试试动作在哪里改变。</p>
      {groups.map((name, i) => (
        <div className={styles.row} key={name}>
          <h3>
            <small>{String.fromCharCode(65 + i)}</small>
            {name}
          </h3>
          {deck.event.slice(i * 3, i * 3 + 3).map(({ id, title }, j) => (
            <Link key={id} href={`/roles?hand=${id}`} prefetch={false}>
              <Duet id={id} alt={gestures[i * 3 + j] ?? title} />
              <span>
                <small>{id}</small>
                {title}
                <ArrowUpRight size={16} />
              </span>
              <p>{gestures[i * 3 + j]}</p>
            </Link>
          ))}
        </div>
      ))}
    </section>
  )
}

export default async function Roles({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; hand?: string }>
}) {
  const { mode, hand } = await searchParams
  const current = versions.find(([key]) => key === mode)?.[0] ?? 'training'
  return (
    <main className={`dia-roles ${styles.page}`}>
      <header className={styles.top}>
        <Link href="/" className={styles.brand} aria-label="咫台首页">
          DiaStage <span>咫台</span>
        </Link>
        <h1>人物关系</h1>
        <nav aria-label="人物关系视图">
          {versions.map(([key, name, path]) => (
            <Link key={key} href={path} aria-current={key === current ? 'page' : undefined}>
              {name}
            </Link>
          ))}
        </nav>
      </header>
      {current === 'poses' ? (
        <Plates />
      ) : current === 'company' ? (
        <Repertory initialHand={typeof hand === 'string' ? hand : undefined} />
      ) : (
        <Training initialHand={typeof hand === 'string' ? hand : undefined} />
      )}
    </main>
  )
}
