import { Suspense, lazy } from 'react'
import type { ComponentType } from 'react'
import { LayoutGrid } from 'lucide-react'
import { ThemeProvider } from '@/context/ThemeContext'
import { RouterProvider, useRouter } from '@/context/RouterContext'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import { Link } from '@/components/shared/Link'
import { SiteHeader } from '@/components/SiteHeader'
import { HomePage } from '@/pages/HomePage'
import { PluginsPage } from '@/pages/PluginsPage'
import type { WorkspaceTab } from '@/components/layout/CoreSidebar'

// Each tool is lazy-loaded so it only downloads when someone opens it.
const TOOLS: Record<string, { label: string; Component: ComponentType }> = {
  wtp: { label: 'WTP Design', Component: lazy(() => import('@/software/wtp/WtpApp')) },
  stp: { label: 'STP Design', Component: lazy(() => import('@/software/stp/StpApp')) },
  minicad: { label: 'Mini CAD', Component: lazy(() => import('@/software/minicad/MiniCadApp')) },
  waterflow: { label: 'WaterFlow', Component: lazy(() => import('@/software/waterflow/WaterFlowApp')) },
  gis: { label: 'GIS', Component: lazy(() => import('@/software/gis/GisApp')) },
  boq: { label: 'BOQ', Component: lazy(() => import('@/software/boq/BoqApp')) },
  sheet: { label: 'Sheet', Component: lazy(() => import('@/software/sheet/SheetApp')) },
  planner: { label: 'Project Planner', Component: lazy(() => import('@/software/planner/PlannerApp')) },
}
const PluginHubApp = lazy(() => import('@/plugin-hub/PluginHubApp'))
const EVSoftwareWorkspacePage = lazy(() =>
  import('@/pages/EVSoftwareWorkspacePage').then((m) => ({ default: m.EVSoftwareWorkspacePage }))
)
const EVSoftwareLandingPage = lazy(() =>
  import('@/pages/EVSoftwareLandingPage').then((m) => ({ default: m.EVSoftwareLandingPage }))
)
const VALID_WORKSPACE_TABS: WorkspaceTab[] = [
  'dashboard', 'projects', 'registry', 'transfers', 'datasets',
  'validation', 'audit', 'storage', 'drive', 'sdk', 'proving_bench',
  'tests', 'settings',
]
const BimViewerPage = lazy(() =>
  import('@/software/bim/BimViewer').then((m) => ({ default: m.BimViewerPage }))
)

function Loading({ label }: { label: string }) {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-slate-950 font-mono text-sm text-slate-400">
      Loading {label}…
    </div>
  )
}

function Shell() {
  const { path, navigate } = useRouter()
  const key = path.replace(/^\/+|\/+$/g, '')

  if (key === 'bim') {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <SiteHeader />
        <main className="flex-1">
          <Suspense fallback={<Loading label="BIM Viewer" />}>
            <BimViewerPage onNavigateHome={() => navigate('/')} onOpenTool={(route) => navigate(`/${route}`)} />
          </Suspense>
        </main>
      </div>
    )
  }

  if (key === 'workspace' || key.startsWith('workspace/') || key === 'about') {
    const tabParam = key.startsWith('workspace/') ? key.slice('workspace/'.length).split('/')[0] : undefined
    const initialTab = VALID_WORKSPACE_TABS.find((t) => t === tabParam)
    return (
      <div className="flex min-h-screen flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <SiteHeader />
        <main className="flex-1">
          <Suspense fallback={<Loading label="EV Software Workspace" />}>
            {key === 'about' ? (
              <EVSoftwareLandingPage onEnterWorkspace={() => navigate('/workspace')} />
            ) : (
              <EVSoftwareWorkspacePage
                onOpenTool={(route) => navigate(`/${route}`)}
                initialTab={initialTab}
                onReturnToUniverse={() => navigate('/')}
              />
            )}
          </Suspense>
        </main>
      </div>
    )
  }

  if (key === 'plugins' || key === 'plugins/packs') {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <SiteHeader />
        <main className="flex-1">
          {key === 'plugins/packs' ? (
            <PluginsPage />
          ) : (
            <Suspense fallback={<Loading label="Plugin Hub" />}>
              <PluginHubApp />
            </Suspense>
          )}
        </main>
      </div>
    )
  }

  const tool = TOOLS[key]
  if (tool) {
    const { Component, label } = tool
    return (
      <>
        <Suspense fallback={<Loading label={label} />}>
          <Component />
        </Suspense>
        {/* Small way back to the tool list from any full-screen tool. */}
        <Link
          to="/"
          title="All tools"
          className="fixed bottom-3 left-3 z-[60] flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-slate-900/80 text-slate-200 opacity-60 backdrop-blur transition-opacity hover:opacity-100"
        >
          <LayoutGrid size={15} />
        </Link>
      </>
    )
  }

  return <HomePage />
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <RouterProvider>
          <Shell />
        </RouterProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}
