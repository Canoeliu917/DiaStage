import { expect, test } from 'bun:test'
import { searchLocation } from './settings'

test('share only the current search, category and topic', () => {
  const url = searchLocation('  舞台 & 剧场  ', 'scripts', 'script-translation')
  expect(Object.fromEntries(new URL(url, 'https://example.invalid').searchParams)).toEqual({
    q: '舞台 & 剧场',
    category: 'scripts',
    topic: 'script-translation',
  })
})

test('browse without a keyword and return to the single homepage', () => {
  expect(searchLocation('', 'events')).toBe('/?category=events')
  expect(searchLocation('   ')).toBe('/')
  expect(searchLocation()).toBe('/')
})
