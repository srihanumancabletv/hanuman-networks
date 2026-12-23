import { Hero } from '@/components/hero'
import { LanguageProvider } from '@/components/language-provider'
import { PlanExplorer } from '@/components/plan-explorer'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { PLANS, WHATSAPP_NUMBER } from '@/lib/plans'

export default function Page() {
  return (
    <LanguageProvider>
      <div className="app-shell" id="top">
        <SiteHeader />
        <main className="page-main">
          <Hero />
          <PlanExplorer plans={PLANS} whatsappNumber={WHATSAPP_NUMBER} />
        </main>
        <SiteFooter />
      </div>
    </LanguageProvider>
  )
}
