import {
  type BufferGeometry,
  Color,
  DoubleSide,
  EdgesGeometry,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Mesh,
  type Object3D,
  Scene,
} from 'three'
import { color, mix, normalView, positionLocal, positionViewDirection } from 'three/tsl'
import { MeshBasicNodeMaterial } from 'three/webgpu'
import { GRID_LAYER, OVERLAY_LAYER, SCENE_LAYER } from './layers'

type Style = 'white' | 'colored' | 'hidden' | undefined

/** Detached display geometry: never replace asset materials or attach exportable helpers. */
export function createBlackLineScene(paper = false) {
  const scene = new Scene()
  scene.background = new Color(paper ? '#fefaf5' : '#000000')
  // Opaque paper hides rear edges. A narrow grazing-angle stroke also describes
  // smooth objects whose curved silhouettes do not appear in EdgesGeometry.
  const paperFill = paper
    ? new MeshBasicNodeMaterial({
        side: DoubleSide,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      })
    : null
  const yarnFill = paperFill?.clone()
  if (paperFill && yarnFill) {
    const facing = normalView.dot(positionViewDirection).abs()
    paperFill.colorNode = mix(color(0x342e28), color(0xfdf9f4), facing.smoothstep(0.015, 0.11))
    const twist = positionLocal.y.add(positionLocal.x.mul(0.45)).mul(290)
    const fibre = twist.sin().mul(0.5).add(0.5)
    yarnFill.colorNode = mix(color(0x891627), color(0xcb2036), fibre.mul(facing).clamp(0, 1))
  }
  const entries = new Map<
    Mesh | Line,
    {
      geometry: BufferGeometry
      copies: Object3D[]
      edges?: EdgesGeometry
      material?: LineBasicMaterial
      native: boolean
    }
  >()
  const remove = (source: Mesh | Line) => {
    const entry = entries.get(source)!
    scene.remove(...entry.copies)
    entry.edges?.dispose()
    entry.material?.dispose()
    entries.delete(source)
  }
  return {
    scene,
    sync(
      root: Object3D,
      selected: ReadonlySet<Object3D>,
      previews: ReadonlySet<Object3D> = new Set(),
    ) {
      root.updateMatrixWorld(true)
      const current = new Set<Mesh | Line>()
      const visit = (
        object: Object3D,
        inherited: Style,
        highlighted: boolean,
        previewing: boolean,
      ) => {
        if (!object.visible) return
        const style: Style =
          object.userData.viewerLineStyle ??
          (object.name === 'scene-renderer' ? 'white' : inherited)
        if (style === 'hidden') return
        const active = highlighted || selected.has(object)
        const preview = previewing || previews.has(object)
        const overlay = object.layers.isEnabled(OVERLAY_LAYER)
        const grid = object.layers.isEnabled(GRID_LAYER)
        const native = paper && (grid || overlay || style === 'colored')
        if (
          (object instanceof Mesh || object instanceof Line) &&
          (style || overlay || native) &&
          (object.layers.isEnabled(SCENE_LAYER) || overlay || native) &&
          object.geometry.getAttribute('position')?.count
        ) {
          const materials: Material[] = Array.isArray(object.material)
            ? object.material
            : [object.material]
          const original = materials.find(
            (material) =>
              material.visible && material.opacity > 0 && (!paper || material.colorWrite),
          )
          if (original) {
            const isLine = object instanceof Line || 'isLineSegments2' in object
            current.add(object)
            let entry = entries.get(object)
            const count = object instanceof InstancedMesh && !native ? object.count : 1
            if (
              entry &&
              (entry.geometry !== object.geometry ||
                entry.copies.length !== count ||
                entry.native !== native)
            ) {
              remove(object)
              entry = undefined
            }
            if (!entry) {
              const edges = isLine || native ? undefined : new EdgesGeometry(object.geometry, 20)
              const material = edges
                ? new LineBasicMaterial({ color: '#ffffff', toneMapped: false, depthTest: paper })
                : undefined
              const copies = Array.from({ length: count }, () => {
                const copy =
                  edges && material ? new LineSegments(edges, material) : object.clone(false)
                copy.matrixAutoUpdate = false
                copy.frustumCulled = false
                copy.layers.set(grid ? GRID_LAYER : SCENE_LAYER)
                copy.raycast = () => {}
                if (paperFill && edges) {
                  const face = new Mesh(object.geometry, paperFill)
                  face.renderOrder = -2
                  copy.add(face)
                }
                scene.add(copy)
                return copy
              })
              entry = { geometry: object.geometry, copies, edges, material, native }
              entries.set(object, entry)
            }
            const pigment = (original as Material & { color?: Color }).color
            const red =
              paper && pigment && pigment.r > 0.25 && pigment.r > 3 * Math.max(pigment.g, pigment.b)
            if (entry.material) {
              const colored = style === 'colored' || overlay
              let stroke: Color | string = paper ? '#27221e' : '#ffffff'
              if (red) stroke = '#8e1930'
              if (active) stroke = paper ? '#b91f37' : '#a8d8ff'
              if (preview) stroke = paper ? '#95364c' : '#60a5fa'
              if (colored && pigment) stroke = pigment
              entry.material.color.set(stroke)
              entry.material.transparent = colored || preview
              entry.material.opacity = colored || preview ? 0.85 : 1
            }
            for (const [index, copy] of entry.copies.entries()) {
              if (object instanceof InstancedMesh && !native) {
                object.getMatrixAt(index, copy.matrix)
                copy.matrix.premultiply(object.matrixWorld)
              } else {
                copy.matrix.copy(object.matrixWorld)
              }
              if (native || isLine) (copy as Line).material = object.material
              if (native && copy instanceof InstancedMesh && object instanceof InstancedMesh) {
                copy.instanceMatrix = object.instanceMatrix
                copy.instanceColor = object.instanceColor
                copy.count = object.count
              }
              if (paperFill && yarnFill && entry.edges) {
                const face = copy.children[0] as Mesh
                face.material = red ? yarnFill : paperFill
                face.visible = !original.transparent || original.opacity >= 0.95
              }
              copy.matrixWorldNeedsUpdate = true
              copy.renderOrder = native
                ? object.renderOrder
                : overlay || style === 'colored'
                  ? 1
                  : 0
            }
          }
        }
        for (const child of object.children) visit(child, style, active, preview)
      }
      visit(root, undefined, false, false)
      for (const source of entries.keys()) if (!current.has(source)) remove(source)
    },
    dispose() {
      for (const source of entries.keys()) remove(source)
      paperFill?.dispose()
      yarnFill?.dispose()
    },
  }
}
