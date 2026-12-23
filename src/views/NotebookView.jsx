import { useMemo, useState } from 'react'
import { useI18n } from '../i18n/index.jsx'
import { useNotebook } from '../store/notebook.js'
import { CloseIcon, NotebookIcon } from '../components/Icons.jsx'
import { Page, EmptyState, Pill } from '../components/Page.jsx'

const TYPE_KEYS = {
  text: 'notebook.type.text',
  excerpt: 'notebook.type.excerpt',
  map: 'notebook.type.map',
  network: 'notebook.type.network',
  chat: 'notebook.type.chat',
  note: 'notebook.type.note',
}

const TYPE_COLORS = {
  text: 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300',
  excerpt: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  map: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  network: 'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
  chat: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
  note: 'bg-paper-dim text-ink-soft',
}

export default function NotebookView() {
  const { t, lang } = useI18n()
  const items = useNotebook((s) => s.items)
  const remove = useNotebook((s) => s.remove)
  const setNote = useNotebook((s) => s.setNote)
  const clear = useNotebook((s) => s.clear)
  const [filter, setFilter] = useState('all')
  const [copied, setCopied] = useState(false)

  const shown = useMemo(
    () => (filter === 'all' ? items : items.filter((i) => i.type === filter)),
    [items, filter]
  )

  const exportJSON = () => {
    const data = JSON.stringify({ project: 'Motif Atlas — DHG508', exportedAt: new Date().toISOString(), items }, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `motif-atlas-notebook-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const toMarkdown = () => {
    const lines = items.map((i) => {
      const head = `## [${i.type}] ${i.title}`
      const sub = i.subtitle ? `*${i.subtitle}*` : ''
      const body = i.text ? `> ${i.text}` : ''
      const note = i.note ? `\n**Note:** ${i.note}` : ''
      return [head, sub, body, note].filter(Boolean).join('\n')
    })
    return `# Motif Atlas — Notebook\n\n${lines.join('\n\n')}`
  }

  const copyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(toMarkdown())
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      void copied
    }
  }

  const types = ['all', 'text', 'excerpt', 'map', 'network', 'chat']

  return (
    <Page title={t('notebook.title')} subtitle={t('notebook.subtitle')}>
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <button onClick={exportJSON} className="text-xs font-medium rounded-lg px-3 py-2 border border-rule bg-paper-raised text-ink-soft hover:bg-strong hover:text-on-strong hover:border-strong transition-colors">
          {t('common.exportJSON')}
        </button>
        <button onClick={copyMarkdown} className="text-xs font-medium rounded-lg px-3 py-2 border border-rule bg-paper-raised text-ink-soft hover:bg-strong hover:text-on-strong hover:border-strong transition-colors">
          {copied ? t('common.copied') : t('common.copyMarkdown')}
        </button>
        {items.length > 0 && (
          <button onClick={clear} className="text-xs font-medium rounded-lg px-3 py-2 border border-red-200 bg-paper-raised text-red-600 hover:bg-red-50 transition-colors">
            {t('common.clearAll')}
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 mb-4">
        {types.map((ty) => (
          <Pill key={ty} active={filter === ty} onClick={() => setFilter(ty)}>
            {ty === 'all' ? t('common.all') : `${t(TYPE_KEYS[ty])} (${items.filter((i) => i.type === ty).length})`}
          </Pill>
        ))}
      </div>

      {shown.length === 0 && (
        <EmptyState icon={NotebookIcon} title={t('common.empty')} />
      )}

      <div className="space-y-3 pb-10">
        {shown.map((i) => (
          <article key={i.uid} className="bg-paper-raised border border-rule rounded-xl p-4">
            <div className="flex items-start gap-3">
              <span className={`text-[10px] font-bold uppercase rounded-full px-2 py-1 shrink-0 ${TYPE_COLORS[i.type] || TYPE_COLORS.note}`}>
                {t(TYPE_KEYS[i.type] || TYPE_KEYS.note)}
              </span>
              <div className="flex-1 min-w-0">
                <h3 className="font-display font-semibold text-ink-strong leading-snug">{i.title}</h3>
                {i.subtitle && <p className="text-[11px] text-ink-faint mt-0.5">{i.subtitle}</p>}
                {i.text && <p className="text-sm text-ink-soft font-serif leading-relaxed mt-2 line-clamp-4">“{i.text}”</p>}
              </div>
              <button onClick={() => remove(i.uid)} className="p-1.5 rounded-full text-ink-faint hover:text-red-500 shrink-0 transition-colors" title={t('common.remove')}>
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>
            <textarea
              value={i.note || ''}
              onChange={(e) => setNote(i.uid, e.target.value)}
              placeholder={t('common.addNote')}
              rows={2}
              className="w-full mt-3 bg-paper border border-rule rounded-lg px-3 py-2 text-xs leading-relaxed focus:outline-none focus:border-accent resize-y"
            />
            <p className="text-[11px] text-ink-faint mt-1.5 text-right">
              {new Date(i.createdAt).toLocaleString(lang === 'zh-TW' ? 'zh-TW' : 'en')}
            </p>
          </article>
        ))}
      </div>
    </Page>
  )
}
