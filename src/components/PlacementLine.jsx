import { useI18n } from '../i18n/index.jsx'
import { placement } from '../lib/placement.js'

// The map's per-text placement rule, in the app's own UI (design doc, Work 2):
// confirmed pins name the location from the text; unconfirmed pins say why the
// dot sits where it sits — the tier rule plus the corpus's own recorded
// annotation as evidence.
export default function PlacementLine({ text, className = '' }) {
  const { L } = useI18n()
  const pl = placement(text)
  if (pl.tier === 'confirmed') {
    return (
      <p
        className={`flex items-start gap-1.5 text-[11px] leading-snug text-ink-soft bg-paper border border-rule rounded-lg px-2.5 py-2 ${className}`}
      >
        <span className="mt-1 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: '#059669' }} />
        <span>
          <span className="font-semibold">{L(pl.locationNamed)}: </span>
          {L(text.region)}
        </span>
      </p>
    )
  }
  return (
    <div
      className={`text-[11px] leading-snug text-ink-soft bg-paper border border-rule rounded-lg px-2.5 py-2 space-y-1 ${className}`}
    >
      <p className="flex items-start gap-1.5">
        <span className="mt-1 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: '#d97706' }} />
        <span className="font-semibold">{L(pl.whyHere)}</span>
      </p>
      <p>{L(pl.basis)}</p>
      {pl.note && <p className="text-ink-faint">“{pl.note}”</p>}
    </div>
  )
}
