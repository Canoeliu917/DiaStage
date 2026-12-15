import { expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

test('the website serves the licensed display and small-text faces across routes', () => {
  const editor = new URL('../', import.meta.url)
  const tokens = readFileSync(new URL('app/design-tokens.css', editor), 'utf8')
  expect(tokens).toContain('--font-dia-latin: "Courier New"')
  expect(tokens).toContain(
    '--dia-font-ui: var(--font-dia-latin), var(--font-dia-interface), var(--font-dia-catalog-sans), var(--font-source-han-sans), "Microsoft YaHei", sans-serif',
  )
  expect(tokens).toContain(
    '--dia-font-reading: var(--font-dia-latin), var(--font-dia-sheet), var(--font-dia-catalog-serif), var(--font-source-han-serif)',
  )

  const layout = readFileSync(new URL('app/layout.tsx', editor), 'utf8')
  for (const [variable, font] of [
    ['--font-dia-interface', 'source-han-sans/DiaStageInterfaceCN.woff2'],
    ['--font-dia-sheet', 'source-han-serif/DiaStageSheetCN.woff2'],
    ['--font-dia-catalog-serif', 'source-han-serif/DiaStageCatalogSerifCN.woff2'],
    ['--font-source-han-serif', 'source-han-serif/SourceHanSerifCN-VF.ttf.woff2'],
    ['--font-dia-catalog-sans', 'source-han-sans/DiaStageCatalogSansCN.woff2'],
    ['--font-source-han-sans', 'source-han-sans/SourceHanSansSC-VF.ttf.woff2'],
  ]) {
    expect(layout).toContain(`variable: '${variable}'`)
    expect(layout).toContain(`./fonts/${font}`)
    expect(existsSync(new URL(`app/fonts/${font}`, editor))).toBe(true)
    if (variable.startsWith('--font-dia-catalog-')) {
      const face = layout.slice(layout.indexOf(`variable: '${variable}'`)).split('})')[0]!
      expect(face).toContain('preload: false')
    }
    if (variable.startsWith('--font-dia-')) {
      expect(readFileSync(new URL(`app/fonts/${font}`, editor)).byteLength).toBeLessThan(1_000_000)
    }
  }
  for (const family of ['source-han-serif', 'source-han-sans']) {
    const license = readFileSync(new URL(`app/fonts/${family}/LICENSE.txt`, editor), 'utf8')
    expect(readFileSync(new URL(`public/fonts/${family}-LICENSE.txt`, editor), 'utf8')).toBe(
      license,
    )
  }

  for (const folder of ['app', 'components']) {
    const directory = fileURLToPath(new URL(`${folder}/`, editor))
    for (const file of readdirSync(directory, { recursive: true }) as string[]) {
      if (!file.endsWith('.css')) continue
      const css = readFileSync(join(directory, file), 'utf8')
      if (file !== 'design-tokens.css') expect(css).not.toMatch(/--dia-font-ui\s*:/)
      for (const match of css.matchAll(/font-family:\s*([^;}]+)/g)) {
        expect(match[1]!.trim()).toMatch(
          /^var\(--dia-font-(ui|notation|reading)\)(?:\s*!important)?$|^inherit$/,
        )
      }
    }
  }
})
