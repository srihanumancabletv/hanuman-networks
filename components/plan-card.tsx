'use client'

import {
  ArrowRight,
  Gauge,
  Layers3,
  MonitorPlay,
  Star,
  TriangleAlert,
  Tv,
  Wifi,
} from 'lucide-react'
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

const TYPE_ICONS = { ott: MonitorPlay, internet: Wifi, combo: Layers3 } as const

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
  const TypeIcon = TYPE_ICONS[plan.type]
  const showOptions = speedOptions.length > 1 || pricing.length > 1

  return (
    <article className="plan-card" data-popular={plan.isPopular}>
      <div className="plan-card-top">
        <span className="plan-type">
          <TypeIcon aria-hidden="true" />
          {t.plan.type[plan.type]}
        </span>
        <span className="plan-category">{t.plan.category[plan.category]}</span>
      </div>

      <div className="plan-heading-row">
        <h3 className="plan-name">{name}</h3>
        {plan.isPopular && (
          <span className="plan-popular">
            <Star aria-hidden="true" />
            {t.common.popular}
          </span>
        )}
      </div>

      {showOptions && (
        <div className="plan-options">
          {speedOptions.length > 1 && (
            <div className="plan-option-group" role="group" aria-label={t.plan.speed}>
              {speedOptions.map((option, index) => (
                <button
                  key={option.speedMbps}
                  type="button"
                  className="plan-option"
                  aria-pressed={index === speedIndex}
                  title={`${option.speedMbps} ${t.common.mbps} — ₹${formatINR(option.pricing[0].price)}`}
                  onClick={() => onSpeedChange(index)}
                >
                  {option.speedMbps} {t.common.mbps}
                </button>
              ))}
            </div>
          )}

          {pricing.length > 1 && (
            <div className="plan-option-group" role="group" aria-label={t.plan.validity}>
              {pricing.map((option, index) => (
                <button
                  key={option.label}
                  type="button"
                  className="plan-option"
                  aria-pressed={index === activePricingIndex}
                  title={`${option.label} — ₹${formatINR(option.price)}`}
                  onClick={() => onPricingChange(index)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="plan-price-block">
        <span className="plan-currency">₹</span>
        <span className="plan-price">{formatINR(activePricing.price)}</span>
        <span className="plan-period">/ {activePricing.label}</span>
      </div>

      {(speedMbps !== null || tvChannels.length > 0) && (
        <div className="plan-metrics">
          {speedMbps !== null && (
            <div className="plan-metric">
              <span className="plan-metric-label">
                <Gauge aria-hidden="true" />
                {t.common.speed}
              </span>
              <span className="plan-metric-value">
                {speedMbps}
                <small>{t.common.mbps}</small>
              </span>
            </div>
          )}

          {tvChannels.length > 0 && (
            <div className="plan-metric">
              <span className="plan-metric-label">
                <Tv aria-hidden="true" />
                {t.common.tvChannels}
              </span>
              <span className="plan-metric-value">
                {plan.tvChannels ?? tvChannels.length}
                <small>{t.common.channels}</small>
              </span>
            </div>
          )}
        </div>
      )}

      {tvChannels.length > 0 && (
        <div className="plan-feature">
          <p className="plan-feature-label">
            <Tv aria-hidden="true" />
            {t.common.tvChannelList}
          </p>
          <div className="plan-chip-grid">
            {tvChannels.slice(0, PREVIEW_CHANNELS).map((channel) => (
              <div key={channel} className="plan-chip">
                <Tv aria-hidden="true" />
                <span className="plan-chip-name">{channel}</span>
              </div>
            ))}
          </div>
          {tvChannels.length > PREVIEW_CHANNELS && (
            <p className="plan-more">
              {t.common.more.replace('{{count}}', String(tvChannels.length - PREVIEW_CHANNELS))}
            </p>
          )}
        </div>
      )}

      {ottApps.length > 0 && (
        <div className="plan-feature">
          <p className="plan-feature-label">
            <MonitorPlay aria-hidden="true" />
            {t.common.ottApps}
          </p>
          <div className="plan-chip-grid">
            {ottApps.slice(0, PREVIEW_APPS).map((app) => (
              <div key={app} className="plan-chip">
                <AppIcon name={app} size={18} />
                <span className="plan-chip-name">{app}</span>
              </div>
            ))}
          </div>
          {ottApps.length > PREVIEW_APPS && (
            <p className="plan-more">
              {t.common.more.replace('{{count}}', String(ottApps.length - PREVIEW_APPS))}
            </p>
          )}
        </div>
      )}

      {plan.note && (
        <p className="plan-note">
          <TriangleAlert aria-hidden="true" />
          <span>{plan.note}</span>
        </p>
      )}

      <div className="plan-actions">
        <button type="button" className="plan-cta" aria-haspopup="dialog" onClick={onViewDetails}>
          {t.common.viewDetails}
          <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}
