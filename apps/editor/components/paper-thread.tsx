'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const sheetSelector =
  '.motif-home-space, .studio-workspace, .dia-scene-gallery, .photo-stage-page, .dia-account-page, .ds-document, .remote-voice-page'
const bindingSelector =
  '.motif-search-field, .ds-library-count, .photo-stage-header, .dia-account-card, .motif-contribute, .remote-voice-card, .ds-document article > section'

interface Box {
  left: number
  right: number
  top: number
  bottom: number
  width: number
  height: number
}

interface Point {
  x: number
  y: number
}

interface HomeScene {
  envelope: Point
  palm: Point
  fold: number
  headerBottom: number
  withArtwork: boolean
  sideMargin: number
}

interface ThreadSegment {
  plane: 'bg' | 'fg'
  d: string
  isHero: boolean
  piercePoints?: Point[]
  ink?: string
}

interface SheetMetrics {
  w: number
  h: number
  maxScroll: number
  stage: boolean
  isHome: boolean
  followMargin: boolean
  expanded: boolean
  margin: number
  right: number
  studioNavY: number
  plan: Box | null
  search: Box | null
  stageCards: Box[]
  results: Box | null
  scene: HomeScene | null
  glossary: Box | null
  footer: Box | null
}

const MAX_BG_SLOTS = 7
const MAX_FG_SLOTS = 6

function measureSheet(sheet: HTMLElement): SheetMetrics | null {
  const paper = sheet.getBoundingClientRect()
  const w = sheet.clientWidth
  const h = sheet.clientHeight
  if (!w || !h) return null

  const stage = sheet.matches('.studio-workspace')
  const isHome = sheet.matches('.motif-home-space')
  const margin = stage ? 4 : Math.min(22, Math.max(8, w * 0.016))
  const right = w - margin

  const toBox = (el: Element | null): Box | null => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    if (!r.width && !r.height) return null
    return {
      left: r.left - paper.left,
      right: r.right - paper.left,
      top: r.top - paper.top,
      bottom: r.bottom - paper.top,
      width: r.width,
      height: r.height,
    }
  }

  const navBox = stage ? toBox(sheet.querySelector('.studio-navigation')) : null
  const studioNavY = Math.max(6, (navBox?.bottom ?? 44) - 1)
  const plan = stage ? toBox(sheet.querySelector('.stage-overview-mini')) : null

  const searchArea = sheet.querySelector('.motif-search-area')
  const expanded = searchArea?.getAttribute('data-expanded') === 'true'

  const stageCards: Box[] = []
  sheet.querySelectorAll('[data-thread-anchor^="stage-"]').forEach((el) => {
    const b = toBox(el)
    if (b) stageCards.push(b)
  })

  let scene: HomeScene | null = null
  const heading = sheet.querySelector('.motif-search-heading')
  const headingBox = toBox(heading)
  const front = toBox(sheet.querySelector('.motif-search-front'))
  if (heading && headingBox && front && !expanded) {
    // The locked v60 cutouts are displayed at their original proportions, aligned center/bottom.
    const grip = (side: string, width: number, height: number, x: number, y: number): Point => {
      const style = getComputedStyle(heading, side)
      const boxWidth = Number.parseFloat(style.width)
      const scale = Math.min(boxWidth / width, Number.parseFloat(style.height) / height)
      const left =
        style.left === 'auto'
          ? headingBox.width - boxWidth - Number.parseFloat(style.right)
          : Number.parseFloat(style.left)
      return {
        x: headingBox.left + left + (boxWidth - width * scale) / 2 + x * scale,
        y: headingBox.bottom - Number.parseFloat(style.bottom) - (height - y) * scale,
      }
    }
    const manuscript = toBox(sheet.querySelector('.dia-manuscript'))
    scene = {
      envelope: grip('::before', 755, 710, 738, 192),
      palm: grip('::after', 624, 762, 598, 99),
      fold: front.bottom,
      headerBottom: toBox(sheet.querySelector('.motif-header'))?.bottom ?? 0,
      withArtwork: !!sheet.querySelector('.dia-scene'),
      sideMargin: manuscript && manuscript.right < headingBox.left ? manuscript.right + 18 : 0,
    }
  }

  return {
    w,
    h,
    maxScroll: Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
    stage,
    isHome,
    followMargin:
      sheet.matches('.dia-account-page, .dia-scene-gallery, .photo-stage-page, .ds-document') ||
      !!sheet.querySelector('.motif-contribute'),
    expanded,
    margin,
    right,
    studioNavY,
    plan,
    search: toBox(
      sheet.querySelector('.motif-search-field') ?? sheet.querySelector(bindingSelector),
    ),
    stageCards,
    results: expanded ? toBox(sheet.querySelector('.motif-results')) : null,
    scene,
    glossary: toBox(sheet.querySelector('.motif-footer-terms')),
    footer: toBox(sheet.querySelector('.motif-footer')),
  }
}

function buildSpatialSegments(m: SheetMetrics): ThreadSegment[] {
  const { w, h, margin, right } = m
  const segments: ThreadSegment[] = []

  // 3D 舞台工作区：克制的边缘中景引线，不遮挡画布
  if (m.stage) {
    const y = m.studioNavY
    let d = `M ${margin} 0 V ${y - 5} q 0 5 6 5 C ${w * 0.28} ${y - 2}, ${w * 0.71} ${y + 2}, ${right - 5} ${y} q 5 0 5 5`
    if (m.plan && m.plan.top > y + 12) {
      const px = Math.max(w / 2, m.plan.left + 2)
      const pt = m.plan.top - 1
      const pb = Math.min(h - 12, m.plan.bottom + 1)
      d += ` V ${pt - 4} q 0 4 -4 4 H ${px + 4} q -4 0 -4 4 V ${pb - 4} q 0 4 4 4 H ${right - 4} q 4 0 4 4`
    }
    d += ` V ${h - 14} q 0 6 -7 6 C ${w * 0.73} ${h - 9}, ${w * 0.27} ${h - 6}, ${margin + 5} ${h - 8} Q ${margin} ${h - 8} ${margin} ${h}`
    segments.push({ plane: 'bg', d, isHero: true })
    return segments
  }

  // 其他内页（照片复原、剧目库、登录、投稿等）：简洁前后景穿插
  if (!m.isHome || !m.search) {
    const sy = m.search ? m.search.bottom + 2 : 76
    const sx = m.search ? Math.max(margin + 18, m.search.left) : margin + 24
    const ex = m.search ? Math.min(right - 18, m.search.right) : right - 24
    const gutter = sx > w / 2 ? sx - 28 : margin
    segments.push({
      plane: 'bg',
      isHero: true,
      d: m.followMargin
        ? `M ${gutter} 0 C ${gutter + 3} ${sy * 0.3}, ${gutter - 3} ${sy * 0.7}, ${gutter} ${sy - 20} Q ${gutter} ${sy} ${sx} ${sy}`
        : `M ${margin + 20} 0 C ${margin + 20} ${sy * 0.45}, ${sx - 28} ${sy - 20}, ${sx + 18} ${sy}`,
    })
    segments.push({
      plane: 'fg',
      isHero: true,
      d: `M ${sx} ${sy} C ${sx + (ex - sx) * 0.35} ${sy + 3}, ${sx + (ex - sx) * 0.65} ${sy - 1}, ${ex} ${sy}`,
      piercePoints: [
        { x: sx + 4, y: sy },
        { x: ex - 4, y: sy },
      ],
    })
    segments.push({
      plane: 'bg',
      isHero: true,
      d: m.followMargin
        ? `M ${ex} ${sy} C ${right} ${sy}, ${right - 3} ${sy + (h - sy) * 0.2}, ${right} ${h}`
        : `M ${ex - 18} ${sy} C ${Math.min(right, ex + 44)} ${sy + 18}, ${right - 12} ${h * 0.55}, ${right - 22} ${h}`,
    })
    return segments
  }

  const s = m.search
  const sy = s.bottom - 1
  const cap = Math.min(34, s.height * 0.52)
  const edge = s.right - cap
  const scene = m.scene
  const start = scene ? s.left + cap : edge - Math.min(154, s.width * 0.29)

  if (scene) {
    const { palm, headerBottom } = scene
    const top = scene.withArtwork
      ? palm.y - (w < 1100 ? 15 : 43)
      : Math.min(palm.y - 12, headerBottom + Math.max(12, (palm.y - headerBottom) * 0.25))
    const lintel = palm.x - (scene.withArtwork ? Math.min(112, w * 0.09) : Math.min(174, w * 0.18))
    const tilt = Math.min(24, (palm.y - top) * 0.22)
    const jamb = Math.min(right - 2, Math.max(palm.x, s.right + 9))
    segments.push({
      plane: 'bg',
      isHero: true,
      d: [
        `M ${lintel} ${top + tilt} q -4 3 -4 -1 c 1 -4 7 -6 7 -3 q -1 4 -4 4`,
        `Q ${(lintel + palm.x) / 2} ${top + tilt * 0.58} ${palm.x - 10} ${top + 1.3}`,
      ].join(' '),
      ink: [
        `M ${lintel + 8} ${top + tilt + 9} L ${palm.x - 8} ${top + 8} l -8 3 Z`,
        `M ${palm.x - 8} ${top + 8} q 0 22 -2 ${(palm.y - top) * 0.7} l -1 4 Z`,
        `M ${palm.x - 19} ${top + 19} l -23 7 24 -5 -1 15 Z`,
      ].join(' '),
    })
    segments.push({
      plane: 'fg',
      isHero: true,
      d: `M ${palm.x - 10} ${top + 1.3} q 5 -0.5 8 -3 c 4 -4 6 -1 3 2 c -4 4 -8 3 -4 -1 c 5 -5 9 0 5 3 q -2 2 -2 9`,
    })
    segments.push({
      plane: 'bg',
      isHero: true,
      d: [
        `M ${palm.x} ${top + 11.3} Q ${palm.x + 2} ${(top + palm.y) / 2} ${palm.x} ${palm.y}`,
        `C ${palm.x} ${palm.y + 16}, ${jamb} ${sy - 18}, ${jamb} ${sy - 2}`,
        `Q ${jamb} ${sy + 9} ${edge} ${sy}`,
      ].join(' '),
    })
  }
  segments.push({
    plane: 'fg',
    isHero: true,
    d: `M ${edge} ${sy} C ${edge - (edge - start) * 0.28} ${sy + 2.6}, ${start + (edge - start) * 0.3} ${sy - 0.8}, ${start} ${sy}`,
    piercePoints: [
      { x: start, y: sy },
      { x: edge, y: sy },
    ],
  })

  if (scene) {
    const { envelope, fold } = scene
    const turnX = right - Math.min(120, w * 0.14)
    const turnY = fold - Math.min(scene.withArtwork ? 54 : 96, (fold - sy) * 0.38)
    const loop = Math.min(44, w * 0.045, Math.max(10, (turnY - sy) * 0.16))
    const foot = Math.max(margin + loop + 5, w * 0.09, scene.sideMargin + loop)
    const floor = turnY - Math.min(scene.withArtwork ? 19 : 42, (turnY - sy) * 0.15)
    const wing = Math.max(margin, Math.min(envelope.x - 12, s.left - 8))
    const aisle = scene.sideMargin || margin + (foot - margin) * 0.18
    const stitch = Math.min(9, w * 0.017)
    const step = Math.min(103, w * 0.13)
    const stepY = floor + loop * 0.48
    segments.push({
      plane: 'bg',
      isHero: true,
      d: [
        `M ${start} ${sy} C ${s.left + 5} ${sy + 2}, ${s.left - 2} ${sy - 2}, ${s.left - 4} ${sy - cap * 0.55}`,
        `C ${wing} ${sy - cap}, ${wing} ${envelope.y + 35}, ${envelope.x - 2} ${envelope.y + stitch}`,
      ].join(' '),
    })
    segments.push({
      plane: 'fg',
      isHero: true,
      d: `M ${envelope.x - 2} ${envelope.y + stitch} Q ${envelope.x + 1} ${envelope.y + 2} ${envelope.x} ${envelope.y} Q ${envelope.x - 2} ${envelope.y + 2} ${envelope.x - stitch} ${envelope.y + stitch * 0.55}`,
    })
    segments.push({
      plane: 'bg',
      isHero: true,
      d: [
        `M ${envelope.x - stitch} ${envelope.y + stitch * 0.55}`,
        `C ${envelope.x - (envelope.x - aisle) * 0.55} ${envelope.y + 13}, ${aisle} ${envelope.y + 18}, ${aisle} ${envelope.y + Math.min(72, (sy - envelope.y) * 0.42)}`,
        `C ${aisle - 3} ${floor - loop * 1.9}, ${foot - loop * 1.4} ${floor - loop * 1.1}, ${foot} ${floor}`,
        `c ${loop * 0.55} ${loop * 0.85} ${loop * 1.4} ${-loop * 0.7} ${loop * 0.74} ${-loop * 0.62}`,
        `c ${-loop * 0.68} ${loop * 0.12} ${-loop * 1.36} ${loop * 1.1} ${loop * 0.7} ${loop * 0.65}`,
        `C ${w * 0.34} ${floor - loop}, ${turnX - w * 0.24} ${turnY}, ${turnX} ${turnY}`,
        `Q ${right - 4} ${turnY} ${right - 4} ${fold}`,
      ].join(' '),
      ink: [
        `M ${foot - loop} ${stepY + 2} q ${step * 0.46} -2 ${step} -4 l -8 2 Z`,
        `M ${foot - loop + step} ${stepY - 2} l -1 7 11 -1 -12 3 Z`,
        `M ${foot - loop + step * 0.38} ${stepY + 12} l ${step * 0.95} -4 -11 2 Z`,
      ].join(' '),
    })
  }

  // 【搜索结果展开态】：切入结果区左侧做连续装订线，保证阅读零干扰
  if (m.expanded && m.results) {
    const r = m.results
    const rx = Math.max(r.left / 2, r.left - 22)
    const outer = Math.min(right, s.right + 54)
    const seam = r.top - 10
    segments.push({
      plane: 'bg',
      isHero: true,
      d: [
        `M ${edge} ${sy} Q ${outer} ${sy} ${outer} ${sy + 38}`,
        `C ${outer} ${seam - 28}, ${outer} ${seam}, ${r.right - 14} ${seam}`,
        `C ${w * 0.62} ${seam + 4}, ${w * 0.32} ${seam - 4}, ${rx + 12} ${seam}`,
        `Q ${rx} ${seam} ${rx} ${r.top + 3}`,
        `C ${rx - 8} ${r.top + r.height * 0.35}, ${rx + 8} ${r.top + r.height * 0.7}, ${rx} ${r.bottom}`,
      ].join(' '),
    })
    return segments
  }

  if (!scene || m.stageCards.length !== 3) return segments
  const isThreeColStage = Math.abs(m.stageCards[0]!.top - m.stageCards[2]!.top) < 24
  const c0 = m.stageCards[0]! // 01 从剧本起台（左）
  const c1 = m.stageCards[1]! // 02 照片复原舞台（中，充当遮挡景片）
  const c2 = m.stageCards[2]! // 03 空白舞台推演（右）
  const y2 = c2.top + 18
  const y1 = c1.top + 22
  const y0 = c0.top + 18
  const entryX = isThreeColStage ? c1.right - 5 : c2.left + 5
  const entryY = isThreeColStage ? y1 : y2
  const exitX = isThreeColStage ? c1.left + 5 : c0.right - 5
  const exitY = isThreeColStage ? y1 : y0

  const { fold } = scene
  segments.push({
    plane: 'bg',
    isHero: false,
    d: `M ${right - 4} ${fold} C ${right - 4} ${(fold + y2) / 2}, ${right - 4} ${y2}, ${c2.right - 5} ${y2}`,
  })

  // FG：在 03 右缘破纸而出，轻柔浮于 03 上沿前方，跨过间隙扎入 02 右缘
  segments.push({
    plane: 'fg',
    isHero: false,
    d: [
      `M ${c2.right - 5} ${y2}`,
      `C ${c2.left + c2.width * 0.65} ${y2 - 8}, ${c2.left + c2.width * 0.25} ${y2 + 9}, ${entryX} ${entryY}`,
    ].join(' '),
    piercePoints: [
      { x: c2.right - 5, y: y2 },
      { x: entryX, y: entryY },
    ],
  })

  // BG：从同一对针脚穿过不透明的纸片 02 背面。
  segments.push({
    plane: 'bg',
    isHero: false,
    d: isThreeColStage
      ? `M ${entryX} ${entryY} Q ${c1.left + c1.width * 0.5} ${y1 + 10} ${exitX} ${exitY}`
      : `M ${entryX} ${entryY} C ${c1.left + 8} ${c1.bottom}, ${c1.right - 8} ${c1.top}, ${exitX} ${exitY}`,
  })

  // FG：从 02 左缘破纸而出，以微垂绒线浮跨 01 前方
  segments.push({
    plane: 'fg',
    isHero: false,
    d: `M ${exitX} ${exitY} Q ${c0.left + c0.width * 0.5} ${y0 + 5} ${c0.left + 5} ${y0}`,
    piercePoints: [
      { x: exitX, y: exitY },
      { x: c0.left + 5, y: y0 },
    ],
  })

  if (m.footer && m.glossary) {
    const fy = m.footer.top - 1
    const knot = Math.max(margin + 36, m.glossary.left + 26)
    segments.push({
      plane: 'bg',
      isHero: false,
      d: `M ${c0.left + 5} ${y0} C ${margin} ${y0}, ${margin} ${fy - 28}, ${margin} ${fy - 8} Q ${margin} ${fy} ${margin + 12} ${fy} H ${knot - 16}`,
    })
    segments.push({
      plane: 'fg',
      isHero: false,
      d: `M ${knot - 16} ${fy} c 5 0 10 -1 14 -5 c 5 -6 -2 -8 -5 -2 c -4 8 6 12 10 5 c 3 -5 -4 -7 -6 -2 c -1 4 7 5 15 1`,
    })
  }

  return segments
}

function StitchMask({ pathId }: { pathId: string }) {
  return (
    <mask id={`${pathId}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
      <use
        id={`${pathId}-reveal`}
        href={`#${pathId}`}
        stroke="white"
        strokeWidth="20"
        fill="none"
      />
    </mask>
  )
}

function DualPlaneStrand({ sheet }: { sheet: HTMLElement }) {
  const uid = useId()
  const sceneryInk = useRef<SVGPathElement>(null)
  const bgPathsRef = useRef<(SVGPathElement | null)[]>([])
  const fgPathsRef = useRef<(SVGPathElement | null)[]>([])
  const bgGroupsRef = useRef<(SVGGElement | null)[]>([])
  const fgGroupsRef = useRef<(SVGGElement | null)[]>([])

  useLayoutEffect(() => {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

    let metrics: SheetMetrics | null = null
    let disposed = false

    interface SlotRange {
      groupEl: SVGGElement
      reveal: SVGUseElement
      maskUrl: string
      start: number
      end: number
      mode?: 'hidden' | 'partial' | 'full'
    }
    let orderedSlots: SlotRange[] = []
    let scrollLength = 0
    let measureFrame = 0
    let scrollFrame = 0

    const applyScrollStitch = () => {
      if (!metrics || !orderedSlots.length) return
      const reduced = reducedMotionQuery.matches
      const { maxScroll } = metrics
      const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 1
      const drawn = reduced || maxScroll <= 40 ? scrollLength : scrollLength * progress ** 0.84

      for (const slot of orderedSlots) {
        const mode = drawn <= slot.start ? 'hidden' : drawn >= slot.end - 0.5 ? 'full' : 'partial'
        if (mode !== slot.mode) {
          slot.mode = mode
          slot.groupEl.style.opacity = mode === 'hidden' ? '0' : '1'
          if (mode === 'partial') slot.groupEl.setAttribute('mask', slot.maskUrl)
          else slot.groupEl.removeAttribute('mask')
        }
        if (mode === 'partial') slot.reveal.style.strokeDashoffset = String(slot.end - drawn)
      }
    }

    const recompute = () => {
      measureFrame = 0
      metrics = measureSheet(sheet)
      if (!metrics) return
      const currentSegments = buildSpatialSegments(metrics)
      const ink = currentSegments
        .map((segment) => segment.ink)
        .filter(Boolean)
        .join(' ')
      sceneryInk.current?.setAttribute('d', ink)

      for (let i = 0; i < MAX_BG_SLOTS; i++) {
        bgPathsRef.current[i]?.setAttribute('d', '')
        if (bgGroupsRef.current[i]) bgGroupsRef.current[i]!.style.display = 'none'
      }
      for (let i = 0; i < MAX_FG_SLOTS; i++) {
        fgPathsRef.current[i]?.setAttribute('d', '')
        if (fgGroupsRef.current[i]) fgGroupsRef.current[i]!.style.display = 'none'
      }

      let bgIdx = 0
      let fgIdx = 0
      orderedSlots = []
      scrollLength = 0

      for (const seg of currentSegments) {
        const isBg = seg.plane === 'bg'
        const idx = isBg ? bgIdx++ : fgIdx++
        const pathEl = isBg ? bgPathsRef.current[idx] : fgPathsRef.current[idx]
        const groupEl = isBg ? bgGroupsRef.current[idx] : fgGroupsRef.current[idx]
        const reveal = pathEl?.ownerSVGElement?.getElementById(
          `${pathEl.id}-reveal`,
        ) as SVGUseElement | null
        if (!pathEl || !groupEl || !reveal) continue

        groupEl.style.display = ''
        pathEl.setAttribute('d', seg.d)
        groupEl.querySelectorAll('ellipse').forEach((hole, i) => {
          const point = seg.piercePoints?.[i]
          hole.style.display = point ? '' : 'none'
          if (point) {
            hole.setAttribute('cx', String(point.x))
            hole.setAttribute('cy', String(point.y))
          }
        })
        if (seg.isHero) {
          groupEl.style.opacity = '1'
          groupEl.removeAttribute('mask')
          continue
        }
        const len = Math.max(1, pathEl.getTotalLength())
        reveal.style.strokeDasharray = String(len)
        orderedSlots.push({
          groupEl,
          reveal,
          maskUrl: `url(#${pathEl.id}-mask)`,
          start: scrollLength,
          end: scrollLength + len,
        })
        scrollLength += len
      }

      applyScrollStitch()
    }

    const scheduleMeasure = () => {
      if (!disposed && !measureFrame) measureFrame = requestAnimationFrame(recompute)
    }

    const onScroll = () => {
      if (scrollFrame || !orderedSlots.length || reducedMotionQuery.matches) return
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0
        applyScrollStitch()
      })
    }

    const size = new ResizeObserver(scheduleMeasure)
    const anchors = [
      bindingSelector,
      '.motif-search-area',
      '.motif-search-heading',
      '.motif-header',
      '.motif-stage-ribbon',
      '.motif-results',
      '.motif-search-front',
      '.dia-scene',
      '.dia-manuscript',
      '.motif-footer-terms',
      '.motif-footer',
      '[data-thread-anchor]',
      '.studio-navigation',
      '.stage-overview-mini',
    ].join(', ')
    const observeAnchors = () => {
      size.disconnect()
      size.observe(sheet)
      size.observe(document.body)
      for (const el of sheet.querySelectorAll(anchors)) size.observe(el)
    }
    const mounted = new MutationObserver((changes) => {
      if (
        changes.some(
          (change) =>
            change.type === 'attributes' ||
            [...change.addedNodes, ...change.removedNodes].some(
              (el) => el instanceof Element && (el.matches(anchors) || el.querySelector(anchors)),
            ),
        )
      ) {
        observeAnchors()
        scheduleMeasure()
      }
    })
    mounted.observe(sheet, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-expanded', 'open'],
    })
    observeAnchors()
    recompute()
    document.fonts?.ready.then(scheduleMeasure)

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', scheduleMeasure, { passive: true })
    reducedMotionQuery.addEventListener('change', applyScrollStitch)

    return () => {
      disposed = true
      cancelAnimationFrame(measureFrame)
      cancelAnimationFrame(scrollFrame)
      size.disconnect()
      mounted.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', scheduleMeasure)
      reducedMotionQuery.removeEventListener('change', applyScrollStitch)
    }
  }, [sheet])

  const bgSlots = Array.from({ length: MAX_BG_SLOTS }, (_, i) => i)
  const fgSlots = Array.from({ length: MAX_FG_SLOTS }, (_, i) => i)

  return (
    <>
      {/* 远景层（BG）：位于标题、线稿人物与不透明白卡纸背后，线径略细且带轻微景深柔焦 */}
      <svg className="dia-paper-thread dia-paper-thread--bg" aria-hidden="true" focusable="false">
        <defs>
          {bgSlots.map((i) => (
            <path
              key={i}
              id={`${uid}-bg-${i}`}
              ref={(el) => {
                bgPathsRef.current[i] = el
              }}
            />
          ))}
          {bgSlots.map((i) => (
            <StitchMask key={i} pathId={`${uid}-bg-${i}`} />
          ))}
          <pattern id={`${uid}-bg-ply`} width="24" height="3.5" patternUnits="userSpaceOnUse">
            <image
              href="/visual/ink-stage/yarn.webp"
              width="24"
              height="3.5"
              preserveAspectRatio="none"
            />
          </pattern>
        </defs>
        <path ref={sceneryInk} fill="var(--dia-text)" opacity=".78" />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {bgSlots.map((i) => (
            <g
              key={i}
              ref={(el) => {
                bgGroupsRef.current[i] = el
              }}
            >
              <use
                href={`#${uid}-bg-${i}`}
                stroke="var(--dia-wool-edge)"
                strokeWidth="2.4"
                opacity=".66"
              />
              <use href={`#${uid}-bg-${i}`} stroke={`url(#${uid}-bg-ply)`} strokeWidth="1.9" />
            </g>
          ))}
        </g>
      </svg>

      {/* 近景层（FG）：破纸浮于前端，线径更饱满、绒毛须边清晰、带浮空纸面投影 */}
      <svg className="dia-paper-thread dia-paper-thread--fg" aria-hidden="true" focusable="false">
        <defs>
          {fgSlots.map((i) => (
            <path
              key={i}
              id={`${uid}-fg-${i}`}
              ref={(el) => {
                fgPathsRef.current[i] = el
              }}
            />
          ))}
          {fgSlots.map((i) => (
            <StitchMask key={i} pathId={`${uid}-fg-${i}`} />
          ))}
          <pattern id={`${uid}-fg-ply`} width="30" height="4.5" patternUnits="userSpaceOnUse">
            <image
              href="/visual/ink-stage/yarn.webp"
              width="30"
              height="4.5"
              preserveAspectRatio="none"
            />
          </pattern>
        </defs>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {fgSlots.map((i) => (
            <g
              key={i}
              ref={(el) => {
                fgGroupsRef.current[i] = el
              }}
            >
              <ellipse rx="3.2" ry="1.8" fill="var(--dia-text)" opacity=".18" />
              <ellipse rx="3.2" ry="1.8" fill="var(--dia-text)" opacity=".18" />
              <use
                href={`#${uid}-fg-${i}`}
                stroke="var(--dia-text)"
                strokeWidth="4"
                opacity=".10"
                transform="translate(0 1.3)"
              />
              <use href={`#${uid}-fg-${i}`} stroke="var(--dia-wool-edge)" strokeWidth="3.6" />
              <use href={`#${uid}-fg-${i}`} stroke={`url(#${uid}-fg-ply)`} strokeWidth="3" />
            </g>
          ))}
        </g>
      </svg>
    </>
  )
}

export function PaperThread() {
  const pathname = usePathname()
  const [sheet, setSheet] = useState<HTMLElement | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: Navigation replaces the portal host.
  useEffect(() => {
    function locate() {
      const host =
        document.querySelector<HTMLElement>(sheetSelector) ??
        document.querySelector<HTMLElement>('main.motif-home')
      setSheet(host)
      return host
    }
    if (locate()) return
    const waiting = new MutationObserver(() => {
      if (locate()) waiting.disconnect()
    })
    waiting.observe(document.body, { subtree: true, childList: true })
    return () => waiting.disconnect()
  }, [pathname])
  return sheet && createPortal(<DualPlaneStrand sheet={sheet} />, sheet)
}
