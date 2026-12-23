import { useI18n } from '../i18n/index.jsx'
import { ChevronIcon, CloseIcon } from './Icons.jsx'

// Collapsible floating card used by the Map / Network / Embedding controls
// (filters, legends, threshold slider) — one consistent style instead of
// three hand-rolled variants.
export function FloatingCard({ label, open, onToggle, count, className = '', children }) {
  return (
    <div
      className={`bg-paper-raised/95 backdrop-blur border border-rule rounded-xl shadow-sm overflow-hidden z-[900] ${className}`}
    >
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-paper-dim/60 text-left transition-colors"
      >
        <ChevronIcon dir={open ? 'down' : 'right'} className="w-3 h-3 shrink-0 text-ink-faint" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-soft">{label}</span>
        {count != null && <span className="ml-auto text-[11px] text-ink-faint">{count}</span>}
      </button>
      {open && <div className="px-3 pb-2.5">{children}</div>}
    </div>
  )
}

// Detail panel next to a visualization (Map / Network / Embedding).
// xl and up: a static 384px side column. Below xl: a floating overlay card
// so the visualization keeps the full width — the fixed side column used to
// squeeze the canvas to ~190px on laptop-sized windows.
export function VizDetail({ show = false, onClose, hint, children }) {
  const { t } = useI18n()
  return (
    <>
      {/* static side column on wide screens */}
      <aside className="hidden xl:block w-96 shrink-0 bg-paper-raised border-l border-rule overflow-y-auto">
        {show ? <div className="p-5">{children}</div> : <div className="p-5 text-sm text-ink-faint">{hint}</div>}
      </aside>

      {/* floating overlay below xl — only when something is selected */}
      {show && (
        <div className="xl:hidden absolute inset-y-2 right-2 left-2 sm:left-auto sm:w-96 z-[1000] anim-slide-right">
          <div className="h-full bg-paper-raised border border-rule rounded-2xl shadow-xl overflow-y-auto">
            <button
              onClick={onClose}
              title={t('common.close')}
              className="absolute top-3 right-3 p-1.5 rounded-full text-ink-faint hover:text-ink hover:bg-paper-dim transition-colors"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
            <div className="p-5">{children}</div>
          </div>
        </div>
      )}
    </>
  )
}
