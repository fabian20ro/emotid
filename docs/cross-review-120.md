# Evaluare interdisciplinară după #120

25 decembrie 2026 · main `a803baa`, Pages 51804663959. Patru agenți AI:
psihologie P, UX mobil U, comportament C, arhitectură A. Propuneri independente;
A a fost găsită de două ori, C a adăugat H. I/J/K provin din evaluarea
#117 (C/D/H; indicele ₁ indică autorul inițial). Fiecare a notat toate
cele 11 soluții, inclusiv propriile propuneri, fără atribuiri sau acces la
celelalte note. Prioritate 1–10: impact, probabilitate estimată, cost și risc.
Medie aritmetică, ponderi egale. Literele sunt locale acestui raport.

| Loc | Soluție | Autor | P | U | C | A | Medie |
|---:|---|:-:|---:|---:|---:|---:|---:|
| 1 | B. Păstrează răspunsul de grup în Jurnal | P | 9 | 9 | 9 | 9 | 9,00 |
| 2 | D. Păstrează nevoia încă valabilă | P | 9 | 8 | 9 | 8 | 8,50 |
| 3 | A. Focus după eliminare pe hartă | U+C | 7 | 10 | 8 | 8 | 8,25 |
| 4 | H. Păstrează pasul la retragerea lui Da | C | 8 | 8 | 8 | 7 | 7,75 |
| 5 | C. Mută contrastele în modulul exercițiului | A | 5 | 6 | 8 | 10 | 7,25 |
| 6 | I. Număr de cuvinte respinse ascunse (+N) | A₁ | 6 | 7 | 7 | 8 | 7,00 |
| 7 | E. Clarifică editarea selecției respinse | C | 8 | 7 | 7 | 5 | 6,75 |
| 7 | J. Pas anterior în exercițiul de vocabular | C₁ | 6 | 9 | 7 | 5 | 6,75 |
| 9 | F. Focus după export | U | 5 | 8 | 6 | 7 | 6,50 |
| 10 | G. Elimină încărcarea BubbleField dacă e nefolosit | A | 4 | 5 | 6 | 9 | 6,00 |
| 11 | K. Explică acoperirea sumarului săptămânal | A₁ | 7 | 6 | 5 | 4 | 5,50 |

## Dovezi

Playwright exploratoriu, build de producție local, Chromium și WebKit mobil
320×568, EN light, profiluri noi cu date sintetice, service worker blocat.
B verificat și RO dark pentru „Unele”. Inspecție suplimentară de cod, resurse
și precache pentru C/G. Nu sunt sesiuni umane, măsurători ale frecvenței,
validare clinică sau teste cu cititoare de ecran. Nu s-au rulat cele 72 de
regresii live în această evaluare. Nu s-au modificat aplicația sau testele.

## Ordine recomandată

### 1. B + I · Jurnal

Explore → Notice body signals → List → Chest → Warmth → Moderate → See
what might fit. Fără bife, Some → Done for now → Journal → detaliu:
Partly; în română Unele → Parțial. None devine Not really în EN. Se schimbă
întrebarea implicită: câte sugestii se potrivesc vs. cât de bine se potrivesc.
Nu e demonstrată coruperea înregistrării. Compară `ReflectionScreen.tsx:65`
cu `SessionDetailScreen.tsx:40` și :95. Refolosește groupAnswers și întrebarea
de grup doar când proveniența răspunsului o permite. Testează toate trei
răspunsurile, selecție individuală, cuvinte alese direct, date vechi ambigue
și reload. Nu deduce confirmări noi și nu modifica eligibilitatea în tipare.

I: Find a more precise word → Happy, Surprised, Disgusted, Sad → Not really
→ finalizează. Lista afișează trei fără +1, detaliul patru. În
`src/data/session-presentation.ts:43`, aplică +N înaintea șablonului de
respingere. Praguri 3/4/5 și refuz păstrat. Aceeași verificare de istoric.

### 2. C · Marjă pentru modificările următoare

Entry 49.937/50.000 bytes gzip, JS inițial 110.283/150.000, resurse totale
956.664/960.000. Exercițiul se încarcă la deschidere, dar toate cele 20 de
texte (5 explicații și 5 exemple în fiecare limbă) sunt deja în entry.
Înlocuirea valorilor cu șiruri goale în memorie și gzipSync pe același bundle:
48.247 bytes, diferență 1.690. Estimare, nu măsurătoare după refactor.
Extrage doar granularity.contrasts din JSON-urile globale în resurse EN/RO
importate de GranularityTraining. Păstrează verificările de traducere și
calitate, verifică cele cinci întrebări, ambele limbi, offline, actualizare
PWA și buget total. Fără încărcare externă. Fă acest PR primul dacă B+I nu
încap. Nu crește limitele.

### 3. D + H · Continuitatea alegerilor

D: același traseu corporal ca B. Bifează love → Explore further → safe
connection → Back → adaugă pride → Explore further. Nevoia rămâne oferită,
dar aria-pressed trece din true în false. În `ReflectionScreen.tsx:165`
păstrează ID-ul dacă rămâne disponibil între sursele selectate. Testează și
eliminarea ultimei surse, respingerea și finalizarea fără salvare.

H: Joy + Trust → Yes → Explore further → Try one small step → opțiunea de
scriere → Back de două ori → retrage Yes. Dispare Review step, opțiunea
este nebifată la revenire. La :151, separă retragerea de refuz. Păstrează
doar draftul, fără salvare implicită. Testează confirmarea explicită, refuzul,
schimbarea rezultatului și ieșirea. Nu reactiva automat cuvinte respinse.

### 4. A + F · Focus după acțiune

A: Place the feeling → Sliders → Use the midpoint → prima sugestie →
Remove cu Enter. F: Settings → Privacy & data → Export my data cu Enter,
așteaptă descărcarea. În ambele document.activeElement este BODY.
În `ModelCheckInScreen.tsx:52` întoarce focusul la sugestie sau la controlul
de plasare. În `PrivacyDataScreen.tsx:58` și :114, restaurează după export
doar dacă utilizatorul nu s-a mutat. Testează eroare, activare repetată,
navigare în timpul operației, vizibilitate și următorul Tab.

### 5. G · Verifică dacă BubbleField mai are consumatori

Chunk de 6.385 bytes prezent în sw.js. Cu service worker blocat,
Explore → Find a more precise word → Happy a încărcat WordLadderScreen,
nu BubbleField. Nu demonstrează că orice consumator lipsește. Verifică
`src/models/registry.ts:31`, registrul rutelor și contractul explicit din
registry.test.ts înainte de a elimina loaderul WHEEL. Nu șterge modelul.
Măsoară manifestul, precache și totalul după build, nu presupune câștig net.

### 6. De clarificat sau amânat

E: două bife → Not really → debifează una. Rămân zero bife. Politica
actuală previne reactivarea implicită a unei respingeri. Nu schimba
automat regula; evaluează afișarea selecției vechi ca rezumat cu acțiune
explicită de revizuire, inclusiv consecințele pentru Google și istoric.

J: în practică Not sure yet → Continue → Back → redeschidere: 2/5 devine
1/5. Separă pasul anterior de ieșire numai dacă se justifică schimbarea.
K: trei Happy din Words → Happy 3 la vocabular, fără Last 7 days.
Pragul cere trei intrări cu valență numerică. Nu atribui retroactiv valență.

Pentru fiecare PR: test roșu, remediu minim, control negativ, Chromium/WebKit
EN/RO × light/dark, bugete înainte și după. Urmărește separat timeout-ul
izolat Body Compass din #120 dacă reapare.
