import { useEffect, useRef } from 'react'
import { loadScene } from '@/app/roles/duet'
import { mountFoyer } from '@/app/roles/thread'

export function Players() {
  const ref = useRef<SVGGElement>(null)
  useEffect(() => {
    const box = ref.current!
    const controller = new AbortController()
    let clear: (() => void) | undefined
    loadScene('foyer', '', controller.signal).then(scene => {
      if (controller.signal.aborted) return
      box.replaceChildren(...Array.from(scene.children))
      clear = mountFoyer(box)
    }).catch(error => {
      if (!controller.signal.aborted) console.error(error)
    })
    return () => {
      controller.abort()
      clear?.()
      box.replaceChildren()
    }
  }, [])
  return <g ref={ref} fill="none" strokeLinecap="round" strokeLinejoin="round" />
}
