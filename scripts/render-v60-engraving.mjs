// Render the site engraving and share card from the four locked v60 cutouts.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const assets = new URL('../apps/editor/public/visual/ink-stage/', import.meta.url)
const file = (name) => new URL(name, assets)

async function printableSvg(name) {
  let svg = await readFile(file(name), 'utf8')
  const sources = new Set(Array.from(svg.matchAll(/xlink:href="([^"#]+)"/g), (match) => match[1]))
  for (const source of sources) {
    const input = await readFile(file(source))
    const png = await sharp(input, source.endsWith('.svg') ? { density: 216 } : {}).png().toBuffer()
    svg = svg.replaceAll(`xlink:href="${source}"`, `xlink:href="data:image/png;base64,${png.toString('base64')}"`)
  }
  return Buffer.from(svg)
}

const scale = 3
const engraving = await sharp(await printableSvg('rehearsal-ensemble-v60.svg'), { density: 72 * scale })
  .png().toBuffer()
await sharp(engraving).webp({ lossless: true }).toFile(fileURLToPath(file('rehearsal-ensemble-v60.webp')))
await sharp(engraving).extract({ left: 965 * scale, top: 5 * scale, width: 420 * scale, height: 230 * scale })
  .webp({ lossless: true }).toFile(fileURLToPath(file('rehearsal-company-v60.webp')))
await sharp(await printableSvg('share-card.svg')).removeAlpha().png({ compressionLevel: 9 })
  .toFile(fileURLToPath(file('diastage-share.png')))
