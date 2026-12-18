import { expect, test } from 'bun:test'
import ownerOcr from '../../../../DiaMotif/knowledge/owner-ocr-fulltexts-20261115.json'
import scripts from '../../../../DiaMotif/knowledge/pd-script-fulltexts-20261108.json'
import approved from '../../../../DiaMotif/knowledge/owner-approved-review-20261115.json'
import { SearchResourceSchema } from './catalog'
import { GET } from '../../app/api/diamotif/script-text/[id]/route'
import { isPublishableResource } from './publication-policy'
import { SEARCH_RESOURCES, searchDiaMotif } from './search'

const publishedIds = new Set(SEARCH_RESOURCES.map(({ id }) => id))
const withheld = [...ownerOcr.cards, ...scripts.cards, ...approved.cards].filter(
  ({ publicSearch }) => !publicSearch,
)
test.each(withheld)('the public snapshot withholds text and index entry: $id', (card) => {
  expect(publishedIds.has(card.id)).toBe(false)
  expect(card.text).toBe('')
  if ('pages' in card) expect(card.pages.every(({ text }) => text === '')).toBe(true)
})

const samples = [ownerOcr.cards, scripts.cards, approved.cards]
  .map((cards) => cards.find(({ publicSearch }) => !publicSearch))
  .filter((card) => card !== undefined)

test.each(samples)('direct URL cannot return withheld text: $id', async (card) => {
  const response = await GET(
    new Request(`http://127.0.0.1:4318/api/diamotif/script-text/${card.id}`),
    { params: Promise.resolve({ id: card.id }) },
  )
  expect(response.status).toBe(404)
  expect(await response.text()).toBe('')
})

const hasText = ownerOcr.cards.some(({ publicSearch }) => publicSearch)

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
  if (!hasText) {
    expect(hits).toHaveLength(0)
    return
  }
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
  const resource = SearchResourceSchema.parse({ ...ownerOcr.searchResources[0], publicSearch: true })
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
  const result = searchDiaMotif({ query: '画舫', category: 'knowledge' })
  if (!hasText) {
    expect(source).toBeUndefined()
    expect(result.results.some(({ rights }) => rights === 'owner-authorized')).toBe(false)
    return
  }
  expect(source).toBeDefined()
  const hit = result.results.find(({ id }) => id === source.id)!
  expect(hit).toBeDefined()
  expect(hit.excerpt?.replace(/\s/gu, '')).toContain('扬州画舫录')
  expect(hit.definitionStatus).toBeUndefined()
})

test('knowledge source pages preserve their exact parent document pages', () => {
  const relations = ownerOcr.cards.filter((card) => card.sourceDocumentId)
  expect(relations.length).toBeGreaterThan(0)
  for (const card of relations) {
    const script = scripts.cards.find(({ id }) => id === card.sourceDocumentId)
    if (script) {
      expect(card.title).toContain(script.title)
      expect(card.sourceDocumentId).toBe(script.id)
      if (!script.publicSearch) expect(card.publicSearch).toBe(false)
      continue
    }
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
  if (!hasText) {
    const hits = searchDiaMotif({ query, category }).results
    expect(hits.some(({ url }) => url?.includes('/script-text/'))).toBe(false)
    return
  }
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
