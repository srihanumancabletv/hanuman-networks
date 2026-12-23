'use client'

import { useLanguage } from './language-provider'

export function SiteFooter() {
  const { t } = useLanguage()

  return (
    <footer className="site-footer">
      <div className="footer-brand">
        <span className="footer-mark" aria-hidden="true">
          HN
        </span>
        <span>
          Hanuman Networks
          <small>{t.header.footerTagline}</small>
        </span>
      </div>
      <p className="footer-note">{t.header.tagline}</p>
      <div className="footer-meta">
        <span>{t.header.footerCategory}</span>
        <a href="#top">{t.header.browsePlans}</a>
      </div>
    </footer>
  )
}
