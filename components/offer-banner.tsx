'use client'

import { useState } from 'react'
import { Gift, X } from 'lucide-react'
import { OFFER_BANNER } from '@/lib/plans'
import { useLanguage } from './language-provider'

/** Renders only when the catalogue's offerBanner is switched on. */
export function OfferBanner() {
  const { t } = useLanguage()
  const [dismissed, setDismissed] = useState(false)

  if (!OFFER_BANNER.enabled || dismissed) return null

  return (
    <aside className="offer-banner" aria-label={t.hero.offerAriaLabel}>
      <span className="offer-mark" aria-hidden="true">
        <Gift className="size-[22px]" />
      </span>
      <div className="offer-copy">
        <p className="offer-eyebrow">{OFFER_BANNER.eyebrow}</p>
        <h2>{OFFER_BANNER.title}</h2>
        <p>{OFFER_BANNER.message}</p>
      </div>
      {OFFER_BANNER.ctaLabel && (
        <a className="offer-cta" href="#plans">
          {OFFER_BANNER.ctaLabel}
          <span aria-hidden="true">↘</span>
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
