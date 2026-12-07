import { DashboardIcon } from '../../components/DashboardIcon'
import './RequestFlow.css'
import './OwnerServices.css'
import './InformationPage.css'

const questions = [
  { title: 'Kako dodam ali uredim elektrarno?', answer: 'Na strani Moje elektrarne izberite + za dodajanje ali ikono svinčnika za urejanje. Ime, naslov, poštna številka in kraj so obvezni; neznane tehnične podatke pustite prazne.' },
  { title: 'Kako prijavim okvaro ali naročim pregled?', answer: 'Izberite Prijavi okvaro ali Naroči pregled in svojo elektrarno. Opišite težavo oziroma izberite dodatne storitve. Potrditev pomeni shranjen zahtevek; vodja nato določi nujnost in razporeditev.' },
  { title: 'Ali je želeni datum že potrjen termin?', answer: 'Ne. Želeni datum je predlog. Potrjen termin in stanje preverite v Trenutnih servisih ter obvestilih.' },
  { title: 'Kje vidim opravljeno delo?', answer: 'Pretekli servisi prikazujejo zaključene posege za izbrano elektrarno, javni povzetek in zabeležene dele. Starejši servisi lahko nimajo javnega povzetka.' },
  { title: 'Kako delujejo priporočila?', answer: 'Letni predlog temelji na zadnjem opravljenem rednem pregledu. Pojavi se mesec pred rokom. Na strani Priporočila jih lahko izklopite za svoj račun. Administrator jih lahko po odobritvi vodje izklopi tudi za celotno aplikacijo.' },
]
const updates = [
  { title: 'Vaše elektrarne', description: 'Dodajanje, ogled in urejanje lastnih elektrarn.' },
  { title: 'Pretekli servisi in priporočila', description: 'Pregled opravljenih del in letna priporočila z osebnim izklopom.' },
  { title: 'Dodatne vsebine', description: 'Razpoložljivost neobveznih vsebin ureja administrator aplikacije.' },
]

export default function InformationPage() {
  return (
    <section className="dashboard-content request-page owner-services-page owner-information-page">
      <header className="owner-services-header"><div><h1>Koristne informacije</h1><p>Odgovori in pomoč za vašo sončno elektrarno.</p></div></header>
      <div className="owner-information-layout">
        <section className="owner-information-card owner-information-faq" aria-labelledby="owner-faq-heading">
          <div className="owner-information-card-heading"><DashboardIcon name="information" /><h2 id="owner-faq-heading">Pogosta vprašanja</h2></div>
          <div className="owner-faq-list">{questions.map(question => <details key={question.title}>
            <summary><span>{question.title}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></summary><p>{question.answer}</p>
          </details>)}</div>
        </section>
        <div className="owner-information-side">
          <section className="owner-information-card" aria-labelledby="owner-contact-heading">
            <div className="owner-information-card-heading"><DashboardIcon name="services" /><h2 id="owner-contact-heading">Kontakt in sedež</h2></div>
            <dl className="owner-information-contact"><div><dt>Kontakt podjetja</dt><dd>Kontaktni podatki še niso na voljo.</dd></div><div><dt>Sedež podjetja</dt><dd>Naslov še ni naveden.</dd></div></dl>
            <div className="owner-information-help"><p>Za servis uporabite obrazca v aplikaciji.</p><a className="owner-service-action owner-service-action-primary" href="#lastnik/inspection">Naroči pregled<DashboardIcon name="arrow" /></a><a className="owner-service-inline-link" href="#lastnik/fault">Prijavi okvaro<DashboardIcon name="arrow" /></a></div>
          </section>
          <section className="owner-information-card" aria-labelledby="owner-updates-heading">
            <div className="owner-information-card-heading"><DashboardIcon name="plants" /><h2 id="owner-updates-heading">Novosti aplikacije</h2></div>
            <ul className="owner-information-updates">{updates.map(update => <li key={update.title}><span className="owner-information-update-dot" aria-hidden="true" /><div><h3>{update.title}</h3><p>{update.description}</p></div></li>)}</ul>
          </section>
        </div>
      </div>
    </section>
  )
}
