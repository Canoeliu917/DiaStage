import Script from 'next/script'
import { Studio } from './studio'
import './studio.css'

export const metadata = { title: '自创角色卡 · 咫台 DiaStage' }

export default function CreateCharacter() {
  return <><Script src="/visual/ink-stage/pen/paper-core.min.js"/><Studio /></>
}
