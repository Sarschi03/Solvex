import solarPhoto from '../../assets/solar-technician.jpg'
import { DashboardIcon } from '../../components/DashboardIcon'
import { OwnerHouseModel } from '../../components/OwnerHouseModel'
import './OwnerHouseBackdrop.css'

const quickLinks = [
  { title: 'Moje elektrarne', description: 'Vse o vaših sončnih elektrarnah.', route: 'plants', color: 'white' },
  { title: 'Naroči pregled', description: 'Naredite prostor za brezskrbne dni.', route: 'inspection', color: 'green' },
  { title: 'Prijavi okvaro', description: 'Sporočite nam, kaj potrebuje pozornost.', route: 'fault', color: 'black' },
]
const recommendations = [
  { title: 'Redni pregledi, manj skrbi', category: 'Vzdrževanje', text: 'Redno vzdrževanje za brezskrbno delovanje vaše elektrarne.', position: 'center 30%' },
  { title: 'Več sonca, več energije', category: 'Skrb za panele', text: 'Nasveti za čiščenje in skrb za sončne panele na enem mestu.', position: 'right center' },
  { title: 'Dobro poznajte svojo elektrarno', category: 'Koristno', text: 'Podatki, zgodovina in informacije za lažje načrtovanje.', position: 'left center' },
]

export default function CustomerOverview({ firstName }: { firstName?: string }) {
  return (
    <section className="customer-overview customer-overview-house" aria-label="Nadzorna plošča lastnika">
      <div className="customer-welcome"><h1>Zdravo, {firstName?.trim() || 'lastnik'}.<br /><span>Kakšna je vaša energija danes?</span></h1></div>
      <div className="customer-overview-top">
        <OwnerHouseModel />
        <div className="customer-hero" aria-hidden="true" />
        <section className="customer-quick-links" aria-labelledby="quick-links-title">
          <h2 id="quick-links-title">Kako vam lahko pomagamo?</h2>
          <div className="customer-quick-list">
            {quickLinks.map((item) => (
              <a className={`customer-quick-link customer-quick-link-${item.color}`} href={`#lastnik/${item.route}`} key={item.route}>
                <span className="customer-quick-watermark" aria-hidden="true"><DashboardIcon name={item.route === 'plants' ? 'plants' : item.route === 'inspection' ? 'services' : 'information'} /></span>
                <span className="customer-quick-icon"><DashboardIcon name="arrow" /></span>
                <span><strong>{item.title}</strong><small>{item.description}</small></span>
              </a>
            ))}
          </div>
        </section>
      </div>
      <section className="customer-recommendations" aria-labelledby="recommendations-title">
        <div className="customer-section-heading"><div><h2 id="recommendations-title">Za prihodnje sončne dni</h2><p>Ideje za vzdrževanje in koristne informacije.</p></div></div>
        <div className="customer-recommendation-grid">
          {recommendations.map((item) => (
            <a href="#lastnik/recommendations" className="customer-recommendation" key={item.title}>
              <div className="customer-recommendation-image"><img src={solarPhoto} alt="" style={{ objectPosition: item.position }} /></div>
              <div className="customer-recommendation-copy"><h3>{item.title}</h3><p>{item.text}</p><span className="customer-card-footer">Razišči več<DashboardIcon name="arrow" /></span></div>
            </a>
          ))}
        </div>
      </section>
    </section>
  )
}
