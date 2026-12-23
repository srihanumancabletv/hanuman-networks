'use client'

import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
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

const TYPE_EMOJI = { ott: '📺', internet: '⚡', combo: '🌐' } as const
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

  const [pricingIndex, setPricingIndex] = useState(() =>
    Math.min(Math.max(initialPricingIndex, 0), pricing.length - 1),
  )
  const [form, setForm] = useState<Record<FormField, string>>({ name: '', mobile: '', area: '' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')

  const panelRef = useRef<HTMLDivElement>(null)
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
    <div className="fixed inset-0 z-[120]">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full cursor-default bg-[#05000f]/70 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-detail-title"
        className="absolute inset-x-0 bottom-0 top-[68px] flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-[0_-20px_60px_rgba(5,0,15,.55)] md:top-[72px]"
      >
        <button
          ref={closeButtonRef}
          type="button"
          className="drawer-close"
          aria-label={t.common.close}
          onClick={onClose}
        >
          <X aria-hidden="true" className="size-4" />
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-5 sm:px-6">
          <div className="mx-auto w-full max-w-[600px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="pill pill-type">
                <span aria-hidden="true">{TYPE_EMOJI[plan.type]}</span>
                {t.plan.type[plan.type]}
              </span>
              <span className="pill pill-category">{t.plan.category[plan.category]}</span>
              {plan.isPopular && (
                <span className="pill pill-popular">
                  <span aria-hidden="true">⭐</span>
                  {t.common.popular}
                </span>
              )}
            </div>

            <h2
              id="plan-detail-title"
              className="mt-3 text-[24px] font-extrabold leading-tight tracking-[-.03em] text-ink"
            >
              {name}
            </h2>

            <p className="mt-2 flex flex-wrap items-baseline gap-2">
              <span className="text-[34px] font-extrabold leading-none tracking-[-.03em] text-[#91a7ff]">
                ₹{formatINR(activePricing.price)}
              </span>
              <span className="text-[13px] text-muted">· {activePricing.label}</span>
            </p>

            {pricing.length > 1 && (
              <div
                className="mt-5 grid grid-cols-2 gap-2 sm:grid-flow-col sm:auto-cols-fr"
                role="group"
                aria-label={t.plan.validity}
              >
                {pricing.map((option, index) => (
                  <button
                    key={option.label}
                    type="button"
                    className="price-option"
                    aria-pressed={index === pricingIndex}
                    onClick={() => setPricingIndex(index)}
                  >
                    <span className="price-option-label">{option.label}</span>
                    <span className="price-option-price">₹{formatINR(option.price)}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="meta-chip">
                <span aria-hidden="true">📅</span>
                {activePricing.label}
              </span>
              {speedMbps !== null && (
                <span className="meta-chip">
                  <span aria-hidden="true">⚡</span>
                  {speedMbps} {t.common.mbps}
                </span>
              )}
              {plan.type === 'combo' && plan.tvChannels != null && (
                <span className="meta-chip">
                  <span aria-hidden="true">📺</span>
                  {plan.tvChannels}+ {t.common.tvChannels}
                </span>
              )}
            </div>

            {speedMbps !== null && (
              <div className="mt-5 rounded-xl border border-line bg-white/[.03] px-4 py-3.5">
                <p className="card-label">{t.common.speed}</p>
                <p className="mt-2 flex items-baseline gap-2">
                  <span className="text-[34px] font-extrabold leading-none tracking-[-.03em] text-[#91a7ff]">
                    {speedMbps}
                  </span>
                  <span className="text-[13px] font-semibold text-muted">{t.common.mbps}</span>
                </p>
              </div>
            )}

            {tvChannels.length > 0 && (
              <div className="mt-6">
                <p className="drawer-label">
                  {t.common.tvChannels} — {plan.tvChannels ?? tvChannels.length}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {tvChannels.map((channel) => (
                    <div key={channel} className="drawer-chip">
                      <span aria-hidden="true" className="text-[13px]">
                        📺
                      </span>
                      <span className="truncate">{channel}</span>
                    </div>
                  ))}
                </div>
                {(plan.tvChannels ?? 0) > tvChannels.length && (
                  <p className="mt-2 text-[11px] text-muted">
                    {t.common.more.replace('{{count}}', String((plan.tvChannels ?? 0) - tvChannels.length))}{' '}
                    {t.common.channels}
                  </p>
                )}
              </div>
            )}

            {ottApps.length > 0 && (
              <div className="mt-6">
                <p className="drawer-label">
                  {t.common.ottApps} — {plan.ottCount ?? ottApps.length}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {ottApps.map((app) => (
                    <div key={app} className="drawer-chip">
                      <AppIcon name={app} size={24} />
                      <span className="truncate">{app}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {plan.note && (
              <div className="note-box mt-5">
                <span aria-hidden="true">⚠️</span>
                <p>{plan.note}</p>
              </div>
            )}

            <div className="mt-7 border-t border-line pt-6">
              <h3 className="text-[20px] font-bold tracking-[-.02em] text-ink">{t.inquiry.title}</h3>

              {status === 'sent' ? (
                <div
                  role="status"
                  className="mt-4 rounded-2xl border border-line bg-white/[.03] px-5 py-7 text-center"
                >
                  <p className="text-3xl" aria-hidden="true">
                    ✅
                  </p>
                  <p className="mt-2 text-base font-bold text-ink">{t.inquiry.successTitle}</p>
                  <p className="mx-auto mt-1.5 max-w-xs text-[13px] leading-relaxed text-muted">
                    {t.inquiry.successDesc}
                  </p>
                </div>
              ) : (
                <form className="mt-4 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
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

                  <button type="submit" className="wa-button mt-1" disabled={status === 'sending'}>
                    {status === 'sending' ? t.inquiry.submitting : t.inquiry.submit}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
