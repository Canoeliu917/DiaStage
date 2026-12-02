import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import aliases from '../../../../DiaMotif/knowledge/diagacha-search-aliases-20261115.json'
import index from '../../../../DiaMotif/knowledge/diagacha-search-index-20261115.json'
import { isPublishableResource } from './publication-policy'
import { SEARCH_RESOURCES, searchDiaMotif } from './search'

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

test('500 card routes reference only existing approved resources and valid deep links', () => {
  expect(index).toHaveLength(500)
  expect(new Set(index.map(({ cardId }) => cardId)).size).toBe(500)
  const publicIds = new Set(SEARCH_RESOURCES.map(({ id }) => id))
  for (const card of index) {
    const url = new URL(card.diastageSearchUrl)
    expect(url.origin).toBe('https://diastage.art')
    expect(url.pathname).toBe('/')
    expect(url.searchParams.get('category')).toBe(card.diastageCategory)
    expect(card.searchQueries).toContain(url.searchParams.get('q'))
    for (const id of card.resourceIds) expect(publicIds.has(id)).toBe(true)
  }
  for (const alias of aliases) expect(publicIds.has(alias.resourceId)).toBe(true)
  for (const resource of SEARCH_RESOURCES) expect(isPublishableResource(resource)).toBe(true)
})

test.each(
  cases.filter(({ id }) => !['dg-03', 'dg-04', 'dg-09'].includes(id)),
)('$id: $query keeps the source and publication boundary', (entry) => {
  const result = searchDiaMotif({ query: entry.query, category: entry.category })
  if (entry.hit) expect(result.results.map(({ id }) => id)).toContain(entry.hit)
  if (entry.empty) expect(result.total).toBe(0)
})

test('owner authorized tea text replaces the bibliography and preserves general people search', () => {
  const tea = searchDiaMotif({ query: '茶馆', category: 'scripts' }).results
  expect(tea[0]!.rights).toBe('owner-authorized')
  expect(tea[0]!.url).toContain('/script-text/')
  expect(searchDiaMotif({ query: '曹禺', category: 'people' }).total).toBeGreaterThan(0)
  expect(
    searchDiaMotif({ query: '间离术' }).results.some(
      ({ id }) => id === 'htk-20261108-directing-theory',
    ),
  ).toBe(true)
})
