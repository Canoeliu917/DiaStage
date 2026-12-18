'use client'

import { useId, useLayoutEffect, useRef } from 'react'
import { loadScene } from '@/app/roles/duet'
import { mountDance } from '@/app/roles/thread'

export function PaperThread() {
  const ref = useRef<SVGSVGElement>(null)
  const id = useId().replace(/[^a-z0-9]/gi, '')

  useLayoutEffect(() => {
    const svg = ref.current!
    const controller = new AbortController()
    let action: ReturnType<typeof mountDance> | undefined
    loadScene('G20', id, controller.signal).then(scene => {
      if (!controller.signal.aborted) action = mountDance(svg, scene, svg.parentElement!)
    }).catch(error => {
      if (!controller.signal.aborted) console.error(error)
    })
    return () => {
      controller.abort()
      action?.destroy()
    }
  }, [id])

  return <svg ref={ref} id={id} className="dia-paper-thread" role="group" aria-label="给我八拍" />
}
