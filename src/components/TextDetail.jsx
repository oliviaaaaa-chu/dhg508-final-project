import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/index.jsx'
import { textById, motifById, related, ensureMatrix, matrixIsReady } from '../lib/search.js'
import { tradColor, TRADITIONS } from '../lib/colors.js'
import PlacementLine from './PlacementLine.jsx'
import SaveButton from './SaveButton.jsx'
import MotifChip from './MotifChip.jsx'
import { CloseIcon } from './Icons.jsx'

// One excerpt, shown in the interface language only: Chinese mode shows the
// AI translation (clearly labelled), English mode shows the public-domain
// original. The toggle flips to the other language.
function PassageCard({ p, title, region, textId }) {
  const { t, lang } = useI18n()
  const hasZh = typeof p.zh === 'string' && p.zh.trim().length > 0
  const [mode, setMode] = useState(lang === 'zh-TW' && hasZh ? 'translation' : 'original')
  useEffect(() => {
    setMode(lang === 'zh-TW' && hasZh ? 'translation' : 'original')
  }, [lang, hasZh])
  const showZh = hasZh && mode === 'translation'
  const showEn = mode === 'original'
  return (
    <div className="bg-paper border border-rule rounded-xl p-3.5">
      {showZh && (
        <p className="text-[10px] text-accent-strong bg-accent-soft border border-accent/30 rounded px-2 py-1 mb-2 inline-block">
          {t('common.translationNote')}
        </p>
      )}
      <div className="space-y-2.5">
        {showZh && (
          <p className={`text-sm leading-relaxed text-ink font-serif`} lang="zh-Hant">“{p.zh}”</p>
        )}
        {showEn && (
          <p className={`text-sm leading-relaxed text-ink font-serif`}>“{p.text}”</p>
        )}
      </div>
      <div className="flex items-center justify-between mt-2.5">
        <span className="text-[11px] text-ink-faint">
          {t('common.excerptCondensed')} {p.id}
        </span>
        <div className="flex items-center gap-2">
          {hasZh && (
            <button
              onClick={() => setMode(showZh ? 'original' : 'translation')}
              className="text-[11px] text-ink-soft border border-rule rounded-full px-2 py-0.5 hover:text-ink hover:border-ink-faint transition-colors"
            >
              {showZh ? t('common.showOriginal') : t('common.showTranslation')}
            </button>
          )}
          <SaveButton
            item={{
              type: 'excerpt',
              ref: `${textId}:${p.id}`,
              title: `${title} — ${t('common.excerptCondensed')} ${p.id}`,
              subtitle: region,
              text: showZh ? p.zh : p.text,
              meta: { textId, passageId: p.id, lang: showZh ? 'zh-TW' : 'en' },
            }}
          />
        </div>
      </div>
    </div>
  )
}

function SectionTitle({ children }) {
  return <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint mb-2">{children}</h3>
}

export default function TextDetail({ id, onClose, onOpenRelated }) {
  const { t, L, lang } = useI18n()
  const [matrixReady, setMatrixReady] = useState(matrixIsReady())
  useEffect(() => {
    if (!matrixReady) ensureMatrix().then(setMatrixReady)
  }, [matrixReady])
  const text = textById.get(id)
  if (!text) return null
  const relatedTexts = matrixReady ? related(id, 3) : []

  return (
    <div className="absolute inset-y-0 right-0 z-[1200] w-full max-w-md bg-paper-raised shadow-2xl border-l border-rule flex flex-col anim-slide-right">
      <div className="flex items-start justify-between gap-4 p-5 border-b border-rule bg-paper-raised">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: tradColor(text.tradition) }} />
            <span className="text-xs font-medium uppercase tracking-wide text-ink-soft">
              {L(TRADITIONS[text.tradition] || { en: text.tradition })}
            </span>
            {text.category && (
              <span className="text-[10px] font-semibold uppercase tracking-wider bg-paper-dim text-ink-soft rounded-full px-2 py-0.5">
                {t(`db.cat.${text.category}`)}
              </span>
            )}
          </div>
          <h2 className="text-xl font-display font-semibold leading-snug text-ink-strong">{L(text.title)}</h2>
          <p className="text-sm text-ink-soft mt-1">
            {L(text.region)} · {text.period}
          </p>
          <PlacementLine text={text} className="mt-2" />
        </div>
        <button onClick={onClose} className="p-1.5 rounded-full hover:bg-paper-dim text-ink-soft transition-colors" title={t('common.close')}>
          <CloseIcon />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <section>
          <SectionTitle>{t('common.summary')}</SectionTitle>
          <p className="text-sm leading-relaxed text-ink">{L(text.summary)}</p>
        </section>

        <section>
          <SectionTitle>{t('common.motifs')}</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {text.motifs.map((m) => (
              <MotifChip key={m} motif={motifById.get(m)} />
            ))}
          </div>
        </section>

        <section>
          <SectionTitle>{t('common.passages')}</SectionTitle>
          <div className="space-y-2.5">
            {text.passages.map((p) => (
              <PassageCard key={p.id} p={p} title={L(text.title)} region={L(text.region)} textId={text.id} />
            ))}
          </div>
        </section>

        <section>
          <SectionTitle>{t('common.source')}</SectionTitle>
          <div className="text-sm text-ink-soft space-y-0.5">
            <p>{text.source.work}</p>
            <p>{text.source.archive}</p>
            {text.source.url && (
              <a href={text.source.url} target="_blank" rel="noreferrer" className="text-accent hover:underline break-all">
                {text.source.url}
              </a>
            )}
          </div>
        </section>

        {relatedTexts.length > 0 && onOpenRelated && (
          <section>
            <SectionTitle>Closest parallels</SectionTitle>
            <div className="space-y-1.5">
              {relatedTexts.map(({ text: rt, sim }) => (
                <button
                  key={rt.id}
                  onClick={() => onOpenRelated(rt.id)}
                  className="w-full text-left bg-paper border border-rule rounded-xl p-3 hover:border-rule-strong transition-colors flex items-center gap-3"
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: tradColor(rt.tradition) }} />
                  <span className="flex-1 text-sm font-medium text-ink">{L(rt.title)}</span>
                  <span className="text-xs text-ink-faint">{Math.round(sim * 100)}%</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="flex items-center justify-between pt-2 border-t border-rule">
          <span className="text-[11px] text-ink-faint">
            {text.lat.toFixed(2)}°, {text.lon.toFixed(2)}°
          </span>
          <SaveButton
            item={{
              type: 'text',
              ref: text.id,
              title: L(text.title),
              subtitle: `${L(TRADITIONS[text.tradition] || { en: text.tradition })} · ${L(text.region)}`,
              text: L(text.summary),
              meta: { textId: text.id, motifs: text.motifs },
            }}
          />
        </section>
      </div>
    </div>
  )
}
