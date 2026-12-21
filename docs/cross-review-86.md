# Evaluare interdisciplinară după #86

21 decembrie 2026 · main `c93af76` · [Pages și smoke](https://github.com/fabian20ro/emotid/actions/runs/50825223290)
reușite, SHA confirmat. 72/72 regresii live, 4,7 min, fără reîncercări.
Probele suplimentare de mai jos: Playwright local pe buildul de producție,
320×568, date sintetice, fără service worker. Nu sunt teste cu participanți.

## Dependențe

Dependabot #33, #29 și #26: trei alerte moderate de dezvoltare. npm audit
raportează patru pachete moderate inclusiv dependențele indirecte, zero în
producție. Simularea fără --force nu oferă remedieri. vite-plugin-pwa 1.3.0
folosește workbox-build 7.4.1 → glob 11.1.0 → minimatch 10.2.6. Chiar și
pluginul 2.0.0 cere Workbox ^7.4.1. Workbox curent cere glob ^11.0.1, în
afara remedierii 14.0.6. Fără downgrade forțat sau overrides. Reevaluare
la schimbarea intervalului Workbox ori la publicarea unui patch compatibil.

## Clasament

Patru agenți AI, două propuneri independente fiecare, apoi același set
fără autori și fără voturile celorlalți. P psihologie, U UX mobil,
C comportament, A arhitectură. Prioritate 1–10, ponderi egale; scorurile
nu estimează frecvența sau impactul clinic.

| Loc | Propunere | Autor | P | U | C | A | Medie |
|---:|---|:-:|---:|---:|---:|---:|---:|
| 1 | B. Punctul atins pe hartă corespunde cuvântului ales | U | 8 | 9 | 9 | 8 | 8,50 |
| 1 | G. Răspunsuri clare pentru grupul de sugestii | P | 9 | 8 | 9 | 8 | 8,50 |
| 3 | C. Nevoia care se salvează, vizibilă și eliminabilă la pas | P | 9 | 8 | 8 | 8 | 8,25 |
| 3 | D. Blochează modificările în timpul finalizării | C | 8 | 8 | 8 | 9 | 8,25 |
| 5 | H. Arată pasul neconfirmat după Înapoi | C | 7 | 9 | 7 | 9 | 8,00 |
| 6 | E. Restabilește focusul după ștergerea plasării | U | 6 | 7 | 6 | 6 | 6,25 |
| 7 | F. Afișează sesiunile noi și în celălalt tab | A | 5 | 6 | 5 | 7 | 5,75 |
| 8 | A. Actualizează fereastra de șapte zile | A | 5 | 5 | 6 | 6 | 5,50 |

## Ordine recomandată

1. **B + E, hartă.** În `src/components/DimensionalField.tsx:279`, la
   (0,6; 0,8), centrul Excited intră în ținta transparentă elated.
   elementFromPoint a indicat elated în ambele motoare. Atingerea a ales
   elated în Chromium, dar Excited în WebKit. După Clear placement cu Enter,
   focusul ajunge pe BODY în ambele (:392). Separă țintele transparente de
   punctele vizibile, cu prioritate pentru puncte, fără controale accesibile
   duplicate. Restabilește focusul pe hartă sau pe energie, după mod.
   TDD: verifică fiecare centru vizibil cu atingere și click, inclusiv după
   selecție, apoi Enter, săgeți și vizibilitatea focusului. Păstrează
   țintele mari și verifică plasarea în spațiul liber.
2. **D, integritatea salvării.** În `ReflectionScreen.tsx:117,434`, cu
   confirmarea IndexedDB suspendată, Done permite încă Not really.
   După prima confirmare apare Today cu a doua confirmare încă în așteptare.
   Nu e dovadă de pierdere de date. Blochează răspunsurile și bifele numai
   la finalizare. Testează succes, eșec, retry, revenire și scriere unică.
3. **G, claritatea răspunsului.** În `ReflectionScreen.tsx:63,443`,
   „Ți se potrivesc toate cuvintele?” + „Nu prea” închide explorarea.
   Ambiguitatea e o ipoteză UX. Încearcă „Toate / Unele / Niciunul” doar
   pentru cuvinte multiple nebifate. „Unele” nu identifică automat cuvinte.
   Verifică explicit jurnalul, statisticile și eligibilitatea Google.
4. **C + H, intenția la finalizare.** În `ReflectionScreen.tsx:194,219,245`,
   „Finish without a step” a păstrat grounding, fără indicatorul pentru
   jurnal pe acel ecran. Separat, pas ales → Înapoi → Done nu păstrează pasul.
   Aceste comportamente sunt intenționate; lipsește claritatea. Refolosește
   previzualizarea nevoii cu eliminare. Indică pasul ca neconfirmat și oferă
   revenirea pentru confirmare, fără salvare implicită sau dialog obligatoriu.
   Testează jurnalul după reload și păstrează fluxul privat fără promisiuni de salvare.
5. **F, sincronizare.** Chromium, două taburi: prima reflecție salvată în A,
   Jurnal gol în B, o intrare după reload. În `guarded-store.ts:215` markerul
   urmărește doar editările; `useHistoryRecords.ts:34` doar înlocuiește.
   Introdu reconciliere pentru creări confirmate cu ordine și deduplicare.
   Nu transforma orice editare în inserare: testează ștergerea concurentă,
   notificări pierdute, paginare și scrieri neconfirmate.
6. **A, timp.** `JournalScreen.tsx:48` fixează momentul la montare.
   Cu trei sesiuni sintetice cu valență și ceas +8 zile, sumarul persistă
   după visibilitychange, dispare la remontare, vocabularul rămâne.
   Recalculează la următoarea expirare și revenire, fără polling. Testează
   limita exactă a celor șapte zile și pragul de trei intrări.

Fiecare PR: regresie demonstrată înainte de remediere, npm run check,
Playwright Chromium/WebKit EN/RO × light/dark, Pages și 72 live după merge.
