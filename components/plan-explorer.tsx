'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, Layers3, MonitorPlay, Search, Wifi, X } from 'lucide-react'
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
const TAB_ICONS = { ott: MonitorPlay, internet: Wifi, combo: Layers3 } as const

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
        <p className="catalogue-eyebrow">
          <span className="eyebrow-dot" aria-hidden="true" />
          {t.hero.sectionDivider}
        </p>
        <h2 id="plans-title">{t.home.title}</h2>
        <p>{t.home.subtitle}</p>
      </div>

      <div className="plan-console">
        <div
          role="tablist"
          aria-label={t.home.title}
          onKeyDown={handleTabKeyDown}
          className="plan-tabs"
        >
          {TAB_ORDER.map((key) => {
            const Icon = TAB_ICONS[key]
            return (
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
                <Icon aria-hidden="true" />
                <span className="type-tab-label">{t.tabs[key]}</span>
                <span className="tab-count">{counts[key]}</span>
              </button>
            )
          })}
        </div>

        <div className="plan-controls">
          <div className="search-field">
            <Search aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.home.searchPlaceholder}
              aria-label={t.home.searchPlaceholder}
              autoComplete="off"
              spellCheck={false}
              className="search-input"
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label={t.home.clearSearch}
                onClick={clearSearch}
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            )}
          </div>

          <div className="sort-field">
            <label htmlFor="plans-sort">{t.home.sortBy}</label>
            <select
              id="plans-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
            >
              {SORT_KEYS.map((key) => (
                <option key={key} value={key}>
                  {t.home.sort[key]}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" />
          </div>
        </div>

        <p className="plan-hint">{t.home.searchHint}</p>
      </div>

      <div id="plans-panel" role="tabpanel" aria-labelledby={`plans-tab-${tab}`} className="plans-panel">
        {normalizedQuery && (
          <div className="results-row">
            <p>
              {visiblePlans.length}{' '}
              {visiblePlans.length === 1 ? t.home.resultFor : t.home.resultsFor} “{normalizedQuery}”
            </p>
            <button type="button" onClick={clearSearch} className="results-clear">
              <X aria-hidden="true" className="size-3.5" />
              {t.home.clearSearch}
            </button>
          </div>
        )}

        {visiblePlans.length > 0 ? (
          <div className="plans-grid">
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
          <div className="plans-empty">
            <p className="plans-empty-title">
              {normalizedQuery ? t.home.noSearchResults : t.common.noPlans}
            </p>
            <p className="plans-empty-desc">
              {normalizedQuery ? t.home.noSearchResultsHint : t.common.noPlansDesc}
            </p>
            {normalizedQuery && (
              <button type="button" onClick={clearSearch} className="btn btn-ghost plans-empty-btn">
                <X aria-hidden="true" className="size-4" />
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
