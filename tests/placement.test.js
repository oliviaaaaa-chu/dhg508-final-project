import { describe, it, expect } from 'vitest'
import { placement, TIERS } from '../src/lib/placement.js'

// Placement rules (design doc, Work 2 — Crampton & Krygier): every pin needs an
// articulable why. The classifier derives the tier from the region annotation
// already recorded in the corpus; these cases are real region strings.
describe('placement classifier', () => {
  it('confirms stories that name an exact place', () => {
    for (const region of [
      'Nippur, Iraq',
      'Pomeroon River, Guyana (Warrau)',
      'Mount Olympus / Caucasus',
      'Ile-Ife, Nigeria',
      'Teamhair (Hill of Tara), Co. Meath, Ireland',
      'Uruk, Iraq',
      'Bethlehem, Judea',
    ]) {
      expect(placement({ region }).tier, region).toBe('confirmed')
      expect(placement({ region }).dashed, region).toBe(false)
    }
  })

  it('marks declared symbolic/mythic pins as interpretive', () => {
    for (const region of [
      'Kurukshetra (symbolic pin)',
      'Xibalba (the place of fear), symbolic pin at the Candelaria caves, Guatemala highlands',
      'Heaven / Pandemonium (vision-setting), Italy',
      'Latvia (symbolic pin at Riga)',
      'Bagobo mythic sky',
    ]) {
      expect(placement({ region }).tier, region).toBe('symbolic')
      expect(placement({ region }).dashed, region).toBe(true)
    }
  })

  it('marks collection/narrator context pins', () => {
    for (const region of [
      'Cattaraugus Seneca Reservation, New York (collection pin)',
      "Pagsanjan, La Laguna, Luzon, Philippines (narrator's home town)",
      'Calamba, La Laguna, Luzon, Philippines (narrator\'s home city)',
      'Bleek-Lloyd archive region',
    ]) {
      expect(placement({ region }).tier, region).toBe('collection')
    }
  })

  it('treats broad cultural areas as approximate reference only', () => {
    for (const region of [
      'West Greenland coast',
      'Guatemalan highlands',
      'Hunan',
      'Bagobo country',
      'Punjab plains (symbolic pin)'.replace(' (symbolic pin)', ''), // plain 'Punjab plains'
    ]) {
      expect(placement({ region }).tier, region).toBe('approximate')
    }
  })

  it('falls back to approximate when the region is missing', () => {
    expect(placement({}).tier).toBe('approximate')
    expect(placement({ region: { en: '' } }).tier).toBe('approximate')
  })

  it('extracts the recorded annotation as evidence for unconfirmed pins', () => {
    expect(placement({ region: 'Kurukshetra (symbolic pin)' }).note).toBe('symbolic pin')
    expect(
      placement({
        region: 'Xibalba (the place of fear), symbolic pin at the Candelaria caves, Guatemala highlands',
      }).note
    ).toBe('symbolic pin at the Candelaria caves, Guatemala highlands')
    expect(
      placement({ region: 'Cattaraugus Seneca Reservation, New York (collection pin)' }).note
    ).toBe('collection pin')
  })

  it('confirmed pins show the named location and need no note', () => {
    const pl = placement({ region: { en: 'Nippur, Iraq', zh: '尼普爾（伊拉克）' } })
    expect(pl.tier).toBe('confirmed')
    expect(pl.note).toBe('')
    expect(pl.locationNamed?.en).toBeTruthy()
    expect(pl.locationNamed?.zh).toBeTruthy()
  })

  it('suppresses the note when it would just echo the region', () => {
    expect(placement({ region: 'Bagobo mythic sky' }).note).toBe('')
  })

  it('every tier carries a bilingual label and basis sentence', () => {
    for (const key of Object.keys(TIERS)) {
      const tier = TIERS[key]
      expect(tier.label?.en, key).toBeTruthy()
      expect(tier.label?.zh, key).toBeTruthy()
      expect(tier.basis?.en, key).toBeTruthy()
      expect(tier.basis?.zh, key).toBeTruthy()
      expect(typeof tier.dashed, key).toBe('boolean')
    }
  })

  it('only confirmed pins draw solid; every other tier is dashed', () => {
    expect(TIERS.confirmed.dashed).toBe(false)
    for (const key of ['symbolic', 'collection', 'approximate']) {
      expect(TIERS[key].dashed, key).toBe(true)
    }
  })
})
