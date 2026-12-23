'use client'

import { MessageCircle } from 'lucide-react'
import { useLanguage } from './language-provider'

type SiteHeaderProps = {
  whatsappNumber: string
}

export function SiteHeader({ whatsappNumber }: SiteHeaderProps) {
  const { lang, setLang, t } = useLanguage()

  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand-lockup" href="#top" aria-label="Hanuman Networks — home">
          <span className="brand-seal" aria-hidden="true">
            <img src="/logo.png" alt="" width={44} height={44} />
          </span>
          <span className="brand-copy">
            <span className="brand-name">Hanuman Networks</span>
            <span className="brand-tagline">{t.header.tagline}</span>
          </span>
        </a>

        <nav className="header-nav" aria-label={t.header.navigationLabel}>
          <a href="#plans">{t.header.plans}</a>
        </nav>

        <div className="header-actions">
          <div className="lang-toggle" role="group" aria-label={lang === 'en' ? 'Language' : 'భాష'}>
            <button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
              {t.lang.en}
            </button>
            <button type="button" lang="te" aria-pressed={lang === 'te'} onClick={() => setLang('te')}>
              {t.lang.te}
            </button>
          </div>

          <a
            className="header-contact"
            href={`https://wa.me/${whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.header.contact}
          >
            <MessageCircle aria-hidden="true" className="size-4" />
            <span className="contact-label">{t.header.contact}</span>
          </a>
        </div>
      </div>
    </header>
  )
}
