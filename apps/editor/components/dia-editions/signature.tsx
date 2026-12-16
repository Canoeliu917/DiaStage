import type { SyntheticEvent } from 'react'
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

function replay(event: SyntheticEvent<HTMLElement>) {
  const mark = event.currentTarget
  if (mark.hasAttribute('data-winding')) return
  mark.dataset.winding = ''
  const motion = mark.getAnimations({ subtree: true }).find(
    (animation) => animation instanceof CSSAnimation && animation.animationName === 'dia-gather',
  )
  const reset = () => mark.removeAttribute('data-winding')
  if (motion) void motion.finished.then(reset, reset)
  else reset()
}

export const signatureEvents = {
  onPointerEnter: replay,
  onFocus: replay,
  onClick: replay,
}

function Winding({ stacked = false }: { stacked?: boolean }) {
  return (
    <svg aria-hidden="true" className={stacked ? 'dia-winding tall' : 'dia-winding wide'}
      viewBox={stacked ? '0 0 291 190' : '0 0 545 122'}>
      <image href="/visual/ink-stage/zhitai.svg?v=inkcut" width="196" height="98"
        transform={stacked ? 'translate(57 4) scale(0.91)' : 'translate(3 15) scale(0.89)'} />
      <g transform={stacked ? 'translate(4 105) scale(0.69)' : 'translate(195 21) scale(0.847)'}>
        <image href={lettering.src} width="412" height="106" />
        <path className="dia-i-thread" d="M94 20C105 28 101 37 89 42C82 45 75 46 75 51Q75 56 83 55" fill="none"
          stroke="url(#gesture-ply) #b70b0e" strokeWidth="2.45" strokeLinecap="round"
          pathLength="100" strokeDasharray="100 102" strokeDashoffset="101" />
      </g>
    </svg>
  )
}

export function Signature() {
  return (
    <>
      <span lang="zh-CN">咫台</span>
      <Winding />
      <Winding stacked />
      <span lang="en">DiaStage</span>
    </>
  )
}
