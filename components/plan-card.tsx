'use client'

import {
  formatINR,
  getPlanName,
  getPricing,
  getSpeedMbps,
  getSpeedOptions,
  type Plan,
} from '@/lib/plans'
import { AppIcon } from './app-icon'
import { useLanguage } from './language-provider'

const PREVIEW_APPS = 4
const PREVIEW_CHANNELS = 4

const TYPE_EMOJI = { ott: '📺', internet: '⚡', combo: '🌐' } as const

type PlanCardProps = {
  plan: Plan
  speedIndex: number
  pricingIndex: number
  onSpeedChange: (speedIndex: number) => void
  onPricingChange: (pricingIndex: number) => void
  onViewDetails: () => void
}

export function PlanCard({
  plan,
  speedIndex,
  pricingIndex,
  onSpeedChange,
  onPricingChange,
  onViewDetails,
}: PlanCardProps) {
  const { t } = useLanguage()

  const speedOptions = getSpeedOptions(plan)
  const speedMbps = getSpeedMbps(plan, speedIndex)
  const pricing = getPricing(plan, speedIndex)
  const activePricingIndex = Math.min(pricingIndex, pricing.length - 1)
  const activePricing = pricing[activePricingIndex]
  const name = getPlanName(plan, speedIndex)
  const ottApps = plan.ottApps ?? []
  const tvChannels = plan.tvChannelList ?? []

  return (
    <article className="plan-card" data-popular={plan.isPopular}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[16px] font-bold leading-snug tracking-[-.015em] text-ink">{name}</h3>
        <span className="pill pill-category shrink-0">{t.plan.category[plan.category]}</span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="pill pill-type">
          <span aria-hidden="true">{TYPE_EMOJI[plan.type]}</span>
          {t.plan.type[plan.type]}
        </span>
        {plan.isPopular && (
          <span className="pill pill-popular">
            <span aria-hidden="true">⭐</span>
            {t.common.popular}
          </span>
        )}
      </div>

      {speedOptions.length > 0 && (
        <div className="mt-3.5 grid grid-cols-4 gap-1.5" role="group" aria-label={t.plan.speed}>
          {speedOptions.map((option, index) => (
            <button
              key={option.speedMbps}
              type="button"
              className="speed-tab"
              aria-pressed={index === speedIndex}
              title={`${option.speedMbps} ${t.common.mbps} — ₹${formatINR(option.pricing[0].price)}`}
              onClick={() => onSpeedChange(index)}
            >
              {option.speedMbps} MBPS
            </button>
          ))}
        </div>
      )}

      {pricing.length > 1 && (
        <div
          className={`${speedOptions.length > 0 ? 'mt-1.5' : 'mt-3.5'} flex flex-wrap gap-1.5`}
          role="group"
          aria-label={t.plan.validity}
        >
          {pricing.map((option, index) => (
            <button
              key={option.label}
              type="button"
              className="option-tab"
              aria-pressed={index === activePricingIndex}
              title={`${option.label} — ₹${formatINR(option.price)}`}
              onClick={() => onPricingChange(index)}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3.5">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <p className="price">₹{formatINR(activePricing.price)}</p>
          {speedOptions.length > 1 && (
            <span className="text-[10.5px] font-medium tracking-[.02em] text-muted/80">
              × 3 · × 6 · × 12 months
            </span>
          )}
        </div>
        <p className="mt-1 text-[11px] text-muted">{activePricing.label}</p>
      </div>

      {speedMbps !== null && (
        <div className="speed-box mt-3.5">
          <span className="text-[14px] font-bold text-[#91a7ff]">
            {speedMbps} {t.common.mbps}
          </span>
          <span className="text-[11px] text-muted">{t.common.speed}</span>
        </div>
      )}

      {tvChannels.length > 0 && (
        <div className="mt-4">
          <p className="card-label flex items-center gap-1.5">
            <span aria-hidden="true">📺</span>
            {t.common.tvChannels}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {tvChannels.slice(0, PREVIEW_CHANNELS).map((channel) => (
              <div key={channel} className="channel-chip">
                <span aria-hidden="true">📺</span>
                <span className="truncate">{channel}</span>
              </div>
            ))}
          </div>
          {tvChannels.length > PREVIEW_CHANNELS && (
            <p className="mt-1.5 text-[11px] font-semibold text-[#8296ff]">
              {t.common.more.replace('{{count}}', String(tvChannels.length - PREVIEW_CHANNELS))}
            </p>
          )}
        </div>
      )}

      {ottApps.length > 0 && (
        <div className="mt-4">
          <p className="card-label">{t.common.ottApps}</p>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {ottApps.slice(0, PREVIEW_APPS).map((app) => (
              <div key={app} className="app-chip">
                <AppIcon name={app} size={18} />
                <span className="app-chip-name">{app}</span>
              </div>
            ))}
          </div>
          {ottApps.length > PREVIEW_APPS && (
            <p className="mt-1.5 text-[11px] font-semibold text-[#8296ff]">
              {t.common.more.replace('{{count}}', String(ottApps.length - PREVIEW_APPS))}
            </p>
          )}
        </div>
      )}

      {plan.note && (
        <p className="mt-3 text-[11px] font-medium italic leading-relaxed text-[#e2a75b]">{plan.note}</p>
      )}

      <div className="mt-auto pt-5">
        <button type="button" className="view-btn" aria-haspopup="dialog" onClick={onViewDetails}>
          {t.common.viewDetails}
        </button>
      </div>
    </article>
  )
}
