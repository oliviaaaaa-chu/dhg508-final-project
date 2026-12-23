import { useI18n } from '../i18n/index.jsx'

export default function MotifChip({ motif, onClick }) {
  const { L } = useI18n()
  if (!motif) return null
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-baseline gap-1.5 bg-accent-soft border border-accent/30 text-accent-strong rounded-full px-2.5 py-0.5 text-xs hover:bg-accent/15 transition-colors ${
        onClick ? 'cursor-pointer' : 'cursor-default'
      }`}
      title={motif.code}
    >
      <span className="font-medium">{L(motif.name)}</span>
      <span className="text-accent/70 text-[10px]">{motif.code}</span>
    </button>
  )
}
