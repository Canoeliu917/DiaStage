import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { dimensions } from '../app/roles/dimensions'
import { Duet } from '../app/roles/duet'
import cues from '../app/roles/pose-cues.json'
import deck from '../app/roles/training-deck.json'

const file = new URL('../public/visual/ink-stage/atlas.svg', import.meta.url)
const svg = readFileSync(file, 'utf8')
const ids = dimensions.flatMap(([key]) => deck[key].map(({ id }) => id))

test('every rehearsal card has a unique drawing, a cue and an accessible preview', () => {
  const drawings = new Set<string>()
  expect(new Set(ids).size).toBe(126)
  expect(Object.keys(cues).sort()).toEqual([...ids].sort())
  for (const id of ids) {
    const alt = cues[id as keyof typeof cues]
    expect(alt.trim().length).toBeGreaterThan(0)
    const markup = renderToStaticMarkup(createElement(Duet, { id, alt }))
    expect(markup).toContain(`href="/visual/ink-stage/atlas.svg#${id}"`)
    expect(markup).toContain(`aria-label="${alt}"`)
    const art = svg.split(`<g id="${id}"`)[1]?.split(/\n<g id="[ESGRPM]\d{2}"|<\/svg>/)[0]
    expect(art).toBeDefined()
    drawings.add(art!.trim())
  }
  expect(drawings.size).toBe(126)
})

test('all local SVG references resolve once', () => {
  const markers = [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
  expect(new Set(markers).size).toBe(markers.length)
  for (const match of svg.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) {
    expect(markers).toContain(match[1])
  }
})

test('each atlas row opens a six-card hand in one situation family', () => {
  for (const [key] of dimensions) expect(deck[key]).toHaveLength(21)
  for (const [i, event] of deck.event.entries()) {
    for (const pool of [deck.space, deck.goal, deck.opponent]) {
      expect(pool[i]!.family).toBe(event.family)
    }
  }
})
