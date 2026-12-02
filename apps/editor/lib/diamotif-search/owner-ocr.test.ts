import { expect, test } from 'bun:test'
import ownerOcr from '../../../../DiaMotif/knowledge/owner-ocr-fulltexts-20261115.json'
import { GET } from '../../app/api/diamotif/script-text/[id]/route'
import { isPublishableResource } from './publication-policy'
import { SEARCH_RESOURCES, searchDiaMotif } from './search'

test.each([
  ['雷雨', 'scripts', '雷雨'],
  ['雷雨 繁漪', 'scripts', '繁漪'],
  ['繁漪', 'scripts', '繁漪'],
  ['周公馆', 'knowledge', '周公馆'],
  ['茶馆', 'scripts', '王利发'],
  ['哈姆雷特', 'scripts', '哈姆雷特'],
  ['间离术', 'knowledge', '间离'],
  ['三一律', 'knowledge', '三一律'],
  ['第四堵墙', 'knowledge', '第四堵墙'],
  ['规定情境', 'knowledge', '规定情境'],
])('owner body and source location: %s', async (query, category, needle) => {
  const result = searchDiaMotif({ query, category })
  const hits = result.results.filter(({ rights }) => rights === 'owner-authorized')
  expect(hits.length).toBeGreaterThan(0)
  const card = ownerOcr.cards.find(({ id }) => id === hits[0]!.id)!
  expect(card.text.replace(/\s/gu, '')).toContain(needle!)
  expect(hits[0]!.matchedPage).toBeGreaterThan(0)
  expect(hits[0]!.excerpt?.replace(/\s/gu, '')).toContain(
    query === '间离术' ? '间离效果' : query!.split(' ').at(-1)!,
  )
  const response = await GET(new Request(`http://127.0.0.1:4318${hits[0]!.url}`), {
    params: Promise.resolve({ id: card.id }),
  })
  expect(response.status).toBe(200)
  const text = await response.text()
  expect(text.endsWith(card.text)).toBe(true)
  expect(text).toContain('18:12–18:13')
  expect(text).toContain('关联卡')
})

test('owner batch requires explicit authorization without claiming complete original editions', () => {
  const resource = SEARCH_RESOURCES.find(({ rights }) => rights === 'owner-authorized')!
  expect(resource).toBeDefined()
  expect(isPublishableResource(resource)).toBe(true)
  for (const patch of [
    { publicSearch: false },
    { formal: false },
    { reviewStatus: 'PENDING' },
    { ownerApproval: undefined },
  ])
    expect(isPublishableResource({ ...resource, ...patch })).toBe(false)
})

test('a character requires evidence in the same work even while OCR is incomplete', () => {
  const source = ownerOcr.cards.find(
    (card) => card.title === '原野' && card.text.replace(/\s/gu, '').includes('焦母'),
  )
  const result = searchDiaMotif({ query: '原野 焦母', category: 'scripts' })
  if (source) expect(result.results.map(({ id }) => id)).toContain(source.id)
  else expect(result.results).toHaveLength(0)
})

test('literal knowledge mentions remain searchable without being concept definitions', () => {
  const source = ownerOcr.cards.find(
    (card) =>
      card.title === '词条2018版74页' && card.text.replace(/\s/gu, '').includes('扬州画舫录'),
  )!
  expect(source).toBeDefined()
  const result = searchDiaMotif({ query: '画舫', category: 'knowledge' })
  const hit = result.results.find(({ id }) => id === source.id)!
  expect(hit).toBeDefined()
  expect(hit.excerpt?.replace(/\s/gu, '')).toContain('扬州画舫录')
  expect(hit.definitionStatus).toBeUndefined()
})

test('knowledge source pages preserve their exact parent document pages', () => {
  const relations = ownerOcr.cards.filter((card) => card.sourceDocumentId)
  expect(relations.length).toBeGreaterThan(0)
  for (const card of relations) {
    const parent = ownerOcr.cards.find(({ id }) => id === card.sourceDocumentId)!
    expect(parent).toBeDefined()
    for (const page of card.pages)
      expect(
        parent.pages.some((source) => source.page === page.page && source.text === page.text),
      ).toBe(true)
  }
})

test.each([
  ['繁漪', 'scripts'],
  ['周公馆', 'knowledge'],
  ['王利发', 'scripts'],
  ['间离术', 'knowledge'],
  ['第四堵墙', 'knowledge'],
])('card to body to reverse search: %s', async (query, category) => {
  const resource = searchDiaMotif({ query, category }).results.find(
    ({ rights }) => rights === 'owner-authorized',
  )!
  expect(resource).toBeDefined()
  const card = ownerOcr.cards.find(({ id }) => id === resource.id)!
  const parent = ownerOcr.cards.find(({ id }) => id === card.sourceDocumentId) ?? card
  const related = parent.relatedCards.find(({ name }) => name === query)!
  expect(related).toBeDefined()
  const response = await GET(
    new Request(`http://127.0.0.1:4318/api/diamotif/script-text/${parent.id}`),
    {
      params: Promise.resolve({ id: parent.id }),
    },
  )
  const text = await response.text()
  const url = new URL(related.searchUrl)
  expect(text).toContain(`${url.pathname}${url.search}`)
  expect(text.endsWith(parent.text)).toBe(true)
  expect(
    searchDiaMotif({
      query: url.searchParams.get('q'),
      category: url.searchParams.get('category'),
    }).results.map(({ id }) => id),
  ).toContain(resource.id)
})
