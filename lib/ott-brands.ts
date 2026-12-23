const BRAND_DOMAINS: Record<string, string | null> = {
  'JIO HOTSTAR': 'jiohotstar.com',
  ZEE5: 'zee5.com',
  'SONY LIV': 'sonyliv.com',
  'DISCOVERY+': 'discoveryplus.com',
  'AMAZON PRIME LITE': 'primevideo.com',
  HUNGAMA: 'hungama.com',
  SHEMAROO: 'shemaroome.com',
  'JIO SAAVAN': 'jiosaavn.com',
  FANCODE: 'fancode.com',
  'DANGAL PLAY': 'dangalplay.com',
  'AHA TELUGU': 'aha.video',
  'AHA TAMIL': 'aha.video',
  'SUN NXT': 'sunnxt.com',
  'ETV WIN': 'etvwin.com',
  'NAMMA FLIX': 'nammaflix.com',
  'RAJ TV': 'rajdigital.in',
  'KANCHAN LANKA': null,
  'CHANA JOR': null,
  'RUN TV': null,
  'SHUCAE FILMS': null,
  STAGE: 'stage.in',
  'DISTRO TV': 'distro.tv',
  'TRAVEL XP': 'travelxp.com',
  'SHORTS TV': 'shorts.tv',
  PLAYSHORTS: null,
  'PLAY SHORTS': null,
  WAVES: null,
  'AAO NXT': 'aaonxt.com',
  'I TAP': null,
  'OM TV': null,
  'PLAY BOX TV': null,
  'SMARTPLAY TV': null,
  FRIDAY: null,
}

const BRAND_COLORS: Record<string, string> = {
  'JIO HOTSTAR': '#1A5FB4',
  HOTSTAR: '#1A5FB4',
  ZEE5: '#7B22C5',
  'SONY LIV': '#C81912',
  SONYLIV: '#C81912',
  'DISCOVERY+': '#0061A8',
  'AMAZON PRIME LITE': '#00A8E0',
  'AHA TELUGU': '#E8003D',
  'AHA TAMIL': '#E8003D',
  'SUN NXT': '#E07000',
  'ETV WIN': '#FF5C00',
  HUNGAMA: '#E50914',
  SHEMAROO: '#FF6B00',
  STAGE: '#6B21A8',
  FRIDAY: '#9333EA',
  'I TAP': '#2563EB',
  FANCODE: '#10B981',
  'DISTRO TV': '#3B82F6',
  'OM TV': '#F59E0B',
  'PLAY BOX TV': '#8B5CF6',
  'SMARTPLAY TV': '#7C3AED',
  'NAMMA FLIX': '#EF4444',
  'RAJ TV': '#DC2626',
  'TRAVEL XP': '#059669',
  'DANGAL PLAY': '#D97706',
  'SHUCAE FILMS': '#7C3AED',
  WAVES: '#0EA5E9',
  'JIO SAAVAN': '#1DB954',
  'KANCHAN LANKA': '#F97316',
  'CHANA JOR': '#84CC16',
  'SHORTS TV': '#FF0033',
  'RUN TV': '#10B981',
  PLAYSHORTS: '#6366F1',
  'PLAY SHORTS': '#6366F1',
  'AAO NXT': '#F59E0B',
}

const FALLBACK_COLORS = ['#7C3AED', '#2563EB', '#059669', '#D97706', '#DC2626', '#0EA5E9', '#8B5CF6', '#10B981']

export function brandDomain(appName: string): string | null {
  return BRAND_DOMAINS[appName] ?? null
}

export function faviconUrl(domain: string): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`
}

export function brandColor(appName: string): string {
  const known = BRAND_COLORS[appName]
  if (known) return known
  let hash = 0
  for (let index = 0; index < appName.length; index += 1) {
    hash = (hash << 5) - hash + appName.charCodeAt(index)
    hash |= 0
  }
  return FALLBACK_COLORS[Math.abs(hash) % FALLBACK_COLORS.length]
}

export function brandInitials(appName: string): string {
  const words = appName.trim().split(/\s+/)
  if (words.length === 1) return (words[0] ?? '').slice(0, 2).toUpperCase()
  return words
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase()
}
