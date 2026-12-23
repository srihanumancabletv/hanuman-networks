'use client'

import { useLanguage } from './language-provider'

type HeroProps = {
  whatsappNumber: string
}

export function Hero({ whatsappNumber }: HeroProps) {
  const { t } = useLanguage()

  return (
    <>
      <section className="hero-section" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-rule" aria-hidden="true" />
            {t.hero.eyebrow}
          </p>
          <h1 id="hero-title">
            {t.hero.titleLine1}
            <br />
            <span>{t.hero.titleLine2} </span>
            <em>{t.hero.titleAccent}</em>
          </h1>
          <p className="hero-description">{t.hero.description}</p>
          <div className="hero-actions">
            <a className="button-primary" href="#plans">
              {t.hero.findPlan}
              <span aria-hidden="true">↘</span>
            </a>
            <a
              className="button-secondary"
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t.hero.talkToTeam}
              <span aria-hidden="true">↗</span>
            </a>
          </div>
          <p className="hero-footnote">
            <span className="hero-footnote-line" aria-hidden="true" />
            {t.hero.footnote}
          </p>
        </div>

        <div className="signal-art" aria-hidden="true">
          <span className="signal-orbit orbit-one" />
          <span className="signal-orbit orbit-two" />
          <span className="signal-orbit orbit-three" />
          <span className="spectrum-line" />
          <div className="signal-core">
            <span>HN</span>
          </div>
          <div className="signal-label label-top">
            <span className="signal-led" />
            {t.hero.connected}
            <b>01</b>
          </div>
          <div className="signal-label label-bottom">
            <span className="signal-bars">
              <i />
              <i />
              <i />
              <i />
            </span>
            {t.hero.signalCaption}
          </div>
        </div>

        <div className="hero-index" aria-hidden="true">
          01
          <span />
          {t.hero.indexLabel}
        </div>
      </section>

      <div className="section-divider" aria-hidden="true">
        <span>{t.hero.sectionDivider}</span>
        <span className="divider-line" />
        <span className="divider-number">01 / 03</span>
      </div>
    </>
  )
}
