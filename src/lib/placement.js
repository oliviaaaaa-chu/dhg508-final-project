// Placement rules (design doc, Work 2 / open question 1): every map pin needs
// an articulable "why". The corpus already encodes that reasoning inside the
// region strings ("symbolic pin", "collection pin", "narrator's home town",
// exact toponyms) — this module makes the implicit rule explicit instead of
// re-researching 5,494 frozen texts.
//
// Four tiers, one honest formula each:
//  - confirmed    the story itself names the place; the pin marks it
//  - symbolic     a mythic place with no earthly coordinate, pinned to an
//                 interpreted/representative spot (declared in the region)
//  - collection   the pin marks where the story was collected or told, not
//                 where its events happen
//  - approximate  placed in the tradition's broader area; reference only
//
// Known limit: a few regions name exact toponyms without a place-type word or
// comma (e.g. "Nineveh to Ecbatane (Assyria to Media)") and land in
// `approximate` — they stay honest because the UI always shows the region's own
// annotation. Upgrade path (design doc): curated `placement` notes in the
// batches override these formulae.

export const LOCATION_NAMED = { en: 'Location named in the text', zh: '文中指明的地點' }
export const WHY_HERE = { en: 'Why here?', zh: '為何標在這裏？' }

// Words whose parenthetical/clause is a placement annotation rather than a
// place name — the recorded evidence for why a dot sits where it sits.
const NOTE_KEYWORDS_RE =
  /symbolic|mythic|vision|collection pin|narrator|archive region|recorded only|home town|home province|home city|where the story was told|story well known|story localized|story popular|tale common|popular among|versions|variants|tale cycle|grandmother|chant homeland|as told by/i

// Extract the recorded placement annotation from the region string:
//  - a parenthetical carrying an annotation keyword wins
//    ("Kurukshetra (symbolic pin)" -> "symbolic pin")
//  - else a trailing clause introduced by one ("... symbolic pin at X")
//  - returns '' when the region is just a plain place name
function recordedNote(region) {
  const parens = [...region.matchAll(/\(([^)]+)\)/g)]
    .map((m) => m[1].trim())
    .filter((s) => NOTE_KEYWORDS_RE.test(s))
  if (parens.length) return parens.join(' · ')
  const clause = region.match(
    /(?:^|[,;])\s*((?:symbolic|mythic|vision|collection pin|narrator|archive region|where the story was told|as told by)[^)]*)$/i
  )
  const note = clause ? clause[1].trim() : ''
  return note && note !== region ? note : ''
}

const SYMBOLIC_RE = /symbolic|mythic|vision/i

const COLLECTION_RE =
  /collection pin|narrator|archive region|recorded only|home town|home province|home city|where the story was told|story well known|story localized|story popular|tale common|popular among|versions|variants|tale cycle|grandmother|chant homeland|as told by/i

// Place-type words that indicate a specific toponym rather than a broad area.
const SPECIFIC_RE =
  /\b(mount|mt\.|lake|river|island|isle|cave|tomb|temple|palace|city|pass|hill of|valley|pyramid|monastery|shrine|gulf|crag|peak|sanctuary|fort\b|village|town|codex|court|capital)\b/i

// Generic terrain/area words that read as broad regions, not named sites.
const BROAD_RE =
  /\b(coast|coastal|plains?|highlands?|lowlands?|basin|plateau|country|homeland|frontier|borderland|heartland|waters|deserts?|bush|woods?|forests?|region|district|area|seas?|sky|underworld|otherworld)\b/i

export const TIERS = {
  confirmed: {
    dashed: false,
    label: { en: 'Confirmed place', zh: '已確認地點' },
    basis: {
      en: 'The story names this place; the pin marks it.',
      zh: '故事明確提及此地點，圖釘標示該處。',
    },
  },
  symbolic: {
    dashed: true,
    label: { en: 'Symbolic pin', zh: '象徵圖釘' },
    basis: {
      en: 'The mythic place has no earthly location; the pin is an interpretive marker, shown for reference.',
      zh: '神話地點並無確切人間位置；圖釘為詮釋性標示，僅供參考。',
    },
  },
  collection: {
    dashed: true,
    label: { en: 'Collection context', zh: '採集脈絡' },
    basis: {
      en: 'The pin marks where the story was collected or told, not where its events happen.',
      zh: '圖釘標示故事的採集或講述地，而非事件發生地。',
    },
  },
  approximate: {
    dashed: true,
    label: { en: 'Approximate', zh: '近似位置' },
    basis: {
      en: "Placed in the tradition's broader area; the story names no exact place. Reference only.",
      zh: '標示於該傳統的大致區域；故事未明確提及確切地點，僅供參考。',
    },
  },
}

export function placement(tx) {
  const region = typeof tx?.region === 'object' && tx.region !== null ? tx.region.en : tx?.region
  if (!region) return { tier: 'approximate', note: '', locationNamed: LOCATION_NAMED, whyHere: WHY_HERE, ...TIERS.approximate }
  let tier
  if (SYMBOLIC_RE.test(region)) tier = 'symbolic'
  else if (COLLECTION_RE.test(region)) tier = 'collection'
  else if (BROAD_RE.test(region) && !SPECIFIC_RE.test(region)) tier = 'approximate'
  else if (SPECIFIC_RE.test(region) || region.includes(',')) tier = 'confirmed'
  else tier = 'approximate'
  return {
    tier,
    note: tier === 'confirmed' ? '' : recordedNote(region),
    locationNamed: LOCATION_NAMED,
    whyHere: WHY_HERE,
    ...TIERS[tier],
  }
}
