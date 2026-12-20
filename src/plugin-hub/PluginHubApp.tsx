import { ArrowRight, Puzzle } from 'lucide-react'
import { Container } from '@/components/shared/Container'
import { SectionHeader } from '@/components/shared/SectionHeader'
import { Card } from '@/components/shared/Card'
import { Link } from '@/components/shared/Link'
import { PLUGINS } from '@/plugin-hub/plugins'

export default function PluginHubApp() {
  return (
    <Container size="lg" className="py-16">
      <SectionHeader
        badge="Plugin Hub"
        badgeVariant="amber"
        title="EVLab Plugins"
        description="Extensions for the engineering and design software you already use. Download, install and follow the manual."
      />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {PLUGINS.map((p) => (
          <Link key={p.id} to={`/plugins/${p.id}`} className="group block">
            <Card padding="md" hoverable className="h-full">
              <div className="flex items-center justify-between">
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{ background: '#f9731622', color: '#f97316' }}
                >
                  <Puzzle size={22} />
                </span>
                <span className="rounded-full border border-[var(--border-color)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                  v{p.version}
                </span>
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-[var(--text-primary)]">{p.name}</h3>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{p.tagline}</p>
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                {p.hostSoftware.join(', ')} · {p.category}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: '#f97316' }}>
                Details
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </span>
            </Card>
          </Link>
        ))}
      </div>
    </Container>
  )
}
