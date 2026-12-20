import { BookOpen, Download } from 'lucide-react'
import { Container } from '@/components/shared/Container'
import { Card } from '@/components/shared/Card'
import { Link } from '@/components/shared/Link'
import { assetUrl, getPlugin } from '@/plugin-hub/plugins'

export default function PluginPage({ id }: { id: string }) {
  const plugin = getPlugin(id)

  if (!plugin) {
    return (
      <Container size="md" className="py-16">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Plugin not found</h1>
        <p className="mt-2 text-[var(--text-secondary)]">There is no plugin called "{id}".</p>
        <Link to="/plugins" className="mt-4 inline-block font-semibold text-[#f97316]">
          Back to all plugins
        </Link>
      </Container>
    )
  }

  return (
    <Container size="md" className="py-12">
      <Link to="/plugins" className="text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)]">
        ← All plugins
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-extrabold text-[var(--text-primary)]">{plugin.name}</h1>
        <span className="rounded-full border border-[var(--border-color)] px-2.5 py-0.5 font-mono text-xs text-[var(--text-muted)]">
          v{plugin.version}
        </span>
      </div>
      <p className="mt-2 text-lg text-[var(--text-secondary)]">{plugin.tagline}</p>
      <p className="mt-4 leading-relaxed text-[var(--text-secondary)]">{plugin.description}</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={assetUrl(plugin.downloadUrl)}
          download={plugin.fileName}
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white"
          style={{ background: '#f97316' }}
        >
          <Download size={16} />
          Download {plugin.fileName} ({plugin.fileSize})
        </a>
        <a
          href={assetUrl(plugin.manualUrl)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-color)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)]"
        >
          <BookOpen size={16} />
          Open manual
        </a>
      </div>

      <p className="mt-4 text-xs text-[var(--text-muted)]">
        For {plugin.hostSoftware.join(', ')} · {plugin.category} · by {plugin.author}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {plugin.tags.map((t) => (
          <span key={t} className="rounded-full bg-[var(--bg-secondary,transparent)] px-2.5 py-0.5 text-xs text-[var(--text-muted)] border border-[var(--border-color)]">
            {t}
          </span>
        ))}
      </div>

      <h2 className="mt-10 text-xl font-bold text-[var(--text-primary)]">Tools</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {plugin.tools.map((t) => (
          <Card key={t.name} padding="sm">
            <h3 className="font-semibold text-[var(--text-primary)]">{t.name}</h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.detail}</p>
          </Card>
        ))}
      </div>

      <h2 className="mt-10 text-xl font-bold text-[var(--text-primary)]">How to install</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-6 text-[var(--text-secondary)]">
        {plugin.installSteps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>

      {plugin.comingNext.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-bold text-[var(--text-primary)]">Coming next</h2>
          <ul className="mt-3 list-disc space-y-1 pl-6 text-[var(--text-secondary)]">
            {plugin.comingNext.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </>
      )}

      {plugin.notes.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-bold text-[var(--text-primary)]">Notes</h2>
          <ul className="mt-3 list-disc space-y-1 pl-6 text-[var(--text-secondary)]">
            {plugin.notes.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </>
      )}
    </Container>
  )
}
