import rawFallbackCatalogue from './plans.json'
import { analyzeJsonRepair, locateJsonError, type JsonFailure, type JsonIssue } from './catalogue-repair'
import type {
  Catalogue,
  OfferBanner,
  Plan,
  PlanCategory,
  PlanType,
  PricingOption,
  SpeedOption,
} from './plans'

/** Raw gist URL without a commit hash so edits to the gist are picked up automatically. */
export const CATALOGUE_GIST_URL =
  'https://gist.githubusercontent.com/srihanumancabletv/2a0c27076959cc3ca9b17b4e80807bdd/raw/gistfile1.txt'

const REVALIDATE_SECONDS = 30
const MAX_PLANS = 200
const MAX_STRING_ARRAY_ITEMS = 300
const WHATSAPP_PATTERN = /^\d{10,15}$/
const PLAN_TYPES = new Set(['ott', 'internet', 'combo'])
const PLAN_CATEGORIES = new Set(['basic', 'standard', 'premium', 'ultra'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isString(value: unknown, maxLength: number, allowEmpty = false): value is string {
  return (
    typeof value === 'string' &&
    value.length <= maxLength &&
    (allowEmpty || value.trim().length > 0)
  )
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function parsePricing(value: unknown): PricingOption[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 20) return null

  const pricing: PricingOption[] = []
  for (const item of value) {
    if (!isRecord(item)) return null
    const { label, months, price } = item
    if (!isString(label, 60)) return null
    if (!Number.isInteger(months) || (months as number) <= 0 || (months as number) > 120) return null
    if (!isFiniteNumber(price) || price <= 0 || price > 10_000_000) return null
    pricing.push({ label, months: months as number, price })
  }
  return pricing
}

function parseSpeedOptions(value: unknown): SpeedOption[] | undefined | null {
  if (value === undefined) return undefined
  if (!Array.isArray(value) || value.length === 0 || value.length > 20) return null

  const options: SpeedOption[] = []
  for (const item of value) {
    if (!isRecord(item)) return null
    const { speedMbps, pricing } = item
    if (!isFiniteNumber(speedMbps) || speedMbps <= 0 || speedMbps > 100_000) return null
    const parsedPricing = parsePricing(pricing)
    if (!parsedPricing) return null
    options.push({ speedMbps, pricing: parsedPricing })
  }
  return options
}

function parseStringArray(value: unknown, maxItemLength: number): string[] | undefined | null {
  if (value === undefined) return undefined
  if (!Array.isArray(value) || value.length > MAX_STRING_ARRAY_ITEMS) return null
  if (!value.every((item) => isString(item, maxItemLength))) return null
  return value as string[]
}

/** Fixes recurring typos in human-readable catalogue text without touching ids. */
function fixCatalogueTypo(text: string): string {
  return text
    .replace(/\bOtt\b/gi, 'OTT')
    .replace(/\bAndirod\b/gi, 'Android')
    .replace(/\bSHERMAROO\b/gi, 'SHEMAROO')
    .replace(/\bAHA-Tamil\b/gi, 'AHA TAMIL')
    .replace(/Live News chanels, religion and local channle's/gi, 'live news channels, religious and local channels')
}

function parsePlan(value: unknown): Plan | null {
  if (!isRecord(value)) return null

  const {
    id,
    type,
    name,
    category,
    isPopular,
    sortOrder,
    pricing,
    speedOptions,
    speedMbps,
    tvChannels,
    tvChannelList,
    ottCount,
    ottApps,
    note,
  } = value

  if (!isString(id, 80) || !isString(name, 120)) return null
  if (!isString(type, 16) || !PLAN_TYPES.has(type)) return null
  if (!isString(category, 16) || !PLAN_CATEGORIES.has(category)) return null
  if (typeof isPopular !== 'boolean') return null
  if (!isFiniteNumber(sortOrder)) return null
  if (
    ottCount !== undefined &&
    (!Number.isInteger(ottCount) || (ottCount as number) < 0 || (ottCount as number) > 10_000)
  ) {
    return null
  }

  const parsedPricing = parsePricing(pricing)
  if (!parsedPricing) return null

  const parsedSpeedOptions = parseSpeedOptions(speedOptions)
  if (parsedSpeedOptions === null) return null

  if (speedMbps !== undefined && (!isFiniteNumber(speedMbps) || speedMbps <= 0 || speedMbps > 100_000)) {
    return null
  }
  if (tvChannels !== undefined && tvChannels !== null) {
    if (!Number.isInteger(tvChannels) || (tvChannels as number) < 0 || (tvChannels as number) > 10_000) {
      return null
    }
  }
  if (note !== undefined && !isString(note, 300, true)) return null

  const parsedChannelList = parseStringArray(tvChannelList, 80)
  if (parsedChannelList === null) return null
  const parsedOttApps = parseStringArray(ottApps, 80)
  if (parsedOttApps === null) return null

  const plan: Plan = {
    id,
    type: type as PlanType,
    name: fixCatalogueTypo(name),
    category: category as PlanCategory,
    isPopular,
    sortOrder,
    pricing: parsedPricing,
  }

  // The listed apps are the source of truth so a stale ottCount never shows a wrong total.
  const effectiveOttCount =
    parsedOttApps && parsedOttApps.length > 0 ? parsedOttApps.length : (ottCount as number | undefined)
  if (effectiveOttCount !== undefined) plan.ottCount = effectiveOttCount
  if (parsedSpeedOptions !== undefined) plan.speedOptions = parsedSpeedOptions
  if (speedMbps !== undefined) plan.speedMbps = speedMbps
  if (tvChannels !== undefined) plan.tvChannels = tvChannels as number | null
  if (parsedChannelList !== undefined) plan.tvChannelList = parsedChannelList.map(fixCatalogueTypo)
  if (parsedOttApps !== undefined) plan.ottApps = parsedOttApps.map(fixCatalogueTypo)
  if (note !== undefined) plan.note = fixCatalogueTypo(note)

  return plan
}

function parseOfferBanner(value: unknown): OfferBanner | null {
  if (!isRecord(value)) return null
  const { enabled, eyebrow, title, message, ctaLabel, ctaTarget } = value
  if (typeof enabled !== 'boolean') return null
  if (!isString(eyebrow, 120, true) || !isString(title, 160, true) || !isString(message, 300, true)) {
    return null
  }
  if (ctaLabel !== undefined && !isString(ctaLabel, 80, true)) return null
  if (ctaTarget !== undefined && !isString(ctaTarget, 200, true)) return null

  const banner: OfferBanner = { enabled, eyebrow, title, message }
  if (ctaLabel !== undefined) banner.ctaLabel = ctaLabel
  if (ctaTarget !== undefined) banner.ctaTarget = ctaTarget
  return banner
}

/** Validates untrusted catalogue JSON and returns only the known fields. */
export function parseCatalogue(value: unknown): Catalogue | null {
  if (!isRecord(value)) return null

  const { whatsappNumber, operatorName, offerBanner, plans } = value
  if (!isString(whatsappNumber, 20) || !WHATSAPP_PATTERN.test(whatsappNumber)) return null
  if (!isString(operatorName, 100)) return null

  const parsedBanner = parseOfferBanner(offerBanner)
  if (!parsedBanner) return null

  if (!Array.isArray(plans) || plans.length === 0 || plans.length > MAX_PLANS) return null

  const parsedPlans: Plan[] = []
  const seenIds = new Set<string>()
  for (const candidate of plans) {
    const plan = parsePlan(candidate)
    if (!plan || seenIds.has(plan.id)) return null
    seenIds.add(plan.id)
    parsedPlans.push(plan)
  }

  return {
    whatsappNumber,
    operatorName,
    offerBanner: parsedBanner,
    plans: parsedPlans,
  }
}

function loadFallbackCatalogue(): Catalogue {
  const fallback = parseCatalogue(rawFallbackCatalogue)
  if (!fallback) {
    throw new Error('Bundled plans.json is not a valid catalogue')
  }
  return fallback
}

const FALLBACK_CATALOGUE = loadFallbackCatalogue()

/** Owner-facing report about problems found in the gist. */
export type CatalogueNotice =
  | { kind: 'repaired'; fixes: JsonIssue[] }
  | ({ kind: 'syntax-error' } & JsonFailure)
  | { kind: 'shape-error'; message: string }

export type CatalogueResult = {
  catalogue: Catalogue
  notice: CatalogueNotice | null
}

/**
 * Loads plans from the public gist (polled every 30 seconds) and repairs
 * common hand-editing slips in its JSON before validating it. Returns a notice
 * with the row and suggested fix whenever the gist had to be repaired or
 * could not be used, falling back to the bundled plans.json in that case.
 */
export async function getCatalogue(): Promise<CatalogueResult> {
  try {
    // A 30-second bucket in the URL bypasses stale CDN copies so gist edits show up promptly.
    const cacheBucket = Math.floor(Date.now() / 1000 / REVALIDATE_SECONDS)
    const response = await fetch(`${CATALOGUE_GIST_URL}?v=${cacheBucket}`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: REVALIDATE_SECONDS },
    })
    if (!response.ok) {
      throw new Error(`gist responded with ${response.status}`)
    }

    const rawText = await response.text()
    let parsedValue: unknown
    let notice: CatalogueNotice | null = null

    try {
      parsedValue = JSON.parse(rawText)
    } catch (parseError) {
      const analysis = analyzeJsonRepair(rawText)
      try {
        parsedValue = JSON.parse(analysis.text)
      } catch {
        const failure = locateJsonError(rawText, parseError, analysis.problems)
        console.warn('[catalogue] Gist JSON could not be repaired:', failure.message)
        return { catalogue: FALLBACK_CATALOGUE, notice: { kind: 'syntax-error', ...failure } }
      }
      if (analysis.fixes.length > 0) {
        console.info(`[catalogue] Auto-repaired ${analysis.fixes.length} issue(s) in the gist JSON`)
        notice = { kind: 'repaired', fixes: analysis.fixes }
      }
    }

    const catalogue = parseCatalogue(parsedValue)
    if (!catalogue) {
      console.warn('[catalogue] Gist JSON parsed but did not match the catalogue format')
      return {
        catalogue: FALLBACK_CATALOGUE,
        notice: {
          kind: 'shape-error',
          message: 'The Gist is valid JSON now, but a plan is missing a required field or has a wrong value type (id, type, name, category, pricing, sortOrder and isPopular must all be valid).',
        },
      }
    }
    return { catalogue, notice }
  } catch (error) {
    console.warn(
      '[catalogue] Using bundled plans.json because the gist could not be reached:',
      error instanceof Error ? error.message : error,
    )
    return { catalogue: FALLBACK_CATALOGUE, notice: null }
  }
}
