# Evaluare interdisciplinară după #117

25 decembrie 2026 · main `2691d84`. Patru agenți AI: psihologie (P), UX mobil
(UX), comportament (C), arhitectură (A). Două propuneri independente fiecare.
După verificare, fiecare a notat toate soluțiile, inclusiv propriile idei,
fără atribuiri sau acces la celelalte note. Prioritate 1–10: impact,
probabilitate estimată, cost și risc. Medie aritmetică, ponderi egale.

| Loc | Propunere | Autor | P | UX | C | A | Medie |
|---:|---|:-:|---:|---:|---:|---:|---:|
| 1 | B. „Morbiditate” pentru bucurie + dezgust | P | 9 | 8 | 9 | 9 | 8,75 |
| 2 | A. Focus pierdut de două ori în Body Compass | UX | 7 | 10 | 8 | 7 | 8,00 |
| 2 | F. Back din browser sare peste întrebarea anterioară | UX | 6 | 9 | 9 | 8 | 8,00 |
| 2 | G. Intensitatea existentă nu e marcată la editare | C | 8 | 8 | 8 | 8 | 8,00 |
| 5 | C. Selecție respinsă fără indicatorul +N | A | 7 | 7 | 7 | 8 | 7,25 |
| 6 | D. Revenire la pasul anterior în exercițiu | C | 6 | 6 | 8 | 6 | 6,50 |
| 7 | H. Explicarea acoperirii sumarului pe 7 zile | A | 7 | 5 | 6 | 6 | 6,00 |
| 8 | E. Claritatea previzualizării Google după „Parțial” | P | 3 | 3 | 3 | 3 | 3,00 |

## Validare

Playwright local, build de producție, Chromium și WebKit, 320×568, EN light,
profiluri izolate, date sintetice, service worker blocat. Toate cele opt
observații reproduse în ambele motoare. B și E verificate și în RO dark
(combinația și previzualizarea). Fără deschiderea Google. Probe exploratorii,
nu teste permanente, sesiuni umane, verificare audio sau validare clinică.
Efectele psihologice și frecvențele nu au fost măsurate.

## Ordine de implementare

### 1. B · Descriere neutră în Plutchik

Explore → Explore emotion combinations → Joy + Disgust. Sub „One possible
meaning” apare „morbidness”, în română „morbiditate”. Reflect on this
combination → Done for now, fără Yes: cuvântul apare în reflecție, lista
Jurnalului și detaliu ca posibilitate. Formularea prudentă nu elimină
riscul ca termenul să fie citit ca o judecată despre persoană.

Începe cu un test pentru pereche în ambele ordini și o sesiune veche.
În `src/models/catalog/plutchik-variants.json:364` propun „bucurie amestecată
cu dezgust” / „joy mixed with disgust”. Păstrează ID-ul, relațiile, statutul
confirmării și datele salvate. Verifică toate perechile care produc acest ID
înainte de a fixa formularea. Folosește rezolvarea canonică existentă din
`src/data/session-presentation.ts:11`; verifică lista, detaliul, sumarul,
schimbarea limbii și reîncărcarea. Nu rescrie istoricul. Controlează Joy +
Trust și previzualizarea Google fără a modifica șablonul sau parametrii.

### 2. A + G · Body Compass, același ecran

Explore → Notice body signals → List → Chest → Pressure → Mild. Cu Enter pe
See what might fit, apoi pe Change the sensations, focusul cade pe BODY
la ambele tranziții. În `src/screens/BodyCompassScreen.tsx:262` mută focusul
pe titlul rezultatului fără sugestii și înapoi pe acțiunea de analiză.
Nu intercepta tranziția normală la reflecție când există sugestii.

Chest → Warmth → Moderate → Edit Chest → Warmth: toate intensitățile au
aceeași clasă și niciuna nu are aria-pressed. La :303 marchează explicit
valoarea anterioară și vizual, numai pentru aceeași zonă și senzație.
Verifică schimbarea senzației, anularea fără mutații, focusul și vizibilitatea
pe ecran îngust. A și G au aceeași medie ca F, dar sunt localizate.

### 3. F · Navigarea ghidului

Today → Help me choose → Not clearly. Back din aplicație revine la întrebarea
despre corp; Back din browser revine la Today. UX și comportament: 9;
psihologie: 6. Nu se pierde o reflecție salvată. În `src/App.tsx:246`
ghidul folosește replace. Testează întâi stiva existentă, apoi adaugă pașii
în navigarea comună, nu într-o a doua stivă. Verifică Back/Forward, lista
tuturor rutelor, revenirea din metodă și ieșirea fără bucle sau date în URL.

### 4. C · Rezumat fidel în Jurnal

Find a more precise word → alege Happy, Surprised, Disgusted, Sad ca
răspunsuri → Continue → Not really → Finish without confirming this label.
Lista spune „Initial choice” cu primele trei, fără +1; detaliul are toate
patru. Nu e pierdere de date. În `src/data/session-presentation.ts:43`
aplică sufixul înainte de șablonul respingerii. Testează 3, 4 și 5 opțiuni,
păstrarea „Did not fit” și excluderea din tipare. Poate fi livrat separat
înainte de F dacă se dorește o schimbare mică.

### 5. D · Exercițiu fără pierderea accidentală a progresului

Explore → Practice emotional vocabulary → Not sure yet → Continue → Back
din aplicație → redeschidere: 2/5 devine 1/5. Este o ieșire, nu un defect
de stocare. În `src/components/GranularityTraining.tsx:49`, separă ieșirea
explicită de revenirea la pasul anterior. Dacă se implementează, păstrează
răspunsurile doar în memorie, cu reset la ieșire și restart. Verifică
reconsiderarea răspunsului, „Nu știu încă”, focus și lipsa punctajului.

### 6. H și E · Nu adăuga complexitate acum

H: trei reflecții Happy din Words → Jurnal afișează Happy 3 la vocabular,
nu și Last 7 days. `src/data/journal-evidence.ts:35` cere trei intrări
recente cu valență numerică. Nu atribui retrospectiv o stare pe baza
etichetei. Dacă există confuzie, clarifică doar criteriul de includere;
testează intrări mixte și intervalul de șapte zile. Nu s-a demonstrat
o eroare de calcul.

E: Joy + Trust → reflecție → Partly → Explore further. „I feel love” /
„Simt iubire” apare alături de explicația explicită a formulării standard.
Păstrează interogarea și testele din `e2e/partial-fit-preview.spec.ts`.
Nu adăuga avertismente. Notele E și H privesc soluțiile restrânse după
validare, nu propunerile inițiale de reformulare a căutării sau inferență.

Pentru fiecare PR: test roșu pe comportament, remediu minim, control negativ,
Playwright Chromium/WebKit EN/RO × light/dark. Buget măsurat: entry gzip
49.863/50.000 bytes; total 956.092/960.000. Evită importuri noi în entry.
