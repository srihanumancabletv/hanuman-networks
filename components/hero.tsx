'use client'

import { ArrowDownRight, ArrowUpRight, BadgeCheck, ReceiptText, ShieldCheck } from 'lucide-react'
import { useLanguage } from './language-provider'
import { SignalScene } from './signal-scene'

type HeroProps = {
  whatsappNumber: string
}

export function Hero({ whatsappNumber }: HeroProps) {
  const { t } = useLanguage()

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="eyebrow">
          <span className="eyebrow-dot" aria-hidden="true" />
          {t.hero.eyebrow}
        </p>

        <h1 id="hero-title" className="hero-title">
          <span>{t.hero.titleLine1}</span>
          <span className="hero-title-muted">{t.hero.titleLine2}</span>
          <span className="hero-title-accent">{t.hero.titleAccent}</span>
        </h1>

        <p className="hero-description">{t.hero.description}</p>

        <div className="hero-actions">
          <a className="btn btn-primary" href="#plans">
            {t.hero.findPlan}
            <ArrowDownRight aria-hidden="true" className="size-4" />
          </a>
          <a
            className="btn btn-ghost"
            href={`https://wa.me/${whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.hero.talkToTeam}
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        </div>

        <ul className="hero-benefits" aria-label={t.hero.footnote}>
          <li>
            <ShieldCheck aria-hidden="true" />
            {t.hero.benefitLocal}
          </li>
          <li>
            <ReceiptText aria-hidden="true" />
            {t.hero.benefitOneBill}
          </li>
          <li>
            <BadgeCheck aria-hidden="true" />
            {t.hero.benefitSimple}
          </li>
        </ul>
      </div>

      <SignalScene />
    </section>
  )
}
