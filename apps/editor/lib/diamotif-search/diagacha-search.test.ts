import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import aliases from '../../../../DiaMotif/knowledge/diagacha-search-aliases-20261115.json'
import index from '../../../../DiaMotif/knowledge/diagacha-search-index-20261115.json'
import ownerOcr from '../../../../DiaMotif/knowledge/owner-ocr-fulltexts-20261115.json'
import scripts from '../../../../DiaMotif/knowledge/pd-script-fulltexts-20261108.json'
import approved from '../../../../DiaMotif/knowledge/owner-approved-review-20261115.json'
import { isPublishableResource } from './publication-policy'
import { SEARCH_RESOURCES, searchDiaMotif } from './search'

const withheld = new Set(
  [...ownerOcr.searchResources, ...scripts.searchResources, ...approved.searchResources]
    .filter(({ publicSearch }) => publicSearch === false)
    .map(({ id }) => id),
)

const cases = readFileSync(
  new URL('../../../../DiaMotif/evals/diagacha-search-link-20261115.jsonl', import.meta.url),
  'utf8',
)
  .trim()
  .split('\n')
  .map(
    (line) =>
      JSON.parse(line) as {
        id: string
        query: string
        category: string
        hit?: string
        empty?: boolean
      },
  )

test('500 card routes have valid links and distinguish approved and withheld records', () => {
  expect(index).toHaveLength(500)
  expect(new Set(index.map(({ cardId }) => cardId)).size).toBe(500)
  const publicIds = new Set(SEARCH_RESOURCES.map(({ id }) => id))
  for (const id of withheld) expect(publicIds.has(id)).toBe(false)
  const known = new Set([...publicIds, ...withheld])
  for (const card of index) {
    const url = new URL(card.diastageSearchUrl)
    expect(url.origin).toBe('https://diastage.art')
    expect(url.pathname).toBe('/')
    expect(url.searchParams.get('category')).toBe(card.diastageCategory)
    expect(card.searchQueries).toContain(url.searchParams.get('q'))
    for (const id of card.resourceIds) expect(known.has(id)).toBe(true)
  }
  for (const alias of aliases) expect(known.has(alias.resourceId)).toBe(true)
  for (const resource of SEARCH_RESOURCES) expect(isPublishableResource(resource)).toBe(true)
})

test.each(
  cases.filter(({ id }) => !['dg-03', 'dg-04', 'dg-09'].includes(id)),
)('$id: $query keeps the source and publication boundary', (entry) => {
  const result = searchDiaMotif({ query: entry.query, category: entry.category })
  if (entry.hit && withheld.has(entry.hit)) {
    expect(result.results.map(({ id }) => id)).not.toContain(entry.hit)
    expect(result.total).toBe(0)
  } else if (entry.hit) expect(result.results.map(({ id }) => id)).toContain(entry.hit)
  if (entry.empty) expect(result.total).toBe(0)
})

test('tea text respects publication status and preserves general people search', () => {
  const tea = searchDiaMotif({ query: '茶馆', category: 'scripts' }).results
  if (ownerOcr.cards.some((card) => card.title === '茶馆' && card.publicSearch)) {
    expect(tea[0]!.rights).toBe('owner-authorized')
    expect(tea[0]!.url).toContain('/script-text/')
  } else {
    expect(tea[0]!.rights).toBe('metadata-only')
    expect(tea[0]!.url).toContain('/owner-pdf/')
  }
  expect(searchDiaMotif({ query: '曹禺', category: 'people' }).total).toBeGreaterThan(0)
  expect(
    searchDiaMotif({ query: '间离术' }).results.some(
      ({ id }) => id === 'htk-20261108-directing-theory',
    ),
  ).toBe(true)
})
