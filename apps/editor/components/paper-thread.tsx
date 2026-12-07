'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const sheetSelector = '.motif-home-space, .studio-workspace, .dia-scene-gallery, .photo-stage-page, .dia-account-page, .ds-document, .remote-voice-page'
const bindingSelector = '.motif-search-field, .ds-library-count, .photo-stage-header, .dia-account-card, .motif-contribute, .remote-voice-card, .ds-document article > section'

function routeAcrossSheet(sheet: HTMLElement) {
  const paper = sheet.getBoundingClientRect()
  const w = sheet.clientWidth, h = sheet.clientHeight
  if (!w || !h) return ''
  const stage = sheet.matches('.studio-workspace')
  const margin = stage ? 4 : Math.min(18, Math.max(5, w * .012))
  const right = w - margin
  const edge = (selector: string) => sheet.querySelector(selector)?.getBoundingClientRect()
  let d = `M ${margin} 0`
  if (stage) {
    const nav = edge('.studio-navigation')
    const y = Math.max(6, (nav?.bottom ?? paper.top + 44) - paper.top - 1)
    d += ` V ${y - 5} q 0 5 6 5 C ${w * .28} ${y - 2}, ${w * .71} ${y + 2}, ${right - 5} ${y} q 5 0 5 5`
    const plan = edge('.stage-overview-mini')
    if (plan && plan.width && plan.top - paper.top > y + 12) {
      const x = Math.max(w / 2, plan.left - paper.left + 2)
      const top = plan.top - paper.top - 1
      const bottom = Math.min(h - 12, plan.bottom - paper.top + 1)
      d += ` V ${top - 4} q 0 4 -4 4 H ${x + 4} q -4 0 -4 4 V ${bottom - 4} q 0 4 4 4 H ${right - 4} q 4 0 4 4`
    }
  } else {
    const field = edge('.motif-search-field')
    const binding = field ?? edge(bindingSelector)
    const head = edge('.motif-brand-lockup')
    if (head && binding && binding.top > head.bottom + 30 && w > 550) {
      const x = head.right - paper.left, y = head.bottom - paper.top + 5
      d += ` V ${y - 7} q 0 7 8 7 C ${x - 48} ${y - 2}, ${x + 6} ${y - 3}, ${x} ${y + 2} S ${margin + 7} ${y + 2}, ${margin} ${y + 16}`
    }
    const y = Math.min(h - 25, Math.max(18, binding
      ? (field || sheet.matches('.photo-stage-page') ? binding.bottom + 2 : binding.top - 2) - paper.top
      : 24))
    const x = Math.max(margin + 9, Math.min(w * .34, (binding?.left ?? paper.left + 30) - paper.left))
    const span = x - margin
    d += ` V ${y - Math.min(48, span * .28)}`
    if (span > 80) {
      const pulled = sheet.querySelector('.motif-search-field:focus-within') && !matchMedia('(prefers-reduced-motion: reduce)').matches
      const bend = pulled ? 7 : 16
      d += ` C ${margin} ${y + 10}, ${x - span * .33} ${y + bend}, ${x - span * .32} ${y - 3} S ${x - span * .69} ${y + 4}, ${x} ${y}`
    } else {
      d += ` Q ${margin} ${y} ${x} ${y}`
    }
    const turn = Math.min(right - 30, (binding?.right ?? paper.left + w * .8) - paper.left - 19)
    d += ` C ${x + (turn - x) * .3} ${y - 1.8}, ${x + (turn - x) * .75} ${y + 2}, ${turn} ${y}`
    if (field) {
      d += ` c 7 -.4 17 -11 11 -12 -6 -1 -12 14 -5 14`
    } else {
      d += ' c 3 0 6 -6 4 -7 -4 -2 -5 9 1 8 s 8 -8 5 -9 -5 10 2 9'
    }
    d += ` Q ${right} ${y - 1} ${right} ${y + 10}`
    const print = edge('.motif-ensemble-print')
    if (print && print.width && print.top - paper.top > y + 18) {
      // Tie the live strand to the crossing printed at (1148.6, 156.5) in the engraving.
      const narrow = matchMedia('(max-width: 700px)').matches
      const scale = print.width / (narrow ? 420 : 1440)
      const knotX = print.left - paper.left + (1148.6 - (narrow ? 965 : 0)) * scale
      const knotY = print.top - paper.top + (156.5 - (narrow ? 5 : 0)) * scale
      const edgeY = knotY - (right - knotX) * 128 / 470
      d += ` V ${edgeY - 7} q 0 7 -4 8 L ${knotX} ${knotY} c -5 2 -5 -5 -1 -5 s 1 5 4 6 Q ${right} ${knotY + 8} ${right} ${knotY + 34}`
    }
  }
  return d + ` V ${h - 14} q 0 6 -7 6 C ${w * .73} ${h - 9}, ${w * .27} ${h - 6}, ${margin + 5} ${h - 8} Q ${margin} ${h - 8} ${margin} ${h}`
}

function Strand({ sheet }: { sheet: HTMLElement }) {
  const id = useId()
  const path = useRef<SVGPathElement>(null)
  useLayoutEffect(() => {
    let frame = 0
    const draw = () => path.current?.setAttribute('d', routeAcrossSheet(sheet))
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    }
    const size = new ResizeObserver(schedule)
    const observeAnchors = () => {
      size.observe(sheet)
      sheet.querySelectorAll(`${bindingSelector}, .motif-search-area, .motif-header, .studio-navigation, .stage-overview-mini`).forEach((el) => size.observe(el))
      schedule()
    }
    const mounted = new MutationObserver(observeAnchors)
    mounted.observe(sheet, { childList: true })
    const editor = sheet.querySelector('.dia-editor')
    if (editor) mounted.observe(editor, { childList: true })
    observeAnchors()
    draw()
    sheet.addEventListener('focusin', schedule)
    sheet.addEventListener('focusout', schedule)
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      mounted.disconnect()
      sheet.removeEventListener('focusin', schedule)
      sheet.removeEventListener('focusout', schedule)
    }
  }, [sheet])

  return (
    <svg className="dia-paper-thread" aria-hidden="true" focusable="false">
      <defs>
        <path id={id} ref={path} />
        <pattern id={`${id}-ply`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
          <rect width="6" height="6" fill="var(--dia-wool-core)" />
          <path d="M1 0V6" stroke="var(--dia-wool-light)" strokeWidth="1.1" />
        </pattern>
      </defs>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <use href={`#${id}`} stroke="var(--dia-text)" strokeWidth="4" opacity=".13" transform="translate(.45 1.15)" />
        <use href={`#${id}`} stroke="var(--dia-wool-edge)" strokeWidth="3.1" />
        <use href={`#${id}`} stroke={`url(#${id}-ply)`} strokeWidth="1.9" />
      </g>
    </svg>
  )
}

export function PaperThread() {
  const pathname = usePathname()
  const [sheet, setSheet] = useState<HTMLElement | null>(null)
  useEffect(() => {
    function locate() {
      const host = document.querySelector<HTMLElement>(sheetSelector) ?? document.querySelector<HTMLElement>('main.motif-home')
      setSheet(host)
      return host
    }
    if (locate()) return
    // The stage shell can mount after its route has finished navigating.
    const waiting = new MutationObserver(() => { if (locate()) waiting.disconnect() })
    waiting.observe(document.body, { subtree: true, childList: true })
    return () => waiting.disconnect()
  }, [pathname])
  return sheet && createPortal(<Strand sheet={sheet} />, sheet)
}
