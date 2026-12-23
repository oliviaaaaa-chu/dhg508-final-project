import { useEffect, useState } from 'react'
import { useI18n } from './i18n/index.jsx'
import { texts, motifs, ensureCorpus } from './lib/search.js'
import { DesktopSidebar, MobileDrawer } from './components/Sidebar.jsx'
import TextDetail from './components/TextDetail.jsx'
import DiscoverView from './views/DiscoverView.jsx'
import DatabaseView from './views/DatabaseView.jsx'
import MapView from './views/MapView.jsx'
import NetworkView from './views/NetworkView.jsx'
import EmbeddingView from './views/EmbeddingView.jsx'
import NotebookView from './views/NotebookView.jsx'
import ChatView from './views/ChatView.jsx'
import StarChart from './components/StarChart.jsx'
import { MenuIcon, SunIcon, MoonIcon } from './components/Icons.jsx'

const VIEW_LABEL = {
  discover: 'nav.discover',
  database: 'nav.database',
  map: 'nav.map',
  network: 'nav.network',
  embedding: 'nav.embedding',
  chat: 'nav.chat',
  notebook: 'nav.notebook',
}

function CorpusLoader({ onReady }) {
  const { t } = useI18n()
  const [error, setError] = useState(null)
  useEffect(() => {
    let alive = true
    ensureCorpus()
      .catch((e) => alive && setError(String(e)))
      .finally(() => alive && onReady())
    return () => {
      alive = false
    }
  }, [])
  if (error) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 bg-paper p-8 text-center">
        <p className="text-sm text-ink-soft">Could not load the corpus. Check your connection and try again.</p>
        <button
          onClick={() => window.location.reload()}
          className="text-sm font-medium rounded-lg px-4 py-2 bg-strong text-on-strong hover:bg-accent-strong"
        >
          Retry
        </button>
        <p className="text-[11px] text-ink-faint max-w-sm break-all">{error}</p>
      </div>
    )
  }
  return (
    <div className="h-full flex flex-col items-center justify-center gap-4 bg-paper">
      <div className="w-8 h-8 border-2 border-rule border-t-accent rounded-full animate-spin" />
      <p className="text-sm text-ink-soft">{t('app.loading')}</p>
      <p className="text-[11px] text-ink-faint">{t('app.loadingNote')}</p>
    </div>
  )
}

export default function App() {
  const { t, lang, setLang } = useI18n()
  const [corpusReady, setCorpusReady] = useState(false)
  const [view, setView] = useState('discover')
  const [detailId, setDetailId] = useState(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('motif-atlas-theme', next) } catch { /* private mode */ }
    setTheme(next)
  }

  if (!corpusReady) return <CorpusLoader onReady={() => setCorpusReady(true)} />

  const traditions = new Set(texts.map((x) => x.tradition))

  return (
    <div className="h-full flex flex-col md:flex-row">
      <StarChart />
      <DesktopSidebar view={view} setView={setView} />
      <MobileDrawer view={view} setView={setView} open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
        <header className="flex items-center justify-between gap-4 px-4 sm:px-6 py-2.5 bg-paper-raised border-b border-rule">
          <div className="flex items-center gap-3 min-w-0">
            {/* mobile: hamburger + wordmark */}
            <button
              onClick={() => setDrawerOpen(true)}
              className="md:hidden p-1.5 -ml-1.5 rounded-lg text-ink-soft hover:text-ink hover:bg-paper-dim transition-colors"
              title={t('common.menu')}
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <p className="md:hidden font-display text-ink-strong font-semibold leading-none">{t('app.title')}</p>
            {/* desktop: current view as breadcrumb */}
            <p className="hidden md:block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint truncate">
              {t(VIEW_LABEL[view])}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <p className="hidden sm:block text-xs text-ink-faint tabular-nums">
              {texts.length.toLocaleString()} {t('db.texts')} · {traditions.size} {t('common.traditions')} · {motifs.length}{' '}
              {t('common.motifs')}
            </p>
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')}
              className="p-1.5 rounded-full text-ink-soft border border-rule hover:text-accent-strong hover:border-accent transition-colors"
            >
              {theme === 'dark' ? <SunIcon className="w-4 h-4" /> : <MoonIcon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setLang(lang === 'en' ? 'zh-TW' : 'en')}
              className="text-[11px] text-ink-soft border border-rule rounded-full px-2.5 py-1 hover:text-accent-strong hover:border-accent transition-colors"
            >
              {t('lang.switch')}
            </button>
          </div>
        </header>

        <main className="flex-1 min-h-0 relative">
          {view === 'discover' && <DiscoverView onOpen={setDetailId} />}
          {view === 'database' && <DatabaseView onOpen={setDetailId} />}
          {view === 'map' && <MapView onOpen={setDetailId} />}
          {view === 'network' && <NetworkView onOpen={setDetailId} />}
          {view === 'embedding' && <EmbeddingView key={theme} onOpen={setDetailId} />}
          {view === 'notebook' && <NotebookView />}
          {view === 'chat' && <ChatView onOpen={setDetailId} />}
        </main>

        <footer className="px-4 sm:px-6 py-2 bg-paper-raised border-t border-rule">
          <p className="text-[11px] text-ink-faint leading-relaxed">
            {t('footer.sample')} {t('footer.ethics')}
          </p>
        </footer>

        {detailId && (
          <TextDetail id={detailId} onClose={() => setDetailId(null)} onOpenRelated={setDetailId} />
        )}
      </div>
    </div>
  )
}
