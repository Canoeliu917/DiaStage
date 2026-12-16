import { headers } from 'next/headers'
import Link from 'next/link'
import { Gesture } from '@/components/dia-editions/animated-marks'
import { PhotoStageBuilder } from '@/components/photo-stage-builder'
import { isAiProviderConfigured } from '@/lib/ai/provider-config'
import { getScenePageOperations } from '@/lib/scene-store-server'
import './photo-stage.css'

export const dynamic = 'force-dynamic'

export default async function PhotoStagePage() {
  await getScenePageOperations(await headers(), '/photo-stage')
  return (
    <main className="photo-stage-page">
      <header className="photo-stage-header">
        <Link href="/scenes">← 我的剧目</Link>
        <span>DiaStage / Photo study</span>
      </header>
      <div className="photo-stage-intro">
        <p>从观众席，带走这一幕</p>
        <h1>
          照片复原
          <Gesture stamp="photo" />
        </h1>
        <p>将照片里的空间，搭成可以继续编辑的舞台。</p>
      </div>
      <PhotoStageBuilder modelConfigured={isAiProviderConfigured()} />
    </main>
  )
}
