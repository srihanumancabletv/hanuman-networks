'use client'

import { useState } from 'react'
import { ArrowDownRight, Gift, X } from 'lucide-react'
import type { OfferBanner as OfferBannerConfig } from '@/lib/plans'
import { useLanguage } from './language-provider'

type OfferBannerProps = {
  offerBanner: OfferBannerConfig
}

/** Renders only when the catalogue's offerBanner is switched on. */
export function OfferBanner({ offerBanner }: OfferBannerProps) {
  const { t } = useLanguage()
  const [dismissed, setDismissed] = useState(false)

  if (!offerBanner.enabled || dismissed) return null

  return (
    <aside className="offer-banner" aria-label={t.hero.offerAriaLabel}>
      <span className="offer-mark" aria-hidden="true">
        <Gift className="size-5" />
      </span>
      <div className="offer-copy">
        <p className="offer-eyebrow">{offerBanner.eyebrow}</p>
        <h2>{offerBanner.title}</h2>
        <p>{offerBanner.message}</p>
      </div>
      {offerBanner.ctaLabel && (
        <a className="offer-cta" href="#plans">
          {offerBanner.ctaLabel}
          <ArrowDownRight aria-hidden="true" className="size-4" />
        </a>
      )}
      <button
        type="button"
        className="offer-close"
        aria-label={t.hero.dismissOffer}
        onClick={() => setDismissed(true)}
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </aside>
  )
}
