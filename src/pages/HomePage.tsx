import type React from 'react'
import type { LucideIcon } from 'lucide-react'
import { ArrowRight, Box, Boxes, Puzzle, Calculator, Calendar, Droplets, Code2, FileText, Layers, Map as MapIcon, PenTool, Route, Table, Waves } from 'lucide-react'
import { Container } from '@/components/shared/Container'
import { SectionHeader } from '@/components/shared/SectionHeader'
import { Card } from '@/components/shared/Card'
import { Link } from '@/components/shared/Link'
import { SiteHeader } from '@/components/SiteHeader'
import { EVLAB_SITE_URL, GITHUB_URL } from '@/config'
import toolsJson from '@/data/evlab-tools.json'
import plugins from '@/data/registries/plugins.json'

interface Tool {
  id: string
  name: string
  shortName: string
  tagline: string
  field: string
  status: string
  route: string
  icon: string
  accent: string
  kind: string
}

const ICONS: Record<string, LucideIcon> = {
  Droplets, Waves, PenTool, Box, Map: MapIcon, Calculator, Table2: Table, GanttChartSquare: Calendar,
  Route, FileText, Layers,
}
const ACCENTS: Record<string, string> = {
  cyan: '#22d3ee', emerald: '#34d399', warning: '#f59e0b', blue: '#60a5fa', purple: '#a78bfa',
}
const TOOLS = Object.values(toolsJson) as Tool[]
const PLUGIN_COUNT = Object.keys(plugins).length

/** Static tools are separate pages at /<route>/ (plain link); the others are routes inside this app. */
function ToolLink({ tool, children }: { tool: Tool; children: React.ReactNode }) {
  if (tool.kind === 'static') {
    return (
      <a href={`${import.meta.env.BASE_URL}${tool.route}/`} className="group block">
        {children}
      </a>
    )
  }
  return (
    <Link to={`/${tool.route}`} className="group block">
      {children}
    </Link>
  )
}

export function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <SiteHeader />
      <main className="flex-1">
        <Container size="lg" className="py-16">
          <SectionHeader
            badge="Open source"
            badgeVariant="blue"
            title="EVLab software and plugins"
            description="Free engineering tools that run in your browser, and plugins for the software you already use."
            align="left"
          />
          <h2 className="mt-10 font-display text-xl font-bold text-[var(--text-primary)]">Software</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.map((t) => {
              const Icon = ICONS[t.icon] ?? Box
              const color = ACCENTS[t.accent] ?? '#60a5fa'
              return (
                <ToolLink key={t.id} tool={t}>
                  <Card padding="md" hoverable className="h-full">
                    <div className="flex items-center justify-between">
                      <span
                        className="flex h-11 w-11 items-center justify-center rounded-xl"
                        style={{ background: `${color}22`, color }}
                      >
                        <Icon size={22} />
                      </span>
                      <span className="rounded-full border border-[var(--border-color)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                        {t.status}
                      </span>
                    </div>
                    <h2 className="mt-4 font-display text-lg font-bold text-[var(--text-primary)]">{t.shortName}</h2>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.tagline}</p>
                    <p className="mt-3 text-xs text-[var(--text-muted)]">{t.field}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color }}>
                      Open
                      <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                    </span>
                  </Card>
                </ToolLink>
              )
            })}
          </div>

          <h2 className="mt-14 font-display text-xl font-bold text-[var(--text-primary)]">Workspace</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <Link to="/workspace" className="group block">
              <Card padding="md" hoverable className="h-full">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: '#6366f122', color: '#6366f1' }}>
                  <Boxes size={22} />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-[var(--text-primary)]">EV Software Workspace</h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Projects, datasets, validation, audit trail and controlled transfers between the tools.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: '#6366f1' }}>
                  Open workspace
                  <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                </span>
              </Card>
            </Link>
            <Link to="/about" className="group block">
              <Card padding="md" hoverable className="h-full">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: '#6366f122', color: '#6366f1' }}>
                  <Box size={22} />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-[var(--text-primary)]">How the tools connect</h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  One connected ecosystem of independent tools with a shared project context.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: '#6366f1' }}>
                  Read more
                  <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                </span>
              </Card>
            </Link>
          </div>

          <h2 className="mt-14 font-display text-xl font-bold text-[var(--text-primary)]">Plugins</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <Link to="/plugins" className="group block">
              <Card padding="md" hoverable className="h-full">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: '#f9731622', color: '#f97316' }}>
                  <Puzzle size={22} />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-[var(--text-primary)]">Plugin Hub</h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Plugins for SketchUp, AutoCAD, Civil 3D and Revit. Live previews and downloads.
                </p>
                <p className="mt-3 text-xs text-[var(--text-muted)]">{PLUGIN_COUNT} plugin groups</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: '#f97316' }}>
                  Browse plugins
                  <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                </span>
              </Card>
            </Link>
            <Link to="/plugins/packs" className="group block">
              <Card padding="md" hoverable className="h-full">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: '#f9731622', color: '#f97316' }}>
                  <Box size={22} />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-[var(--text-primary)]">Plugin packs</h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">Ready-made packs and command lists, grouped by host software.</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: '#f97316' }}>
                  Open packs
                  <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                </span>
              </Card>
            </Link>
          </div>
        </Container>
      </main>
      <footer className="border-t border-[var(--border-color)] py-6 text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} EVLab, Engineering Visual Lab. Open-source software.</p>
          <div className="flex items-center gap-5">
            <a href={EVLAB_SITE_URL} className="hover:text-[var(--accent-blue)]">EVLab</a>
            <a href={GITHUB_URL} className="inline-flex items-center gap-1.5 hover:text-[var(--accent-blue)]">
              <Code2 size={14} /> Source code
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
