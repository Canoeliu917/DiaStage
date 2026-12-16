'use client'

import { useId, useLayoutEffect, useRef, useState } from 'react'

// The edge of the letter, the search field and the open palm share one strand.
export function PaperThread() {
  const ref = useRef<SVGSVGElement>(null)
  const yarn = useId()
  const [path, setPath] = useState('')

  useLayoutEffect(() => {
    const host = ref.current?.parentElement
    const heading = host?.querySelector('.motif-search-heading')
    const field = host?.querySelector('.motif-search-field')
    if (!host || !heading || !field) return

    const measure = () => {
      const origin = host.getBoundingClientRect()
      const relative = (element: Element) => {
        const box = element.getBoundingClientRect()
        return {
          left: box.left - origin.left,
          right: box.right - origin.left,
          top: box.top - origin.top,
          bottom: box.bottom - origin.top,
          width: box.width,
          height: box.height,
        }
      }
      const headingBox = relative(heading)
      const s = relative(field)
      // Convert points on the original ink drawings to the scale and baseline of each actor.
      const grip = (side: string, width: number, height: number, x: number, y: number) => {
        const style = getComputedStyle(heading, side)
        const boxWidth = Number.parseFloat(style.width)
        const scale = boxWidth / Math.max(width, height)
        const left =
          style.left === 'auto'
            ? headingBox.width - boxWidth - Number.parseFloat(style.right)
            : Number.parseFloat(style.left)
        return {
          x: headingBox.left + left + (boxWidth - width * scale) / 2 + x * scale,
          y: headingBox.bottom - Number.parseFloat(style.bottom) - (height - y) * scale,
        }
      }
      const envelope = grip('::before', 755, 710, 738, 189)
      const palm = grip('::after', 624, 762, 174, 213)
      const y = s.bottom - 1
      const inset = Math.min(32, s.height / 2)
      const left = s.left + inset
      const right = s.right - inset
      const slack = envelope.x > s.left ? 10 : 16
      const offer = envelope.x > s.left
        ? `C ${envelope.x} ${s.top - 12}, ${s.left - 5} ${s.top - 26}, ${s.left - 5} ${s.top + 22} Q ${s.left - 5} ${y + 1} ${left} ${y}`
        : `C ${envelope.x + 5} ${envelope.y + (y - envelope.y) * 0.7}, ${s.left - 44} ${y - 5}, ${left} ${y}`
      const turn = palm.x - Math.min(50, headingBox.width * 0.23)
      const stop = palm.x < s.right
        ? `Q ${s.right + 5} ${y + 1} ${s.right + 5} ${s.top + 22} C ${s.right + 5} ${s.top - 44}, ${turn} ${s.top - 8}, ${turn} ${s.top - 44} Q ${turn} ${palm.y + 20}, ${palm.x} ${palm.y}`
        : `C ${s.right + 45} ${y - 4}, ${palm.x - 28} ${palm.y + 75}, ${palm.x} ${palm.y}`
      setPath(
        `M ${envelope.x} ${envelope.y} ${offer} C ${left + s.width * 0.27} ${y + slack}, ${right - s.width * 0.27} ${y + slack}, ${right} ${y} ${stop}`,
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    for (const element of [host, heading, field]) observer.observe(element)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  return (
    <svg ref={ref} className="dia-paper-thread" aria-hidden="true" fill="none" strokeLinecap="round">
      <defs>
        <pattern id={yarn} width="30" height="4.5" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
          <image href="/visual/ink-stage/yarn.webp" width="30" height="4.5" preserveAspectRatio="none" />
        </pattern>
      </defs>
      {path && (
        <g>
          <path d={path} stroke="var(--dia-wool-edge)" strokeWidth="2.8" />
          <path d={path} stroke={`url(#${yarn})`} strokeWidth="2.5" />
          <path d={path} className="dia-thread-cue" pathLength="100" strokeWidth="2.1" />
        </g>
      )}
    </svg>
  )
}
