'use client'

import { ChevronDown, RefreshCw, Shuffle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Duet } from './duet'
import styles from './repertory.module.css'
import deck from './repertory-cards.json'

// V39 active IDs, V57 game-v57.html: collisionDataV55, guides and roleSourcesV39.
const dimensions = ['剧目', '主演', '配角', '风格体系', '导演手法', '环境'] as const
type Dimension = (typeof dimensions)[number]
type Card = (typeof deck.cards)[Dimension][number]
type Hand = Record<Dimension, Card>

const poses = [
  ['E01', '伸手与护住', /护住|拿回|交还|认领|争夺|拦阻|保护|遮住|推回|握在|仍在自己手中/],
  ['E02', '并排辨认', /辨认|认出|区分|相似|外表|外貌|认错|对照|同一姿态|比对|镜子|分辨/],
  ['E03', '指向差异', /指认|指控|逐项|一一|编号|证据|线索|差异|调查材料|举给|看画/],
  ['E04', '协商换位', /交换|换位|调换|换房|换景|换人|商量|安排|劝告|讨价还价/],
  ['E05', '准备与等候', /准备|上场|等候|等人|候场|先后登场|守候|等待|等对方|迟疑|等自己|停住|迎接/],
  ['E06', '抢回一拍', /催促|紧迫|加快|加速|节拍|节奏|急忙|倒计时|击鼓|急切|紧张/],
  ['E07', '合力稳住', /扶住|一起|靠近|接近|支撑|协助|帮助|共同|握住|鼓励|相触|包扎|求援|束缚/],
  ['E08', '对照与补记', /清点|笔记|账本|账单|记录|账目|漏掉|清单|欠账|履历|笔录/],
  ['E09', '交接与接手', /接过|交接|递交|交到|交出|递出|送到|传递|接回|送向|收下|交付|递给/],
  ['E10', '核对经过', /时间|钟声|昨天|先后|当年|过去|经过|回忆|往事|小时候|旧事|回想|旧物|记忆/],
  [
    'E11',
    '追问半句',
    /证人|追问|盘问|解释|回答|复述|转述|追查|试探|半句|欲言又止|询问|问清|通报|讲述|辩护|谈话/,
  ],
  ['E12', '确认改动', /核对|重新|删改|更改|改口|划掉|重写|重演|重复|改动|改写|反复|修改/],
  ['E13', '临门挽留', /离开|告别|离去|挡在|留下|门边|叫住|留住|门口|入口|门外|关门|听见脚步|拦住/],
  [
    'E14',
    '转身与回望',
    /带走|回头|去向|回望|出门|出走|转身|行李|逃走|转向|引路|下落|回避|转过|来回|向屋外|回过头/,
  ],
  [
    'E15',
    '等一个答复',
    /承诺|答复|约定|答应|兑现|契约|合约|保证|誓言|忠诚|愿望|回应|希望|预言|理想/,
  ],
  [
    'E16',
    '指回原位',
    /摆正|位置|重新摆|原地|原处|错开|搬椅|放回|正中|摆好|放下|整理|整顿|理齐|铺好/,
  ],
  ['E17', '寻找缺件', /寻找|修理|缺失|少了|遗失|丢失|找回|修补|空缺|缺口|修复/],
  ['E18', '重新标记', /姓名|名字|标记|记号|称呼|身份|边界|签名|界线|归属|标识|换装/],
  ['E19', '争取一席', /席位|座位|空位|让座|空椅|争取|占据|名额|椅子/],
  ['E20', '等待许可', /许可|同意|允许|权利|禁令|拒绝|批准|条件|资格|求情|命令|法令|禁止|坚持|判决/],
  ['E21', '商定先后', /顺序|轮流|次序|轮到|谁先|排队|打断|轮换|排在|轮番|通行/],
] as const

function sketch(hand: Hand) {
  let best: (typeof poses)[number] = poses[6]
  let highest = 0
  let cue = ''
  const order: Dimension[] = ['主演', '配角', '剧目', '风格体系', '导演手法', '环境']
  for (const pose of poses) {
    let score = 0
    let first = ''
    for (const dim of order) {
      const match = hand[dim].action.match(pose[2])
      if (!match) continue
      first ||= match[0]
      score += dim === '主演' || dim === '配角' ? 3 : 1
    }
    if (score > highest) {
      best = pose
      highest = score
      cue = first
    }
  }
  return { id: best[0], label: best[1], cue }
}

function parseHand(raw?: string | null) {
  const ids = raw?.split(',')
  if (ids?.length !== dimensions.length) return
  const hand = {} as Hand
  for (const dim of dimensions) {
    const card = deck.cards[dim].find((entry) => ids.includes(entry.id))
    if (!card) return
    hand[dim] = card
  }
  return hand
}

function deal(old?: Hand, slot?: Dimension) {
  const hand = {} as Hand
  for (const dim of dimensions) {
    if (old && slot && dim !== slot) {
      hand[dim] = old[dim]
      continue
    }
    const pool = deck.cards[dim].filter((entry) => entry.id !== old?.[dim].id)
    hand[dim] = pool[Math.floor(Math.random() * pool.length)]!
  }
  return hand
}

function pair(hand: Hand, a: Dimension, b: Dimension) {
  const left = hand[a]
  const right = hand[b]
  const direct = deck.combos.find(
    ({ ids }) => ids.length === 2 && ids.includes(left.id) && ids.includes(right.id),
  )
  const theme = deck.themes.find(
    (rule) =>
      (rule.left.includes(left.id) && rule.right.includes(right.id)) ||
      (rule.left.includes(right.id) && rule.right.includes(left.id)),
  )
  const guide = deck.guides.find((rule) => rule.a === a && rule.b === b)!
  const matched = direct ?? theme
  return (
    <li className={styles.relation} key={a + b}>
      <div className={styles.pair}>
        <span>
          {a} {left.origin}
        </span>
        <span>
          {b} {right.origin}
        </span>
        <div className={styles.names}>
          <strong>{left.name}</strong>
          <i aria-hidden="true" />
          <strong>{right.name}</strong>
        </div>
        <p>{left.action}</p>
        <p>{right.action}</p>
      </div>
      <div className={styles.prompt}>
        <span>
          {left.work && left.work === right.work
            ? '同一原作 · '
            : left.work && right.work
              ? '跨作 · '
              : ''}
          {direct ? '双卡联想' : theme ? '主题联想' : '试排提问'}
        </span>
        <h3>{matched?.title ?? guide.title}</h3>
        <p>{matched?.event.replace(/^(跨作|创作)联想：/, '') ?? guide.question}</p>
      </div>
    </li>
  )
}

function remember(hand: Hand) {
  const ids = dimensions.map((dim) => hand[dim].id).join(',')
  const url = new URL(window.location.href)
  if (url.searchParams.get('mode') !== 'company' || url.searchParams.get('hand') !== ids) {
    url.searchParams.set('mode', 'company')
    url.searchParams.set('hand', ids)
    window.history.replaceState(null, '', url)
  }
  try {
    sessionStorage.setItem('dia-cast-company', ids)
    sessionStorage.setItem('dia-duet', sketch(hand).id)
  } catch {
    // Storage is optional when sharing by URL.
  }
}

export function Repertory({ initialHand }: { initialHand?: string }) {
  const [hand, setHand] = useState(() => parseHand(initialHand))
  const [notice, setNotice] = useState('')
  const pose = hand && sketch(hand)

  function select(next: Hand) {
    setHand(next)
    setNotice('')
    remember(next)
  }

  useEffect(() => {
    const requested = initialHand || new URLSearchParams(window.location.search).get('hand')
    let next = parseHand(requested)
    setNotice(requested && !next ? '这组编号未能配齐六个维度，已重新选牌。' : '')
    if (!requested) {
      try {
        next = parseHand(sessionStorage.getItem('dia-cast-company'))
      } catch {
        // Private windows can block storage. The URL is sufficient to replay a hand.
      }
    }
    next ??= deal()
    setHand(next)
    remember(next)
  }, [initialHand])

  if (!hand || !pose) return <p role="status">正在选取六张卡…</p>

  const { 剧目: play, 主演: lead, 配角: support, 环境: space } = hand
  const samePair = lead.work && lead.work === support.work
  const samePlay = samePair && lead.work === play.id && (!space.work || space.work === play.id)
  const extras = deck.guides.filter(
    ({ a, b }) =>
      !(a === '主演' && b === '配角') &&
      !(a === '剧目' && b === '环境') &&
      !(a === '风格体系' && b === '导演手法'),
  )
  const active = new Map(dimensions.map((dim) => [hand[dim].id, hand[dim].name]))
  const trios = deck.combos.filter(
    ({ ids }) => ids.length === 3 && ids.every((id) => active.has(id)),
  )

  return (
    <section className={styles.repertory} aria-label="DiaGacha 综合包">
      {notice && (
        <p role="status" className={styles.note}>
          {notice}
        </p>
      )}
      <div className={styles.spread}>
        <figure className={styles.figure}>
          <div className={styles.label}>
            <span>双人试排</span>
            <span>{samePlay ? '同作人物' : samePair ? '同作人物 · 跨作改编' : '跨作相遇'}</span>
          </div>
          <Duet id={pose.id} alt={pose.cue ? `${pose.label}，从「${pose.cue}」借姿态` : pose.label} />
          <figcaption><strong>{pose.label}</strong></figcaption>
        </figure>

        <div className={styles.hand}>
          <div className={styles.heading}>
            <h2>本场手牌</h2>
            <button onClick={() => select(deal(hand))} type="button">
              <Shuffle size={16} aria-hidden="true" /> 重抽六张
            </button>
          </div>
          {dimensions.map((dim, index) => (
            <div key={dim} className={styles.slot} data-card={hand[dim].id}>
              <label>
                <span>0{index + 1}</span> {dim}
                <select
                  aria-label={dim}
                  value={hand[dim].id}
                  onChange={(event) => {
                    const card = deck.cards[dim].find((c) => c.id === event.target.value)
                    if (card) select({ ...hand, [dim]: card })
                  }}
                >
                  {deck.cards[dim].map((card) => (
                    <option key={card.id} value={card.id}>
                      {card.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </label>
              <button
                type="button"
                aria-label={`只换${dim}`}
                title={`只换${dim}`}
                onClick={() => select(deal(hand, dim))}
              >
                <RefreshCw size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.heading}>
        <h2>关系与入戏</h2>
        <span aria-live="polite">
          《{play.name}》 · {lead.name} 与 {support.name}
        </span>
      </div>
      <p className={styles.note}>按卡面动作试排，保留各自的身体与表达条件。跨作组合为排练设想。</p>
      {trios.map((rule) => (
        <div key={rule.title} className={styles.trio}>
          <span>{rule.ids.map((id) => active.get(id)).join(' × ')}</span>
          <strong>{rule.title}</strong> {rule.event}
        </div>
      ))}
      <ul>
        {pair(hand, '主演', '配角')}
        {pair(hand, '剧目', '环境')}
        {pair(hand, '风格体系', '导演手法')}
      </ul>
      <details>
        <summary>其余 {extras.length} 组关系</summary>
        <ul>{extras.map(({ a, b }) => pair(hand, a as Dimension, b as Dimension))}</ul>
      </details>
    </section>
  )
}
