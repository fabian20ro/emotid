# Evaluare încrucișată după #63

18 decembrie 2026 · `3cce62d` · evaluare euristică AI, nu studiu clinic sau cu participanți.

## Decizie

Ordine recomandată: E, apoi B. Ambele au apărut în Chromium și WebKit. Prima confundă o
încercare de salvare cu rezultatul ei. A doua afișează date înainte să verifice
dacă mai există. Nu este necesară sincronizarea completă între file pentru
niciuna. Nu am constatat pierdere definitivă în aceste probe.

## Clasament

Patru agenți au propus independent câte două schimbări după inspecția codului.
Apoi fiecare a notat aceeași listă A–H, fără autori sau notele celorlalți.
Autoevaluarea este inclusă; autorii își pot recunoaște ideile. Scorul exprimă
prioritatea acum (impact, dovezi, cost, risc), nu frecvența sau probabilitatea.
1 = evită, 5 = amânabil, 8 = mare, 10 = urgent. Medie simplă, ponderi egale.

| Loc | Propunere | Autor | Psihologie | UX | Comportament | Arhitectură | Medie |
|---:|---|---|---:|---:|---:|---:|---:|
| 1 | E. Istoric numai din salvări confirmate | Arhitectură | 10 | 10 | 10 | 9 | 9,75 |
| 2 | B. Verificarea ștergerilor înainte de afișare | Arhitectură | 9 | 9 | 9 | 9 | 9,00 |
| 3 | H. Încheiere clară când salvarea e oprită | Comportament | 8 | 9 | 9 | 8 | 8,50 |
| 4 | A. Două axe ajustabile ca alternativă la hartă | UX | 8 | 8 | 8 | 8 | 8,00 |
| 4 | D. Nevoia vizibilă și retractabilă la final | Comportament | 8 | 8 | 8 | 8 | 8,00 |
| 6 | G. Sensuri prezentate egal pentru mai multe emoții | Psihologie | 9 | 8 | 8 | 6 | 7,75 |
| 7 | F. Înapoi din exercițiu la lista de exerciții | UX | 6 | 7 | 7 | 7 | 6,75 |
| 8 | C. Întrebare Google ipotetică la „Parțial” | Psihologie | 4 | 3 | 4 | 2 | 3,25 |

**Diferențe de perspectivă.** Psihologia pune G la egalitate cu B: prima
explicație ar putea părea un verdict. Arhitectura scade G pentru riscul de
aglomerare și descrierile absente. UX și comportamentul apreciază H pentru
claritatea obținută cu efort mic. Toți amână C: nu schimbăm întrebarea fără acord.

## Verificare și ordine de implementare

Probe exploratorii locale pe build de producție, Chromium și WebKit, 393 × 742,
profiluri temporare, în engleză, date sintetice. Textele românești verificate în
resurse. Aceste probe nu sunt teste permanente sau dovezi de utilizare asistivă
pe telefon. Fiecare PR începe cu testul care reproduce problema.

### 1. E: separă editarea de istoric

`src/App.tsx:115` suprascrie în memorie versiunea confirmată cu `currentSession`.
Am salvat Happy, am schimbat în Sad și am provocat eșecul celei de-a doua scrieri.
După două reveniri și deschiderea Jurnalului: Sad. După reload: Happy.

Implementat în schimbarea pentru #64: istoricul citește direct din
`useSessionHistory`; revizia rămâne în fluxul activ pentru reîncercare.
`e2e/reflection-persistence.spec.ts` reproduce eșecul inițial în ambele motoare
și verifică lista, detaliul și Astăzi înainte și după reload. La confirmare
întârziată se actualizează lista deschisă; după reîncercare rămâne un singur
rând. Fără al doilea cache sau schimbare de schemă. B rămâne separat.

### 2. B: verifică înainte de afișare

`src/App.tsx:196,231`, `src/data/guarded-store.ts:110`. A ratează notificările,
B șterge singura reflecție. La intrarea în Jurnal în A, cu finalizarea tranzacției
întârziată artificial 1,6 s, „anxiety” apare, apoi dispare. Nu am măsurat durata
naturală. Am observat lista; agregatele folosesc aceeași sursă.

Implementat în schimbarea pentru #65: fiecare intrare în Jurnal verifică
separat reflecțiile și exercițiile. Până la confirmare, sumarul, lista și
data ultimului exercițiu nu sunt afișate pentru sursa în curs de verificare.
Un răspuns întârziat de la o vizită anterioară nu autorizează vizita curentă.
`e2e/single-deletion.spec.ts` controlează livrarea rezultatelor IndexedDB în
două file, fără temporizări fixe. Acoperă notificări pierdute, revenire rapidă
și indisponibilitate. Nu sincronizează continuu o filă deja deschisă dacă
aceasta nu primește niciun eveniment.

### 3. H și D: fă consecința încheierii vizibilă

Implementat în schimbarea pentru #66:

- **H**: cu salvarea oprită, ecranul pasului oferă doar „Încheie fără salvare”,
  indiferent dacă a fost ales un pas. Nu schimbă preferința de salvare.
- **D**: după revenirea la rezultat, nevoia aleasă apare lângă finalizare
  dacă salvarea este activă. Se poate elimina direct, fără dialog. Focusul
  revine la finalizare. Înapoi nu anulează alegerea; un pas doar previzualizat
  nu se salvează.

`e2e/draft-navigation.spec.ts` verifică păstrarea și eliminarea după reload,
inclusiv la 320 px, în română și engleză, pe ambele teme.

### 4. A: alternativă accesibilă pentru hartă

Implementat în schimbarea pentru #67: harta rămâne implicită. Două glisoare
native folosesc aceeași poziție și aceleași sugestii prin `placeAt`. Schimbarea
modului nu plasează automat starea și nu selectează un cuvânt. Centrul poate
fi ales explicit. La revenirea din reflecție se păstrează modul și poziția.

`e2e/affect-sliders.spec.ts` verifică tastatura, valorile accesibile, focusul,
contrastul și sugestiile în RO/EN, pe ambele teme. Nu validează gesturile sau
pronunția TalkBack/VoiceOver pe dispozitive fizice.

### 5. G: evită privilegierea primei interpretări

`src/screens/ReflectionScreen.tsx:218,254`: Happy + Sad, „Parțial”, explorare.
Inversarea ordinii inversează singura descriere vizibilă; a doua rămâne în
„More context”. Nu se reproduce cu piept, căldură moderată: acolo lipsește
descrierea inițială. Efectul psihologic de ancorare e o ipoteză.

Implementat în schimbarea pentru #68: la explorarea mai multor emoții,
fiecare descriere disponibilă are propriul rând etichetat, închis inițial.
Se pot deschide mai multe simultan. O singură emoție își păstrează descrierea
direct vizibilă. Regiunile corporale și nevoile nu înlocuiesc descrieri lipsă.

`e2e/word-ladder.spec.ts` verifică ambele ordini, asocierea exactă dintre
cuvânt și textul din catalog, deschiderea independentă, tastatura și contrastul
la 320 px în RO/EN, pe ambele teme. Testele verifică prezentarea, nu măsoară
efectul psihologic.

### 6. F: revenire dintr-un exercițiu

Implementat în schimbarea pentru #69: detaliul exercițiului are o intrare în
istoricul browserului, cu identificator, fără conținutul exercițiului.
Înapoi și Back revin la listă și restaurează focusul pe rândul deschis.
Forward verifică existența înregistrării înainte de a afișa conținutul.

`e2e/exercise-readback.spec.ts` verifică pagina a doua, schimbarea paginii
înainte de Forward și ștergerea în altă filă, cu sau fără notificări.
Un observator urmărește inclusiv afișarea temporară a textului șters.

### Amânat: C și sincronizarea completă

`src/screens/ReflectionScreen.tsx:266`, `src/i18n/{en,ro}.json:34`: după
„Parțial”, parametrul local q începe cu „I feel anxiety”, nu cu o ipoteză.
Am inspectat linkul fără a-l accesa. Propunerea include previzualizarea
întrebării integrale și formulare ipotetică. Nu modifica interogarea existentă
fără acord explicit. Sincronizarea tuturor adăugărilor și editărilor între file
(5/10 după #57) rămâne separată; nu este o condiție pentru E sau B.
