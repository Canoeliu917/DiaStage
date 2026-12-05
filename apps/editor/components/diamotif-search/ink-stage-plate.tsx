'use client'

import { type PointerEvent, useEffect, useRef, useState } from 'react'

type Point = { x: number; y: number }
type Scene = 'confrontation' | 'threshold'
type YarnTarget = [number, number, string]
const targets: Record<Scene, [YarnTarget, ...YarnTarget[]]> = {
  threshold: [
    [0.55, 0.54, '信封'],
    [0.34, 0.48, '递信人的头'],
    [0.77, 0.52, '腰结'],
    [0.65, 0.86, '裙摆'],
    [0.95, 0.59, '门柱'],
    [0.67, 0.9, '门槛'],
  ],
  confrontation: [
    [0.28, 0.28, '皇冠'],
    [0.31, 0.35, '戴冠人的头'],
    [0.2, 0.53, '绶带'],
    [0.73, 0.48, '持杖人的头'],
    [0.85, 0.79, '手杖'],
  ],
}

function redAt(pixels: Uint8ClampedArray, i: number) {
  return (pixels[i] ?? 0) - Math.max(pixels[i + 1] ?? 0, pixels[i + 2] ?? 0)
}

function nearestFiber(image: ImageData, point: Point, radius: number): Point | null {
  let best = radius * radius + 1
  let hit: Point | null = null
  for (
    let y = Math.max(0, Math.floor(point.y - radius));
    y <= Math.min(image.height - 1, point.y + radius);
    y++
  ) {
    for (
      let x = Math.max(0, Math.floor(point.x - radius));
      x <= Math.min(image.width - 1, point.x + radius);
      x++
    ) {
      const distance = (x - point.x) ** 2 + (y - point.y) ** 2
      if (distance < best && redAt(image.data, (image.width * y + x) * 4) >= 36) {
        hit = { x, y }
        best = distance
      }
    }
  }
  return hit
}

function layer(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

// Separate the paper and the strand only under the fingertip. The compositor
// can then move the fiber without displacing adjoining pen strokes.
function pluck(image: ImageData, point: Point, overlay: HTMLCanvasElement) {
  const radius = Math.round(image.width * 0.065)
  const left = Math.max(0, point.x - radius)
  const top = Math.max(0, point.y - radius)
  const width = Math.min(image.width - left, point.x + radius - left + 1)
  const height = Math.min(image.height - top, point.y + radius - top + 1)
  const centerX = point.x - left
  const centerY = point.y - top
  const paper = layer(width, height),
    fiber = layer(width, height)
  const paperCtx = paper.getContext('2d'),
    fiberCtx = fiber.getContext('2d'),
    ctx = overlay.getContext('2d')
  if (!paperCtx || !fiberCtx || !ctx) return () => {}
  const paperPixels = paperCtx.createImageData(width, height)
  const thread = fiberCtx.createImageData(width, height)
  const nearest = new Int32Array(width * height).fill(-1)
  const queue: number[] = []
  let xx = 0,
    yy = 0,
    xy = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x
      const src = ((y + top) * image.width + x + left) * 4
      const alpha = Math.min(1, Math.max(0, (redAt(image.data, src) - 11) / 42))
      thread.data.set(image.data.subarray(src, src + 3), index * 4)
      thread.data[index * 4 + 3] = Math.round(alpha * 255)
      if (!alpha) {
        nearest[index] = index
        queue.push(index)
      } else {
        const dx = x - centerX,
          dy = y - centerY
        const weight = alpha * Math.max(0, 1 - (dx * dx + dy * dy) / (radius * 0.48) ** 2)
        xx += dx * dx * weight
        yy += dy * dy * weight
        xy += dx * dy * weight
      }
    }
  }
  function visit(next: number, from: number) {
    if (nearest[next] !== -1) return
    nearest[next] = nearest[from] ?? from
    queue.push(next)
  }
  for (const index of queue) {
    const x = index % width
    if (x > 0) visit(index - 1, index)
    if (x + 1 < width) visit(index + 1, index)
    if (index >= width) visit(index - width, index)
    if (index + width < nearest.length) visit(index + width, index)
  }
  for (const [i, neighbor] of nearest.entries()) {
    const p = neighbor < 0 ? i : neighbor
    const src = ((top + Math.floor(p / width)) * image.width + left + (p % width)) * 4
    paperPixels.data.set(image.data.subarray(src, src + 4), i * 4)
  }
  paperCtx.putImageData(paperPixels, 0, 0)
  fiberCtx.putImageData(thread, 0, 0)
  overlay.width = width
  overlay.height = height
  Object.assign(overlay.style, {
    left: (left / image.width) * 100 + '%',
    top: (top / image.height) * 100 + '%',
    width: (width / image.width) * 100 + '%',
    height: (height / image.height) * 100 + '%',
  })
  const feather = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius)
  feather.addColorStop(0, '#000')
  feather.addColorStop(0.45, '#000')
  feather.addColorStop(1, 'transparent')
  const normal = 0.5 * Math.atan2(2 * xy, xx - yy) + Math.PI / 2
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!reduced) navigator.vibrate?.(14)
  const start = performance.now(),
    duration = reduced ? 340 : 1040
  let frame = 0
  function draw(now: number) {
    if (!ctx) return
    const t = (now - start) / 1000
    ctx.clearRect(0, 0, width, height)
    if (now - start >= duration) return
    const offset = reduced ? 0 : radius * 0.15 * Math.sin(22 * t) * Math.exp(-4.3 * t)
    ctx.drawImage(paper, 0, 0)
    ctx.filter = 'brightness(' + (1 + 0.22 * Math.max(0, 1 - t / 0.34)) + ')'
    ctx.drawImage(fiber, offset * Math.cos(normal), offset * Math.sin(normal))
    ctx.filter = 'none'
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillStyle = feather
    ctx.fillRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'source-over'
    frame = requestAnimationFrame(draw)
  }
  draw(start)
  return () => {
    cancelAnimationFrame(frame)
    ctx.clearRect(0, 0, width, height)
  }
}

export function InkStagePlate({ src, alt, scene }: { src: string; alt: string; scene: Scene }) {
  const img = useRef<HTMLImageElement>(null),
    overlay = useRef<HTMLCanvasElement>(null)
  const pixels = useRef<ImageData | null>(null)
  const stop = useRef<(() => void) | null>(null)
  const press = useRef<{ id: number; x: number; y: number } | null>(null)
  const [selected, setSelected] = useState(0)
  const [notice, setNotice] = useState('')
  const anchors = targets[scene]
  const [u, v, label] = anchors[selected] ?? anchors[0]
  useEffect(() => {
    pixels.current = null
    return () => stop.current?.()
  }, [src])
  function read() {
    if (!img.current?.naturalWidth) return null
    if (!pixels.current) {
      const canvas = layer(
        720,
        Math.round((720 * img.current.naturalHeight) / img.current.naturalWidth),
      )
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return null
      ctx.drawImage(img.current, 0, 0, canvas.width, canvas.height)
      pixels.current = ctx.getImageData(0, 0, canvas.width, canvas.height)
    }
    return pixels.current
  }
  function activate(point: Point, tolerance: number, name = '红绒线') {
    const image = read()
    if (!image || !overlay.current) return
    const hit = nearestFiber(image, point, tolerance)
    if (!hit) return
    stop.current?.()
    stop.current = pluck(image, hit, overlay.current)
    setNotice('已轻拨' + name)
  }
  function finishPointer(event: PointerEvent<HTMLButtonElement>) {
    const start = press.current
    press.current = null
    if (
      !start ||
      start.id !== event.pointerId ||
      Math.hypot(event.clientX - start.x, event.clientY - start.y) > 11
    )
      return
    const image = read(),
      box = event.currentTarget.getBoundingClientRect()
    if (!image || !box.width || !box.height) return
    const scale = image.width / box.width
    activate(
      {
        x: (event.clientX - box.left) * scale,
        y: ((event.clientY - box.top) * image.height) / box.height,
      },
      (event.pointerType === 'touch' ? 6 : 3) * scale,
    )
  }
  return (
    <button
      type="button"
      className="ink-stage-plate"
      aria-label={alt + '。轻拨红绒线，方向键选择部位，回车或空格轻拨。'}
      onPointerDown={(e) => {
        if (e.isPrimary && e.button === 0)
          press.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
      }}
      onPointerCancel={() => {
        press.current = null
      }}
      onPointerUp={finishPointer}
      onKeyDown={(e) => {
        const step =
          e.key === 'ArrowLeft' || e.key === 'ArrowUp'
            ? -1
            : e.key === 'ArrowRight' || e.key === 'ArrowDown'
              ? 1
              : 0
        if (step) {
          e.preventDefault()
          const next = (selected + step + anchors.length) % anchors.length
          setSelected(next)
          setNotice('选中' + (anchors[next] ?? anchors[0])[2])
        }
      }}
      onClick={(e) => {
        if (e.detail === 0) {
          const image = read()
          if (image)
            activate({ x: u * image.width, y: v * image.height }, image.width * 0.07, label)
        }
      }}
    >
      {/* Native pixels allow the interaction to sample the same file that the visitor sees. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={img}
        src={src}
        width={1254}
        height={1254}
        alt=""
        draggable={false}
        decoding="async"
      />
      <canvas ref={overlay} />
      <span
        className="ink-stage-spot"
        aria-hidden="true"
        style={{ left: u * 100 + '%', top: v * 100 + '%' }}
      />
      <span className="sr-only" aria-live="polite">
        {notice}
      </span>
    </button>
  )
}
