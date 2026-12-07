# Zagovor: lokalni Solvex MCP

## Kaj predstaviti

MCP je most med kodirnim agentom Codex in obstoječim REST API aplikacije:

`Codex → MCP prek stdin/stdout → Express /api → PostgreSQL`

Strežnik uporablja uradni TypeScript SDK in pet orodij. Tri berejo podatke,
dve ustvarjata podatke. Poslovna pravila, seje in lastništvo še vedno preverja
backend. Agent ima ločen račun lastnika, zato so njegove demonstracijske
elektrarne ločene od računa `lastnik`.

## Pred predstavitvijo

Iz korena repozitorija, v PowerShell po potrebi z `npm.cmd`:

```powershell
docker compose up -d --wait db
npm run dev --prefix backend
```

Backend pusti delovati. V drugem terminalu, pri novi namestitvi:

```powershell
npm ci --prefix mcp-server
npm run build --prefix mcp-server
```

Na že pripravljenem računalniku agentov račun in ignorirana `mcp-server/.env`
že obstajata. **Ne ponavljaj `setup:agent`.** Pri novem okolju najprej uredi
ločeni račun in okoljske spremenljivke po README. Poverilnice niso v Gitu.

Nato iz korena projekta zaženi `codex`. Preglej in zaupaj projektni konfiguraciji
ter hookom; z `/mcp` preveri povezavo `solvex`. Codex zažene stdio proces sam.
Frontend ni potreben za MCP. Ročni `npm start` ni potreben ob običajni uporabi.

## 1. Dva dejanska bralna klica v Codexu

Vnesi:

> Uporabi samo Solvex MCP. Pokliči list_my_plants z {} in nato list_my_requests
> z {}. Ne uporabljaj terminala. Povej, kaj sta vrnila oba klica.

Pokaži izpis **obeh klicev orodij in njunih odgovorov**. Samo besedilo, da je
agent nekaj preveril, ni dokaz klica MCP. Prazna zbirka je pravilen rezultat,
če ločeni agentov račun še nima podatkov.

## 2. Zapis in ponovno branje

Naroči Codexu, da z `create_plant` uporabi naslednje argumente:

```json
{
  "name": "Zagovor 001",
  "installation_address": "Testna ulica 1",
  "postal_code": "2000",
  "city": "Maribor",
  "installed_capacity_kw": "8.50"
}
```

Nato naj z **dejanskim vrnjenim ID**, zapisanim kot niz, pokliče `get_plant`.
S tem pokažeš, da je backend podatek shranil in ga vrnil pri novem branju.
Ime je enolično pri lastniku; za naslednji zagovor uporabi npr. `Zagovor 002`.

Za dodatni primer naroči `submit_inspection_request` z vrnjenim `plant_id`
in opisom »Demonstracijski redni pregled«. Z `list_my_requests` pokaži nov
zahtevek. Oddaja je prošnja za obisk; termin pozneje določi vodja servisa.
Vsi ti zapisi pripadajo ločenemu agentovemu računu.

## 3. Validacija in varnost

Naroči `get_plant` z `{"plant_id":"abc"}`. Klic mora vrniti napako vhodne
sheme pred HTTP zahtevo. Pojasni stroge Zod sheme, preverjanje lastništva v API
in zavračanje skrbniškega računa na MCP prijavi. Ne odpiraj `.env` na projekciji.

Za ponovljiv preizkus pravega API in zavrnitve napačnega gesla:

```powershell
npm run demo --prefix mcp-server
```

Ta skript izvede MCP prek uradnega Client SDK. Loči ga od prvega koraka, kjer
orodji dejansko izbere in uporabi Codex. Skript ne izpisuje dejanskega gesla.

## 4. Resource in testi

Codexu naroči branje vira `solvex://model`. Pokaži opis entitet in povezav,
ki agentu daje kontekst: lastnik, elektrarne, zahtevki, servisi in pravice.
Resource posreduje kontekst; tools izvajajo operacije.

```powershell
npm test --prefix mcp-server
```

Dvanajst testov pokriva protokol, branje/pisanje, sheme, geslo/vlogo, sejo,
lastništvo prek napak API, timeout, preusmeritve in neponavljanje negotovega
zapisa. Namestitev, orodja in omejitve so podrobneje opisani v README.
