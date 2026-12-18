import {
  Box3,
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
  MeshBasicMaterial,
  type Object3D,
  Scene,
  Shape,
  ShapeGeometry,
} from 'three'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import {
  attribute,
  cameraProjectionMatrix,
  cameraViewMatrix,
  color,
  fwidth,
  instanceIndex,
  mix,
  modelWorldMatrix,
  normalView,
  positionLocal,
  positionViewDirection,
  positionWorld,
  viewportSize,
  uv,
  vec4,
} from 'three/tsl'
import { Line2NodeMaterial, MeshBasicNodeMaterial } from 'three/webgpu'
import { GRID_LAYER, OVERLAY_LAYER, SCENE_LAYER } from './layers'

type Style = 'white' | 'colored' | 'hidden' | undefined

// Keep the reference pen at close range. Below 250 pixels per metre, narrow
// both strikes together so distant chair legs do not merge in a wide shot.
function penScale(point: typeof positionWorld) {
  const clip = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(point, 1))
  const height = viewportSize.y.mul(cameraProjectionMatrix.mul(vec4(0, 1, 0, 0)).y.abs())
  return height.div(clip.w.abs().max(0.001).mul(500)).clamp(0.14, 1)
}

function makeContour(geometry: BufferGeometry, paper: boolean) {
  const edges = new EdgesGeometry(geometry, 20)
  if (!paper) {
    return new LineSegments(edges, new LineBasicMaterial({
      color: '#ffffff', toneMapped: false, depthTest: false,
    }))
  }
  const ribbon = new LineSegmentsGeometry().fromEdgesGeometry(edges)
  edges.dispose()
  const ink = new Line2NodeMaterial({ linewidth: 14, toneMapped: false, depthTest: true })
  // Sample the actual edge in model space. Adjacent segments of a round rim
  // share a pressure wave and keep their marks when the camera moves.
  const t = uv().y.mul(0.5).add(0.5)
  const start = attribute<'vec3'>('instanceStart', 'vec3')
  const end = attribute<'vec3'>('instanceEnd', 'vec3')
  const point = mix(start, end, t.clamp())
  const world = modelWorldMatrix.mul(vec4(point, 1)).xyz
  const phase = point.x.mul(14).add(point.y.mul(16)).add(point.z.mul(9)).add(world.x.mul(3.8))
  // Let a broad floor edge lose ink between supports. Short contacts keep their weight.
  const ground = world.y.abs().smoothstep(0.008, 0.032).oneMinus()
  const span = modelWorldMatrix.mul(vec4(end.sub(start), 0)).xyz.length()
  const foot = ground.mul(span.smoothstep(0.18, 0.8).oneMinus())
  const floor = ground.sub(foot)
  const pulse = phase.sin().mul(0.134).add(phase.mul(2.67).cos().mul(0.065))
  const long = fwidth(t).smoothstep(0.008, 0.052).oneMinus()
  const sweep = t.clamp().mul(Math.PI)
  const bias = instanceIndex.toFloat().mul(1.73).add(phase.mul(0.31)).sin()
  const pressure = sweep.sin().mul(0.236).add(t.clamp().mul(0.14)).add(0.087)
  const bend = sweep.mul(2).sin().mul(0.19).add(sweep.sin().mul(bias).mul(0.39))
  const scale = penScale(world).max(floor.mul(0.52))
  const cross = uv().x.div(scale)
  const tip = cross.add(bend.mul(long)).add(pulse)
  const under = point.y.smoothstep(-0.015, 0.008).oneMinus()
  const width = mix(0.406, pressure.add(bias.mul(0.132)), long)
  const load = under.mul(0.16).add(foot.mul(0.105)).sub(floor.mul(scale.mul(0.2).add(0.07)))
  // Keep the end of a fine rod from reading as a button.
  const fine = span.smoothstep(0.004, 0.016).oneMinus()
  const line = tip.abs().sub(width.add(pulse).add(load).mul(fine.mul(0.7).oneMinus()))
  const echo = cross.sub(0.77).add(bend.mul(0.52)).add(pulse).abs()
    .sub(sweep.add(bias.mul(1.35)).sin().mul(0.2)).add(long.oneMinus()).add(floor.mul(0.076))
  const distance = line.min(echo).add(t.sub(t.clamp()).abs().mul(1.3).div(scale))
  ink.maskNode = distance.lessThan(-0.017)
  ink.alphaToCoverage = false
  return new Mesh(ribbon, ink)
}

/** Detached display geometry: never replace asset materials or attach exportable helpers. */
export function createBlackLineScene(paper = false) {
  const scene = new Scene()
  scene.background = new Color(paper ? '#ffffff' : '#000000')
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
  const blackFill = paperFill?.clone()
  const yarnFill = paperFill?.clone()
  const stitchedEdge = paperFill?.clone()
  if (paperFill && blackFill && yarnFill && stitchedEdge) {
    const facing = normalView.dot(positionViewDirection).abs()
    // In screen pixels, even fine curved silhouettes must survive downscaling.
    const rim = facing.div(fwidth(facing).max(0.006))
    const nib = positionLocal.y.mul(11).add(positionLocal.x.mul(7)).add(positionLocal.z.mul(12)).sin()
    const surface = rim.div(penScale(positionWorld)).add(nib.mul(2.06)).smoothstep(4.2, 5.4)
    const paper = color(0xffffff)
    const ink = color(0x151312)
    paperFill.colorNode = mix(ink, paper, surface)
    // Keep ink masses of dark props, with a small paper glint on the curve.
    const shine = normalView.x.add(0.23).mul(0.65).pow2().add(normalView.y.sub(0.56).pow2())
    blackFill.colorNode = mix(ink, paper, shine.smoothstep(0.001, 0.003).oneMinus().mul(surface))
    const twist = positionLocal.y.add(positionLocal.x.mul(0.45)).add(positionLocal.z.mul(0.27)).mul(235)
    const ridges = mix(0.5, twist.sin().mul(0.5).add(0.5), fwidth(twist).smoothstep(1, 3).oneMinus())
    const strand = mix(color(0x87080a), color(0xb70b0e), ridges.mul(2).clamp().mul(facing))
    const wool = mix(strand, color(0xcb1619), ridges.mul(2).sub(1).clamp().mul(facing))
    yarnFill.colorNode = wool
    stitchedEdge.colorNode = mix(wool, paper, surface)
  }
  // A single dry brush mark shared by the props that actually meet the floor.
  const wash = paper
    ? new ShapeGeometry(
        new Shape()
          .moveTo(-0.51, 0.04)
          .lineTo(-0.27, 0.24)
          .lineTo(-0.3, 0.35)
          .lineTo(0.01, 0.45)
          .lineTo(0.46, 0.19)
          .lineTo(0.21, 0.14)
          .lineTo(0.51, -0.04)
          .lineTo(0.15, -0.18)
          .lineTo(-0.12, -0.47)
          .lineTo(-0.39, -0.27)
          .lineTo(-0.24, -0.16),
      ).rotateX(-Math.PI / 2)
    : null
  const graphite = paper
    ? new MeshBasicMaterial({ color: 0xdad7d1, toneMapped: false, depthWrite: false })
    : null
  const bounds = new Box3()
  const entries = new Map<
    Mesh | Line,
    {
      geometry: BufferGeometry
      copies: Object3D[]
      edges?: BufferGeometry
      material?: LineBasicMaterial | Line2NodeMaterial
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
              const contour = isLine || native ? undefined : makeContour(object.geometry, paper)
              const edges = contour?.geometry
              const material = contour?.material
              const copies = Array.from({ length: count }, () => {
                const copy = (contour ?? object).clone(false)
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
              let stroke: Color | string = paper ? '#151312' : '#ffffff'
              if (red) stroke = '#87080a'
              if (active) stroke = paper ? '#b70b0e' : '#a8d8ff'
              if (preview) stroke = paper ? '#9a090c' : '#60a5fa'
              if (colored && pigment) stroke = pigment
              entry.material.color.set(stroke)
              entry.material.transparent = !paper && (colored || preview)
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
              if (paperFill && blackFill && yarnFill && stitchedEdge && entry.edges) {
                const face = copy.children[0] as Mesh
                const dark = pigment && Math.max(pigment.r, pigment.g, pigment.b) < 0.022
                face.material = red ? yarnFill : active || preview ? stitchedEdge : dark ? blackFill : paperFill
                face.visible = !original.transparent || original.opacity >= 0.95
                if (wash && graphite && entry.edges.boundingBox) {
                  bounds.copy(entry.edges.boundingBox).applyMatrix4(copy.matrix)
                  const { min, max } = bounds
                  const width = max.x - min.x
                  const depth = max.z - min.z
                  let mark = copy.children[1]
                  if (mark) mark.visible = false
                  if (
                    face.visible &&
                    Math.abs(min.y) < 0.018 &&
                    max.y > 0.025 &&
                    width < 0.95 &&
                    depth < 0.95
                  ) {
                    if (!mark) {
                      mark = new Mesh(wash, graphite)
                      mark.matrixWorldAutoUpdate = false
                      mark.renderOrder = -1
                      mark.raycast = copy.raycast
                      copy.add(mark)
                    }
                    mark.visible = true
                    mark.matrixWorld
                      .makeScale(width + 0.44, 1, depth * 0.37 + 0.17)
                      .setPosition((min.x + max.x) / 2 + 0.055, 0.0004, (min.z + max.z) / 2)
                  }
                }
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
      blackFill?.dispose()
      yarnFill?.dispose()
      stitchedEdge?.dispose()
      wash?.dispose()
      graphite?.dispose()
    },
  }
}
