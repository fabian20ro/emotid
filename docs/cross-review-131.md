# Evaluare interdisciplinară după #131

26 decembrie 2026 · main ea2c5b7 (același arbore ca b82a750).
[Pages și smoke](https://github.com/fabian20ro/emotid/actions/runs/51944867956)
verzi; 72/72 regresii live în 4,8 minute. Acestea nu testează toate
constatările exploratorii. Ultimul build: 958.247/960.000 bytes.

## Dependențe

Dependabot: [#26](https://github.com/fabian20ro/emotid/security/dependabot/26)
și [#29](https://github.com/fabian20ro/emotid/security/dependabot/29),
moderate, dezvoltare. vite-plugin-pwa 1.3.0 → workbox-build 7.4.1 →
glob 11.1.0 → minimatch 10.2.6. Sunt afectate
[procesarea globurilor](https://github.com/advisories/GHSA-g3hv-75wg-m249)
și [escape](https://github.com/advisories/GHSA-c859-jr93-m5j4).
npm audit: patru intrări moderate, inclusiv pachetele dependente,
nu patru probleme independente. Mai apare
[anularea operațiilor glob](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4).
npm audit --omit=dev: zero. Nu rezultă că orice risc de build este exclus.

Simulări: npm audit fix --dry-run nu rezolvă; update țintit actualizează
alte copii minimatch 11, nu ramura vulnerabilă. Workbox acceptă glob
^11.0.1, care cere minimatch ^10.1.1 în versiunea instalată. Nu forța
downgrade la vite-plugin-pwa 1.1.0 și nu impune alte versiuni majore.
Reverifică la o versiune compatibilă upstream, apoi build, offline și update
PWA peste un tab vechi. Nicio modificare de dependențe.

## Vot

Patru agenți AI: psihologie P (A, B), UX mobil U (C, D), comportament
Co (E, F), arhitectură Ar (G, H). I–L sunt restanțe; litere locale.
Propuneri independente, apoi vot individual pentru toate, inclusiv proprii,
fără notele celorlalți. Prioritate 1–10 după impact, frecvență estimată,
risc și cost. Media aritmetică nu reprezintă incidență măsurată sau consens
clinic. Validare proprie pe build local cu profil sintetic, Playwright
Chromium EN light 320×568, verificări suplimentare WebKit indicate mai jos.
Fără participanți, teste fizice sau audio.

| Propunere | P | U | Co | Ar | Medie |
|---|---:|---:|---:|---:|---:|
| C. „Schimbă senzațiile” duce la editare | 9 | 10 | 10 | 10 | 9,75 |
| J. Nu repropune imediat cuvântul eliminat | 9 | 9 | 9 | 8 | 8,75 |
| A. „Nu” / „No” pentru refuzul categoric | 10 | 7 | 9 | 7 | 8,25 |
| B. +N pentru orice listă de rezultate trunchiată | 8 | 8 | 8 | 9 | 8,25 |
| D. Focus după reîncercarea salvării reflecției | 7 | 8 | 7 | 8 | 7,50 |
| E. Înlocuire direct din comparație | 8 | 7 | 8 | 6 | 7,25 |
| F. Confirmare la golirea selecției multiple | 7 | 8 | 7 | 7 | 7,25 |
| I. Păstrează modul Listă la revizuire | 7 | 7 | 7 | 7 | 7,00 |
| K. Pas anterior local în Practică | 6 | 6 | 6 | 5 | 5,75 |
| G. Validare cheie = ID la citirile integrale | 4 | 4 | 3 | 6 | 4,25 |
| H. Încarcă exercițiile la deschiderea jurnalului | 3 | 5 | 4 | 5 | 4,25 |
| L. Elimină loaderul nefolosit BubbleField | 3 | 5 | 3 | 6 | 4,25 |

## Plan aprobat: doar primele trei recomandări

Ordinea este #132 (C + I), #133 (J), #134 (A + B). Restul propunerilor
rămân constatări ale evaluării, în afara planului de implementare.

### #132 C + I: revizuirea observațiilor corporale

C. Piept → Presiune → Ușoară → continuă → Schimbă senzațiile. Focusul
ajunge pe „Vezi ce s-ar putea potrivi”. Enter redeschide exact rezultatul
închis. Confirmat și în WebKit RO dark. BodyCompassScreen.tsx:84,135,281;
e2e/body-compass.spec.ts:192–196 cere chiar această buclă. Schimbă întâi
testul. La revizuire focalizează editarea semnalului relevant, primul dacă
nu există unul activ. Nu deschide editorul fără alegere. Verifică mai multe
semnale, control vizibil, Tab, Enter și salvarea pornită/oprită.
I. List → Chest → Warmth → Moderate → None → Revise my selection păstrează
semnalul, dar activează Front. Păstrează preferința Listă în draftul curent,
nu eroarea hărții. Resetează la sesiune nouă. Același ecran, teste separate.

### #133 J: respectă eliminarea explicită

Words → Happy → Choose Happy as the answer → explorează din nou Happy →
Remove Happy. Rămâne Continue with Happy; abia apăsarea sa salvează Happy.
WordLadderScreen.tsx:113–130 adaugă automat nodul curent. Retrage acțiunea
pentru nodul tocmai eliminat până la o nouă alegere explicită. Păstrează
explorarea copiilor, celelalte selecții și oprirea la nivel intermediar.
Testează identități, nu etichete, inclusiv la revenire și în export.

### #134 A + B: răspuns și recapitulare

A. Quick anxiety → Not really: „The result does not fit”. Efectul este
categoric; ambiguitatea este ipoteză de limbaj. Folosește „Da / Parțial /
Nu” și „Yes / Partly / No” pentru decizia individuală, nu pentru grup.
Separă eticheta întrebării de redarea răspunsurilor istorice dacă e nevoie
(SessionDetailScreen.tsx:41). Nu schimba ID-uri, eligibilitate sau Google.
B. Piept → Căldură → Moderată → Toate → Gata. Jurnalul afișează trei
cuvinte deși detaliul include și „recunoștință” (WebKit RO dark; confirmat
și în Chromium EN). Nu lipsesc date. În session-presentation.ts:43–50
aplică +N când lista de rezultate este trunchiată, indiferent de răspuns.
Verifică Azi și Jurnal, numele accesibil, 3/4 cuvinte, toate/unele/niciunul,
selecții manuale și detalii complete.

## În afara planului

### D: focus după reîncercarea salvării reflecției

Simulare eșec IndexedDB la deschidere → Quick anxiety → deblocare → Enter
pe Try saving again. Salvare reușită, focus BODY în Chromium și WebKit EN.
#131 acoperă alt formular. În ReflectionScreen.tsx:440–464 restaurează
focusul pierdut pe statusul persistent la succes, pe retry la nou eșec.
Doar pentru retry explicit, fără mutare la autosalvare. Verifică focus
mutat între timp, text vizibil, o singură intrare.

### E și F: comparație și golirea selecției

E. Bad → Stressed → Overwhelmed → Compare nearby words → Irritable.
Comparația arată descrierile, dar continuarea rămâne cu Overwhelmed.
WordLadderScreen.tsx:241–264: oferă înlocuire explicită, păstrează celelalte
cuvinte și calea reală. Nu transforma comparația în acord. Dacă alternativa
este deja selectată, nu duplica. Verifică istoricul și exportul.
F. Happy + Sad → explorează Bad → Clear all: dispar ambele alegeri și
ramura. Este un draft, nu o ștergere de jurnal. Dacă alegem confirmare,
doar pentru mai multe cuvinte, inline, cu anulare și focus restaurat.

### Alte constatări

- K: Not sure yet → Continue → Back → redeschidere: 2/5 → 1/5. Back este
  ieșire. Un pas anterior local ar permite corecții fără persistență.
- G: am duplicat intenționat o sesiune sub altă cheie în IndexedDB. Două
  rânduri și două obiecte exportate, un singur ID distinct. Nicio cale
  normală de generare demonstrată. guarded-store.ts:149,176,210,223:
  măsoară costul getAllKeys în aceeași tranzacție înaintea unei validări
  comune cheie/ID. Nu șterge date automat. Prioritate mai mare dacă apare
  pe date create normal. Verifică și exerciții, resync, export, erori.
- H: la pornire pe Azi am observat getAll pe sessions și entries. Nu am
  măsurat o încetinire. Compară 0/5.000 exerciții, pornire și prima intrare
  în Jurnal; păstrează protecția între taburi și verificarea exportului.
- L: BubbleField este în dist/sw.js, chunk brut 6.385 bytes. Verifică
  eliminarea loaderului din models/registry.ts:31 înainte de a crește
  bugetul, nu modelul WHEEL. Nu echivala mărimea brută cu economia netă.
  Dacă un PR depășește bugetul, devansează această verificare.

Pentru fiecare PR: reproducere roșie, control negativ, remediu minim,
npm run check, Playwright EN/RO × light/dark Chromium și WebKit. Nicio
schimbare de scoring, reguli de siguranță sau interogare Google.
