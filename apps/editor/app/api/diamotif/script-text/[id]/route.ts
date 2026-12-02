import { guardSceneApiRequest } from '@/lib/scene-api-security'
import ownerApprovedReview from '../../../../../../../DiaMotif/knowledge/owner-approved-review-20261115.json'
import ownerOcrFulltexts from '../../../../../../../DiaMotif/knowledge/owner-ocr-fulltexts-20261115.json'
import corpus from '../../../../../../../DiaMotif/knowledge/pd-script-fulltexts-20261108.json'

export const runtime = 'nodejs'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = guardSceneApiRequest(request, { skipAuth: true })
  if (denied) return denied
  const { id } = await params
  const ownerCard = ownerOcrFulltexts.cards.find(
    (item) =>
      item.id === id && item.publicSearch && item.formal && item.reviewStatus === 'OWNER_APPROVED',
  )
  const card =
    ownerCard ??
    [...corpus.cards, ...ownerApprovedReview.cards].find(
      (item) => item.id === id && item.publicSearch,
    )
  if (!card) return new Response(null, { status: 404 })
  const approvedAt = card.reviewStatus === 'OWNER_APPROVED' ? '2026-11-15' : '2026-11-08'
  const locationUnit = ownerCard?.sourceFilename.toLowerCase().endsWith('.pdf') ? '页' : '逻辑段'
  const heading = ownerCard
    ? `${card.title}\n作者：${card.author}\n底本：${card.edition}\n\n${ownerCard.approvalBasis}\n识别进度：${ownerCard.extractedPageCount}/${ownerCard.pageCount} ${locationUnit}；${ownerCard.coverage === 'full' ? '已抽取全部内容' : '部分内容已识别，其余内容尚待识别'}。以下为已识别原文，保留 OCR 疑读，未经独立人工校勘。\n${ownerCard.sourceDocumentId ? `来源全文：/api/diamotif/script-text/${ownerCard.sourceDocumentId}\n` : ''}${ownerCard.relatedCards.map((related) => `关联卡 ${related.name}（${related.sourceTitle}）：${new URL(related.searchUrl).pathname}${new URL(related.searchUrl).search}\n`).join('')}\n`
    : `${card.title}\n作者：${card.author}\n底本：${card.edition}\n\n${approvedAt}：所有者已授权本文进入DiaStage公开搜索。以下原稿中的私有／待审状态为历史记录；原有疑读保留，未经独立人工复审，不是独立学术校定本。\n\n`
  return new Response(heading + card.text, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `inline; filename="${card.id}.txt"; filename*=UTF-8''${encodeURIComponent(`${card.title}.txt`)}`,
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
