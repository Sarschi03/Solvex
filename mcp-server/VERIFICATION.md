# Zapis preverjanja — 30. 11. 2026

## Ponovno preverjanje 7. 12. 2026

V ločenem, sveže nameščenem checkoutu je bilo uspešnih vseh **12 MCP testov**,
ESLint in gradnja. Preizkus z dejanskim lokalnim backendom je ponovno potrdil
prijavo, branje elektrarn in zahtevkov ter zavrnitev neveljavnega ID in napačnega
gesla. Brez novih zapisov v uporabnikov račun. Navodila za živo predstavitev so
v `DEMO.md`; spodnji zapis ostaja dokaz izvedbe z dne 30. 11. 2026.

Veja: `feat/solvex-mcp-server`. Lokalno okolje Node.js 24, API `127.0.0.1:3000/api`,
obstoječa lokalna PostgreSQL baza. Produkcija in shema nista spremenjeni.

## Zahteve

| Zahteva | Izvedba / dokaz |
| --- | --- |
| Pregled arhitekture, API, modela in prijave | `ARCHITECTURE.md`, vir `solvex://model`. |
| Korenski `mcp-server/`, uradni SDK | Samostojen TS paket; `@modelcontextprotocol/server` in `client` 2.4.0, zaklenjene odvisnosti. |
| Obstoječi API, vsaj 3 orodja, branje in pisanje | 5 orodij; 3 bralna, 2 pisalni; brez sprememb aplikacijskega API-ja. |
| Opisi, sheme in validacija | Strogi Zod objekti, domenske omejitve, MCP annotations; neveljavni vhodi ne sprožijo HTTP. |
| Resource | `solvex://model`, opisan model s povezavami in omejitvami. |
| Avtentikacija | Ločen na novo registriran lokalni lastnik; prijava/seja obstoječega API-ja; zavrnitev privilegiranih računov. |
| Okolje in skrivnosti | `src/config.ts`, `.env.example`; `git check-ignore mcp-server/.env` potrdi ignoriranje; brez gesel v konfiguraciji. |
| Codex, samo lokalno | TOML konfiguracija, združljiv JSON; stdio in izključno lokalni API URL. |
| Dokumentacija | README: namestitev, zagon, konfiguracija, orodja, resource, demo, odpravljanje napak. |
| Preizkus delovanja, prijave in validacije | 12 protokolnih/varnostnih testov, SDK demo na pravi bazi, dva uspešna klica v pravem Codex CLI. |
| Ohranitev aplikacije | 104 API + 81 React testov; lint in gradnji uspešni; obstoječe UI spremembe niso del MCP posega. |

## Izvedeni ukazi in rezultati

- `npm test --prefix mcp-server`: **12/12 uspešnih** (vključuje TypeScript gradnjo).
- `npm run lint --prefix mcp-server`: uspešno.
- `npm audit --prefix mcp-server --audit-level=moderate`: brez ranljivosti.
- `npm run setup:agent --prefix mcp-server`: registracija in prijava novega ločenega računa uspešni.
- `npm run demo --prefix mcp-server -- --write`: pravi stdio MCP, vir, branje,
  dodajanje elektrarne, oddaja pregleda in ponovno branje uspešni; neveljaven ID zavrnjen.
  V lokalnem ločenem računu sta ostala izmišljena elektrarna ID `13` in zahtevek ID `11`.
- Končni `npm run demo --prefix mcp-server`: bralna klica, resource, zavrnitev ID-ja
  ter **zavrnitev napačnega gesla s pravim backendom** uspešni, brez dodatnih zapisov.
- `npm test --prefix backend`: **104/104 uspešnih**, začasne testne sheme.
- `npm test --prefix frontend -- --maxWorkers=1 --testTimeout=30000`: **81/81 uspešnih**.
- `npm run lint --prefix frontend`, `npm run lint --prefix backend`: uspešno.
- `npm run build --prefix frontend`, `npm run build --prefix backend`: uspešno.

## Dejanska demonstracija s Codexom

Codex CLI **0.169.0** je prek STDIO izvedel naslednja dogodka (skrajšan zapis
dejanskega JSONL izhoda, brez poverilnic):

```json
{"type":"mcp_tool_call","server":"solvex","tool":"list_my_plants","arguments":{},"status":"completed","error":null}
{"type":"mcp_tool_call","server":"solvex","tool":"list_my_requests","arguments":{},"status":"completed","error":null}
```

Prvi odgovor je vrnil eno demonstracijsko elektrarno, drugi en zahtevek in prazen
seznam servisov. Codex ni urejal datotek ali podatkov. To je bil dejanski LLM
klic orodij, poleg samostojnega preverjanja z uradnim Client SDK.

Projekt v tem CLI še ni označen kot zaupanja vreden. Zato je preizkus uporabil
**izrecni nastavitvi MCP samo za en zagon**, brez spreminjanja uporabnikovega
globalnega zaupanja ali izklopa zaščit. Ponovitev v PowerShell iz korena projekta:

```powershell
codex --% exec --json --ephemeral -c mcp_servers.solvex.command=node -c "mcp_servers.solvex.args=[\"C:/Sara/Feri/RIRS/Solvex/mcp-server/dist/index.js\"]" "Use only Solvex MCP: call list_my_plants with {} then list_my_requests with {}. Do not use shell, inspect files, edit or write data. Summarize both results."
```

Pri preselitvi repozitorija prilagodi absolutno pot. Za redno uporabo namesto
tega v interaktivnem Codexu preglej in zaupaj projektni konfiguraciji ter hookom,
kot opisuje README, nato zaženi novo sejo iz korena. Že odprta seja T3 se ne
rekonfigurira samodejno. To ročno preverjanje zaupanja ostaja uporabnikov korak.

Med demonstracijo sta dva druga, že globalno konfigurirana MCP vira javila HTTP
404, CLI pa opozorilo na obstoječi zastareli `features.rmcp_client`. To ni
preprečilo obeh uspešnih Solvex klicev; nepovezana globalna konfiguracija ni bila
spremenjena.
