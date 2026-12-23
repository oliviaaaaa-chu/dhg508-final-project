import { useI18n } from '../i18n/index.jsx'

// Reading views (Search, Compare, Database, Notebook) share this column so
// page titles, spacing and max-widths stay identical across the app.
export function Page({ title, subtitle, wide = false, children }) {
  return (
    <div className="h-full overflow-y-auto">
      <div className={`view-column ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
        <div className="mb-6">
          <h2 className="text-[26px] sm:text-3xl font-display font-semibold text-ink-strong leading-tight">{title}</h2>
          {subtitle && <p className="text-sm text-ink-soft mt-1.5 leading-relaxed max-w-xl">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  )
}

// Shared empty/placeholder state: icon, headline, hint and optional actions.
// Never repeats the page subtitle — it says what to *do* next.
export function EmptyState({ icon: Icon, title, hint, children, dashed = true }) {
  return (
    <div
      className={`text-center px-6 py-10 sm:py-12 rounded-2xl border ${
        dashed ? 'border-dashed border-rule-strong bg-paper-raised/50' : 'bg-paper-raised border-rule'
      }`}
    >
      {Icon && <Icon className="w-9 h-9 mx-auto mb-3 text-rule-strong" />}
      {title && <p className="font-display text-lg text-ink font-semibold">{title}</p>}
      {hint && <p className="text-sm text-ink-soft mt-1.5 max-w-sm mx-auto leading-relaxed">{hint}</p>}
      {children}
    </div>
  )
}

// Small pill button used for mode toggles and example chips everywhere.
export function Pill({ active = false, onClick, children, className = '', title }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${className} ${
        active
          ? 'bg-strong text-on-strong border-strong'
          : 'bg-paper-raised border-rule text-ink-soft hover:border-accent hover:text-accent-strong'
      }`}
    >
      {children}
    </button>
  )
}
