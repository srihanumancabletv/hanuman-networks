import { Hero } from '@/components/hero'
import { LanguageProvider } from '@/components/language-provider'
import { PlanExplorer } from '@/components/plan-explorer'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getCatalogue } from '@/lib/catalogue'

export default async function Page() {
  const { plans, whatsappNumber, offerBanner } = await getCatalogue()

  return (
    <LanguageProvider>
      <div className="app-shell" id="top">
        <SiteHeader whatsappNumber={whatsappNumber} />
        <main className="page-main">
          <Hero whatsappNumber={whatsappNumber} />
          <PlanExplorer plans={plans} whatsappNumber={whatsappNumber} offerBanner={offerBanner} />
        </main>
        <SiteFooter />
      </div>
    </LanguageProvider>
  )
}
