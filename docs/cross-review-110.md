# Evaluare interdisciplinară după #110

24 decembrie 2026 · main `9c65d16`. Patru agenți AI au propus independent
câte două probleme. P și C au identificat amândoi D; după deduplicare,
C a adăugat H. Fiecare a notat toate cele opt propuneri, inclusiv propriile
idei, după validare, fără atribuiri sau notele celorlalți. Prioritate 1–10
după impact, probabilitate estimată și cost. Media aritmetică, ponderi egale.
P = psihologie, U = UX mobil, C = comportament, A = arhitectură.

| Loc | Propunere | Autor | P | U | C | A | Medie |
|---:|---|:-:|---:|---:|---:|---:|---:|
| 1 | C. Nu salva retroactiv intrări făcute cu salvarea oprită | A | 10 | 10 | 10 | 9 | 9,75 |
| 2 | G. Retrage confirmarea unei reflecții șterse în alt tab | A | 9 | 9 | 9 | 8 | 8,75 |
| 3 | F. Clarifică bifele după respingerea unei selecții | P | 8 | 7 | 8 | 7 | 7,50 |
| 4 | D. Păstrează pasul ales la prima confirmare | P + C | 7 | 8 | 8 | 6 | 7,25 |
| 4 | H. Arată observația corporală completă și fără etichetă | C | 8 | 8 | 7 | 6 | 7,25 |
| 6 | A. Restabilește focusul după eliminarea ultimului cuvânt | U | 6 | 7 | 6 | 6 | 6,25 |
| 7 | B. Asociază explicit clarificarea pentru „Bad” | U | 7 | 4 | 5 | 4 | 5,00 |
| 8 | E. Aliniază introducerea practicii cu feedbackul real | C | 5 | 5 | 4 | 3 | 4,25 |

## Dovezi și limite

Probe exploratorii Playwright locale, build de producție, Chromium și WebKit
mobil, 320×568, EN light, date sintetice, service worker blocat. F și D
verificate și RO dark. Toate observațiile de mai jos reproduse în ambele
motoare. Nu sunt teste permanente, sesiuni umane, măsurători ale frecvenței,
validare clinică sau teste audio cu cititoare de ecran. Efectele asupra
încrederii, învățării și autonomiei sunt ipoteze, nu rezultate măsurate.

## Ordine recomandată

### 1. C · Confidențialitate înaintea primei salvări

Tab A, salvare activă: Place the feeling → Sliders. B: Settings → Privacy &
data → Automatically save reflections OFF. A: ArrowUp pe Energy. Preferința
citită în A era false. B: ON. A: Keep just the observation → Done for now.
IndexedDB: 0 → 1 reflecții. Un flux nou, început pe ON, duce la 2. După
reload, ambele sunt în Jurnal. Reprodus și cu notificările și evenimentele
automate de revenire blocate în A. Este persistență locală, nu transmitere
externă. Nu confunda cu un flux început direct pe OFF, deja acoperit.

În `src/features/check-in/workflow/useCheckInWorkflow.ts:86` și `:103`,
verificarea de la început și scriere nu surprinde intervalul OFF. La
modificarea efectivă a datelor, înainte de finalizare, marchează ireversibil
draftul curent ca privat dacă preferința în memorie sau cea durabilă e OFF.
Folosește aceeași decizie în afișare și la scriere. Nu depinde doar de
evenimente, nu păstra valoarea introdusă în alt depozit. Verifică separat
harta, corpul, cuvintele și alegerea rapidă înainte de generalizare.

TDD: întâi dovedește 1 în loc de 0 pe main, apoi cere 0 inclusiv după
Back, finalizare și reload, cu/fără notificări. Următoarea sesiune pe ON
trebuie să producă exact 1. Controlează și OFF fără modificare, salvarea
manuală a exercițiilor și o reflecție deja salvată înainte de OFF.

### 2. G · O confirmare trebuie să aibă o înregistrare

A: salvează Anxiety, apoi rămâi pe rezultatul Joy. B: șterge întâi Anxiety,
apoi Joy. A: revenire și pageshow. „Reflection saved” rămâne atât la 1
(corect), cât și la 0 reflecții (incorect), inclusiv fără notificări.
#109 a rezolvat exercițiile, nu acest flux.

În `src/App.tsx:124` și `src/screens/ReflectionScreen.tsx:425` corelează
confirmarea cu ID-ul salvat după reconcilierea istoricului. Nu deduce
ștergerea în timpul scrierii, încărcării sau erorii. Păstrează ecranul și
focusul; comunică neutru că intrarea nu mai este în jurnal. Testează și
editarea ulterioară: să nu recreeze intrarea. Fără polling sau canal nou.

### 3. F + D · Intenția utilizatorului în reflecție

F: Corp → Piept → Căldură → Moderată → două sugestii bifate → Parțial →
Nu prea. „Bifează ce ți se potrivește” coexistă cu două bife și „Rezultatul
nu se potrivește”. Ambiguitate vizuală, nu dovadă că jurnalul acceptă
cuvintele respinse. În `ReflectionScreen.tsx:452`, indică „Selecția
anterioară” doar dacă există bife respinse. Testează anularea respingerii,
o alegere nouă, zero bife și jurnalul după reload. Păstrează regula #104.

D: Anxiety → Explore further → Try one small step → Pause… → Back de
două ori. Review step există, primul Yes îl elimină. Dacă Yes precedă
explorarea, Partly păstrează pasul. În `chooseFit` la `:150` păstrează
pasul în așteptare și la prima confirmare pozitivă sau parțială.
Nu îl salva implicit. Testează respingere, schimbare de cuvinte, retragere
și confirmarea explicită a pasului. Două teste independente înainte de
implementare; același PR pentru regulile de răspuns. Nu schimba pragurile
de criză sau interogarea Google.

### 4. H · Observația corporală fără interpretare

Chest → Pressure → Mild → See what might fit → Keep this body observation.
Rezultatul arată doar Chest. După reload, jurnalul conține Pressure · Mild.
Nu este pierdere de date. În `ReflectionScreen.tsx:440` reutilizează
`BodySignalList` și formatarea din #108 pentru selecții complete, fără a
introduce etichete emoționale. Testează 1–2 regiuni, editare, salvare OFF
și observația de pe hartă ca martor negativ.

### 5. A + B · Alegerea cuvintelor cu tastatură și cititor de ecran

A: Find the words → Happy → Choose Happy as the answer → Tab până la
Remove Happy → Enter. Focusul cade pe BODY; Back one level revine corect
la word-option-happy. În `WordLadderScreen.tsx:111` mută focusul după
eliminare la următorul control relevant sau la opțiunea de origine dacă
lista este goală. Verifică ultimul, primul și un cuvânt din mijloc.

B: la `:275`, clarificarea „A difficult state, not a judgment of you” apare
ca text descendent în arborele de accesibilitate, dar descrierea butonului
este goală. Nu rezultă că toate cititoarele o omit. Leagă textul existent
prin aria-describedby; verifică numele neschimbat, descrierea localizată
și absența descrierii suplimentare la Happy.

### 6. E · Practica vocabularului

Explore → Practice emotional vocabulary. Introducerea promite o distincție
după alegere; explicația și exemplul sunt vizibile dinainte. Anxiety și
Apprehension schimbă cuvântul din aceeași validare. Not sure yet permite
pasul 2/5. În `src/components/GranularityTraining.tsx:118` păstrează ajutorul
inițial. Schimbă întâi doar introducerea EN/RO, de exemplu „Compară cuvintele.
Alege ce se apropie de experiența ta sau spune că nu ești sigur.” Nu
introduce punctaje sau răspunsuri obligatorii. Testează schimbarea alegerii
și continuarea fără cuvânt.

În fiecare PR: test roșu, remediu minim, control negativ, Chromium/WebKit,
EN/RO × light/dark pentru UI. După merge, verifică publicarea și regresiile
live. Păstrează separat monitorizarea dependențelor din dependency-security.md.
