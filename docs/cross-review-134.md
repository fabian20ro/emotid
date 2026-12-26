# Evaluare interdisciplinară după #134

26 decembrie 2026 · main 60c77ca. [Pages și smoke PWA](https://github.com/fabian20ro/emotid/actions/runs/52006244525)
și [CodeQL](https://github.com/fabian20ro/emotid/actions/runs/52006243883) verzi.
72/72 regresii live în 4,9 minute. Observațiile de mai jos provin din
inspecția codului și probe locale separate, nu din erori ale suitei live.

## Clasament

Patru agenți AI au propus independent câte două schimbări: psihologie P
(A/B), UX mobil U (C/D), comportament Co (E/F), arhitectură Ar (G/H).
După verificare, fiecare a notat toate intervențiile, inclusiv proprii,
fără notele celorlalți. Pentru G, votul a evaluat eliminarea legăturii
nefolosite în locul rescrierii animațiilor în CSS, după experiment.
Prioritate 1–10: impact, frecvență estimată, risc și cost. Media simplă
nu măsoară incidența și nu înlocuiește cercetarea cu utilizatori.

| Loc | Intervenție | P | U | Co | Ar | Media |
|---:|---|---:|---:|---:|---:|---:|
| 1 | F. Eroare de salvare vizibilă și după navigare | 10 | 10 | 8 | 9 | 9,25 |
| 2 | E. Reluare explicită a draftului din Jurnal | 9 | 8 | 9 | 7 | 8,25 |
| 3 | G. Eliminarea vizualizării vechi și Framer Motion | 6 | 7 | 7 | 10 | 7,50 |
| 3 | C. Focus după dispariția marcajului de pe hartă | 6 | 9 | 7 | 8 | 7,50 |
| 3 | B. Rezumate distincte pentru pozițiile extreme | 7 | 8 | 8 | 7 | 7,50 |
| 6 | A. „Niciunul” separat de „Nu știu încă” | 8 | 7 | 8 | 6 | 7,25 |
| 7 | D. Limba fiecărei opțiuni la prima pornire | 5 | 6 | 6 | 6 | 5,75 |
| 8 | H. Concordanța cheie–ID în citirile integrale | 4 | 4 | 4 | 4 | 4,00 |

## Trei PR-uri recomandate

### #135 F + E: protejarea textului nesalvat

- F. Chromium, date sintetice, un exercițiu deja salvat. În timpul
  scrierii celui de-al doilea, am activat lista la apelul IndexedDB put
  pe entries și am anulat tranzacția. Lista oferea continuarea, fără
  eroare. La reluare apărea eroarea. Textul rămâne în memorie, nu e
  pierdut imediat; închiderea poate însă pierde modificările.
  ChainAnalysis.tsx:166–192 afișează alerta doar în formular.
- E. Chromium și WebKit, fără exerciții salvate: Jurnal → Desfă un moment
  → scrie → Înapoi → același buton readuce textul. Nu apare pe ecran
  înainte de activare. Riscul de expunere involuntară este o ipoteză.
  JournalScreen.tsx:191 nu știe că există un draft.
- TDD: promisiune controlată, listă și revenire în Jurnal înainte de
  respingere. Verifică și succesul întârziat. Derivă starea din
  useChainDraft în App, transmite numai starea necesară, fără text.
  Refolosește resumeEntry și saveError. O singură alertă pe ecran,
  fără mutare automată de focus. Nu introduce autosalvare sau stocare nouă.
- Playwright EN/RO × light/dark, 0/1 exerciții, eșec limitat la entries,
  reluare integrală, reîncercare fără duplicate, renunțare, export fără
  draft. Dacă depășește bugetul, livrează G înainte, nu ridica pragurile.

### #136 G: recuperarea bugetului

La egalitate, G înaintea C/B: doar 1.237 bytes liberi. C înaintea B:
defect de focus demonstrat, comparativ cu o ipoteză de comprehensiune.

| Măsură (bytes) | #134 | Probă | Prag |
|---|---:|---:|---:|
| Total brut producție | 958.763 | 829.250 | 960.000 |
| JS inițial gzip | 108.817 | 108.753 | 150.000 |
| Modul principal gzip | 48.471 | 48.407 | 50.000 |

Două builduri Vite temporare identice, cu o singură diferență: transform
în memorie care omite loadVisualization pentru WHEEL în src/models/registry.ts.
src/features/check-in/registry.tsx:34 încarcă WordLadderScreen direct.
BubbleField (6.385 B) și vendor-motion (122.609 B) sunt în precache-ul
original, nu în JS inițial. Economia măsurată este 129.513 B brut (13,5%),
dar doar 64 B gzip inițial. Marja totală ar ajunge la 130.750 B; cea a
modulului principal la doar 1.593 B. Nu echivalează cu accelerarea
pornirii cu 13,5% sau cu traficul real economisit.

Pe probă: 120/120 Playwright fără retry (word-ladder, model-keyboard,
entry-information-architecture; Chromium și WebKit). În Chromium,
după instalare, niciunul dintre cele două fișiere în Cache Storage;
offline după reload, Explore → Words → Happy → Continue with Happy vizibil.
Nu este validarea completă a unei schimbări de contract.

1. TDD: registry.test.ts:24 cere astăzi o vizualizare generică WHEEL.
   Verifică apelanții și schimbă explicit contractul, ca pentru SOMATIC.
   Păstrează loadModel, ID-urile, analiza și istoricul; protejează
   Plutchik și harta. Testează absența din manifest și precache.
2. Elimină loaderul, apoi numai componentele, testele exclusiv aferente,
   dependența și manualChunks devenite inutile. Păstrează algoritmii comuni.
3. Repetă măsurarea după curățare. Verifică offline, update peste un tab
   vechi încă deschis, activare după închidere, istoric, export și CI.

### #137 C + D: accesibilitate

- C. Reprodus Chromium/WebKit: hartă → săgeată dreapta → selectează
  un marcaj → șterge poziția → focus pe marcaj → dispatchEvent('click').
  Focusul ajunge pe BODY. DimensionalField.tsx:336: folosește aceeași
  decizie pentru clic și tastatură. Restituie focusul hărții doar dacă
  marcajul focalizat dispare. Verifică săgețile, Enter, Space, touch și
  marcaj rămas vizibil în affect-map-input.spec.ts.
- D. Onboarding.tsx:96: English și Română fără lang propriu. Confirmat
  pentru Română în ambele browsere. Adaugă lang pe ambele butoane și
  verifică după schimbarea limbii. Pronunția TalkBack nu a fost testată.

## În afara primelor trei PR-uri

- B. Chromium/WebKit RO: de la centru, una sau cinci apăsări dreapta
  dau „energie moderată, mai plăcut”. placement.ts:16 este comun cu
  detaliul. Validează utilitatea unei nuanțe suplimentare înainte de a
  introduce praguri. Descrie poziția, nu intensitatea psihologică.
  Testează ambele axe, ±0,2, ±1, centru, jurnal și înregistrări vechi.
- A. GranularityTraining.tsx:122–140: în ambele browsere prima triadă
  permite cuvintele sau incertitudinea. Testează „Niciunul” cu feedback
  distinct, fără scor, fără a-l trata ca răspuns incorect.
- H. Chromium, bază locală izolată: o sesiune validă introdusă artificial
  sub cheia A cu id B apare în listă și export cu B. Nicio sursă normală
  identificată. Dacă se prioritizează, verifică în aceeași tranzacție
  cheile și valorile în guarded-store.ts:150,210,223, refuză exportul
  inconsistent fără ștergere și măsoară costul pe istorii mari.
