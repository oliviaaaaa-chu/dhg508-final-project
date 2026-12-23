import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useI18n } from '../i18n/index.jsx'
import { texts, motifs, search } from '../lib/search.js'
import { tradColor, TRADITIONS } from '../lib/colors.js'
import SaveButton from '../components/SaveButton.jsx'
import MotifChip from '../components/MotifChip.jsx'
import { placement, TIERS } from '../lib/placement.js'
import PlacementLine from '../components/PlacementLine.jsx'
import { FloatingCard, VizDetail } from '../components/Viz.jsx'

export default function MapView({ onOpen }) {
  const { t, L: loc } = useI18n()
  const mapRef = useRef(null)
  const containerRef = useRef(null)
  const layerRef = useRef(null)
  const [motifFilter, setMotifFilter] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [selected, setSelected] = useState(null)
  const [tileStatus, setTileStatus] = useState(null)
  const [legendOpen, setLegendOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const keywordMatches = useMemo(() => {
    if (!keyword.trim()) return null
    const s = new Set(search(keyword, 'keyword').map((r) => r.text.id))
    return s
  }, [keyword])

  const filtered = useMemo(() => {
    return texts.filter((tx) => {
      if (motifFilter !== 'all' && !tx.motifs.includes(motifFilter)) return false
      if (keywordMatches !== null && !keywordMatches.has(tx.id)) return false
      return true
    })
  }, [motifFilter, keywordMatches])

  useEffect(() => {
    if (mapRef.current || !containerRef.current) return
    mapRef.current = L.map(containerRef.current, {
      center: [18, 30],
      zoom: 2,
      minZoom: 2,
      zoomControl: false,
      worldCopyJump: true,
    })
    L.control.zoom({ position: 'bottomright' }).addTo(mapRef.current)

    const PROVIDERS = [
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Tiles &copy; Esri — Source: US National Park Service',
        maxZoom: 8,
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Tiles &copy; Esri',
        maxZoom: 13,
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Tiles &copy; Esri',
        maxZoom: 13,
      },
    ]

    let idx = 0
    let errors = 0
    let tiles = null

    const attach = (i) => {
      idx = i
      errors = 0
      if (tiles) mapRef.current.removeLayer(tiles)
      tiles = L.tileLayer(PROVIDERS[i].url, {
        attribution: PROVIDERS[i].attribution,
        maxZoom: PROVIDERS[i].maxZoom,
      })
      mapRef.current.setMaxZoom(PROVIDERS[i].maxZoom)
      tiles.on('tileerror', () => {
        errors += 1
        if (errors >= 5) {
          if (i + 1 < PROVIDERS.length) {
            setTileStatus(`tiles failed — trying backup provider ${i + 2} of ${PROVIDERS.length}…`)
            attach(i + 1)
          } else {
            setTileStatus('failed')
          }
        }
      })
      tiles.addTo(mapRef.current)
    }
    attach(0)

    layerRef.current = L.layerGroup().addTo(mapRef.current)
    // re-fit when the responsive layout swaps between overlay and side panel
    const ro = new ResizeObserver(() => mapRef.current?.invalidateSize())
    ro.observe(containerRef.current)
    setTimeout(() => mapRef.current?.invalidateSize(), 100)
    return () => {
      ro.disconnect()
      mapRef.current?.remove()
      mapRef.current = null
      layerRef.current = null
    }
  }, [])

  useEffect(() => {
    const group = layerRef.current
    if (!group) return
    group.clearLayers()
    for (const tx of filtered) {
      const n = motifFilter === 'all' ? 1 : tx.motifs.filter((m) => m === motifFilter).length
      const radius = motifFilter === 'all' ? 8 : 9 + n * 2
      const pl = placement(tx)
      const marker = L.circleMarker([tx.lat, tx.lon], {
        radius,
        color: tradColor(tx.tradition),
        fillColor: tradColor(tx.tradition),
        fillOpacity: pl.dashed ? 0.3 : 0.5,
        weight: 2,
        dashArray: pl.dashed ? '2 3' : null,
      })
      marker.bindTooltip(loc(tx.title), { direction: 'top', offset: [0, -radius] })
      marker.on('click', () => setSelected(tx))
      marker.addTo(group)
    }
  }, [filtered, motifFilter])

  const sel = selected

  return (
    <div className="h-full relative xl:flex">
      <div className="absolute inset-0 xl:relative xl:flex-1">
        <div ref={containerRef} className="absolute inset-0" />

        {tileStatus && (
          <div className="absolute top-3 left-3 z-[900] bg-accent-soft border border-accent/40 rounded-xl shadow-sm p-3 max-w-[250px]">
            <p className="text-xs text-accent-strong font-semibold">
              {tileStatus === 'failed' ? 'Map background unavailable' : 'Switching map background…'}
            </p>
            <p className="text-[11px] text-accent-strong/80 mt-0.5 leading-snug">
              {tileStatus === 'failed'
                ? 'All key-free tile providers are unreachable from your network. The markers still work — they are drawn locally. A VPN or different network may fix the background.'
                : 'The first tile provider is not responding; trying a backup. Markers are unaffected.'}
            </p>
          </div>
        )}

        <FloatingCard
          label={`${t('map.filterMotif')} · ${t('map.filterKeyword')}`}
          open={filtersOpen}
          onToggle={() => setFiltersOpen((v) => !v)}
          className="absolute top-3 right-3 w-64 max-w-[75%]"
        >
          <div className="space-y-2.5">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint block mb-1">{t('map.filterMotif')}</label>
              <select
                value={motifFilter}
                onChange={(e) => setMotifFilter(e.target.value)}
                className="w-full text-sm bg-paper-raised border border-rule rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-accent"
              >
                <option value="all">{t('common.all')}</option>
                {motifs.map((m) => (
                  <option key={m.id} value={m.id}>
                    {loc(m.name)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint block mb-1">{t('map.filterKeyword')}</label>
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={t('search.placeholder')}
                className="w-full text-sm bg-paper-raised border border-rule rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-accent"
              />
            </div>
            <p className="text-[11px] text-ink-faint leading-snug">
              {t('map.showing')} {filtered.length.toLocaleString()} · {t('map.hint')}
            </p>
            <p className="text-[11px] text-ink-faint leading-snug border-t border-rule pt-2">
              {t('map.disclaimer')}
            </p>
          </div>
        </FloatingCard>

        <FloatingCard
          label={t('map.legend')}
          open={legendOpen}
          onToggle={() => setLegendOpen((v) => !v)}
          className="absolute bottom-3 left-3 max-w-xs"
        >
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {Object.entries(TRADITIONS).map(([id, tr]) => (
              <span key={id} className="inline-flex items-center gap-1 text-[11px] text-ink-soft">
                <span className="w-2 h-2 rounded-full" style={{ background: tr.color }} />
                {loc({ en: tr.en, zh: tr.zh })}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-rule pt-1.5 mt-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] text-ink-soft">
              <span className="w-2 h-2 rounded-full" style={{ background: '#78716c' }} />
              {loc(TIERS.confirmed.label)}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-ink-soft">
              <span className="w-2 h-2 rounded-full border-2 border-dashed border-stone-500" />
              {loc(TIERS.approximate.label)}
            </span>
          </div>
        </FloatingCard>
      </div>

      <VizDetail
        show={!!sel}
        onClose={() => setSelected(null)}
        hint={<span className="block max-w-[16rem]">{t('map.hint')}</span>}
      >
        {sel && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: tradColor(sel.tradition) }} />
              <span className="text-xs font-medium uppercase tracking-wide text-ink-soft">
                {loc(TRADITIONS[sel.tradition] || { en: sel.tradition })}
              </span>
            </div>
            <h3 className="text-xl font-display font-semibold leading-snug text-ink-strong">{loc(sel.title)}</h3>
            <p className="text-sm text-ink-soft">
              {loc(sel.region)} · {sel.period} · {sel.lat.toFixed(2)}°, {sel.lon.toFixed(2)}°
            </p>
            <PlacementLine text={sel} />
            <p className="text-sm leading-relaxed text-ink">{loc(sel.summary)}</p>
            <div className="flex flex-wrap gap-1.5">
              {sel.motifs.map((m) => (
                <MotifChip key={m} motif={motifs.find((x) => x.id === m)} />
              ))}
            </div>
            {sel.passages.slice(0, 1).map((p) => (
              <div key={p.id} className="bg-paper border border-rule rounded-xl p-3.5">
                <p className="text-sm leading-relaxed text-ink font-serif">“{p.text}”</p>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2">
              <SaveButton
                item={{
                  type: 'map',
                  ref: `${sel.id}@${motifFilter}`,
                  title: loc(sel.title),
                  subtitle: `${loc(sel.region)} · ${t(motifFilter === 'all' ? 'common.all' : 'common.motifs')}: ${
                    motifFilter === 'all' ? '—' : loc(motifs.find((x) => x.id === motifFilter).name)
                  }`,
                  text: loc(sel.summary),
                  meta: { lat: sel.lat, lon: sel.lon, textId: sel.id, motifFilter },
                }}
              />
              <button
                onClick={() => onOpen(sel.id)}
                className="text-xs font-medium rounded-full px-3 py-1.5 border border-rule bg-paper-raised text-ink-soft hover:bg-strong hover:text-on-strong hover:border-ink transition-colors"
              >
                {t('common.openDetails')}
              </button>
            </div>
          </div>
        )}
      </VizDetail>
    </div>
  )
}
