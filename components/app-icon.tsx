'use client'

import { useState } from 'react'
import { brandColor, brandDomain, brandInitials, faviconUrl } from '@/lib/ott-brands'

type AppIconProps = {
  name: string
  size?: number
}

/** Brand favicon when one exists, otherwise a tinted initials badge. */
export function AppIcon({ name, size = 24 }: AppIconProps) {
  const domain = brandDomain(name)
  const [failed, setFailed] = useState(false)
  const [tiny, setTiny] = useState(false)
  const color = brandColor(name)

  if (!domain || failed || tiny) {
    return (
      <span
        aria-hidden="true"
        className="app-icon"
        style={{
          width: size,
          height: size,
          background: color,
          fontSize: Math.max(Math.round(size * 0.3), 8),
          boxShadow: `0 2px 8px ${color}55`,
        }}
      >
        {brandInitials(name)}
      </span>
    )
  }

  return (
    <span
      aria-hidden="true"
      className="app-icon"
      style={{ width: size, height: size, background: `${color}26` }}
    >
      <img
        src={faviconUrl(domain)}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        onLoad={(event) => {
          if (event.currentTarget.naturalWidth <= 16) setTiny(true)
        }}
      />
    </span>
  )
}
