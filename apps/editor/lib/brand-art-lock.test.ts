import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const editor = new URL('../', import.meta.url)
const art = new URL('public/visual/ink-stage/', editor)

test('the four v60 figures retain their approved lossless artwork', () => {
  const fingerprints = {
    offer: 'fa9206db4e15fd390e429f23c4f12a4fd156fddf13e8e08c169b2d1eed1c7e7f',
    hold: 'fe4916541b46fea8741d8fdbd839d7b7ab28fa8ff31b13ef023a18fc3c641f05',
    point: '23f7a1ac241dab720151ea7efeff16a0758c98e33bf7ef9b8498731f4bd05eb5',
    answer: 'e54c775a3f4bf9095c111026e72b269d80382dc1172815eacdf97229a308e511',
  }
  for (const [name, fingerprint] of Object.entries(fingerprints)) {
    const image = readFileSync(new URL(`v60/${name}.webp`, art))
    expect(createHash('sha256').update(image).digest('hex')).toBe(fingerprint)
  }
})

test('the home, account, photo set, company engraving and share card reuse the approved cast', () => {
  const home = readFileSync(new URL('components/diamotif-search/theatre-search.css', editor), 'utf8')
  expect(home).toMatch(/\.motif-search-heading::before\s*\{[^}]*v60\/offer\.webp/)
  expect(home).toMatch(/\.motif-search-heading::after\s*\{[^}]*v60\/hold\.webp/)
  const otherPages = readFileSync(new URL('app/ink-stage.css', editor), 'utf8')
  expect(otherPages).toContain('v60/point.webp')
  expect(otherPages).toContain('v60/answer.webp')

  for (const [file, cast] of [
    ['rehearsal-ensemble-v60.svg', ['offer', 'point', 'answer', 'hold', 'offer', 'point', 'hold']],
    ['share-card.svg', ['offer', 'hold']],
  ] as const) {
    const svg = readFileSync(new URL(file, art), 'utf8')
    const figures = [...svg.matchAll(/<image\b[^>]*href="v60\/(\w+)\.webp"[^>]*>/g)]
    expect(figures.map((figure) => figure[1])).toEqual([...cast])
    for (const figure of figures) expect(figure[0]).toContain('preserveAspectRatio="xMidYMax meet"')
  }
})
