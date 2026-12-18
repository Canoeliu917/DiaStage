import { useId, useLayoutEffect, useRef } from 'react'
import lettering from './diastage.svg'

export function ThreadInk() {
  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        <filter id="rehearsal-negative" colorInterpolationFilters="sRGB">
          <feColorMatrix values="-.18 -.86 0 0 1  -1.36 .32 0 0 1  -1.36 0 .32 0 1  0 0 0 1 0" />
        </filter>
        <pattern id="gesture-ply" width="23" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-28) scale(.68)">
          <image href="/visual/ink-stage/yarn.webp" width="23" height="4" preserveAspectRatio="none" />
        </pattern>
        <linearGradient id="dia-light-pool" x1="75%" y1="0%" x2="30%" y2="100%">
          <stop stopColor="#b70b0e" stopOpacity=".85" />
          <stop offset="1" stopColor="#b70b0e" stopOpacity=".1" />
        </linearGradient>
      </defs>
    </svg>
  )
}

// The thread passes behind the i, crosses its face and slips through the g.
function threadAt(t: number) {
  const lift = Math.sin(t * Math.PI)
  const x = 148 + 246 * t
  const y = 89 + 4 * t + 6 * lift
  return {
    back: `M93 ${19 - 9 * t} C${115 + 8 * lift} ${39 - 14 * t} 68 ${34 - 8 * t} 74 ${55 - 8 * t}`,
    front: `M74 ${55 - 8 * t} C78 ${65 - 8 * t} 107 ${44 - 9 * t} 100 ${60 - 7 * t}
      C96 ${70 - 7 * t} 78 79 85 87 C${94 + 41 * t} ${102 + 13 * t + 12 * lift} ${x - 26 - 63 * t} ${y - 4 - 8 * t - 8 * lift} ${x} ${y}`,
  }
}

const resting = threadAt(0)

function bindSignature(mark: HTMLElement) {
  const lamp = mark.closest('.motif-search-heading')?.querySelector('.dia-house-switch')
  const hero = mark.tagName === 'BUTTON'
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const off = new AbortController()
  const listen = { signal: off.signal }
  const letters = Array.from(mark.querySelectorAll('.dia-winding'), svg => ({
    back: svg.querySelector('.dia-i-back')!,
    front: svg.querySelector('.dia-i-front')!,
    dot: svg.querySelector('.dia-i-nod')!,
    stem: svg.querySelector('.dia-i-bow')!,
    door: svg.querySelector('.dia-door-wing')!,
    depth: svg.querySelector('.dia-door-depth')!,
  }))
  let frame = 0
  let amount = 0
  let drag: { id: number; x: number; start: number } | undefined

  function draw(value: number) {
    amount = value
    const { back, front } = threadAt(value)
    for (const { back: behind, front: crossing, dot, stem, door, depth } of letters) {
      const reveal = value * value * (3 - 2 * value)
      door.setAttribute('transform', `translate(13 0) scale(${1 - .78 * reveal} 1) translate(-13 0)`)
      depth.setAttribute('opacity', String(reveal))
      behind.setAttribute('d', back)
      crossing.setAttribute('d', front)
      dot.setAttribute('transform', `translate(${2 * value} ${-9 * value}) rotate(${220 * value} 88 16)`)
      stem.setAttribute('transform', `rotate(${3.2 * value} 88 79)`)
    }
  }

  function play() {
    if (reduce.matches || drag || frame) return
    const start = performance.now()
    const from = Math.asin(Math.sqrt(amount)) / Math.PI
    const step = (now: number) => {
      const t = Math.min(1, from + Math.max(0, now - start) / (hero ? 1860 : 1200))
      draw(t === 1 ? 0 : Math.sin(Math.PI * t) ** 2)
      frame = t < 1 ? requestAnimationFrame(step) : 0
    }
    frame = requestAnimationFrame(step)
  }
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
  }

  mark.addEventListener('pointerenter', play, listen)
  mark.addEventListener('focus', play, listen)
  mark.addEventListener('click', play, listen)
  lamp?.addEventListener('click', play, listen)
  mark.addEventListener('dia-pivot', event => {
    if (reduce.matches || drag) return
    stop()
    draw((event as CustomEvent<number>).detail)
  }, listen)
  if (hero) {
    mark.addEventListener('pointerdown', e => {
      if (e.button || !e.isPrimary || reduce.matches) return
      stop()
      mark.setPointerCapture(e.pointerId)
      drag = { id: e.pointerId, x: e.clientX, start: amount }
    }, listen)
    mark.addEventListener('pointermove', e => {
      if (drag?.id !== e.pointerId) return
      draw(Math.min(1, Math.max(0, drag.start + (e.clientX - drag.x) / (mark.clientWidth * .29))))
    }, listen)
    mark.addEventListener('lostpointercapture', () => {
      drag = undefined
      play()
    }, listen)
  }
  const entrance = lamp ? setTimeout(play, 460) : undefined
  return () => {
    off.abort()
    stop()
    clearTimeout(entrance)
  }
}

function Winding({ stacked = false }: { stacked?: boolean }) {
  const id = useId()
  return (
    <svg aria-hidden="true" className={stacked ? 'dia-winding tall' : 'dia-winding wide'}
      viewBox={stacked ? '0 0 291 190' : '0 0 545 122'}>
      <image href="/visual/ink-stage/zhitai.svg?v=inkcut" width="196" height="98"
        transform={stacked ? 'translate(57 4) scale(0.91)' : 'translate(3 15) scale(0.89)'} />
      <g transform={stacked ? 'translate(4 105) scale(0.69)' : 'translate(195 21) scale(0.847)'}>
        <defs>
          <image id={id} href={`${lettering.src}#bare`} width="412" height="106" />
          <clipPath id={`${id}-word`}><path d="M0 0H71V106H0ZM104 0H412V106H104Z" /></clipPath>
          <clipPath id={`${id}-stem`}><rect x="71" y="28" width="33" height="54" /></clipPath>
          <clipPath id={`${id}-eye`}><rect x="305" y="81" width="25" height="25" /></clipPath>
          <clipPath id={`${id}-dot`}><rect x="71" width="33" height="28" /></clipPath>
        </defs>
        <use href={`#${id}`} clipPath={`url(#${id}-word)`} />
        <path className="dia-door-depth" fill="#9d9a97" opacity="0" d="M14 17L27 23L26 69L14 74Z" />
        <path className="dia-door-wing" fill="#151412" d="M13 16L27 23L26 69L12 77Z" />
        <g fill="none" strokeLinecap="round" stroke="url(#gesture-ply) #b70b0e" strokeWidth="2.75">
          <path className="dia-i-back" d={resting.back} />
          <g className="dia-i-bow">
            <use href={`#${id}`} clipPath={`url(#${id}-stem)`} stroke="none" />
          </g>
          <path className="dia-i-front" d={resting.front} />
          <use href={`#${id}`} clipPath={`url(#${id}-eye)`} stroke="none" />
          <g className="dia-i-nod" stroke="none">
            <use href={`#${id}`} clipPath={`url(#${id}-dot)`} />
          </g>
        </g>
      </g>
    </svg>
  )
}

export function Signature() {
  const label = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => bindSignature(label.current!.parentElement!), [])
  return (
    <>
      <span ref={label} lang="zh-CN">咫台</span>
      <Winding />
      <Winding stacked />
      <span lang="en">DiaStage</span>
    </>
  )
}
