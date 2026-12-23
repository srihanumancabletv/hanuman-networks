'use client'

import { useEffect, useRef, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  Gauge,
  Layers3,
  MessageCircle,
  MonitorPlay,
  Star,
  TriangleAlert,
  Tv,
  Wifi,
  X,
} from 'lucide-react'
import {
  formatINR,
  getPlanName,
  getPricing,
  getSpeedMbps,
  type Plan,
} from '@/lib/plans'
import { buildOrderMessage, buildWhatsAppUrl } from '@/lib/whatsapp'
import { AppIcon } from './app-icon'
import { useLanguage } from './language-provider'

const TYPE_ICONS = { ott: MonitorPlay, internet: Wifi, combo: Layers3 } as const
const MOBILE_PATTERN = /^\d{10}$/
const SUCCESS_CLOSE_DELAY = 1800

type FormField = 'name' | 'mobile' | 'area'
type FieldErrors = Partial<Record<FormField, string>>

type PlanDetailDrawerProps = {
  plan: Plan
  speedIndex: number
  initialPricingIndex: number
  whatsappNumber: string
  onClose: () => void
}

export function PlanDetailDrawer({
  plan,
  speedIndex,
  initialPricingIndex,
  whatsappNumber,
  onClose,
}: PlanDetailDrawerProps) {
  const { t } = useLanguage()
  const pricing = getPricing(plan, speedIndex)
  const speedMbps = getSpeedMbps(plan, speedIndex)
  const name = getPlanName(plan, speedIndex)
  const ottApps = plan.ottApps ?? []
  const tvChannels = plan.tvChannelList ?? []
  const TypeIcon = TYPE_ICONS[plan.type]

  const [pricingIndex, setPricingIndex] = useState(() =>
    Math.min(Math.max(initialPricingIndex, 0), pricing.length - 1),
  )
  const [form, setForm] = useState<Record<FormField, string>>({ name: '', mobile: '', area: '' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')

  const panelRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const activePricing = pricing[pricingIndex] ?? pricing[0]

  // Keep the page behind the panel from scrolling while it is open.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  // Move focus into the panel, keep Tab inside it, close on Escape, then restore focus.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeButtonRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) return

      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
      )
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement

      if (event.shiftKey && (active === first || !panelRef.current.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      opener?.focus()
    }
  }, [])

  // The panel closes on its own once WhatsApp has been opened.
  useEffect(() => {
    if (status !== 'sent') return
    const timeout = window.setTimeout(() => onCloseRef.current(), SUCCESS_CLOSE_DELAY)
    return () => window.clearTimeout(timeout)
  }, [status])

  const updateField = (field: FormField) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value
    const value = field === 'mobile' ? raw.replace(/\D/g, '').slice(0, 10) : raw
    setForm((previous) => ({ ...previous, [field]: value }))
    if (errors[field]) setErrors((previous) => ({ ...previous, [field]: undefined }))
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status === 'sending') return

    const customer = {
      name: form.name.trim(),
      mobile: form.mobile.trim(),
      area: form.area.trim(),
    }

    const nextErrors: FieldErrors = {}
    if (!customer.name) nextErrors.name = t.inquiry.errorName
    if (!MOBILE_PATTERN.test(customer.mobile)) nextErrors.mobile = t.inquiry.errorMobile
    if (!customer.area) nextErrors.area = t.inquiry.errorArea
    setErrors(nextErrors)

    const firstInvalid = (['name', 'mobile', 'area'] as const).find((field) => nextErrors[field])
    if (firstInvalid) {
      document.getElementById(`inquiry-${firstInvalid}`)?.focus()
      return
    }

    setStatus('sending')
    const message = buildOrderMessage(plan, name, activePricing, speedMbps, customer)
    const url = buildWhatsAppUrl(whatsappNumber, message)
    const opened = window.open(url, '_blank')
    if (opened) {
      opened.opener = null
    } else {
      window.location.href = url
    }
    setStatus('sent')
  }

  return (
    <div className="detail-layer">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        className="detail-scrim"
        onClick={onClose}
      />

      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-detail-title"
        className="detail-panel"
      >
        <header className="detail-topbar">
          <span className="detail-kicker">
            <TypeIcon aria-hidden="true" />
            {t.plan.type[plan.type]}
          </span>
          <button
            ref={closeButtonRef}
            type="button"
            className="detail-close"
            aria-label={t.common.close}
            onClick={onClose}
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>

        <div className="detail-scroll">
          <div className="detail-body">
            <div className="detail-badges">
              <span className="badge">{t.plan.category[plan.category]}</span>
              {plan.isPopular && (
                <span className="badge badge-amber">
                  <Star aria-hidden="true" fill="currentColor" />
                  {t.common.popular}
                </span>
              )}
            </div>

            <h2 id="plan-detail-title" className="detail-title">
              {name}
            </h2>

            <p className="detail-price-row">
              <span className="detail-price">₹{formatINR(activePricing.price)}</span>
              <span className="detail-period">/ {activePricing.label}</span>
            </p>

            {pricing.length > 1 && (
              <div className="detail-options" role="group" aria-label={t.plan.validity}>
                {pricing.map((option, index) => (
                  <button
                    key={option.label}
                    type="button"
                    className="detail-option"
                    aria-pressed={index === pricingIndex}
                    onClick={() => setPricingIndex(index)}
                  >
                    <span className="detail-option-label">{option.label}</span>
                    <span className="detail-option-price">₹{formatINR(option.price)}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="detail-meta">
              <span className="meta-chip">
                <CalendarDays aria-hidden="true" />
                {activePricing.label}
              </span>
              {(plan.tvChannels ?? tvChannels.length) > 0 && (
                <span className="meta-chip">
                  <Tv aria-hidden="true" />
                  {plan.tvChannels ?? tvChannels.length}+ {t.common.tvChannels}
                </span>
              )}
              {ottApps.length > 0 && (
                <span className="meta-chip">
                  <MonitorPlay aria-hidden="true" />
                  {plan.ottCount ?? ottApps.length} {t.common.ottApps}
                </span>
              )}
            </div>

            {speedMbps !== null && (
              <div className="detail-speed-card">
                <div>
                  <p className="detail-speed-label">{t.common.speed}</p>
                  <p className="detail-speed-value">
                    {speedMbps}
                    <span>{t.common.mbps}</span>
                  </p>
                </div>
                <Gauge aria-hidden="true" className="detail-speed-icon" />
              </div>
            )}

            {tvChannels.length > 0 && (
              <div className="detail-section">
                <h3 className="detail-section-title">
                  <Tv aria-hidden="true" />
                  {t.common.tvChannels} — {plan.tvChannels ?? tvChannels.length}
                </h3>
                <div className="detail-chip-grid">
                  {tvChannels.map((channel) => (
                    <div key={channel} className="detail-chip">
                      <Tv aria-hidden="true" />
                      <span>{channel}</span>
                    </div>
                  ))}
                </div>
                {(plan.tvChannels ?? 0) > tvChannels.length && (
                  <p className="detail-more">
                    {t.common.more.replace('{{count}}', String((plan.tvChannels ?? 0) - tvChannels.length))}{' '}
                    {t.common.channels}
                  </p>
                )}
              </div>
            )}

            {ottApps.length > 0 && (
              <div className="detail-section">
                <h3 className="detail-section-title">
                  <MonitorPlay aria-hidden="true" />
                  {t.common.ottApps} — {plan.ottCount ?? ottApps.length}
                </h3>
                <div className="detail-chip-grid">
                  {ottApps.map((app) => (
                    <div key={app} className="detail-chip">
                      <AppIcon name={app} size={22} />
                      <span>{app}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {plan.note && (
              <div className="note-box">
                <TriangleAlert aria-hidden="true" className="size-4" />
                <p>{plan.note}</p>
              </div>
            )}

            <div className="inquiry-card">
              <h3 className="inquiry-title">{t.inquiry.title}</h3>

              {status === 'sent' ? (
                <div role="status" className="inquiry-success">
                  <CheckCircle2 aria-hidden="true" className="inquiry-success-icon" />
                  <p className="inquiry-success-title">{t.inquiry.successTitle}</p>
                  <p className="inquiry-success-desc">{t.inquiry.successDesc}</p>
                </div>
              ) : (
                <form className="inquiry-form" onSubmit={handleSubmit} noValidate>
                  <div>
                    <label htmlFor="inquiry-name" className="field-label">
                      {t.inquiry.name}
                    </label>
                    <input
                      id="inquiry-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      className="field-input"
                      placeholder={t.inquiry.namePlaceholder}
                      value={form.name}
                      onChange={updateField('name')}
                      aria-invalid={errors.name ? true : undefined}
                      aria-describedby={errors.name ? 'inquiry-name-error' : undefined}
                    />
                    {errors.name && (
                      <p id="inquiry-name-error" className="field-error">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="inquiry-mobile" className="field-label">
                      {t.inquiry.mobile}
                    </label>
                    <input
                      id="inquiry-mobile"
                      name="mobile"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      className="field-input"
                      placeholder={t.inquiry.mobilePlaceholder}
                      value={form.mobile}
                      onChange={updateField('mobile')}
                      aria-invalid={errors.mobile ? true : undefined}
                      aria-describedby={errors.mobile ? 'inquiry-mobile-error' : undefined}
                    />
                    {errors.mobile && (
                      <p id="inquiry-mobile-error" className="field-error">
                        {errors.mobile}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="inquiry-area" className="field-label">
                      {t.inquiry.area}
                    </label>
                    <input
                      id="inquiry-area"
                      name="area"
                      type="text"
                      autoComplete="street-address"
                      className="field-input"
                      placeholder={t.inquiry.areaPlaceholder}
                      value={form.area}
                      onChange={updateField('area')}
                      aria-invalid={errors.area ? true : undefined}
                      aria-describedby={errors.area ? 'inquiry-area-error' : undefined}
                    />
                    {errors.area && (
                      <p id="inquiry-area-error" className="field-error">
                        {errors.area}
                      </p>
                    )}
                  </div>

                  <button type="submit" className="wa-button" disabled={status === 'sending'}>
                    <MessageCircle aria-hidden="true" className="size-4" />
                    {status === 'sending' ? t.inquiry.submitting : t.inquiry.submit}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
