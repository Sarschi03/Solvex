# E2E, analiza kode in pregled agentnih konfiguracij

## Lokalni zagon

Potrebuješ Node 24, Docker Desktop in obstoječo lokalno PostgreSQL bazo.
Iz korena projekta (v PowerShell uporabi `npm.cmd`):

```sh
docker compose up -d --wait db
npm ci --prefix backend
npm ci --prefix frontend
npm ci --prefix e2e
npm exec --prefix e2e -- playwright install chromium
npm test --prefix e2e
npm run typecheck --prefix e2e
```

Backend uporablja obstoječe povezovalne spremenljivke oziroma svoj lokalni `.env`.
V CI spremenljivke kažejo na začasno storitev PostgreSQL, ne na Render.
E2E API na 3180 in Vite na 5175 se zaženeta samodejno. Razvojnih strežnikov
na 3000/5174 ne uporabljata. MCP strežnik za te teste ni potreben.

Testni API ustvari naključno poimenovano shemo `solvex_e2e_*`, iz obstoječe SQL
sheme pripravi podatke in po urejenem zaključku odstrani samo svojo shemo.
Vsak tok ima svoje račune/podatke; nikoli ne uporablja osebnega računa `lastnik`.
Zagon zavrne produkcijski način in oddaljeno bazo. Pri prisilnem ubitju procesa
lahko testna shema ostane: pred ročnim čiščenjem preveri njen izvor in aktivne povezave.

## Pet večkorakovnih tokov

| Test | Koraki in končni rezultat |
| --- | --- |
| Elektrarna | Prijava → dodajanje → urejanje → odjava/prijava → osvežitev → shranjeni tehnični podatki. |
| Okvara | Prijava → izbira elektrarne → opis okvare → potrditev → stanje po osvežitvi. |
| Redni pregled | Izbira elektrarne → dodatne storitve in datum → oddaja → trajni zapis storitev/datuma. |
| Dodelitev | Vodja oceni nujnost → sestavi ekipo/termin → serviser se prijavi → vidi samo svoje delo in koledar. |
| Poročilo | Serviser izpolni strukturirano poročilo in del → shrani/odda → lastnik vidi zaključeno zgodovino brez internih opomb. |

`e2e/playwright.config.ts` uporablja Chromium, `forbidOnly`, brez ponovitev,
`video: retain-on-failure`, screenshot in trace ob napaki. Ne nadomešča API/React testov.
`npm run test:failure --prefix e2e` začasno pripravi namerno padajoč test,
preveri kodo izhoda 1 in neprazen WebM ter test odstrani. To je dokaz mehanizma
neuspeha, ne šesti trajni test. Ponovni običajni zagon obnovi poročilo petih tokov.

## CI in komentarji

`.github/workflows/quality.yml` posluša PR v `main` in omogoča ročni zagon.
Obstoječi `ci-cd.yml` ostane ločen in še vedno izvaja lint, build, test in deploy.

- `e2e`: prava PostgreSQL storitev, oba dela aplikacije, pet testov; neuspeh vrne napako.
  Artefakt `e2e-report-and-videos` vsebuje HTML/JSON poročilo ter videe/trace neuspehov.
- `megalinter`: dodatna analiza spremenjene kode in ranljivosti zaklenjenih odvisnosti.
  Artefakt `code-analysis-reports` vsebuje podrobnosti ter seznam analiziranih sprememb.
- `agent-security`: le ob spremembah agentnih konfiguracij/skillov ali njihovih pravil;
  pri drugih PR je korak pregleda preskočen in job uspešen. Artefakt je `agent-security-report`.

`quality-report.yml` po zaključenem `Quality gates` oziroma `CI/CD` objavi/posodobi
komentar s SHA, rezultati vsakega joba, dnevniki in povezavami do artefaktov.
Povezava do E2E artefakta omogoča prenos videa neuspelega testa. Artefakti ostanejo 7 dni.
Komentarji ne nastajajo s `pull_request_target` ali z izvajanjem PR kode s pisalnim tokenom.
Ločeni `workflow_run` reporter nima checkouta, ne izvaja artefaktov in zavrne
zastarele rezultate za drug SHA ter PR z drugo ciljno vejo.

**Prva aktivacija:** GitHub bere `workflow_run` reporter iz privzete veje. Dokler
ta datoteka ni v `main`, prvi PR še nima samodejnega komentarja; priloži lokalne
rezultate ročno. Po združitvi preveri komentarje z naslednjim PR. GitHub nastavitve
morajo dovoliti GitHub Actions ustvarjanje komentarjev na PR.

V zaščito `main` poleg `lint`, `build`, `test` dodaj obvezne statuse
`e2e`, `megalinter`, `agent-security`, ko jih GitHub prvič zabeleži. Sam neuspeh
nezahtevanega joba še ne zagotavlja blokade združitve. Zaščite niso spremenjene
zgolj z dodajanjem YAML datoteke. Po aktivaciji preveri namerno padajoč PR in popravek.

8. 12. 2026 so bili prek GitHub API-ja dodani vsi trije novi obvezni statusi,
vezani na GitHub Actions app 15368. Obstoječi `lint`, `build`, `test` ter
`strict: true` so ohranjeni. Izvedba je v [PR #10](https://github.com/Sarschi03/Solvex/pull/10).

## Obseg analize kode

`.mega-linter.yml` izrecno omogoči `TYPESCRIPT_ES`, `JAVASCRIPT_ES`,
`COPYPASTE_JSCPD`, `REPOSITORY_SEMGREP`, `REPOSITORY_TRIVY`.
Razširitvi `.ts` in `.tsx` sta izrecno vključeni. Neobvezna priporočila za izbor
MegaLinter flavorja so izključena zaradi napake serializacije v v10.2.0;
preverjanja in JSON/besedilna poročila ostanejo vključena. Neobvezni SARIF
formatter je izključen, ker je pri ponovnem lokalnem zagonu vrnil neuspeh tudi
za ESLint poročilo brez ugotovitev; izhodne kode linterjev ostajajo obvezne.
Oba dela uporabljata TypeScript; dodatni skupni ESLint preverja neuporabljene
spremenljivke, nedosegljivo kodo, napačen `finally`, prazni `catch`, kompleksnost
nad 25 in gnezdenje nad 5. Obstoječa linta še vedno preverjata svoj celotni del.
Pri prihodnji spremembi velike funkcije lahko dodatni pregled zahteva njeno
smiselno razdelitev; pravila se ne izklapljajo zgolj za zelen rezultat.

Semgrep uporablja `p/expressjs`, `p/react` in lokalna pravila `.ci/semgrep/code.yml`:
prazen catch, preskočeni/izbrani testi, nedokončana implementacija, dinamično
izvajanje kode in pregled interpoliranega SQL. Tehnični SQL fragment ni nujno
ranljivost; morebitno ugotovitev preveri in dokumentiraj, ne izključi pravila globalno.

`VALIDATE_ALL_CODEBASE: false` in Semgrep list_of_files način omejita dodatno analizo na
spremenjene datoteke. To pomeni celotno spremenjeno datoteko, ne samo dodanih vrstic.
JSCPD je projektno orodje: `.ci/prepare-changed.mjs` iz diff-a pripravi samo kopije
spremenjenih JS/TS datotek. `.jscpd.json` analizira te kopije in pade nad **10 %**
podvajanja blokov z najmanj 10 vrsticami/100 tokeni. Izloči odvisnosti,
generirane datoteke, gradnje in rezultate testov. Ne primerja novih datotek z vso
nespremenjeno zgodovino; to je zavestna meja zahtevanega pregleda sprememb.

Trivy pregleda vse package locke, tudi frontend/backend, in pade pri HIGH/CRITICAL
ranljivostih. To je namerna izjema od omejitve izvorne kode na spremembe:
nove varnostne objave lahko prizadenejo tudi nespremenjene odvisnosti. Nima
`ignore-unfixed`, zato lahko zahteva ukrep tudi pri ranljivosti brez popravka.
Ne uporablja plačljivega računa in ne pošilja deployment skrivnosti.

## Statični pregled agenta

Izbrano primerljivo orodje je **Semgrep z namenskimi pravili**, brez Snyk tokena.
`.ci/scan-agents.py` eksplicitno pregleda `AGENTS.md`, `.mcp.json`, morebitni
`.github/mcp.json`, `.codex/config.toml`, `.codex/hooks.json` ter vse lokalne `SKILL.md`.
JSON/TOML najprej razčleni kot podatke. Nobenega MCP procesa ne zažene, ne uvaža
konfigurirane kode in ne kliče oddaljenega modela.

Pravila iščejo vpisane poverilnice, očitne poskuse preglasitve navodil/iznosa
skrivnosti, shell zagone MCP in nevarne izvajalne ukaze. Dokumentirane prepovedi
ukazov v AGENTS/skillih niso enake izvajalnim konfiguracijam. Pozitivni in negativni
vzorci v `.ci/fixtures/` se preverijo z `.ci/test-static-rules.py`; ne izvajajo se kot koda.
Ta statični pregled je omejen na navedene vzorce. Ne zagotavlja, da so vsa
navodila varna, in ne pregleduje prenesene implementacije MCP paketa.

Lokalno (Docker):

```sh
docker run --rm -v "<absolutna-pot-projekta>:/src" -w /src --entrypoint python semgrep/semgrep:1.188.0 .ci/test-static-rules.py
docker run --rm -v "<absolutna-pot-projekta>:/src" -w /src --entrypoint python semgrep/semgrep:1.188.0 .ci/scan-agents.py
```

## Pregled specifikacij in ADR-jev

Uporabimo dovoljeno alternativo: skill
`.agents/skills/solvex-spec-review/SKILL.md`. Ne nastavljamo plačljivega modelskega
API-ja ali domnevamo dostopa do GitHub Agentic Workflows.
Primer: »Uporabi $solvex-spec-review in preveri PR #7 glede na njegove
specifikacije ter ADR-je. Navedi SHA, mesta odstopanj in predlagane popravke.«
Dejanski preizkus: [pregled PR #7](reviews/007-agents-skladnost.md).

## Rezultati lokalnega preverjanja

Preverjeno 7.–8. 12. 2026 na veji `feat/ci-quality-e2e`:

- 5/5 Playwright E2E tokov; 105/105 API testov; 85/85 React testov.
- Oba obstoječa linta in obe gradnji uspešni; E2E TypeScript in testni API typecheck uspešna.
- 23/23 testov obstoječih varnostnih hookov uspešnih.
- MegaLinter: vseh pet omogočenih preverjanj uspešnih, JSON `return_code: 0`.
  Dodatno je preverjena dejanska React `.tsx` datoteka z istim ESLint konfiguratorjem.
- JSCPD: analiziranih 6 dovolj dolgih spremenjenih datotek (307 vrstic), 0 podvajanja;
  sedma datoteka je krajša od minimalnega bloka 10 vrstic.
- Statični pregled agenta: 10 datotek, 5 pravil, brez ugotovitev; pozitivni in
  negativni vzorci pravil uspešni. Noben MCP strežnik se med pregledom ni zagnal.
- Namerno padajoč začasen E2E test: potrjena koda 1 in neprazen video WebM;
  začasni test je odstranjen, nato običajnih 5 tokov ponovno uspešnih.
- `actionlint` za oba nova workflowa uspešen; `AGENTS.md` ostaja pod 150 vrsticami.

Prvi Trivy pregled je pravilno padel zaradi treh HIGH/CRITICAL objav za
`cross-spawn` 7.0.6. Oba zaklenjena grafa sta posodobljena na 7.1.2; ponovljeni
pregled je uspešen. To ni trditev o odsotnosti vseh možnih ranljivosti: prag
cevovoda je HIGH/CRITICAL, npm audit še navaja ugotovitve stopnje moderate.
Poslovna izvorna koda, migracije in produkcijska namestitev niso spremenjene.

GitHub zagon in delovanje komentarjev po prvi aktivaciji preveri ločeno;
lokalni uspeh ni nadomestilo za dejanski rezultat Actions ali uporabnikov pregled PR.

Dejanski GitHub zagon [48052730560](https://github.com/Sarschi03/Solvex/actions/runs/48052730560)
je uspešno izvedel MegaLinter in agent scan ter pravilno zavrnil E2E zaradi
dvoumnega lokatorja sporočila v testu dodelitve. Lokator je popravljen na
konkretno potrditev, brez preskoka testa ali ponavljanja. [Artefakt neuspeha z videom](https://github.com/Sarschi03/Solvex/actions/runs/48052730560/artifacts/16163447939)
je dokaz delovanja shranjevanja ob napaki. Končni rezultat popravka preveri na PR.

## Viri za vzdrževanje

- [Playwright konfiguracija](https://playwright.dev/docs/test-configuration)
- [MegaLinter](https://megalinter.io/latest/configuration/)
- [JSCPD v MegaLinterju](https://megalinter.io/latest/descriptors/copypaste_jscpd/)
- [Semgrep](https://semgrep.dev/docs/writing-rules/rule-syntax)
- [GitHub workflow_run](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run)
