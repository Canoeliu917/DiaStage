import { expect, test } from 'bun:test'
import { runInNewContext } from 'node:vm'
import { EDITION_BOOTSTRAP, searchLocation } from './settings'

test('the first paint respects links, the current tab, and unavailable session storage', () => {
  for (const [query, stored, expected] of [
    ['?art=notes', 'company', 'notes'],
    ['?art=original', 'company', undefined],
    ['', 'score', 'score'],
    ['', 'blocked', 'archive'],
    ['?art=bad', 'score', 'archive'],
  ]) {
    const dataset: Record<string, string> = {}
    runInNewContext(EDITION_BOOTSTRAP, {
      URLSearchParams,
      document: { documentElement: { dataset } },
      location: { search: query },
      sessionStorage: {
        getItem: () => {
          if (stored === 'blocked') throw new Error('Storage unavailable')
          return stored
        },
      },
    })
    expect(dataset.diaArt).toBe(expected)
  }
})

test('a shared result keeps the chosen artwork and only the new search filters', () => {
  for (const art of ['archive', 'notes', 'score', 'company', 'original']) {
    const old = `?entry=manual&q=旧词&art=${art}&next=/roles`
    const params = new URLSearchParams({ q: '舞台 & 剧场', category: 'venues' })
    const link = new URL(searchLocation(old, params), 'https://example.invalid')
    expect(Object.fromEntries(link.searchParams)).toEqual({
      q: '舞台 & 剧场',
      category: 'venues',
      art,
    })
    expect(searchLocation(old)).toBe(`/?art=${art}`)
  }
})

test('ordinary search and invalid artwork leave the original URL shape unchanged', () => {
  expect(searchLocation('?q=旧词')).toBe('/')
  expect(searchLocation('?art=unknown&entry=manual')).toBe('/')
  expect(searchLocation('', new URLSearchParams('category=events'))).toBe('/?category=events')
})
