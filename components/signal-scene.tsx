'use client'

import { Component, type ReactNode, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'

const SignalSceneCanvas = dynamic(() => import('./signal-scene-canvas'), { ssr: false })

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

export function SignalScene() {
  const stageRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncMotion = () => setReducedMotion(media.matches)
    syncMotion()
    media.addEventListener('change', syncMotion)
    return () => media.removeEventListener('change', syncMotion)
  }, [])

  useEffect(() => {
    const node = stageRef.current
    if (!node) return

    let inView = true
    const sync = () => setActive(inView && !document.hidden)

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true
        sync()
      },
      { rootMargin: '140px' },
    )

    observer.observe(node)
    document.addEventListener('visibilitychange', sync)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  return (
    <div ref={stageRef} className="hero-stage" data-ready={ready} aria-hidden="true">
      <div className="signal-fallback" />

      <div className="signal-canvas">
        <SceneBoundary>
          <SignalSceneCanvas
            active={active}
            reducedMotion={reducedMotion}
            onReady={() => setReady(true)}
          />
        </SceneBoundary>
      </div>

      <div className="signal-vignette" />

      <span className="scene-tag scene-tag-top">
        <span className="scene-pulse" />
        FIBRE / TV / OTT
      </span>
      <span className="scene-tag scene-tag-bottom">HN SIGNAL HUB · 01</span>
    </div>
  )
}
