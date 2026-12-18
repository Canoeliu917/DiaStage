// @ts-expect-error — Bun supplies its own test types at runtime.
import { expect, test } from 'bun:test'
import {
  BoxGeometry,
  Group,
  InstancedMesh,
  type LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Scene,
} from 'three'
import { createBlackLineScene } from './black-line-scene'
import { GRID_LAYER, OVERLAY_LAYER } from './layers'

test('line display follows live poses, selection and overlays without changing source assets', () => {
  const root = new Scene()
  const model = new Group()
  model.name = 'scene-renderer'
  const material = new MeshBasicMaterial({ color: '#bc8152' })
  const mesh = new Mesh(new BoxGeometry(), material)
  model.add(mesh)
  root.add(model)
  const ghost = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ color: '#60a5fa' }))
  ghost.userData.viewerLineStyle = 'colored'
  root.add(ghost)
  const conflict = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ color: '#ff3333' }))
  conflict.layers.set(OVERLAY_LAYER)
  root.add(conflict)
  const background = new Mesh(new BoxGeometry(100, 1, 100), material)
  root.add(background)
  const before = JSON.stringify(root.toJSON())
  const display = createBlackLineScene()
  display.sync(root, new Set())
  expect(display.scene.background?.getHexString()).toBe('000000')
  expect(display.scene.children.length).toBe(3)
  const line = display.scene.children[0] as LineSegments
  expect(line.geometry.getAttribute('position').count).toBe(24) // 12 box edges, no triangle diagonals.
  expect((line.material as MeshBasicMaterial).color.getHexString()).toBe('ffffff')
  expect((display.scene.children[1] as LineSegments).material.color.getHexString()).toBe('60a5fa')
  expect((display.scene.children[2] as LineSegments).material.color.getHexString()).toBe('ff3333')
  expect(JSON.stringify(root.toJSON())).toBe(before)
  display.sync(root, new Set(), new Set([model]))
  expect((line.material as MeshBasicMaterial).color.getHexString()).toBe('60a5fa')
  expect((line.material as MeshBasicMaterial).opacity).toBe(0.85)
  mesh.position.set(2, 1, 3)
  mesh.rotation.y = Math.PI / 2
  display.sync(root, new Set([model]))
  expect(line.matrix.equals(mesh.matrixWorld)).toBe(true)
  expect((line.material as MeshBasicMaterial).color.getHexString()).toBe('a8d8ff')
  const cachedEdges = line.geometry
  display.sync(root, new Set())
  expect(line.geometry).toBe(cachedEdges)
  let disposed = false
  cachedEdges.addEventListener('dispose', () => {
    disposed = true
  })
  mesh.geometry = new BoxGeometry(2, 3, 4)
  display.sync(root, new Set())
  expect(disposed).toBe(true)
  model.visible = false
  root.remove(ghost)
  display.sync(root, new Set())
  expect(display.scene.children.length).toBe(1)
  let assetDisposed = false
  material.addEventListener('dispose', () => {
    assetDisposed = true
  })
  mesh.geometry.addEventListener('dispose', () => {
    assetDisposed = true
  })
  display.dispose()
  expect(display.scene.children.length).toBe(0)
  expect(mesh.material).toBe(material)
  expect(assetDisposed).toBe(false)
})

test('instanced props keep their individual transforms and counts', () => {
  const root = new Group()
  root.name = 'scene-renderer'
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 2)
  mesh.position.x = 5
  mesh.setMatrixAt(1, new Matrix4().makeTranslation(3, 0, 0))
  root.add(mesh)
  const display = createBlackLineScene()
  display.sync(root, new Set())
  expect(display.scene.children.map((line) => line.matrix.elements[12])).toEqual([5, 8])
  mesh.count = 1
  display.sync(root, new Set())
  expect(display.scene.children.length).toBe(1)
  display.dispose()
})

test('paper preview occludes rear edges and retains grid, tool colors, and original materials', () => {
  const root = new Group()
  root.name = 'scene-renderer'
  const geometry = new BoxGeometry()
  const original = new MeshBasicMaterial({ color: '#bbb7aa' })
  const prop = new Mesh(geometry, original)
  const yarn = new Mesh(geometry, new MeshBasicMaterial({ color: '#c01829' }))
  const grid = new Mesh(geometry, new MeshBasicMaterial())
  grid.layers.set(GRID_LAYER)
  const tool = new Mesh(geometry, new MeshBasicMaterial({ color: '#4578af' }))
  tool.userData.viewerLineStyle = 'colored'
  root.add(prop, yarn, grid, tool)
  const before = JSON.stringify(root.toJSON())
  const display = createBlackLineScene(true)
  display.sync(root, new Set())
  const [outline, red, gridCopy, toolCopy] = display.scene.children as Mesh[]
  expect(display.scene.background?.getHexString()).toBe('ffffff')
  expect(outline.material.depthTest).toBe(true)
  expect(outline.material.maskNode).toBeTruthy()
  expect(outline.material.color.getHexString()).toBe('151312')
  expect(red.material.color.getHexString()).toBe('87080a')
  expect((outline.children[0] as Mesh).geometry).toBe(geometry)
  const face = outline.children[0] as Mesh
  const paper = face.material
  expect(outline.geometry.type).toBe('LineSegmentsGeometry')
  expect(outline.geometry.getAttribute('instanceStart').count).toBe(12)
  expect(paper).not.toBe((red.children[0] as Mesh).material)
  expect(gridCopy.material).toBe(grid.material)
  expect(toolCopy.material).toBe(tool.material)
  grid.visible = false
  display.sync(root, new Set([prop]))
  expect(display.scene.children).not.toContain(gridCopy)
  expect(outline.material.color.getHexString()).toBe('b70b0e')
  expect(face.material).not.toBe(paper)
  display.sync(root, new Set())
  expect(face.material).toBe(paper)
  display.sync(root, new Set(), new Set([prop]))
  expect(outline.material.color.getHexString()).toBe('9a090c')
  original.color.set('#101010')
  display.sync(root, new Set())
  expect(face.material).not.toBe(paper)
  original.color.set('#bbb7aa')
  display.dispose()
  grid.visible = true
  expect(JSON.stringify(root.toJSON())).toBe(before)
})

test('dry ink rests on the floor, follows a moving foot and disappears when lifted', () => {
  const root = new Group()
  root.name = 'scene-renderer'
  const foot = new Mesh(new BoxGeometry(0.04, 0.5, 0.04), new MeshBasicMaterial())
  const platform = new Mesh(new BoxGeometry(5, 0.1, 3), new MeshBasicMaterial())
  foot.position.set(1, 0.25, -0.4)
  platform.position.y = 0.05
  root.add(foot, platform)
  const display = createBlackLineScene(true)
  display.sync(root, new Set())
  const [line, floor] = display.scene.children
  const mark = line.children[1] as Mesh
  expect(mark.visible).toBe(true)
  expect(floor.children).toHaveLength(1)
  expect(foot.children).toHaveLength(0)
  root.position.x = -2
  display.sync(root, new Set())
  display.scene.updateMatrixWorld(true)
  expect(mark.matrixWorld.elements[12]).toBeCloseTo(-0.945)
  expect(mark.matrixWorld.elements[14]).toBeCloseTo(-0.4)
  foot.position.y += 1
  display.sync(root, new Set())
  expect(mark.visible).toBe(false)
  let disposed = false
  mark.geometry.addEventListener('dispose', () => {
    disposed = true
  })
  display.dispose()
  expect(disposed).toBe(true)
})
