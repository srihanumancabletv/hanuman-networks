'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, Search, X } from 'lucide-react'
import {
  SORT_KEYS,
  getPricing,
  getSpeedMbps,
  getSpeedOptions,
  matchesQuery,
  type OfferBanner as OfferBannerConfig,
  type Plan,
  type PlanType,
  type SortKey,
} from '@/lib/plans'
import { OfferBanner } from './offer-banner'
import { PlanCard } from './plan-card'
import { PlanDetailDrawer } from './plan-detail-drawer'
import { useLanguage } from './language-provider'

const TAB_ORDER: PlanType[] = ['ott', 'internet', 'combo']
const TAB_EMOJI: Record<PlanType, string> = { ott: '📺', internet: '⚡', combo: '🌐' }

type Selection = { speedIndex: number; pricingIndex: number }
type DetailState = { planId: string; speedIndex: number; pricingIndex: number }

function resolveSelection(plan: Plan, selections: Record<string, Selection>): Selection {
  const stored = selections[plan.id]
  const speedCount = Math.max(getSpeedOptions(plan).length, 1)
  const speedIndex = Math.min(Math.max(stored?.speedIndex ?? 0, 0), speedCount - 1)
  const pricing = getPricing(plan, speedIndex)
  const pricingIndex = Math.min(Math.max(stored?.pricingIndex ?? 0, 0), Math.max(pricing.length - 1, 0))
  return { speedIndex, pricingIndex }
}

function sortPlans(plans: Plan[], sort: SortKey): Plan[] {
  const list = [...plans]

  const basePrice = (plan: Plan) => getPricing(plan)[0]?.price ?? 0
  const baseSpeed = (plan: Plan) =>
    plan.type === 'internet' || plan.type === 'combo' ? (getSpeedMbps(plan) ?? 0) : 0
  const recommendedOrder = (a: Plan, b: Plan) => {
    if (a.isPopular !== b.isPopular) return a.isPopular ? -1 : 1
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder
    return basePrice(a) - basePrice(b)
  }

  switch (sort) {
    case 'priceLowToHigh':
      return list.sort((a, b) => basePrice(a) - basePrice(b) || recommendedOrder(a, b))
    case 'priceHighToLow':
      return list.sort((a, b) => basePrice(b) - basePrice(a) || recommendedOrder(a, b))
    case 'nameAToZ':
      return list.sort(
        (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) || recommendedOrder(a, b),
      )
    case 'speedHighToLow':
      return list.sort((a, b) => baseSpeed(b) - baseSpeed(a) || recommendedOrder(a, b))
    case 'speedLowToHigh':
      return list.sort((a, b) => baseSpeed(a) - baseSpeed(b) || recommendedOrder(a, b))
    case 'recommended':
    default:
      return list.sort(recommendedOrder)
  }
}

type PlanExplorerProps = {
  plans: Plan[]
  whatsappNumber: string
  offerBanner: OfferBannerConfig
}

export function PlanExplorer({ plans, whatsappNumber, offerBanner }: PlanExplorerProps) {
  const { t } = useLanguage()
  const [tab, setTab] = useState<PlanType>('ott')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('recommended')
  const [selections, setSelections] = useState<Record<string, Selection>>({})
  const [detail, setDetail] = useState<DetailState | null>(null)

  const counts = useMemo(() => {
    const result: Record<PlanType, number> = { ott: 0, internet: 0, combo: 0 }
    plans.forEach((plan) => {
      result[plan.type] += 1
    })
    return result
  }, [plans])

  const normalizedQuery = query.trim()

  const visiblePlans = useMemo(() => {
    const matches = plans.filter((plan) => plan.type === tab && matchesQuery(plan, query))
    return sortPlans(matches, sort)
  }, [plans, tab, query, sort])

  const detailPlan = detail ? (plans.find((plan) => plan.id === detail.planId) ?? null) : null

  const updateSelection = (plan: Plan, patch: Partial<Selection>) => {
    setSelections((previous) => ({
      ...previous,
      [plan.id]: { ...resolveSelection(plan, previous), ...patch },
    }))
  }

  const clearSearch = () => setQuery('')

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const offset = event.key === 'ArrowRight' ? 1 : -1
    const nextTab = TAB_ORDER[(TAB_ORDER.indexOf(tab) + offset + TAB_ORDER.length) % TAB_ORDER.length]
    setTab(nextTab)
    document.getElementById(`plans-tab-${nextTab}`)?.focus()
  }

  return (
    <section id="plans" className="catalogue-section" aria-labelledby="plans-title">
      <OfferBanner offerBanner={offerBanner} />

      <div className="catalogue-heading">
        <h2 id="plans-title">{t.home.title}</h2>
        <p className="mt-1.5 text-sm">{t.home.subtitle}</p>
      </div>

      <div
        role="tablist"
        aria-label={t.home.title}
        onKeyDown={handleTabKeyDown}
        className="mt-5 flex gap-1.5 rounded-2xl border border-line bg-[#151d35c7] p-1.5"
      >
        {TAB_ORDER.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`plans-tab-${key}`}
            aria-selected={tab === key}
            aria-controls="plans-panel"
            tabIndex={tab === key ? 0 : -1}
            className="type-tab"
            onClick={() => setTab(key)}
          >
            <span className="type-tab-emoji" aria-hidden="true">
              {TAB_EMOJI[key]}
            </span>
            <span className="type-tab-label">{t.tabs[key]}</span>
            <span className="tab-count">{counts[key]}</span>
          </button>
        ))}
      </div>

      <div id="plans-panel" role="tabpanel" aria-labelledby={`plans-tab-${tab}`} className="mt-4">
        <div className="rounded-2xl border border-line bg-white/[.03] p-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t.home.searchPlaceholder}
                aria-label={t.home.searchPlaceholder}
                autoComplete="off"
                spellCheck={false}
                className="h-10 w-full rounded-xl border border-white/10 bg-white/5 pl-10 pr-4 text-sm text-ink transition-colors placeholder:text-muted/70 focus:border-blue/70 focus:outline-none"
              />
            </div>

            <div className="relative flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 md:w-[216px]">
              <label htmlFor="plans-sort" className="shrink-0 text-[11px] font-semibold text-muted">
                {t.home.sortBy}
              </label>
              <select
                id="plans-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pr-5 text-[13px] font-semibold text-ink focus:outline-none"
              >
                {SORT_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {t.home.sort[key]}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              />
            </div>
          </div>
          <p className="mt-2 text-xs text-[#c4cbe0]">{t.home.searchHint}</p>
        </div>

        {normalizedQuery && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <p>
              {visiblePlans.length} {t.home.resultsFor} “{normalizedQuery}”
            </p>
            <button
              type="button"
              onClick={clearSearch}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[11px] font-semibold text-ink transition-colors hover:border-violet/60 hover:text-white"
            >
              <X aria-hidden="true" className="size-3.5" />
              {t.home.clearSearch}
            </button>
          </div>
        )}

        {visiblePlans.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {visiblePlans.map((plan) => {
              const selection = resolveSelection(plan, selections)
              return (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  speedIndex={selection.speedIndex}
                  pricingIndex={selection.pricingIndex}
                  onSpeedChange={(speedIndex) => updateSelection(plan, { speedIndex })}
                  onPricingChange={(pricingIndex) => updateSelection(plan, { pricingIndex })}
                  onViewDetails={() =>
                    setDetail({
                      planId: plan.id,
                      speedIndex: selection.speedIndex,
                      pricingIndex: selection.pricingIndex,
                    })
                  }
                />
              )
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-line bg-white/[.03] px-6 py-10 text-center">
            <p className="text-base font-semibold text-ink">
              {normalizedQuery ? t.home.noSearchResults : t.common.noPlans}
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-[13px] text-muted">
              {normalizedQuery ? t.home.noSearchResultsHint : t.common.noPlansDesc}
            </p>
            {normalizedQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-4 py-1.5 text-[12px] font-semibold text-ink transition-colors hover:border-violet/60 hover:text-white"
              >
                <X aria-hidden="true" className="size-3.5" />
                {t.home.clearSearch}
              </button>
            )}
          </div>
        )}
      </div>

      {detail && detailPlan && (
        <PlanDetailDrawer
          plan={detailPlan}
          speedIndex={detail.speedIndex}
          initialPricingIndex={detail.pricingIndex}
          whatsappNumber={whatsappNumber}
          onClose={() => setDetail(null)}
        />
      )}
    </section>
  )
}
