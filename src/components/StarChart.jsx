import { useEffect, useRef } from 'react'

// Deterministic PRNG (mulberry32) so the sky is identical on every visit —
// it is a chart, not noise.
function rng(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Classical constellations tied to myths — the chart labels use their names.
const CONSTELLATIONS = ['ORION', 'LYRA', 'DRACO', 'CYGNUS', 'ANDROMEDA', 'PERSEUS']

// The ancient star chart behind the whole app. Light mode draws it the way
// antique celestial atlases were printed — engraved ink on parchment, some
// stars ringed, faint connecting lines. Dark mode lifts it into a night sky:
// glowing stars, purple-gold lines, an astrolabe ring.
export default function StarChart() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const draw = () => {
      const dark = document.documentElement.dataset.theme === 'dark'
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      const rand = rng(20261125)
      const ink = dark ? '214,211,232' : '41,37,36'
      const gold = dark ? '217,168,78' : '180,83,9'
      const purple = '139,126,200'

      // --- star field -----------------------------------------------------
      const stars = []
      for (let i = 0; i < 150; i++) {
        stars.push({
          x: rand() * w,
          y: rand() * h,
          r: 0.4 + rand() * 1.1,
          ring: rand() < 0.16,
          bright: rand() < 0.08,
        })
      }

      // engraved/glowing stars
      for (const s of stars) {
        ctx.beginPath()
        if (dark && s.bright) {
          ctx.shadowBlur = 6
          ctx.shadowColor = `rgba(${ink},0.9)`
        } else {
          ctx.shadowBlur = 0
        }
        ctx.fillStyle = dark ? `rgba(${ink},${s.bright ? 0.75 : 0.4})` : `rgba(${ink},${s.bright ? 0.3 : 0.16})`
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0
        // engraved ring around some stars (celestial-atlas style)
        if (s.ring) {
          ctx.beginPath()
          ctx.strokeStyle = dark ? `rgba(${gold},0.22)` : `rgba(${ink},0.13)`
          ctx.lineWidth = 0.6
          ctx.arc(s.x, s.y, s.r + 2.6, 0, Math.PI * 2)
          ctx.stroke()
        }
      }

      // --- constellations ---------------------------------------------------
      // figures anchored on one star, grown by nearest neighbour within a
      // small radius — so they read as compact sky-figures, not web lines
      let idx = 0
      const used = new Set()
      ctx.font = '600 8.5px Georgia, serif'
      for (let c = 0; c < CONSTELLATIONS.length && idx + 6 < stars.length; c++) {
        const anchor = stars[idx + Math.floor(rand() * 6)]
        idx += 6
        if (used.has(anchor)) continue
        const group = [anchor]
        used.add(anchor)
        while (group.length < 4 + Math.floor(rand() * 3)) {
          let best = null
          let bestD = 260 * 260
          for (const s of stars) {
            if (used.has(s)) continue
            const d = (s.x - anchor.x) ** 2 + (s.y - anchor.y) ** 2
            if (d < bestD) { bestD = d; best = s }
          }
          if (!best) break
          group.push(best)
          used.add(best)
        }
        ctx.beginPath()
        ctx.strokeStyle = dark ? `rgba(${purple},0.13)` : `rgba(${ink},0.08)`
        ctx.lineWidth = 0.7
        group.forEach((s, i) => (i === 0 ? ctx.moveTo(s.x, s.y) : ctx.lineTo(s.x, s.y)))
        ctx.stroke()
        // node rings on the figure's stars
        ctx.strokeStyle = dark ? `rgba(${ink},0.25)` : `rgba(${ink},0.12)`
        for (const s of group) {
          ctx.beginPath()
          ctx.arc(s.x, s.y, s.r + 1.8, 0, Math.PI * 2)
          ctx.stroke()
        }
        // name, set like an engraved chart label
        const first = group[0]
        ctx.fillStyle = dark ? `rgba(${gold},0.30)` : `rgba(${ink},0.20)`
        ctx.fillText(CONSTELLATIONS[c], Math.min(first.x + 8, w - 70), first.y - 6)
      }

      // --- astrolabe ring ---------------------------------------------------
      // one large engraved circle breathing in from the top-right corner,
      // with degree ticks — like the corner plate of an antique atlas
      const cx = w * 0.86
      const cy = -h * 0.18
      const R = Math.min(w, h) * 0.75
      const ringA = dark ? 0.12 : 0.07
      ctx.strokeStyle = `rgba(${gold},${dark ? 0.14 : 0.08})`
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(cx, cy, R, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([2, 5])
      ctx.strokeStyle = `rgba(${ink},${ringA})`
      ctx.beginPath()
      ctx.arc(cx, cy, R * 0.9, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
      // ticks between the two circles
      ctx.strokeStyle = `rgba(${gold},${dark ? 0.16 : 0.09})`
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2
        const r1 = R * 0.9
        const r2 = R * (i % 6 === 0 ? 0.84 : 0.87)
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2)
        ctx.stroke()
      }

      // soft vignette in dark mode so edges recede into the sky
      if (dark) {
        const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75)
        g.addColorStop(0, 'rgba(20,22,43,0)')
        g.addColorStop(1, 'rgba(10,10,26,0.55)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }
    }

    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(document.documentElement)
    const mo = new MutationObserver(draw)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => {
      ro.disconnect()
      mo.disconnect()
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none" />
}
