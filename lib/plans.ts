import rawCatalogue from './plans.json'

export type PlanType = 'ott' | 'internet' | 'combo'
export type PlanCategory = 'basic' | 'standard' | 'premium' | 'ultra'

export type PricingOption = {
  label: string
  months: number
  price: number
}

export type SpeedOption = {
  speedMbps: number
  pricing: PricingOption[]
}

export type Plan = {
  id: string
  type: PlanType
  name: string
  category: PlanCategory
  isPopular: boolean
  sortOrder: number
  pricing: PricingOption[]
  /** Speeds the plan can be bought at. The first option is the default. */
  speedOptions?: SpeedOption[]
  speedMbps?: number
  tvChannels?: number | null
  tvChannelList?: string[]
  ottCount: number
  ottApps?: string[]
  note?: string
}

export type OfferBanner = {
  enabled: boolean
  eyebrow: string
  title: string
  message: string
  ctaLabel?: string
  ctaTarget?: string
}

type Catalogue = {
  whatsappNumber: string
  operatorName: string
  offerBanner: OfferBanner
  plans: Plan[]
}

const catalogue = rawCatalogue as unknown as Catalogue

export const PLANS: Plan[] = catalogue.plans
export const WHATSAPP_NUMBER: string = catalogue.whatsappNumber
export const OFFER_BANNER: OfferBanner = catalogue.offerBanner

export const SORT_KEYS = [
  'recommended',
  'priceLowToHigh',
  'priceHighToLow',
  'nameAToZ',
  'speedHighToLow',
  'speedLowToHigh',
] as const

export type SortKey = (typeof SORT_KEYS)[number]

export function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN').format(value)
}

export function getSpeedOptions(plan: Plan): SpeedOption[] {
  return plan.speedOptions ?? []
}

function clampIndex(index: number, length: number): number {
  return Math.min(Math.max(index, 0), Math.max(length - 1, 0))
}

export function getSpeedMbps(plan: Plan, speedIndex = 0): number | null {
  const options = getSpeedOptions(plan)
  if (options.length > 0) {
    return options[clampIndex(speedIndex, options.length)].speedMbps
  }
  return plan.speedMbps ?? null
}

export function getPricing(plan: Plan, speedIndex = 0): PricingOption[] {
  const options = getSpeedOptions(plan)
  if (options.length > 0) {
    return options[clampIndex(speedIndex, options.length)].pricing
  }
  return plan.pricing
}

/** Plan name carrying the chosen speed, e.g. "HN Emax + Ott + 100mbps". */
export function getPlanName(plan: Plan, speedIndex = 0): string {
  if (getSpeedOptions(plan).length === 0) return plan.name
  return plan.name.replace(/\d+\s*mbps/i, `${getSpeedMbps(plan, speedIndex)}mbps`)
}

export function buildSearchIndex(plan: Plan): string {
  const parts = new Set<string>([
    plan.name,
    plan.type,
    plan.category,
    plan.note ?? '',
    ...(plan.ottApps ?? []),
    ...(plan.tvChannelList ?? []),
  ])

  const speeds = new Set<number>()
  if (plan.speedMbps) speeds.add(plan.speedMbps)
  getSpeedOptions(plan).forEach((option) => speeds.add(option.speedMbps))
  speeds.forEach((speed) => {
    parts.add(`${speed} mbps`)
    parts.add(`${speed}mbps`)
  })

  const priceLists = getSpeedOptions(plan).length > 0 ? getSpeedOptions(plan).map((option) => option.pricing) : [plan.pricing]
  priceLists.forEach((pricing) =>
    pricing.forEach((option) => {
      parts.add(option.label)
      parts.add(String(option.months))
      parts.add(String(option.price))
      parts.add(formatINR(option.price))
      parts.add(`rs ${option.price}`)
    }),
  )

  if (plan.tvChannels) parts.add(`${plan.tvChannels} channels`)

  return Array.from(parts).join(' ').toLowerCase()
}

export function matchesQuery(plan: Plan, query: string): boolean {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return true
  const index = buildSearchIndex(plan)
  return tokens.every((token) => index.includes(token))
}
