# Emot-ID după #146: ce merită schimbat

29 decembrie 2026. Main f2a0d6f. Versiunea integrată, nu cea publicată.
[Publicarea](https://github.com/fabian20ro/emotid/actions/runs/52396987200)
s-a oprit înainte de deploy. Ultimul Pages: #145, 0ee4550. Pe buildul local
#146, 72/72 scenarii de regresie au trecut. Nicio concluzie despre #146 live.

## Vot

Cinci agenți AI: psihologie P, UX mobil U, comportament C, arhitectură R,
confidențialitate V. Câte două propuneri independente (indicii 3 și 4),
apoi fiecare a notat toate cele 22, inclusiv 12 restanțe din
[raportul precedent](cross-review-140.md). Prioritate 1–10: impact,
frecvență estimată, risc și cost. Media aritmetică, ponderi egale.
Voturile preced validarea independentă. Nu sunt date clinice sau de utilizare.

| Loc | Intervenție | P | U | C | R | V | Medie |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1 | C4. Continuă fără cuvinte după selectare | 9 | 8 | 9 | 8 | 8 | 8,4 |
| 1 | R3. Citirea depășită nu înseamnă ștergere | 8 | 9 | 8 | 9 | 8 | 8,4 |
| 3 | P3. Alternativă descriptivă la invidie | 9 | 8 | 9 | 8 | 7 | 8,2 |
| 3 | V4. Anunță pierderea ciornei la ștergere | 8 | 8 | 9 | 8 | 8 | 8,2 |
| 3 | F. Fundal inert în dialoguri | 8 | 9 | 7 | 9 | 8 | 8,2 |
| 6 | P2. Ancorare cu simțurile disponibile | 9 | 8 | 8 | 7 | 7 | 7,8 |
| 6 | R2. Menține reîncercarea după resetare parțială | 7 | 8 | 7 | 8 | 9 | 7,8 |
| 8 | P4. Departajare stabilă a sugestiilor corporale | 8 | 7 | 8 | 9 | 5 | 7,4 |
| 8 | C1. Înlocuiește direct din comparație | 8 | 7 | 8 | 7 | 7 | 7,4 |
| 8 | D. Exercițiu doar cu observație | 9 | 7 | 9 | 6 | 6 | 7,4 |
| 8 | A. Separă Niciunul de Nu știu încă | 8 | 7 | 8 | 7 | 7 | 7,4 |
| 12 | V3. Reverifică acordul Google la dragstart | 7 | 6 | 8 | 9 | 6 | 7,2 |
| 13 | U4. Înapoi la formularul sursă | 6 | 7 | 8 | 7 | 6 | 6,8 |
| 14 | C2. Pas anterior în diferențiere | 6 | 7 | 8 | 6 | 5 | 6,4 |
| 15 | R4. Evită două destinații Jurnal consecutive | 5 | 7 | 7 | 7 | 5 | 6,2 |
| 16 | U3. Ignoră tragerea pornită în afara hărții | 7 | 4 | 6 | 7 | 6 | 6,0 |
| 16 | B. Descrieri distincte la extremele hărții | 7 | 6 | 6 | 6 | 5 | 6,0 |
| 18 | C3. Progres după răspunsuri | 6 | 6 | 6 | 6 | 4 | 5,6 |
| 18 | E. Înapoi din tutorialul reluat | 5 | 6 | 6 | 6 | 5 | 5,6 |
| 20 | V2. Confirmare suplimentară la export | 7 | 5 | 5 | 5 | 5 | 5,4 |
| 20 | P1. Anunț neîntreruptiv la nivel 1 | 6 | 5 | 6 | 5 | 5 | 5,4 |
| 22 | H. Concordanță cheie–ID în citiri integrale | 4 | 3 | 4 | 4 | 4 | 3,8 |

## Dovezi și ordine recomandată

0. **Publicarea.** În CI, testele de hidratare trec, apoi Vite refuză serverul
   smoke: detectează preview-ul de pe 4178. Portul nu face parte din identitatea
   procesului. Reprodus cu alt port local. Mod de preview distinct pentru
   control, oprire ordonată și testarea succesiunii hidratare → smoke.
   Verificarea finală cere merge, Pages, smoke și 72 de teste pe URL-ul public.

1. **R3 + R4, întâi corectitudinea.** În Chromium și WebKit, am ținut livrarea
   tranzacției de verificare la deschiderea reflecției, am emis focus,
   am eliberat verificarea globală înaintea celei inițiale. Detaliul dispare,
   rândul există, stiva devine [journal, journal]. Back nu schimbă ecranul.
   Nu am observat pierdere de date. În guarded-store.ts:190, separă
   verificarea depășită de absență. În App.tsx:211–234 reverifică doar
   destinația încă activă; nu afișa date neverificate. Revino la părintele
   valid, fără dublare. TDD: ID existent, șters, eroare, altă destinație;
   Playwright cu citiri întârziate, două file, cu/fără notificări, Back/Forward.
   Probează și exercițiile. Evită buclele de reîncercare.

2. **C4, autonomie pe hartă.** În ambele motoare, după o plasare și alegerea
   unui cuvânt dispare „Păstrează doar observația”. Fiecare cuvânt trebuie
   deselectat. ModelCheckInScreen.tsx:118: permite explicit eliminarea
   tuturor cuvintelor fără pierderea punctului. Înainte de finalizare directă,
   verifică paritatea sprijinului. Dacă nu e garantată, oferă doar
   „Elimină cuvintele”, apoi acțiunea existentă. Testează 0/1/3 cuvinte,
   poziție, istoric, export și zona privată. Nu schimba contractul Google.

3. **V4 + R2, ștergere.** În ambele motoare, dialogul descrie date salvate,
   dar dispare și ciorna nesalvată. Cu eroare injectată la removeItem pentru
   o preferință, redeschiderea și anularea dialogului elimină reîncercarea.
   În PrivacyDataScreen.tsx:120, separă resetarea incompletă de mesaj;
   transmite doar prezența ciornei, nu textul. EN/RO: avertisment condiționat,
   anulare fără pierdere, reîncercare doar pentru preferințe, inclusiv după export.

4. **F, dialoguri.** Am putut focaliza programatic butonul Înapoi din spatele
   dialogului de ștergere în ambele motoare. Izolează fundalul în ModalShell,
   păstrând portalul și focus-trap. Verifică restaurarea stării inert anterioare,
   Tab, Escape, touch și focus după demontare. Nu presupune că focusul
   programatic dovedește o eroare de citire cu un anumit cititor de ecran.

5. **P3 + P4, două modificări distincte de model.** Am executat modelele locale.
   Plutchik întoarce doar invidie pentru tristețe + furie. Componentele există;
   eticheta este ipoteza modelului, nu o concluzie despre persoană. Oferă o
   opțiune descriptivă fără impunerea comparației sociale. Verifică EN/RO,
   respingerea, intrările vechi, acordul și interogarea Google înainte de migrare.
   Mâini/tensiune 2 apoi piept/căldură 2 dau love, anger, frustration, pride;
   invers: love, anger, pride, tenderness. În scoring.ts:76, departajează
   egalitățile printr-o regulă stabilă independentă de limbă, fără schimbarea
   ponderilor. Testează permutări și praguri, fără rescrierea istoricului.
   P4 poate fi livrat separat înainte de P3 dacă decizia de produs întârzie.

6. **P2 și V3, schimbări mici independente.** Textul de ancorare EN/RO permite
   oprirea, nu spune înainte de enumerare că pașii pot fi omiși. Verifică
   accesibilitatea fără modificarea criteriilor de sprijin. Pentru V3 am
   suprimat notificările, retras acordul în alt tab și emis dragstart sintetic:
   linkul păstra href și evenimentul nu era anulat în ambele motoare.
   Nu am transferat date la Google. Verifică permisiunea la începutul
   gestului; testează drag real către o țintă locală, acord activ/retras,
   fără modificarea interogării.

## Alte constatări

- U3: traversarea hărții cu mouse-ul apăsat în exterior setează poziția
  în ambele motoare. Urmărește doar gestul inițiat pe hartă, inclusiv anulare.
- U4: deschiderea unei intrări de sub formular și Back duc la listă.
  Am recuperat textul cu încă o apăsare. Păstrează vederea sursă și focusul.
- C3: progres inițial 1/5 înainte de răspuns, în ambele motoare. Clarifică
  dacă bara reprezintă poziția sau răspunsurile; nu e probă de abandon.
- D: doar observația nu activează salvarea. Verifică schema, exportul și
  citirea înainte de relaxarea validării.
- C1, A, B, C2, E, V2, P1, H: reevaluate prin vot, fără reproducere nouă.
  Păstrează P1 în așteptare până la validare asistivă. Nu adăuga implicit
  confirmări la export sau scanări integrale ale istoricului.
- Tehnic: două alerte moderate în lanțul de dezvoltare Workbox la #146,
  fără remediere compatibilă la ultima verificare. Nu au fost renotate.
  Buget #146: 30.907 B gzip entry, 108.555 B gzip inițial, 826.707 B active.
  Compară totalul inițial, nu doar entry-ul după schimbarea bundlerului.
