# Opravila in preverjanje

- [x] Plant tip in kontroliran obrazec za dodajanje/urejanje, seznam in podrobnosti.
- [x] Nalaganje, prazni podatki, uspeh, napake in ponoven poskus v slovenščini.
- [x] FAQ, nekonfiguriran kontakt/sedež in novosti izvedenih funkcij.
- [x] Migracija 013 in strežniški register z dvema neobveznima ključema.
- [x] Zahteva, priprava z opisom in predogledom, odobritev vlagatelja, atomska objava.
- [x] Revizija, audit, sočasnost in zaščita osnovnih funkcij.
- [x] Globalni izklop priporočil v generiranju/GET/obvestilih in ohranjen opt-out.
- [x] Neposredni hash upošteva nedostopnost; nastavitve so strežniške.
- [x] Lokalno uporabljena migracija 013; baza connected, backend 3000, frontend 5174.
- [x] API 104/104 testov na pravi PostgreSQL v začasnih shemah, brez preskokov.
- [x] Predhodni React zagon 78/78; OwnerControls 8/8.
- [x] Lint/build obeh delov in ponovitev migracije brez sprememb.
- [x] /deslop pregled; slovenski lokalni commit brez objave.
- [x] Neodvisna brskalniška preverba lastnikovih strani pred popravkom animacije.

Ukazi iz korena so `npm run lint --prefix frontend`, `npm run lint --prefix backend`,
`npm test --prefix frontend -- --maxWorkers=1 --testTimeout=30000`,
`npm test --prefix backend`, `npm run build --prefix frontend`,
`npm run build --prefix backend` in `npm run db:migrate --prefix backend`.
Prvi API poskus je bil blokiran z ECONNREFUSED pred zagonom Dockerja. Po zagonu baze
je celotni zagon uspešen. Začetni napaki novih fixture podatkov sta odpravljeni;
merila testov niso oslabljena. Prvi razširjeni React zagon je uspel s 77 testi.

## Animacija prijave in registracije

Obe strani izrecno uporabljata `LoginMosaic animate`. Stalna mreža vsebuje vseh
16 fotografij. Tri barvne plasti v 27-sekundnem ciklu zvezno spreminjajo položaj,
širino in višino med šestimi postajami po celotni mreži. Odmik `-4.5s` je ohranjen.
Razmerja celic, razmiki, zaoblitve in zameglitve ostanejo enaki. Privzeti statični
prikaz in zmanjšano gibanje ohranita barve na mestih 9, 10 in 11 nad fotografijami.

Prejšnja preverba gibanja samo v tretji vrstici in statične prijave opisuje
predhodno izvedbo. Končno brskalniško preverjanje celotne mreže na obeh straneh
in emulacijo zmanjšanega gibanja po tem popravku opravi nadrejeni agent.

Preverjanje po popravku celotne mreže je uspešno. Osredotočena testa
`LoginMosaic.test.tsx` in `App.test.tsx` imata 19/19 uspešnih testov. Celotni ukaz
`npm test --prefix frontend -- --maxWorkers=1 --testTimeout=30000` ima 81/81
uspešnih testov v 12 datotekah. `npm test --prefix backend` ima 104/104 uspešnih
testov brez preskokov. Lint in gradnji obeh delov so uspešni z zgornjimi ukazi.
`/deslop` pregled je opravljen; ni novih odvisnosti, časovnikov ali obvodov tipov.
Brskalniško merjenje te izvedbe še ni opravljeno.

Preverjeno pred popravkom animacije: prava baza ohrani novo elektrarno,
proizvajalca, moč in baterijo; podvojeno ime vrne napako brez izgube vnosa.
Preverjeni so FAQ in manjkajoči kontakt, celotni tok vodja → priprava
administratorja → odobritev vlagatelja → objava, izklop neposrednega hasha in
priporočil na API-ju. Osnovne elektrarne ostanejo dostopne. Nastavitve po preizkusu
obnovljene, namizni/mobilni posnetki pregledani, brskalnika zaprta.
