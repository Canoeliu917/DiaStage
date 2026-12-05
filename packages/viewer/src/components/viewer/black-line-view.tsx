import { sceneRegistry, useLiveTransforms } from '@pascal-app/core'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { NoToneMapping, type Object3D } from 'three'
import { createBlackLineScene } from '../../lib/black-line-scene'
import useViewer from '../../store/use-viewer'

export function BlackLineView({ paper = false }: { paper?: boolean }) {
  const { gl, scene, camera } = useThree()
  const display = useMemo(() => createBlackLineScene(paper), [paper])
  useEffect(() => {
    gl.domElement.dataset.viewStyle = paper ? 'ink-paper' : 'black-line'
    return () => {
      display.dispose()
      delete gl.domElement.dataset.viewStyle
    }
  }, [display, gl, paper])
  // After live transforms and contact feedback have settled for this frame.
  useFrame(() => {
    const viewer = useViewer.getState()
    const selected = new Set<Object3D>(viewer.outliner.selectedObjects)
    for (const id of [...viewer.selection.selectedIds, ...viewer.externalSelectedIds]) {
      const object = sceneRegistry.nodes.get(id)
      if (object) selected.add(object)
    }
    const previews = new Set<Object3D>()
    for (const id of useLiveTransforms.getState().transforms.keys()) {
      const object = sceneRegistry.nodes.get(id)
      if (object) previews.add(object)
    }
    display.sync(scene, selected, previews)
    const toneMapping = gl.toneMapping
    try {
      if (paper) gl.toneMapping = NoToneMapping
      gl.render(display.scene, camera)
    } finally {
      gl.toneMapping = toneMapping
    }
  }, 5)
  return null
}
