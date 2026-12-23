import { Boxes, Moon, Sun } from 'lucide-react'
import { Link } from '@/components/shared/Link'
import { useTheme } from '@/context/ThemeContext'
import { EVLAB_SITE_URL } from '@/config'

export function SiteHeader() {
  const { theme, toggleTheme } = useTheme()
  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#060a14]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue to-roadmap-purple text-white">
            <Boxes size={18} />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-[17px] font-bold text-white">EVLab Software &amp; Plugins</span>
            <span className="block text-[10px] font-medium tracking-wide text-slate-400">Open-source engineering tools</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium text-slate-300">
          <Link to="/" className="rounded-lg px-3 py-2 hover:text-white">Software</Link>
          <Link to="/plugins" className="rounded-lg px-3 py-2 hover:text-white">Plugins</Link>
          <Link to="/resources" className="rounded-lg px-3 py-2 hover:text-white">Resources</Link>
          <Link to="/workspace" className="hidden rounded-lg px-3 py-2 hover:text-white sm:block">Workspace</Link>
          <a href={EVLAB_SITE_URL} className="rounded-lg px-3 py-2 hover:text-white">EVLab</a>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="ml-1 flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
          >
            {theme === 'dark' ? <Sun size={16} className="text-amber-300" /> : <Moon size={16} />}
          </button>
        </nav>
      </div>
    </header>
  )
}
