import { useI18n } from '../i18n/index.jsx'
import { useNotebook } from '../store/notebook.js'
import {
  SearchIcon, LibraryIcon, MapIcon, NetworkIcon,
  EmbeddingIcon, ChatIcon, NotebookIcon, CloseIcon,
} from './Icons.jsx'

const GROUPS = [
  { key: 'nav.group.find', items: ['discover'] },
  { key: 'nav.group.browse', items: ['database', 'map', 'network', 'embedding'] },
  { key: 'nav.group.reflect', items: ['chat', 'notebook'] },
]

const ICONS = {
  discover: SearchIcon,
  database: LibraryIcon,
  map: MapIcon,
  network: NetworkIcon,
  embedding: EmbeddingIcon,
  chat: ChatIcon,
  notebook: NotebookIcon,
}

const LABELS = {
  discover: 'nav.discover',
  database: 'nav.database',
  map: 'nav.map',
  network: 'nav.network',
  embedding: 'nav.embedding',
  chat: 'nav.chat',
  notebook: 'nav.notebook',
}

// variant: 'full' (desktop: group titles + labels appear from lg up —
// below that the sidebar is an icon rail, labels collapse via CSS)
// 'drawer' (mobile: labels only, no group titles)
export function NavList({ view, setView, variant = 'full', onNavigate }) {
  const { t } = useI18n()
  const count = useNotebook((s) => s.items.length)
  const showTitles = variant === 'full'
  return (
    <ul className="flex flex-col gap-0.5">
      {GROUPS.map((g) => (
        <li key={g.key}>
          {showTitles && (
            <p className="hidden lg:block px-3 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
              {t(g.key)}
            </p>
          )}
          {!showTitles && <div className="h-px bg-rule mx-3 my-2 first:hidden" />}
          <ul className="flex flex-col gap-0.5">
            {g.items.map((id) => {
              const Icon = ICONS[id]
              const active = view === id
              return (
                <li key={id}>
                  <button
                    onClick={() => { setView(id); onNavigate?.() }}
                    title={t(LABELS[id])}
                    className={`w-full flex items-center gap-3 rounded-lg py-2 text-sm transition-colors ${
                      showTitles ? 'justify-center lg:justify-start lg:px-3' : 'px-3'
                    } ${
                      active
                        ? 'bg-strong text-on-strong font-medium'
                        : 'text-ink-soft hover:text-ink hover:bg-paper-dim/70'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span className={`whitespace-nowrap text-left ${showTitles ? 'hidden lg:inline' : ''}`}>
                      {t(LABELS[id])}
                    </span>
                    {id === 'notebook' && count > 0 && (
                      <span
                        className={`ml-auto text-[10px] font-bold rounded-full min-w-5 h-5 px-1.5 inline-flex items-center justify-center ${
                          active ? 'bg-amber-400 text-amber-950' : 'bg-accent text-on-accent'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </li>
      ))}
    </ul>
  )
}

function Brand() {
  const { t, lang, setLang } = useI18n()
  return (
    <div className="px-3 pt-5 pb-4">
      <p className="font-display text-xl leading-tight font-semibold text-ink-strong">{t('app.title')}</p>
      <p className="text-[11px] text-ink-faint mt-1">{t('app.subtitle')}</p>
      <button
        onClick={() => setLang(lang === 'en' ? 'zh-TW' : 'en')}
        className="mt-3 text-[11px] text-ink-soft border border-rule rounded-full px-2.5 py-1 hover:text-accent-strong hover:border-accent transition-colors"
      >
        {t('lang.switch')}
      </button>
    </div>
  )
}

// Desktop: paper sidebar — icon rail on md, full labels on lg.
export function DesktopSidebar({ view, setView }) {
  return (
    <nav className="hidden md:flex flex-col md:w-[68px] lg:w-60 shrink-0 bg-paper-raised border-r border-rule">
      <div className="hidden lg:block">
        <Brand />
        <div className="mx-3 h-px bg-rule" />
      </div>
      <div className="px-2 py-3 overflow-y-auto">
        <NavList view={view} setView={setView} variant="full" />
      </div>
    </nav>
  )
}

// Mobile: hamburger + slide-out drawer.
export function MobileDrawer({ view, setView, open, onClose }) {
  const { t, lang, setLang } = useI18n()
  if (!open) return null
  return (
    <div className="md:hidden fixed inset-0 z-[1300]">
      <div className="absolute inset-0 bg-black/40 anim-fade" onClick={onClose} />
      <nav className="absolute inset-y-0 left-0 w-72 max-w-[85%] bg-paper-raised border-r border-rule shadow-2xl flex flex-col anim-slide-left">
        <div className="flex items-start justify-between">
          <Brand />
          <button
            onClick={onClose}
            className="m-3 p-2 rounded-lg text-ink-soft hover:text-ink hover:bg-paper-dim transition-colors"
            title={t('common.close')}
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>
        <div className="mx-3 h-px bg-rule" />
        <div className="px-2 py-2 overflow-y-auto">
          <NavList view={view} setView={setView} variant="drawer" onNavigate={onClose} />
        </div>
        <div className="mt-auto p-4 border-t border-rule">
          <button
            onClick={() => setLang(lang === 'en' ? 'zh-TW' : 'en')}
            className="text-xs text-ink-soft border border-rule rounded-full px-3 py-1.5 hover:text-accent-strong hover:border-accent transition-colors"
          >
            {t('lang.switch')}
          </button>
        </div>
      </nav>
    </div>
  )
}
