import { formatINR, type Plan, type PricingOption } from './plans'

export type CustomerDetails = {
  name: string
  mobile: string
  area: string
}

const TYPE_LABELS: Record<Plan['type'], string> = {
  ott: 'OTT Streaming',
  internet: 'Internet (WiFi)',
  combo: 'Internet + OTT',
}

/** Bilingual enquiry text sent to the operator's WhatsApp number. */
export function buildOrderMessage(
  plan: Plan,
  planName: string,
  pricing: PricingOption,
  speedMbps: number | null,
  customer: CustomerDetails,
): string {
  const lines = [
    '🙏 *నమస్కారం! / Hello!*',
    '',
    '📋 *Plan Enquiry / ప్లాన్ విచారణ*',
    `• Type / రకం: *${TYPE_LABELS[plan.type]}*`,
    `• Plan: *${planName}*`,
    `• Duration / వ్యవధి: *${pricing.label}*`,
    `• Price / ధర: *₹${formatINR(pricing.price)}*`,
  ]

  if (speedMbps !== null && (plan.type === 'internet' || plan.type === 'combo')) {
    lines.push(`• Speed / వేగం: *${speedMbps} Mbps*`)
  }
  if ((plan.type === 'ott' || plan.type === 'combo') && (plan.ottCount ?? 0) > 0) {
    lines.push(`• OTT Apps: *${plan.ottCount} apps*`)
  }
  if (plan.type === 'combo' && plan.tvChannels != null) {
    lines.push(`• TV Channels / ఛానెళ్లు: *${plan.tvChannels}*`)
  }
  if (plan.note) {
    lines.push(`• Note: _${plan.note}_`)
  }

  lines.push(
    '',
    '👤 *Customer Details / వినియోగదారు వివరాలు*',
    `• Name / పేరు: *${customer.name}*`,
    `• Mobile / మొబైల్: *${customer.mobile}*`,
    `• Area / ప్రాంతం: *${customer.area}*`,
    '',
    'Please confirm availability and installation date.',
    'దయచేసి అందుబాటు మరియు ఇన్‌స్టాలేషన్ తేదీని నిర్ధారించండి.',
  )

  return lines.join('\n')
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`
}
