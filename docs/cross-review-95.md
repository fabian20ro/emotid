# Evaluare interdisciplinară după #95

22 decembrie 2026 · main `b64e19c` · [Pages și smoke](https://github.com/fabian20ro/emotid/actions/runs/51093503949)
reușite, SHA confirmat. 72/72 regresii live în 4,7 min.

Patru agenți AI au inspectat independent codul, câte două propuneri fiecare.
În runda a doua fiecare a notat toate cele opt propuneri, inclusiv propriile
idei, fără autorii declarați sau scorurile celorlalți. Pentru G am limitat
votul la clarificări locale: interogarea Google rămâne fixă.
P = psihologie, U = UX mobil, C = comportament, A = arhitectură.
Prioritate 1–10, medie aritmetică. Nu sunt evaluări clinice sau sesiuni cu
participanți. Frecvența reală și efectul asupra utilizatorilor sunt necunoscute.

| Loc | Propunere | Autor | P | U | C | A | Medie |
|---:|---|:-:|---:|---:|---:|---:|---:|
| 1 | F. Harta: punctul cel mai apropiat în zonele suprapuse | U | 8 | 9 | 8 | 9 | 8,50 |
| 2 | E. Oprirea exportului învechit după ștergere | A | 9 | 8 | 9 | 7 | 8,25 |
| 2 | C. Jurnal: alegerile Plutchik separat de interpretare | P | 9 | 8 | 8 | 8 | 8,25 |
| 2 | H. Corp: Înapoi din browser păstrează progresul | C | 8 | 9 | 9 | 7 | 8,25 |
| 5 | D. Păstrarea pasului neconfirmat între Da și Parțial | C | 8 | 7 | 8 | 7 | 7,50 |
| 6 | B. Focus la revenirea la rădăcina selectorului de cuvinte | U | 6 | 8 | 7 | 5 | 6,50 |
| 7 | A. Exerciții noi vizibile între taburi | A | 5 | 6 | 5 | 8 | 6,00 |
| 8 | G. Clarificare suplimentară la Parțial înainte de Google | P | 3 | 3 | 3 | 3 | 3,00 |

## Dovezi și ordine de implementare

Probe exploratorii Playwright locale pe buildul de producție, Chromium și
WebKit, EN light 320×568, date sintetice, service worker blocat. Nu fac parte
din cele 72 de regresii. Fiecare PR începe cu reproducerea automatizată pe
versiunea anterioară. Extinde testele UI la RO/EN și ambele teme.

1. **E, înaintea hărții: controlul asupra copiei descărcate.** În tabul A
   pornește exportul cu o reflecție; întârzie livrarea citirii exercițiilor
   (nu ține baza blocată). În B șterge reflecția, apoi eliberează citirea.
   Jurnal: 0, JSON: 1, în ambele motoare, inclusiv fără notificări în A.
   Este un fișier local solicitat de utilizator, nu o transmitere automată.
   În `src/data/user-data.ts:31` cele două citiri sunt independente.
   În `guarded-store.ts` citește epoca și markerul de ștergere în aceeași
   tranzacție ca fiecare colecție; verifică-le din nou înainte de generarea
   descărcării. Nu te baza pe evenimente sau pe starea React. Dacă datele
   s-au schimbat sau verificarea eșuează, oprește exportul și oferă reluare
   explicită în `PrivacyDataScreen.tsx`. Nu promite atomicitate între baze
   sau retragerea unui fișier deja generat. Extinde `e2e/export-availability.spec.ts`
   cu `held-reads.ts`: ambele sensuri, ștergere individuală/reset, notificări
   prezente/absente, zero download la conflict, retry unic și actualizat.
   Păstrează anularea la navigare și exportul fără preferințe.
2. **F.** Plasare SVG (382,74), apoi atingere (413,83): Excited la
   (404,74) e la 12,7 unități, elated la (426,96) la 18,4. Ambele motoare
   aleg elated. Centrele vizibile au deja protecție; problema e în afara lor.
   În `DimensionalField.tsx:282` rezolvă doar suprapunerea țintelor extinse
   prin distanța minimă în coordonate SVG, cu egalități stabile. Nu micșora
   țintele. Testează ambele părți ale mediatoarei, centrele, atingere, mouse,
   tastatură și concordanța cu lista de cuvinte.
3. **C.** Joy + Trust → love → Not really → încheie → jurnal. Detaliul
   marchează corect respingerea, dar omite ambele alegeri. În Chromium am
   verificat și că `session.selections` conține ambele etichete bilingve.
   În `SessionDetailScreen.tsx:75` separă cuvintele alese de combinație când
   diferă. Fără migrare. Teste: acceptat, respins, o singură alegere fără
   dublare, sesiune veche, schimbare de limbă după salvare.
4. **H.** Piept → tensiune → intensitate. Butonul intern revine la senzație;
   browser Back iese la alegerea traseului. În `BodyCompassScreen.tsx:51`
   și `useAppNavigation.ts:33` aliniază etapele cu istoricul deja folosit de
   reflecție. Păstrează datele sensibile doar în memorie, nu în URL sau
   history.state. Teste Back/Forward, corectare, abandon și reluare curată.
5. **D.** Anxiety → Yes → Explore further → alege scrierea unei observații
   → Înapoi de două ori → Partly. Avertismentul dispare; `chooseFit` din
   `ReflectionScreen.tsx:145` resetează pasul. Păstrează-l doar între Da și
   Parțial la selecție identică. Testează ambele direcții, invalidarea la
   respingere/schimbare și lipsa salvării pasului fără confirmare.
6. **B.** Prima categorie cu Enter → Back one level cu Enter: focus pe
   BODY. În `WordLadderScreen.tsx:48` restabilește categoria părăsită după
   montare, fără a muta focusul la prima deschidere. Testează poziția,
   vizibilitatea și continuarea cu tastatura la fiecare nivel.
7. **A.** B deschis înainte de salvarea unui exercițiu în A: la revenire
   jurnalul din B nu arată exercițiul, după reload apare. Verifică dacă
   salvarea este exclusiv creare înainte de a înlocui upsert în
   `chain-analysis-repo.ts:9`. Refolosește fluxul de revizii al sesiunilor
   în `useChainAnalysis.ts:7`. Teste cu notificări pierdute, deduplicare,
   citiri întârziate și ștergere înainte de revenire.
8. **G. Nu implementa acum.** Pe un rezultat unic, Parțial permite un link
   cu „I feel…”. Am inspectat href, fără accesarea Google. Previzualizarea
   și explicația `aiPartialFit` există deja în ambele limbi. Nu adăuga
   avertismente sau modifica interogarea fără indicii noi de neînțelegere.

Păstrează corecțiile independente. Pentru fiecare: test roșu, remediere
minimă, verificare locală și CI; după merge, smoke și regresii pe SHA-ul
publicat. Dependențele rămân urmărite în [raportul dedicat](dependency-security.md).
