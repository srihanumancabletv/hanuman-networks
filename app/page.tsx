import { CatalogueAutoRefresh } from '@/components/catalogue-auto-refresh'
import { CatalogueNotice } from '@/components/catalogue-notice'
import { Hero } from '@/components/hero'
import { LanguageProvider } from '@/components/language-provider'
import { PlanExplorer } from '@/components/plan-explorer'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getCatalogue } from '@/lib/catalogue'

export const revalidate = 30

export default async function Page() {
  const { catalogue, notice } = await getCatalogue()
  const { plans, whatsappNumber, offerBanner } = catalogue

  return (
    <LanguageProvider>
      <CatalogueAutoRefresh />
      <div className="app-shell" id="top">
        <SiteHeader whatsappNumber={whatsappNumber} />
        <main className="page-main">
          {notice && <CatalogueNotice notice={notice} />}
          <Hero whatsappNumber={whatsappNumber} />
          <PlanExplorer plans={plans} whatsappNumber={whatsappNumber} offerBanner={offerBanner} />
        </main>
        <SiteFooter whatsappNumber={whatsappNumber} />
      </div>
    </LanguageProvider>
  )
}
