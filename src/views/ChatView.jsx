import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../i18n/index.jsx'
import { CHARACTERS, TRADITION_ORDER, characterById, replyLive } from '../lib/mockChat.js'
import { TRADITIONS, tradColor } from '../lib/colors.js'
import SaveButton from '../components/SaveButton.jsx'

export default function ChatView({ onOpen }) {
  const { t, L } = useI18n()
  const [characterId, setCharacterId] = useState('odin')
  const [mode, setMode] = useState('scholarly')
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const [typing, setTyping] = useState(false)
  const scrollRef = useRef(null)

  const character = characterById(characterId)

  useEffect(() => {
    setMessages([])
  }, [characterId, mode])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, typing])

  const send = async () => {
    const text = input.trim()
    if (!text || typing) return
    setInput('')
    const history = messages.slice(-10).map((m) => ({ role: m.role, content: m.text }))
    setMessages((m) => [...m, { role: 'user', text }])
    setTyping(true)
    try {
      const r = await replyLive(characterId, mode, text, L, history)
      setMessages((m) => [...m, { role: 'assistant', ...r }])
    } finally {
      setTyping(false)
    }
  }

  const confColor = {
    high: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
    medium: 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300',
    low: 'bg-paper-dim text-ink-soft',
  }

  const download = (content, filename, type) => {
    const blob = new Blob([content], { type })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const exportConversation = (format) => {
    if (!messages.length) return
    const stamp = new Date().toISOString()
    const base = `motif-atlas-chat-${character.id}-${stamp.slice(0, 10)}`
    if (format === 'json') {
      const payload = {
        app: 'Motif Atlas — Character Chat',
        exportedAt: stamp,
        character: { id: character.id, name: L(character.name), role: L(character.role), tradition: character.tradition },
        mode,
        messages: messages.map((m) => ({
          role: m.role,
          text: m.text,
          confidence: m.confidence ?? null,
          source: m.source ?? null,
          citations: m.citations ?? [],
        })),
      }
      download(JSON.stringify(payload, null, 2), `${base}.json`, 'application/json')
      return
    }
    const lines = [
      `# Character Chat — ${L(character.name)}`,
      '',
      `- Tradition: ${TRADITIONS[character.tradition]?.en || character.tradition}`,
      `- Role: ${L(character.role)}`,
      `- Mode: ${t(mode === 'scholarly' ? 'chat.mode.scholarly' : 'chat.mode.dramatic')}`,
      `- Fictionality: ${t('chat.fiction')} — ${t('chat.disclaimer')}`,
      `- Exported: ${stamp}`,
      '',
    ]
    for (const m of messages) {
      if (m.role === 'user') {
        lines.push(`**You:** ${m.text}`, '')
      } else {
        const bits = [t(mode === 'scholarly' ? 'chat.mode.scholarly' : 'chat.mode.dramatic')]
        if (m.confidence) bits.push(`${t('chat.confidence')}: ${t(`chat.confidence.${m.confidence}`)}`)
        lines.push(`**${L(character.name)}** (${bits.join(', ')}):`, '', m.text, '')
        for (const c of m.citations || []) {
          lines.push(`> ${c.title} — ${c.region} — “${c.quote}”`)
        }
        if (m.citations?.length) lines.push('')
      }
    }
    download(lines.join('\n'), `${base}.md`, 'text/markdown;charset=utf-8')
  }

  const groups = useMemo(() => {
    const q = filter.trim().toLowerCase()
    return [1, 2, 3].map((tier) => {
      const traditions = TRADITION_ORDER.filter((tr) => tr.tier === tier)
        .map((tr) => ({
          ...tr,
          characters: CHARACTERS.filter((c) => {
            if (c.tradition !== tr.slug) return false
            if (!q) return true
            const trad = TRADITIONS[tr.slug]
            const hay = [c.name.en, c.name.zh, c.role.en, c.role.zh, trad?.en || '', trad?.zh || '']
              .join(' ')
              .toLowerCase()
            return hay.includes(q)
          }),
        }))
        .filter((tr) => tr.characters.length > 0)
      return { tier, traditions }
    }).filter((g) => g.traditions.length > 0)
  }, [filter])

  return (
    <div className="h-full flex flex-col">
      <div className="bg-accent-soft border-b border-accent/30 px-6 py-2.5 flex items-center gap-2.5">
        <span className="text-[10px] font-bold uppercase tracking-wider bg-accent text-on-strong rounded-full px-2 py-0.5 shrink-0">
          {t('chat.fiction')}
        </span>
        <p className="text-xs text-accent-strong leading-snug">{t('chat.disclaimer')}</p>
      </div>

      <div className="flex-1 overflow-y-auto" ref={scrollRef}>
        <div className="max-w-3xl mx-auto px-6 py-5">
          {/* compact character bar */}
          <div className="flex items-center gap-3 mb-5">
            <button
              onClick={() => { setPickerOpen(true); setFilter('') }}
              className="flex items-center gap-2 rounded-full border border-rule bg-paper-raised pl-2 pr-3 py-1.5 hover:border-accent transition-colors"
              title={character ? L(character.blurb) : ''}
            >
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: tradColor(character.tradition) }} />
              <span className="font-display font-semibold text-ink-strong text-sm">{L(character.name)}</span>
              <span className="text-[11px] text-ink-faint hidden sm:inline">{L(character.role)}</span>
              <span className="text-[11px] text-ink-faint border-l border-rule pl-2">{t('chat.change')}</span>
            </button>
            <div className="flex rounded-full border border-rule overflow-hidden ml-auto shrink-0">
              {['scholarly', 'dramatic'].map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  title={t(m === 'scholarly' ? 'chat.modeDesc.scholarly' : 'chat.modeDesc.dramatic')}
                  className={`text-xs px-3.5 py-1.5 transition-colors ${
                    mode === m ? 'bg-strong text-on-strong' : 'bg-paper-raised text-ink-soft hover:bg-paper-dim'
                  }`}
                >
                  {t(m === 'scholarly' ? 'chat.mode.scholarly' : 'chat.mode.dramatic')}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {messages.length === 0 && (
              <p className="text-sm text-ink-faint text-center py-10">{t('chat.placeholder')}</p>
            )}
            {messages.map((m, i) =>
              m.role === 'user' ? (
                <div key={i} className="flex justify-end">
                  <div className="bg-strong text-on-strong rounded-2xl rounded-br-md px-4 py-2.5 max-w-[80%] text-sm leading-relaxed">
                    {m.text}
                  </div>
                </div>
              ) : (
                <div key={i} className="flex flex-col items-start gap-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-ink-soft">
                      {L(character.name)} · {t(mode === 'scholarly' ? 'chat.mode.scholarly' : 'chat.mode.dramatic')}
                    </span>
                    {mode === 'scholarly' && (
                      <span className={`text-[10px] font-bold uppercase rounded-full px-2 py-0.5 ${confColor[m.confidence]}`}>
                        {t('chat.confidence')}: {t(`chat.confidence.${m.confidence}`)}
                      </span>
                    )}
                  </div>
                  <div className="bg-paper-raised border border-rule rounded-2xl rounded-bl-md px-4 py-3 max-w-[85%] text-sm leading-relaxed text-ink-soft">
                    {m.text}
                    {m.source !== 'live' && (
                      <p className="text-[10px] text-ink-faint mt-2 italic">{t('chat.mockNote')}</p>
                    )}
                  </div>
                  {m.citations?.length > 0 && (
                    <div className="w-full max-w-[85%] space-y-1.5 mt-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">{t('chat.sources')}</p>
                      {m.citations.map((c) => (
                        <div
                          key={c.textId}
                          onClick={() => onOpen?.(c.textId)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === 'Enter' && onOpen?.(c.textId)}
                          className="bg-paper border border-rule rounded-xl p-3 cursor-pointer hover:border-accent hover:bg-accent-soft/40 transition-colors"
                          title={t('common.openDetails')}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: tradColor(c.tradition) }} />
                            <span className="text-xs font-semibold text-ink group-hover:underline">{c.title}</span>
                            <span className="text-[11px] text-ink-faint">{c.region}</span>
                            <span className="ml-auto text-[11px] text-ink-faint shrink-0 hidden sm:inline">{t('common.openDetails')} →</span>
                          </div>
                          <p className="text-xs text-ink-soft font-serif leading-relaxed mt-1.5 line-clamp-2">“{c.quote}”</p>
                          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                            <SaveButton
                              item={{
                                type: 'chat',
                                ref: `${characterId}:${c.textId}`,
                                title: `${L(character.name)} → ${c.title}`,
                                subtitle: c.region,
                                text: c.quote,
                                meta: { textId: c.textId, character: characterId, mode },
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
            {typing && (
              <div className="flex items-center gap-1.5 text-ink-faint text-sm pl-1">
                <span className="w-1.5 h-1.5 bg-ink-faint rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-ink-faint rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-ink-faint rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* character picker overlay */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center px-4 pt-[6vh] anim-fade"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="bg-paper-raised rounded-2xl shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 pt-4 pb-2 flex items-center gap-3 border-b border-rule">
              <input
                autoFocus
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder={t('chat.filter')}
                className="flex-1 bg-paper border border-rule rounded-full px-4 py-1.5 text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
              <span className="text-[11px] text-ink-faint whitespace-nowrap">{CHARACTERS.length} {t('chat.voices')}</span>
              <button onClick={() => setPickerOpen(false)} className="text-ink-faint hover:text-ink text-lg leading-none px-1">×</button>
            </div>
            <div className="overflow-y-auto px-4 py-3">
              {groups.length === 0 && <p className="text-sm text-ink-faint py-4">{t('chat.noMatch')}</p>}
              {groups.map((g) => (
                <div key={g.tier} className="mb-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-faint pt-1.5 pb-1.5">
                    {t(`chat.tier.${g.tier}`)}
                  </p>
                  <div className="space-y-2.5">
                    {g.traditions.map((tr) => (
                      <div key={tr.slug}>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: tradColor(tr.slug) }} />
                          <span className="text-[11px] font-semibold text-ink-soft">
                            {L({ en: TRADITIONS[tr.slug]?.en || tr.slug, zh: TRADITIONS[tr.slug]?.zh || tr.slug })}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {tr.characters.map((c) => (
                            <button
                              key={c.id}
                              title={L(c.role)}
                              onClick={() => { setCharacterId(c.id); setPickerOpen(false) }}
                              className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                                characterId === c.id
                                  ? 'border-accent bg-accent-soft text-ink-strong ring-1 ring-accent/30'
                                  : 'border-rule text-ink-soft hover:border-ink-faint'
                              }`}
                            >
                              {L(c.name)}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="border-t border-rule bg-paper-raised px-6 py-3">
        <div className="max-w-3xl mx-auto flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder={t('chat.placeholder')}
            className="flex-1 bg-paper border border-rule rounded-full px-4 py-2.5 text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
          <button
            onClick={send}
            disabled={typing || !input.trim()}
            className="bg-strong text-on-strong rounded-full px-5 py-2.5 text-sm font-medium hover:bg-accent-strong disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {t('nav.chat')}
          </button>
          {messages.length > 0 && (
            <button onClick={() => setMessages([])} className="text-xs text-ink-faint hover:text-ink px-2">
              {t('chat.reset')}
            </button>
          )}
          {messages.length > 0 && (
            <div className="flex gap-1 shrink-0">
              <button
                onClick={() => exportConversation('md')}
                className="text-xs text-ink-faint hover:text-ink border border-rule rounded-full px-2.5 py-1.5"
                title={t('chat.exportMd')}
              >
                {t('chat.exportMd')}
              </button>
              <button
                onClick={() => exportConversation('json')}
                className="text-xs text-ink-faint hover:text-ink border border-rule rounded-full px-2.5 py-1.5"
                title={t('chat.exportJson')}
              >
                {t('chat.exportJson')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
