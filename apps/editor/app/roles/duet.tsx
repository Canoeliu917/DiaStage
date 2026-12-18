'use client'

import { useEffect, useId, useRef } from 'react'
import styles from './duet.module.css'
import { mountThread } from './thread'

export async function loadScene(id: string, prefix: string, signal: AbortSignal) {
  const file = await fetch(`/visual/ink-stage/reel/${id}.svg`, { signal })
  if (!file.ok) throw new Error(`Scene ${id}: ${file.status}`)
  const xml = (await file.text()).replaceAll('hush', prefix + 'hush').replaceAll('crop' + id, prefix + 'crop' + id)
  const scene = new DOMParser().parseFromString(xml, 'image/svg+xml').querySelector('svg')!
  scene.querySelector('g[id]')?.removeAttribute('id')
  scene.querySelector('title')?.remove()
  return scene
}

export function Duet({ id, alt, x }: { id: string; alt: string; x?: number }) {
  const ref = useRef<SVGSVGElement>(null)
  const prefix = useId().replace(/[^a-z0-9]/gi, '')
  useEffect(() => {
    const svg = ref.current!
    const box = svg.querySelector('g')!
    const controller = new AbortController()
    const { signal } = controller
    let action: ReturnType<typeof mountThread> | undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      observer.disconnect()
      loadScene(id, prefix, signal).then(scene => {
        if (signal.aborted) return
        box.replaceChildren(...Array.from(scene.children))
        action = mountThread(svg, JSON.parse(scene.dataset.rig!))
      }).catch(error => {
        if (!signal.aborted) console.error(error)
      })
    }, { rootMargin: '260px' })
    observer.observe(svg)
    return () => {
      controller.abort()
      observer.disconnect()
      action?.destroy()
      box.replaceChildren()
      svg.removeAttribute('data-branch')
    }
  }, [id, prefix])
  return (
    <svg ref={ref} className={x === undefined ? styles.drawing : undefined}
      x={x} width={x === undefined ? undefined : 340} height={x === undefined ? undefined : 190}
      viewBox={x === undefined ? '-12 -4 364 198' : '0 0 340 190'} role="group" aria-label={alt} data-scene={id}>
      <g />
    </svg>
  )
}
