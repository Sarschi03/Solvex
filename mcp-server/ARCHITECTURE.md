# Pregled obstoječega projekta in umestitev MCP

Pregled 30. 11. 2026: korenski README, AGENTS, dokumentacija funkcionalnosti,
uporabniške zgodbe, podatkovni model/arhitektura, ADR dostopa, pregled MVP,
struktura frontenda, vsi API moduli/poti, prijava/profili, trenutna SQL shema,
testi in konfiguracije. Starejši dokumenti opisujejo tudi zgodovinsko stanje;
za trenutno pogodbo imajo prednost izvedba in novejše specifikacije.

## Arhitektura in obstoječe meje

- React/TypeScript/Vite: strani, komponente in hooki v `frontend/src/`;
  vloge lastnik, serviser, vodja, administrator. Frontend komunicira z `/api`.
- Express/TypeScript: `backend/src/app.ts` sestavi router in PostgreSQL `Pool`.
  Router je dosegljiv pod `/api` in zgodovinsko tudi v korenu. MCP izbere `/api`.
- PostgreSQL: relacije in migracije 001–013 v `database/schema.sql`.
  SQL ostane za backendom, MCP nima povezovalnih podatkov baze.
- Obstoječi testi pokrivajo lastništvo, vloge, transakcije servisov/zalog,
  administracijo, zahtevke in nadzor objav. MCP dodaja teste v svojem paketu.

| API modul | Glavne poti | Dovoljenja / pomen |
| --- | --- | --- |
| `app`, `login`, `staffAccounts`, `profiles` | `/health`, `/auth/login`, `/auth/me`, `/auth/logout`, registracije/prijave po vlogah, `/account/profile`, `/account/photo` | Javno zdravje/registracija/prijava; profil trenutne seje. |
| `plants` | `/plants`, `/plants/:plantId` GET/POST/PATCH | Samo lastnik svojih elektrarn; stroga validacija in lastništvo. |
| `requests` | `/requests`, `/requests/:requestId`, `/managers/requests/:requestId/urgency` | Lastnik odda in bere svoje; vodja določa nujnost. |
| `managerRoutes` | `/managers/overview`, `/requests`, `/employees`, `/service-reports` | Vodjev pregled, oddana poročila. |
| `scheduling` | `/managers/schedule`, `/availability`, `/services`, razpored/preklic; `/calendar`, `/notifications` | Vodja dodeljuje ekipe/termine, udeleženci vidijo svoje podatke. |
| `app`, `technician` | `/services`, `/employees/:id/services`, podrobnosti, `/service-reports`, `/submit` | Zaposleni samo dodeljeno delo; vodja bere; vodja ekipe ureja/oddaja poročilo. |
| `inventory` | `/inventory/parts`, `/managers/inventory` | Katalog za zaposlene, stanje/opozorila za vodjo. Poraba je del transakcije oddaje poročila. |
| `customerHistory` | `/plants/:id/history`, `/account/recommendations` | Lastnikova zgodovina in nastavitve priporočil. |
| `administration` | `/admin/accounts`, `/audit`, `/inventory`, `/managers/analytics-requests`, `/analytics-requests`, deljenje analize | Ločena administracija, aktivnost/vloge, zaloga, posredovane analize. |
| `features` | `/features`, `/feature-changes`, prehodi spremembe | Trajen proces zahtev/odobritev/objav z revizijo. |

## Model in avtentikacija

`customers` 1:N `solar_plants` 1:N `service_requests`/`services`.
`service_assignments` povezuje ekipe zaposlenih s servisi, `service_reports`
beleži delo in dele. `inventory_parts`, `stock_movements`, `inventory_alerts`
varujejo transakcijsko porabo. `notifications` povezuje udeležence. Posebne tabele
za vodje in administratorje, `account_registry`, audit ter feature/analytics
tabele določajo pravice in stanje. Podroben lastnikov model je MCP resource.

Enotna prijava sprejme identifier in password, preveri Argon2 ter izda naključno
256-bitno `solvex_session` HttpOnly sejo. V bazi je samo SHA-256 zgostitev žetona,
seja velja sedem dni. `requireSession` preveri aktivnost računa/vlogo in po potrebi
ID zaposlenega; lastnikove SQL poizvedbe vedno filtrirajo po ID iz seje.
Deaktivacija ali sprememba vloge prekliče seje. Lastnika se ne izbira z argumentom.

## Odločitev MCP

`Codex -> lokalni stdio MCP -> Express REST -> PostgreSQL`.
Uradni SDK v2, ločen npm/TypeScript paket in pet lastnikovih orodij. Pisanje je
omejeno na dodajanje lastne elektrarne ter zahtevo za redni pregled. Ločen račun
ustvari obstoječi registracijski API; dodatni API ključi, tabele ali spremembe
avtentikacije niso potrebni. Ohranijo se pravila aplikacije in podatkovne pravice.

MCP preveri sheme pred HTTP in zavrne neznana polja, backend pa ostane avtoriteta
za lastništvo, veljavnost stanja in enoličnost. Pisanje ni idempotentno, zato
ni samodejnega ponavljanja po negotovem odgovoru. Napake ne razkrivajo sporočil
z občutljivimi podatki. Samo lokalni HTTP API, brez preusmeritev in splošnih URL.

Ni sprememb backenda, modela, migracij, frontenda, deploymenta ali CI/CD zaradi MCP.
Obstoječe necommitane UI spremembe ostanejo ločene. Dodana sta samo MCP zagon
v konfiguraciji Codexa/združljivem JSON ter napotili v korenskem README in AGENTS.
MCP ne potrebuje browser orodij ali osebne seje brskalnika.
