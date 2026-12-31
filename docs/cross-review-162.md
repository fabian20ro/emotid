# Emot-ID după #162: evaluare pe cinci axe

[Publicare și smoke PWA](https://github.com/fabian20ro/emotid/actions/runs/53043035957) pentru 600c9b0.
72/72 regresii live în 4,6 minute, fără retry. Cod local identic cu main.
Probe suplimentare pe build local de producție, date sintetice, RO dark,
Chromium și WebKit mobile emulate. Nu sunt sesiuni cu participanți sau teste clinice.

## Metodă

Cinci agenți AI au propus separat câte două intervenții. Am readus U3, B și C2 din
[raportul anterior](cross-review-155.md). Înainte de vot am limitat P7 la prezentarea
locală (contract Google neschimbat) și R8 la măsurare. Fiecare a notat toate cele 13
propuneri, inclusiv proprii, după impact, frecvență estimată, risc și cost, 1–10.
P psihologie 25%, U UX/accesibilitate 20%, C comportament 15%, R arhitectură 15%,
V confidențialitate 25%. M medie simplă, W ponderată. U3 și P8 la egalitate prin M.
Scorurile nu măsoară incidența. Pierderea sau expunerea confirmată a datelor
în utilizare normală are prioritate indiferent de scor.

| Loc | Intervenție | P | U | C | R | V | M | W |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | U7 Validare comună situație sau observație | 8 | 9 | 8 | 8 | 9 | 8.4 | 8.45 |
| 2 | C7 Selecție rapidă păstrată la revenire din Setări | 9 | 8 | 8 | 7 | 8 | 8 | 8.1 |
| 3 | U3 Ignoră drag început în exterior | 7 | 9 | 7 | 8 | 8 | 7.8 | 7.8 |
| 4 | P8 Numele cuvântului lângă sensul unic | 8 | 8 | 8 | 8 | 7 | 7.8 | 7.75 |
| 5 | B Diferențiază verbal extremele hărții | 9 | 8 | 7 | 7 | 7 | 7.6 | 7.7 |
| 6 | C2 Pas anterior în diferențiere | 7 | 7 | 8 | 6 | 6 | 6.8 | 6.75 |
| 7 | C8 Evită ciclul Setări → Confidențialitate → Setări | 5 | 7 | 6 | 7 | 6 | 6.2 | 6.1 |
| 8 | V8 Reverifică preferințele la final de export | 6 | 6 | 6 | 7 | 5 | 6 | 5.9 |
| 9 | R7 Reverifică editarea externă după salvare eșuată | 5 | 5 | 5 | 5 | 6 | 5.2 | 5.25 |
| 10 | V7 Identitate cheie–ID la citiri integrale | 4 | 4 | 4 | 4 | 5 | 4.2 | 4.25 |
| 11 | U8 Destinație comună pentru paginatoare | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 12 | R8 Măsoară încărcarea istoricului la pornire | 3 | 3 | 3 | 5 | 4 | 3.6 | 3.55 |
| 13 | P7 Clarificare locală pentru acord parțial la Google | 3 | 3 | 3 | 3 | 3 | 3 | 3 |

## Propuneri de livrare

1. **#163 U7.** Reprodus în ambele motoare: scrie doar la Răspuns, apoi Tab.
   Mesajul cere situație sau observație, dar apare în eticheta Răspuns;
   ambele câmpuri eligibile descrise doar de chain-prompt. În ChainAnalysis.tsx:119,182–190
   separă validarea grupului de ultimul câmp părăsit. Un singur mesaj lângă pereche,
   asociat ambelor, fără a marca opționalele greșite. Păstrează regula din useChainDraft.
   TDD: răspuns/rezultat singur, spații, fiecare câmp eligibil separat, corectare,
   salvare și eroare de persistență distinctă. Playwright EN/RO × teme, Tab și touch.
2. **#164 C7 + C8 în commit-uri separate.** Reprodus în ambele: primul buton rapid
   aria-pressed true → Setări → Înapoi → false. Setări → Confidențialitate → Setări
   → Înapoi revine la Confidențialitate. TodayScreen.tsx:70, App.tsx:345.
   Păstrează alegerea exclusiv în memorie pe excursia în Setări, cu startedPrivate
   conservator, nu în localStorage. Testează activare și dezactivare intermediară,
   două taburi fără notificări, ștergere, abandon, finalizare, reload și export.
   Nu restaura pe alt flux sau după ștergere. Ascunde scurtătura redundantă în
   subpagini pornite din Setări; verifică Back, focus și intrarea directă în Suport.
3. **#165 U3.** Reprodus în ambele: apăsare mouse la x = stânga hărții − 6 px,
   y = sus + 80, deplasare la x = stânga + 80. Din nimic apare „mai multă energie,
   mai neplăcut”. DimensionalField.tsx:245. Urmărește pointerId început pe hartă,
   curăță la up/cancel/pierderea capturii. Teste pentru drag extern, intern,
   markere, scroll touch și tastatură. Nu modifica ponderile. B separat: compară
   centrul și extremele pe fiecare axă, fără interpretare clinică sau praguri noi
   nevalidate. Verifică citirea cu tastatura și consistența cu sliderele.
4. **P8.** ReflectionScreen.tsx:385: o singură descriere nu are eticheta pe care o
   au variantele multiple. Afișează doar numele ales lângă „Un posibil sens”.
   Testează una din trei sugestii, mai multe, fără descriere, EN/RO și suport.
   **C2** separat: în GranularityTraining revino la pasul anterior, păstrează răspunsul,
   nu număra de două ori, separă închiderea de navigarea între pași.

## De verificat înainte de schimbări

- R7: guarded-store.ts:209–216 omite chei în curs dar avansează seenEdit.
  Înainte de refactor, testează ordinea reală a tranzacțiilor: modificare B,
  verificare A cu editare locală în curs, eșec A, recitire fără notificare.
  Dacă rămân date vechi, promovează remedierea. Nu e pierdere demonstrată.
- V8: user-data.ts:95–100 serializează preferințele înainte de verify.
  Simulează modificarea în alt tab în acea fereastră. Distinge snapshot valid
  de resetare invalidantă înainte de a anula descărcări.
- V7 = H anterior: getAll nu compară cheia cu id. Test de corupere sintetică,
  nu există încă traseu normal demonstrat. Nu dubla automat citirile.
- U8: HistoryPagination.tsx are inputuri locale. Două valori neconfirmate nu
  dovedesc pagini diferite. P7: avertisment deja prezent; nu schimba Google.
- R8: Today folosește deja date recente. Măsoară separat timpul până la primul
  control și istoricul pregătit la 0/100/5000 înainte de încărcare la cerere.
  Nu introduce alt cache. Build #162: 109057 B gzip inițial, 31118 entry,
  832958 B active. CI Pages PR #158–162 (creare → final): 23:16, 22:30,
  23:35, 24:27, 22:27. Mediană 23:16 față de 43:42 pentru #151–155.
  Comparație observațională, nu minute facturate. Nu reduce acoperirea.
