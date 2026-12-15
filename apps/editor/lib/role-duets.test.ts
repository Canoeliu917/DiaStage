import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Duet } from '../app/roles/duet'
import deck from '../app/roles/training-deck.json'

test('each rehearsal uses its own illustration or two readable stage directions', () => {
  const ids = deck.event.map(({ id }) => id)
  expect(new Set(ids).size).toBe(21)
  for (const id of ids) {
    const markup = renderToStaticMarkup(createElement(Duet, { id, alt: id }))
    const src = `/visual/duets/${id}.webp`
    if (existsSync(new URL(`../public${src}`, import.meta.url))) {
      expect(markup).toContain(`src="${src}"`)
    } else {
      expect(markup).not.toContain('<img')
      expect(markup).toMatch(/aria-label="双人动作提示，[^"]+与[^"]+"/)
      expect(markup.match(/<b>[^<]+<\/b>/g)).toHaveLength(2)
    }
  }
})
