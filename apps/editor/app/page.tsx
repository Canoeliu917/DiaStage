import { headers } from 'next/headers'
import { HomeStageSpace } from '@/components/stage-entry/home-stage-space'
import { isAiProviderConfigured } from '@/lib/ai/provider-config'
import { getSession } from '@/lib/auth/server'
import { DIASTAGE_BRAND } from '@/lib/brand'
import { motifClosedBetaEnabled } from '@/lib/diamotif-search/motif-beta'
import '@/components/diamotif-search/theatre-search.css'

const title = '咫台 DiaStage · 戏剧艺术 AI 平台'
const shareImage = {
  url: 'https://diastage.art/visual/ink-stage/diastage-share.png',
  width: 1200,
  height: 630,
  alt: '咫台 DiaStage。红绒线从墨绘台口牵向递信、抬掌、指认和持杖的七位演员。',
}

export const metadata = {
  title,
  description: DIASTAGE_BRAND.product,
  openGraph: { type: 'website', title, description: DIASTAGE_BRAND.product, images: [shareImage] },
  twitter: { card: 'summary_large_image', title, description: DIASTAGE_BRAND.product, images: [shareImage] },
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ entry?: string; q?: string; category?: string; topic?: string }>
}) {
  const { entry, q, category, topic } = await searchParams
  const session = await getSession(await headers())
  return (
    <main className="motif-home">
      <HomeStageSpace
        initialEntry={entry}
        initialQuery={q}
        initialCategory={category}
        initialTopic={topic}
        modelConfigured={isAiProviderConfigured()}
        showBeta={motifClosedBetaEnabled()}
        user={
          session
            ? { id: session.user.id, email: session.user.email, name: session.user.name }
            : null
        }
      />
    </main>
  )
}
