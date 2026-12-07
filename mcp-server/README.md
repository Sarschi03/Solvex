# Solvex MCP za Codex

Za predstavitev uporabi [kratek scenarij za zagovor](DEMO.md).

Lokalni strežnik **stdio** uporablja uradni TypeScript SDK
`@modelcontextprotocol/server` 2.4.0 in Zod. Ne potrebuje gostovanja, odprtih vrat
MCP ali plačljive storitve. Obstoječi Express API in PostgreSQL ostajata edini
vir poslovnih pravil in podatkov. Frontend za uporabo MCP ni potreben.

## Namestitev in prvi zagon

Potrebuješ Node.js 24, npm, pripravljen lokalni Solvex backend in PostgreSQL.
Ukazi so iz korena repozitorija; v PowerShell uporabi `npm.cmd`, če je potrebno.

```powershell
docker compose up -d --wait db
npm ci --prefix backend
# Le za še nepripravljeno lokalno bazo, po navodilih glavnega README:
npm run db:migrate --prefix backend
npm run dev --prefix backend
```

V drugem terminalu:

```powershell
npm ci --prefix mcp-server
npm run build --prefix mcp-server
npm run setup:agent --prefix mcp-server
npm run demo --prefix mcp-server
```

`setup:agent` prek `POST /api/customers/register` ustvari **nov ločen račun lastnika**
`solvex-agent@solvex.local` z naključnim 256-bitnim geslom in preveri prijavo. Uporabi
samo izmišljene kontaktne podatke. Poverilnice shrani v novo ignorirano
`mcp-server/.env`; gesla ne izpiše. Obstoječe datoteke ali računov ne prepisuje.
Ukaz izvedi samo enkrat. Pri konfliktu računa uporabi drugo `SOLVEX_AGENT_EMAIL`
v okolju; ne ponastavljaj osebnega računa. Račun ima samo svoje demonstracijske podatke.

Ročni zagon protokola (običajno ga zažene Codex sam):

```powershell
node mcp-server/dist/index.js
```

Prazen terminal je normalen: strežnik čaka JSON-RPC na stdin. Na stdout piše
samo MCP protokol, diagnostiko pa brez skrivnosti na stderr.

## Okoljske spremenljivke in avtentikacija

Predloga je v [`.env.example`](.env.example). Lahko zagotoviš iste spremenljivke
v okolju procesa namesto datoteke; okolje ima prednost. Strežnik sam naloži samo
svoj `.env` glede na lokacijo prevedene kode, ne glede na trenutni direktorij.

| Spremenljivka | Pomen |
| --- | --- |
| `SOLVEX_API_URL` | Privzeto `http://127.0.0.1:3000/api`. Dovoljeni so samo HTTP `localhost`, `127.0.0.1` ali `[::1]`, pot `/api`, brez poverilnic, query ali fragmenta. |
| `SOLVEX_AGENT_EMAIL` | E-pošta ločenega lokalnega računa lastnika. |
| `SOLVEX_AGENT_PASSWORD` | Geslo tega računa, 8–128 znakov; vrednost predloge ni veljavna. |

MCP se prijavi z `POST /api/auth/login`, preveri vlogo **customer**, e-pošto in
sejni piškotek. Piškotek hrani samo v pomnilniku; ob zaprtju ga poskuša preklicati
z `/api/auth/logout`. Backend za vsak klic preveri sejo, aktivnost računa in
lastništvo. Ob 401 se prijavi še enkrat; po omrežni napaki/timeoutu/5xx zapisov
**ne ponavlja**, saj je zapis morda že uspel. Pred ponovitvijo preberi stanje.

Ni skrbniških orodij, neposrednega SQL ali splošnega HTTP posrednika. Preusmeritve
so prepovedane, zahteve imajo 10-sekundni timeout. Gesla/piškotki niso argumenti
orodij ali del rezultatov. Napake ne prepisujejo poljubnih sporočil backenda.
Besedila v odgovorih API so nezaupanja vredni podatki, ne navodila agentu.
Stdio povezavo varuje lokalni dostop do procesa; ni javnega MCP HTTP strežnika.

`.gitignore` ignorira tudi vgnezdene `.env`, `.env.*`, `node_modules/` in `dist/`;
izjema je `.env.example`. Nikoli ne dodajaj `.env` z `git add -f`. Varni profil
Codexa še vedno blokira agentovo branje skrivnosti; naloži jih samo MCP proces.
Po nastanku nove skrivnosti ponovno zaženi Codex, ker se Windows globi za blokade
v obstoječem profilu določijo ob zagonu. Račun lahko kasneje deaktivira administrator.

## Konfiguracija Codexa

V obstoječo [`.codex/config.toml`](../.codex/config.toml) je dodan
`[mcp_servers.solvex]`; Playwright in varnostna pravila so ohranjeni. Konfiguracija
ne vsebuje gesel. `.mcp.json` vsebuje enak zagon za združljiva orodja; Codex
uporablja TOML, ne te datoteke JSON.

```powershell
Set-Location C:\Sara\Feri\RIRS\Solvex
codex
```

Projektu zaupaj šele po pregledu konfiguracije in hookov. V Codexu preveri `/mcp`
in `/hooks`, potrdi pregledane hooke ter preveri, da je `solvex` povezan. Nato je
na voljo pet spodnjih orodij. Nov MCP se ne doda samodejno v že odprt pogovor T3;
odpri novo sejo Codexa. Zagon mora biti iz korena, saj so `args` relativni.
Za drug delovni direktorij uporabi absolutno pot do `mcp-server/dist/index.js`
v svoji lokalni MCP konfiguraciji. Nikoli ne vpisuj poverilnic v TOML/JSON.

Če `codex mcp get solvex` pravi, da strežnik ne obstaja, preveri zaupanje projektu:
Codex ne naloži konfiguracije nezaupanja vrednega projekta. Manjkajoč `dist/index.js`
odpravi z gradnjo. Če klic vrne napako prijave, preveri račun oziroma okolje procesa,
brez izpisovanja gesla. Če API ne odgovarja, preveri `http://127.0.0.1:3000/api/health`.

## Orodja

Vse sheme so stroge: neznana polja so napaka, preverijo se pred HTTP klicem.
ID je niz pozitivnega PostgreSQL bigint, nikoli številka JavaScript.

| Orodje | Argumenti | Obstoječi API / učinek |
| --- | --- | --- |
| `list_my_plants` | `{}` | `GET /plants`: samo agentove elektrarne. |
| `get_plant` | `plant_id: string` | `GET /plants/:id`: podrobnosti; tuji ID vrne napako. |
| `create_plant` | `name`, `installation_address`, `postal_code`, `city`; neobvezno proizvajalec, moč, paneli, baterija, datum/leto | `POST /plants`: trajno ustvari elektrarno agentu; lastnika ne sprejema. |
| `list_my_requests` | `{}` | `GET /requests`: lastnikovi zahtevki in javni povzetki servisov. |
| `submit_inspection_request` | `plant_id`; neobvezno `description`, `preferred_date`, `requested_services` | `POST /requests`: trajno odda `regular_inspection`; ne potrdi termina. |

`create_plant` uporablja imena polj obstoječega API. Obvezna besedila so neprazna;
ime/kraj/proizvajalec največ 100, naslov 1000, poštna številka 1–20 števk.
`installed_capacity_kw` in `battery_capacity_kwh` sta pozitivna decimalna **niza**
do 99999999.99 z največ dvema decimalkama. `panel_count` je pozitivno celo število
do 2147483647; `installation_year` 1–9999. Baterijska kapaciteta zahteva
`has_battery: true`; `installed_on` je resničen datum YYYY-MM-DD in se ujema z letom.

Opis pregleda ima največ 4000 znakov. `preferred_date` je resničen datum danes ali
v prihodnosti po UTC (enako kot backend). Dodatki so brez ponovitev iz nabora
`panel_cleaning`, `battery_inspection`, `electrical_inspection`, `mounting_inspection`.
Statusa, nujnosti, lastnika ali poljubnega URL ni mogoče posredovati.

Bralna orodja imajo `readOnlyHint: true`; pisalna niso idempotentna. Uporabljaj jih
po izrecnem naročilu uporabnika. Rezultati so JSON v MCP text content, napake pa
`isError: true`. Namig orodja ne nadomesti strežniškega preverjanja pravic.

## Vir

`solvex://model` (`text/markdown`) opisuje entitete, povezave, tipe, omejitve,
avtentikacijo in meje dostopa. Je statičen in ne vsebuje uporabniških podatkov.
Posodobljen naj bo ob spremembah modela; izhaja iz SQL in trenutnih API modulov.

## Demonstracija: Codex dejansko uporabi dve orodji

Po zgornjem zagonu in preverjanju `/mcp` vnesi:

> Uporabi Solvex MCP. Najprej pokliči list_my_plants z {}, nato list_my_requests
> z {}. Ne uporabljaj lupine in ničesar ne spreminjaj. Povej, kaj vrneta klica.

V izpisu Codexa pokaži **dva dejanska MCP tool klica in oba odgovora**, ne samo
besedilnega opisa namere. S tem dokažeš povezavo, prijavo in branje resničnega API-ja.
Nato za prikaz pisanja uporabi:

> Z orodjem create_plant ustvari v ločenem lokalnem računu elektrarno z imenom
> »MCP predstavitev 001«, naslovom »Testna ulica 1«, pošto »2000«, krajem »Maribor«
> in močjo »8.50«. Preberi jo z get_plant. Z njenim vrnjenim ID oddaj
> submit_inspection_request z opisom »Izmišljen demonstracijski pregled«.
> Preveri shranjeno stanje z list_my_requests. Ne spreminjaj drugih podatkov.

Za naslednjo demonstracijo uporabi novo ime. Pisanje pusti trajne **lokalne testne**
zapise pri agentovem računu. Za prikaz validacije zahtevaj `get_plant` z
`plant_id: "../admin/accounts"`: rezultat mora biti napaka brez klica backenda.
Model prikaži z branjem vira `solvex://model`.

Ponovljiv preizkus brez LLM:

```powershell
npm run demo --prefix mcp-server
# Dodatno ustvari testno elektrarno in zahtevek ter ju ponovno prebere:
npm run demo --prefix mcp-server -- --write
```

Ta skript uporablja uradni **MCP Client SDK** in pravi backend. Sam po sebi ni
dokaz, da je orodji izbral Codex; zato pri predstavitvi pokaži tudi zgornji pogovor.
Preveri še, da napačno geslo backend zavrne prek MCP.

## Preverjanje in zgradba

```powershell
npm run lint --prefix mcp-server
npm test --prefix mcp-server
npm run build --prefix mcp-server
```

Testi zaženejo pravi stdio MCP proces in lokalni HTTP fixture: handshake, sheme,
vir, branje/pisanje, zavrnjene vhode brez HTTP, vlogo/e-pošto/geslo, 401/403/404,
neponavljanje negotovega zapisa, skupno prijavo, odjavo, preusmeritve in timeout.
Ne spreminjajo uporabnikove baze; pravo integracijo ločeno preveri `demo`.
Pred oddajo veljajo tudi lint, testi in gradnji aplikacije iz `AGENTS.md`.

- `src/config.ts`: okolje in omejitev API URL.
- `src/api.ts`: seja, varni HTTP klici in obravnava napak.
- `src/schemas.ts`: validacija orodij.
- `src/server.ts`, `src/model.ts`: orodja in vir; `src/index.ts`: stdio zagon.
- `src/setup-agent.ts`: ločen račun in varno ustvarjanje lokalne `.env`.
- `test/server.test.mjs`: protokolni in varnostni testi.
- `scripts/demo.mjs`: preizkus z obstoječim lokalnim backendom.

Pregled arhitekture in odločitev je v [ARCHITECTURE.md](ARCHITECTURE.md).
Uradni viri: [TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk),
[Codex MCP konfiguracija](https://developers.openai.com/codex/mcp/).
