# Lastnikove strani in nadzor funkcij

## Dogovorjeni obseg

Lastnik na strani Moje elektrarne doda, pregleda in uredi svoje elektrarne prek
nespremenjenega API iz specifikacije 003. Kontroliran obrazec ohrani vnos ob napaki,
prazna tehnična polja pošlje kot null, številčna polja pretvori v ustrezne tipe,
preveri datum in skladnost leta ter ob odstranitvi baterije počisti kapaciteto.
Lastništvo še vedno preverja strežnik. Brisanja in prenosa elektrarn ni.

Koristne informacije vsebujejo FAQ za dejanske postopke, novosti izvedenih funkcij
in izrecno navedbo, da kontakt in sedež nista konfigurirana. Dokumentacija ne daje
potrjenih poslovnih kontaktov. Predogled ne izmišljuje kontaktov ali telefonskih številk.

US-13 je omejen na dve v kodi dovoljeni neobvezni funkciji, `recommendations` in
`useful_information`. Obe sta privzeto vklopljeni. Osnovni postopki elektrarn,
zahtevkov, poročil, prijave in zaloge ostanejo zaščiteni. Register je nespremenljiv
in API ne sprejema novih ključev ali kode. Nove implementacije zahtevajo testiran PR
in razširitev registra v kodi. Ta izvedba ne namešča nove kode ali produkcije.

## API

Vse poti imajo predpono `/api` in zahtevajo obstoječo sejo.

| Pot | Vloga in pogodba |
| --- | --- |
| GET /features | Vse prijavljene vloge; `{registry,settings}` z revizijo in obema nastavitvama |
| GET /feature-changes | Administrator vse, vodja samo svoje; `{changes,events}` |
| POST /feature-changes | Samo vodja; `{feature_key,proposed_enabled,reason}`; 201 `{change}` |
| POST /feature-changes/:id/prepare | Samo administrator; `{test_notes}`; 200 `{change}` |
| POST /feature-changes/:id/approve | Samo vodja, ki je vložil zahtevo; prazno telo; 200 `{change}` |
| POST /feature-changes/:id/publish | Samo administrator; prazno telo; 200 `{change}` |

Razlog vsebuje 1 do 2000 znakov, opis preverjanja 1 do 4000 znakov. Neznana polja,
neveljavni ID-ji in nedovoljeni ključi vrnejo 400, odsotna seja 401, napačna vloga
ali drug odobritelj 403, neobstoječa zahteva 404, napačno stanje/revizija 409.
Napake imajo slovensko polje `message`.

## Stanja in podatki

| Ukaz | Začetno stanje | Končno stanje | Izvajalec |
| --- | --- | --- | --- |
| Zahteva | / | requested | Vodja |
| Priprava | requested | prepared | Administrator |
| Odobritev | prepared | approved | Vlagatelj |
| Objava | approved | published | Administrator |

Migracija `013-feature-controls` doda en sam zapis `feature_settings`,
`feature_changes` in dogodke `feature_change_events`. Ne briše obstoječih podatkov.
Vlagatelj, razlog in predlagano stanje se po oddaji ne spreminjajo. Priprava shrani
opis preverjanja, odobritev čas, objava administratorja in čas; vsak prehod ima audit.

Vsak ukaz zaklene skupni zapis nastavitev pred zapisom zahteve. Objava v isti
transakciji preveri shranjeno osnovno revizijo, odobritev in stanje, spremeni nastavitev,
poveča revizijo ter zapiše dogodek. Dve sočasni objavi iz iste revizije se ne prepišeta.
Zastarela priprava, odobritev ali objava zahtevajo novo zahtevo. Ponovitev objave vrne 409.

Predogled je izoliran prikaz predlaganega stanja znotraj strani Funkcionalnosti.
Za informacije prikaže dejansko stran, za priporočila razlago pogojev oziroma stanje
nedostopnosti. Ne generira izmišljenih servisnih podatkov in ne spreminja živih nastavitev.
To ni ločeno nameščeno testno okolje; za novo kodo ostajata obvezna razvoj in preverjen PR.

Globalni izklop priporočil se preverja v SQL pri generiranju, GET priporočil in
filtriranju obvestil. Osebni opt-out ostane shranjen in velja tudi po globalnem vklopu.
Lastnikov UI preveri strežniško nastavitev ob odpiranju neobvezne strani. Neposredni
hash za izklopljeno funkcijo prikaže razumljivo nedostopnost. Odprta stran se osveži
ob ponovnem odpiranju; ni potisnega obveščanja o spremembah nastavitev.

## Merila in dokazila

| Merilo | Status | Dokaz |
| --- | --- | --- |
| Lastnikove elektrarne, pretvorbe in ohranitev vnosa | PASS | OwnerControls React in obstoječi lastniški API testi |
| Informacije, FAQ in označeni manjkajoči kontakti | PASS | Implementirana InformationPage; samodejni test odpiranja |
| US-13/1 zahteva vodje | PASS v dogovorjenem obsegu | API dovoljuje samo vodjo in registrirana stikala; UI zahtevka |
| US-13/2 zaščita osnovnih funkcij | PASS | Zavrnitev vseh osnovnih/neznanih ključev v API testih |
| US-13/3 trajen vklop/izklop | PASS | API, preverjeno stanje baze, priporočila in obvestila |
| US-13/4 priprava, odobritev in objava | PASS v dogovorjenem obsegu | Izoliran UI predogled, opombe, API stanja, vlagatelj, stale in sočasnost |
| Dejanski brskalnik in vizualna preverba | PASS | Nadrejeni agent: dodajanje/urejanje, trajnost, ohranitev vnosa ob podvojitvi, FAQ, celotni potrditveni tok in izklop neposrednih poti |
| Nova poljubna koda in produkcijska objava | Izven obsega | Brez runtime vtičnikov ali sprememb deploymenta |

Uporabljeni lokalni skilli solvex-frontend, solvex-api-endpoint, solvex-tests in
solvex-user-story za obrazce, meje API, prave PostgreSQL teste in preslikavo meril.
Podrobni ukazi in rezultati so v tasks.md. Produkcija in oddaljena veja nista spremenjeni.

Neodvisno lokalno preverjanje lastnikovih strani po predaji je uspelo prek Playwright
MCP. Preverjeni so namizni in mobilni prikaz ter API izklop priporočil. Testni
preklopi so po preverjanju vrnjeni na prvotno stanje prek odobrenega toka; audit
ostane. Razvojna strežnika in lokalna baza ostanejo zagnani za uporabnika.

## Animacija prijave in registracije

Prijava in registracija izrecno vključita `LoginMosaic animate`. Vseh 16 celic ima
stalen izrez skupne fotografije, tudi začetna barvna mesta 9, 10 in 11. Tri barvne
plasti se v 27 sekundah s kratkimi postanki premikajo po celotni mreži. CSS zvezno
interpolira položaj, širino in višino; ni časovnikov ali React stanja po sličicah.
Odmik `-4.5s` skrajša začetno čakanje. Ohranijo se razmerja stolpcev
`[0.45, 1, 1, 0.45]`, vrstic `[0.55, 1, 1, 0.45]`, razmiki, zaoblitve in zameglitve.

Celice so oštevilčene 0–15 po vrsticah. Postaje za zeleno, črno in belo so
`[9,10,11]`, `[2,4,14]`, `[15,8,1]`, `[5,13,3]`, `[12,0,7]`, `[6,11,10]`, nato
sledi zvezen povratek na prvo postajo. Njihova unija pokrije vseh 16 celic; na vsaki
postaji so barve ločene. Vsaka barva obišče različne vrstice in stolpce, pri tem
prevzame tudi mere ozkih robnih stolpcev ter zgornje in spodnje vrstice.

Privzeti statični prikaz in `prefers-reduced-motion: reduce` ohranita barve na
mestih 9, 10 in 11 nad fotografijami. Samodejni testi preverjajo celotno foto mrežo,
tri barve, pokritost poti in vključitev animacije na obeh straneh. Končno merjenje
gibanja v živem brskalniku in emulacijo zmanjšanega gibanja opravi nadrejeni agent.
