'use client'

import { ArrowUpRight, MessageCircle } from 'lucide-react'
import { useLanguage } from './language-provider'

type SiteFooterProps = {
  whatsappNumber: string
}

export function SiteFooter({ whatsappNumber }: SiteFooterProps) {
  const { t } = useLanguage()
  const year = new Date().getFullYear()

  return (
    <footer className="site-footer" id="contact">
      <div className="footer-inner">
        <div className="footer-main">
          <a className="footer-brand" href="#top">
            <span className="brand-seal brand-seal-small" aria-hidden="true">
              <img src="/logo.png" alt="" width={48} height={36} />
            </span>
            <span className="footer-brand-copy">
              <span className="footer-brand-name">Hanuman Networks</span>
              <span className="footer-brand-tag">{t.header.tagline}</span>
            </span>
          </a>

          <p className="footer-statement">{t.header.footerTagline}</p>

          <div className="footer-links">
            <a className="footer-link" href="#plans">
              {t.header.plans}
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </a>
            <a
              className="footer-link footer-link-primary"
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle aria-hidden="true" className="size-4" />
              {t.header.contact}
            </a>
          </div>
        </div>

        <div className="footer-base">
          <span>{t.header.footerCategory}</span>
          <span>
            © {year} Hanuman Networks
          </span>
          <a href="#top">{t.header.backToTop}</a>
        </div>
      </div>
    </footer>
  )
}
