'use client'

import { TurnArrow } from './dia-editions/turn-arrow'
import { runRedo, runUndo, useEditor, useIsMobile, useSidebarStore } from '@pascal-app/editor'
import { Ellipsis, Hammer, History, Layers, ScanLine } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { StageThemeControl } from '@/components/stage-theme'
import { BETA_REMOUNT_ENABLED } from '@/lib/beta-capabilities'
import { migrateStudioPanel, type StudioGroup } from '@/lib/studio-workspaces'
import { useCameraStudio } from './camera-studio/store'
import { StudioWordmark } from './studio-wordmark'
import { useRehearsalPlayback } from './theatre/state'
import './studio-navigation.css'

export type { StudioGroup } from '@/lib/studio-workspaces'

export function openStudioPanel(panel: string): boolean {
  panel = migrateStudioPanel(panel)
  const editor = useEditor.getState()
  if (editor.isFirstPersonMode || editor.isCaptureMode) return false
  useCameraStudio.getState().stop()
  useRehearsalPlayback.getState().stop()
  editor.setPreviewMode(false)
  if (panel !== 'build' && panel !== 'items') editor.setMode('select')
  editor.setWorkspaceMode('edit')
  editor.setActiveSidebarPanel(panel)
  useSidebarStore.getState().setIsCollapsed(false)
  return true
}

export function StudioNavigation({
  sceneName,
  actions,
  overflowActions,
  group,
  onGroupChange,
}: {
  sceneName: string
  actions?: ReactNode
  overflowActions?: ReactNode
  group: StudioGroup
  onGroupChange: (group: StudioGroup) => void
}) {
  const exclusive = useEditor((s) => s.isFirstPersonMode || s.isCaptureMode)
  const mobile = useIsMobile()
  const menu = (
    <>
      {mobile && actions}
      {overflowActions}
      {!BETA_REMOUNT_ENABLED && (
        <button
          type="button"
          aria-pressed={group === 'set'}
          disabled={exclusive}
          onClick={() => onGroupChange('set')}
        >
          <Hammer size={16} />
          置景
        </button>
      )}
      <button
        type="button"
        className="studio-history-action"
        aria-label="撤销"
        title="撤销 · Ctrl+Z"
        onClick={() => runUndo()}
        disabled={exclusive}
      >
        <TurnArrow />
      </button>
      <button
        type="button"
        className="studio-history-action"
        aria-label="重做"
        title="重做 · Ctrl+Shift+Z"
        onClick={() => runRedo()}
        disabled={exclusive}
      >
        <TurnArrow forward />
      </button>
      <button type="button" onClick={() => openStudioPanel('versions')} disabled={exclusive}>
        <History size={16} />
        版本 / 历史
      </button>
      <Link href="/scenes">
        <Layers size={16} />
        剧目库
      </Link>
      <StageThemeControl systemOnly />
    </>
  )

  return (
    <header className="studio-navigation">
      <div className="studio-identity">
        <Image
          className="studio-brand-mark"
          src="/diastage-mark.svg"
          alt="咫台"
          width={36}
          height={36}
        />
        <div>
          <StudioWordmark />
          <span className="studio-slogan">Stage Build &amp; Remount Preview</span>
        </div>
      </div>
      <nav className="studio-workspaces" aria-label="工作区">
        {!BETA_REMOUNT_ENABLED ? (
          <span className="studio-current-workspace" aria-current="page">
            置景
          </span>
        ) : (
          [
            { id: 'set' as const, label: '置景', icon: Hammer },
            ...(BETA_REMOUNT_ENABLED
              ? [{ id: 'remount' as const, label: '复台', icon: ScanLine }]
              : []),
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={group === id}
              disabled={exclusive}
              onClick={() => {
                onGroupChange(id)
              }}
            >
              <Icon size={17} />
              {label}
            </button>
          ))
        )}
      </nav>
      <div className="studio-navigation-actions">
        <StageThemeControl />
        <span className="studio-project-name" title={sceneName}>
          {sceneName}
        </span>
        {!mobile && actions}
        {exclusive && (
          <button
            type="button"
            onClick={() => {
              useEditor.getState().setFirstPersonMode(false)
              useEditor.getState().setCaptureMode(false)
            }}
          >
            退出取景
          </button>
        )}
        <details
          className={mobile ? 'studio-mobile-menu' : 'studio-overflow-menu'}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            event.stopPropagation()
            event.currentTarget.open = false
            event.currentTarget.querySelector('summary')?.focus()
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
          }}
        >
          <summary aria-label="更多剧目操作" title="更多剧目操作">
            <Ellipsis size={18} />
          </summary>
          <div>
            {mobile && (
              <>
                <p>AI 置景 · 照片置景 · 剧本置景</p>
                <button type="button" onClick={() => useEditor.getState().setViewMode('3d')}>
                  三维舞台
                </button>
                <button type="button" onClick={() => useEditor.getState().setViewMode('2d')}>
                  平面图
                </button>
              </>
            )}
            {menu}
          </div>
        </details>
      </div>
    </header>
  )
}
