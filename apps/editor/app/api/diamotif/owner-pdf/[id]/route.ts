import { createReadStream } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import path from 'node:path'
import { Readable } from 'node:stream'
import { guardSceneApiRequest, requireSceneSession } from '@/lib/scene-api-security'
import library from '../../../../../../../DiaMotif/knowledge/owner-approved-fdrive-20261108.json'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = guardSceneApiRequest(request, { skipAuth: true })
  if (denied) return denied

  const localHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i
  const host = request.headers.get('host') ?? new URL(request.url).host
  const forwardedHost = request.headers.get('x-forwarded-host')
  const forwardedFor = request.headers.get('x-forwarded-for')
  const local =
    localHost.test(host) &&
    (!forwardedHost || localHost.test(forwardedHost)) &&
    (!forwardedFor ||
      forwardedFor
        .split(',')
        .every((ip) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip.trim()))) &&
    !request.headers.has('cf-connecting-ip') &&
    !request.headers.has('forwarded')
  if (!local) {
    const session = await requireSceneSession(request, { skipRateLimit: true })
    if (session instanceof Response) return session
  }

  const { id } = await params
  const card = library.cards.find((item) => item.id === id)
  if (!card) return new Response(null, { status: 404 })

  const motif = path.resolve(
    process.cwd(),
    process.cwd().endsWith(path.join('apps', 'editor')) ? '../..' : '.',
    'DiaMotif',
  )
  const batch = path.join(motif, 'private/intake-owner-approved-fdrive-20261108')
  const candidate = path.resolve(motif, card.localRelPath)
  if (!candidate.startsWith(`${batch}${path.sep}`) || path.extname(candidate) !== '.pdf')
    return new Response(null, { status: 404 })

  try {
    const root = await realpath(batch)
    const file = await realpath(candidate)
    if (!file.startsWith(`${root}${path.sep}`)) return new Response(null, { status: 404 })
    const info = await stat(file)
    if (!info.isFile()) return new Response(null, { status: 404 })
    return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream<Uint8Array>, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(card.filename)}`,
        'Content-Length': String(info.size),
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? ''))
      return new Response(null, { status: 404 })
    throw error
  }
}
