'use client'

import { type ItemNode, sceneRegistry, useLiveNodeOverrides, useScene } from '@pascal-app/core'
import { stageToWorldPosition } from '@pascal-app/core/stage'
import { GRID_LAYER } from '@pascal-app/viewer'
import { useFrame, useLoader } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  CatmullRomCurve3,
  Float32BufferAttribute,
  type Group,
  MeshBasicMaterial,
  type Object3D,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  TubeGeometry,
  Vector3,
} from 'three'
import { stageFrame } from '@/lib/stage/context'

type Strand = 'apron' | 'frame' | 'sofa' | 'bench'

const boundAssets: Partial<Record<string, Strand>> = {
  'SCN-WIN-130': 'frame',
  'SCN-WIN-160': 'frame',
  'SCN-DOOR-130': 'frame',
  'SCN-DOOR-160': 'frame',
  'SCN-SOFA-175': 'sofa',
  'SCN-BENCH-100': 'bench',
}

function makeCord(shape: Strand, width: number) {
  let points: [number, number, number][]
  let radius: number
  if (shape === 'apron') {
    const span = Math.min(width * 0.56, 4.6)
    radius = Math.min(0.038, span * 0.014)
    points = [
      [-0.5, 0, 0.016],
      [-0.33, 0, -0.012],
      [0.06, 0, 0.01],
      [0.25, 0.002, 0],
      [0.39, 0.018, -0.033],
      [0.36, 0.025, -0.067],
      [0.29, 0.014, -0.048],
      [0.32, 0.004, 0.008],
      [0.43, 0, 0.018],
      [0.5, 0, -0.005],
    ]
    points = points.map(([x, y, z]) => [x * span, y * span, z * span])
  } else if (shape === 'frame') {
    // Follow the outer jamb. The knot straddles its top, clear of the moving leaf.
    const edge = width / 2
    radius = 0.031
    points = [
      [-edge + 0.08, 2.427, 0.03],
      [-edge * 0.55, 2.42, 0.035],
      [edge * 0.56, 2.421, 0.032],
      [edge - 0.025, 2.435, 0.035],
      [edge + 0.046, 2.417, -0.044],
      [edge + 0.024, 2.352, -0.057],
      [edge - 0.027, 2.371, 0.053],
      [edge + 0.028, 2.438, 0.056],
      [edge + 0.058, 2.403, -0.012],
      [edge + 0.028, 2.267, 0.026],
      [edge + 0.026, 1.47, 0.023],
      [edge + 0.022, 0.39, 0.02],
      [edge + 0.024, 0.19, 0.018],
    ]
  } else if (shape === 'bench') {
    // Lace the two trestles through the existing lower brace, below the seat.
    radius = 0.011
    points = [
      [-0.407, 0.405, 0.052], [-0.431, 0.385, 0.079], [-0.4, 0.374, 0.085],
      [-0.377, 0.37, 0.071], [-0.19, 0.269, 0.049], [-0.024, 0.166, 0.035],
      [0, 0.13, 0.013], [0.017, 0.142, -0.032], [0.027, 0.199, -0.025],
      [0.035, 0.198, 0.019], [0.053, 0.176, 0.038], [0.215, 0.273, 0.058],
      [0.396, 0.38, 0.085], [0.432, 0.391, 0.074], [0.427, 0.404, 0.045],
    ]
  } else {
    // A hanging arc pinned to the back and turning over the arm of the 1.75 m sofa.
    radius = 0.022
    points = [
      [-0.69, 0.855, -0.375],
      [-0.64, 0.811, -0.411],
      [-0.4, 0.64, -0.418],
      [-0.08, 0.58, -0.421],
      [0.26, 0.62, -0.417],
      [0.59, 0.77, -0.414],
      [0.7, 0.855, -0.382],
      [0.75, 0.848, -0.345],
      [0.79, 0.713, -0.3],
      [0.847, 0.646, -0.268],
      [0.881, 0.605, -0.244],
      [0.888, 0.44, -0.235],
    ]
  }
  const path = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)))
  const length = path.getLength()
  const turns = length / (radius * 5.2)
  const cord = new TubeGeometry(path, Math.max(48, Math.ceil(turns * 9)), radius, 12, false)
  const uv = cord.getAttribute('uv'),
    normal = cord.getAttribute('normal')
  const positions = cord.getAttribute('position'),
    colors: number[] = []
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    // Three twisted plies break the silhouette. Colour and texture follow arc length at bends.
    const twist = Math.cos(2 * Math.PI * (3 * v - turns * u))
    const ridge = (twist + 1) / 2
    const delta = radius * (ridge - 0.48) * 0.34
    const nx = normal.getX(i),
      ny = normal.getY(i),
      nz = normal.getZ(i)
    positions.setXYZ(
      i,
      positions.getX(i) + nx * delta,
      positions.getY(i) + ny * delta,
      positions.getZ(i) + nz * delta,
    )
    const light = (0.71 + 0.22 * ny - 0.1 * nx + 0.06 * nz) * (0.66 + 0.34 * ridge)
    colors.push(light, light, light)
    uv.setX(i, (u * length) / (radius * 13))
  }
  cord.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return cord
}

function YarnMark({
  node,
  shape,
  width,
  material,
}: {
  node?: ItemNode
  shape: Strand
  width: number
  material: MeshBasicMaterial
}) {
  const anchor = useRef<Group>(null)
  const geometry = useMemo(() => makeCord(shape, width), [shape, width])
  useEffect(() => () => geometry.dispose(), [geometry])
  useFrame(() => {
    if (!node || !anchor.current) return
    const root = sceneRegistry.nodes.get(node.id)
    const mark = anchor.current
    mark.visible = Boolean(root?.userData.itemModelSettled)
    if (!root || !mark.visible) return
    for (let part: Object3D | null = root; part; part = part.parent) {
      if (!part.visible) {
        mark.visible = false
        return
      }
    }
    root.updateWorldMatrix(true, false)
    mark.matrix.copy(root.matrixWorld)
    mark.matrixWorldNeedsUpdate = true
    const liveScale = useLiveNodeOverrides.getState().get(node.id)?.scale as
      | ItemNode['scale']
      | undefined
    mark.children[0]?.scale.set(...(liveScale ?? node.scale))
  })
  return (
    <group
      ref={anchor}
      matrixAutoUpdate={!node}
      position={
        node
          ? undefined
          : stageToWorldPosition({ x: 0, y: Math.min(0.042, width * 0.01), z: 0 }, stageFrame())
      }
    >
      <mesh
        name={`stage-yarn-${shape}`}
        layers={GRID_LAYER}
        geometry={geometry}
        material={material}
        raycast={() => null}
        renderOrder={2}
      />
    </group>
  )
}

export function StageYarnGuides({ width }: { width: number }) {
  const nodes = useScene((state) => state.nodes)
  const sample = useLoader(TextureLoader, '/visual/ink-stage/yarn.webp')
  const material = useMemo(() => {
    const yarn = sample.clone()
    yarn.colorSpace = SRGBColorSpace
    yarn.wrapS = RepeatWrapping
    yarn.needsUpdate = true
    return new MeshBasicMaterial({
      map: yarn,
      vertexColors: true,
      toneMapped: false,
      depthWrite: false,
    })
  }, [sample])
  useEffect(
    () => () => {
      material.map?.dispose()
      material.dispose()
    },
    [material],
  )
  return (
    <>
      <YarnMark shape="apron" width={width} material={material} />
      {Object.values(nodes).map((node) => {
        if (node.type !== 'item' || !node.visible) return null
        const shape = boundAssets[node.asset.id]
        if (!shape) return null
        return (
          <YarnMark
            key={node.id}
            node={node}
            shape={shape}
            width={node.asset.dimensions![0]}
            material={material}
          />
        )
      })}
    </>
  )
}
