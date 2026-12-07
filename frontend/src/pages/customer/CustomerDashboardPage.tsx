import { useApiResource } from '../../hooks/useApiResource'
import type { ReactNode } from 'react'
import type { Account, CustomerPage, Features } from '../../types'
import { DashboardHeader } from '../../components/DashboardHeader'
import { CustomerSidebar } from '../../components/CustomerSidebar'
import CustomerOverview from './CustomerOverview'
import PlantsPage from './PlantsPage'
import CurrentServicesPage from './CurrentServicesPage'
import ServiceHistoryPage from './ServiceHistoryPage'
import InformationPage from './InformationPage'
import RecommendationsPage from './RecommendationsPage'
import InspectionPage from './InspectionPage'
import FaultPage from './FaultPage'
import ProfilePage from '../ProfilePage'
import '../DashboardPage.css'
import './CustomerDashboard.css'

const contentPages = {
  plants: PlantsPage,
  'current-services': CurrentServicesPage,
  history: ServiceHistoryPage,
  information: InformationPage,
  recommendations: RecommendationsPage,
  inspection: InspectionPage,
  fault: FaultPage,
}

export default function CustomerDashboardPage({ route, account, onAccountChange, onLogout }: {
  route: string
  account: Account | null
  onAccountChange: (account: Account) => void
  onLogout: () => void
}) {
  const requested = route.split('/')[1] ?? 'overview'
  const page: CustomerPage = requested === 'profile' ? 'profile' : Object.hasOwn(contentPages, requested) ? requested as keyof typeof contentPages : 'overview'
  const Content = page === 'overview' || page === 'profile' ? null : contentPages[page]
  function navigate(next: CustomerPage) {
    window.location.hash = next === 'overview' ? 'lastnik' : `lastnik/${next}`
  }
  return (
    <main className="dashboard-page customer-dashboard">
      <CustomerSidebar page={page} onNavigate={navigate} onLogout={onLogout} />
      <DashboardHeader isProfile={page === 'profile'} onProfile={() => navigate('profile')}
        profileImage={account?.profile_image_data}
        showSearch={false} searchValue="" searchLabel="Išči po nadzorni plošči" onSearch={() => {}} />
      {page === 'profile' ? <ProfilePage account={account} onAccountChange={onAccountChange} />
        : page === 'information' || page === 'recommendations' ? <OptionalFeature key={page} featureKey={page === 'information' ? 'useful_information' : 'recommendations'}>{Content && <Content />}</OptionalFeature>
        : Content ? <Content /> : <CustomerOverview firstName={account?.first_name} />}
    </main>
  )
}

function OptionalFeature({ featureKey, children }: { featureKey: 'useful_information' | 'recommendations'; children: ReactNode }) {
  const { data, loading, error, reload } = useApiResource<Features>('/features')
  if (loading) return <section className="dashboard-content"><p role="status">Nalaganje nastavitev ...</p></section>
  if (error) return <section className="dashboard-content"><p role="alert">{error}</p><button onClick={reload}>Poskusi znova</button></section>
  if (!data?.settings[featureKey]) return <section className="dashboard-content"><h1>Funkcija trenutno ni na voljo</h1><p>Funkcijo je administrator izklopil po odobritvi vodje.</p></section>
  return children
}
