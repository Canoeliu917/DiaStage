import localFont from 'next/font/local'
import { headers } from 'next/headers'
import type { CSSProperties } from 'react'
import { AccountSessionBoundary } from '@/components/account-session-boundary'
import { EditionProvider } from '@/components/dia-editions'
import { EDITION_BOOTSTRAP } from '@/components/dia-editions/settings'
import { PaperThread } from '@/components/paper-thread'
import { StageThemeProvider } from '@/components/stage-theme'
import { getSession } from '@/lib/auth/server'
import { DIASTAGE_BRAND } from '@/lib/brand'
import { STAGE_THEME_BOOTSTRAP } from '@/lib/stage-theme'
import { DIA_CSS_VARIABLES } from '@/lib/visual-system'
import { DevDiagnostics } from './dev-diagnostics'
import './globals.css'
import './brand-paper.css'
import './stage-theme.css'
import './ink-stage.css'
import './thread-score.css'
import './atelier-lines.css'
import '@/components/dia-editions/editions.css'

export const metadata = {
  title: '咫台 DiaStage: Stage Build & Remount Preview',
  description: DIASTAGE_BRAND.product,
  icons: { icon: '/diastage-mark.svg' },
}

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }

const interfaceType = localFont({
  src: './fonts/source-han-sans/DiaStageInterfaceCN.woff2',
  variable: '--font-dia-interface',
  weight: '250 900',
  display: 'swap',
  adjustFontFallback: false,
})

const catalogSans = localFont({
  src: './fonts/source-han-sans/DiaStageCatalogSansCN.woff2',
  variable: '--font-dia-catalog-sans',
  weight: '250 900',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const sourceHanSans = localFont({
  src: './fonts/source-han-sans/SourceHanSansSC-VF.ttf.woff2',
  variable: '--font-source-han-sans',
  weight: '250 900',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const sheetType = localFont({
  src: './fonts/source-han-serif/DiaStageSheetCN.woff2',
  variable: '--font-dia-sheet',
  weight: '250 900',
  display: 'swap',
  adjustFontFallback: false,
})

const catalogSerif = localFont({
  src: './fonts/source-han-serif/DiaStageCatalogSerifCN.woff2',
  variable: '--font-dia-catalog-serif',
  weight: '250 900',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const sourceHanSerif = localFont({
  src: './fonts/source-han-serif/SourceHanSerifCN-VF.ttf.woff2',
  variable: '--font-source-han-serif',
  weight: '250 900',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const enableDevDiagnostics =
    process.env.NODE_ENV === 'development' && process.env.DIASTAGE_DEV_DIAGNOSTICS === '1'
  const session = await getSession(await headers())

  return (
    <html
      className={`${interfaceType.variable} ${catalogSans.variable} ${sourceHanSans.variable} ${sheetType.variable} ${catalogSerif.variable} ${sourceHanSerif.variable}`}
      lang="zh-CN"
      style={DIA_CSS_VARIABLES as CSSProperties}
      suppressHydrationWarning
    >
      <head>
        <script id="diastage-stage-theme">{STAGE_THEME_BOOTSTRAP + EDITION_BOOTSTRAP}</script>
      </head>
      <body className="font-sans">
        <StageThemeProvider>
          <EditionProvider>{children}</EditionProvider>
        </StageThemeProvider>
        <PaperThread />
        <AccountSessionBoundary userId={session?.user.id ?? null} />
        <DevDiagnostics enabled={enableDevDiagnostics} />
      </body>
    </html>
  )
}
