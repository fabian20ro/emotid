# Evaluare interdisciplinară după #75

20 decembrie 2026 · main `0077f5c`. [Workflow Pages](https://github.com/fabian20ro/emotid/actions/runs/50618143639)
reușit, fără deploy sau smoke automat: doar documentație. Ultima publicare:
[`8122446`](https://github.com/fabian20ro/emotid/actions/runs/50612048615), același cod.
Cele 72 de regresii live, inclusiv smoke PWA Chromium și WebKit, au trecut.
Aceste teste nu acoperă toate constatările de mai jos.

## Metodă și clasament

Patru agenți AI au propus independent câte două schimbări după analiza surselor.
Apoi fiecare a evaluat aceeași listă fără autori sau notele celorlalți, inclusiv
propriile propuneri. La H am adaptat înainte de vot ideea de formulare neutră
la cerința de a nu schimba interogarea. P = psihologie, U = UX mobil,
C = comportament, A = arhitectură. Prioritate acum: 1 de evitat, 5 amânabil,
8 mare, 10 urgent. Medie simplă; egalitățile împart locul.

| Loc | Propunere | Autor | P | U | C | A | Medie |
|---:|---|:-:|---:|---:|---:|---:|---:|
| 1 | H. Arată întrebarea completă trimisă la Google | P | 8 | 8 | 9 | 8 | 8,25 |
| 2 | A. Actualizează reflecțiile corectate în alt tab | A | 8 | 7 | 8 | 8 | 7,75 |
| 2 | C. Exclude confirmările parțiale din rezumatele pe cuvinte | P | 9 | 6 | 7 | 9 | 7,75 |
| 4 | B. Înapoi la rândul consultat în Jurnal | U | 6 | 8 | 8 | 7 | 7,25 |
| 4 | D. Blochează schimbarea pasului în timpul salvării | C | 8 | 7 | 6 | 8 | 7,25 |
| 6 | G. Focalizează continuarea după alegerea cuvântului | U | 5 | 9 | 7 | 7 | 7,00 |
| 7 | F. Exportă chiar dacă preferințele sunt inaccesibile | A | 6 | 6 | 7 | 6 | 6,25 |
| 8 | E. Elimină mesajul despre deblocarea Google prin confirmare | C | 7 | 5 | 5 | 5 | 5,50 |

Verificări proprii în Playwright, build local, date sintetice, RO dark 320×568,
Chromium dacă nu e precizat altfel. Nu sunt sesiuni cu participanți sau evaluări
clinice. Frecvența reală și efectele asupra încrederii nu sunt măsurate.

## Ordine recomandată

### 1. H: transparență înainte de transfer

Anxietate → Parțial → Explorează mai mult. Previzualizarea afișează doar
„anxietate”; parametrul q începe cu „Simt anxietate.” Am citit href fără a
deschide Google. O afirmație la persoana întâi poate părea mai categorică
decât răspunsul. În `src/screens/ReflectionScreen.tsx:282` afișează aceeași
întrebare produsă pentru URL, nu o copie recompusă din etichete. Actualizează
și descrierea accesibilă și textul din Setări, care menționează doar numele.
Fără dialog nou, fără schimbări la q, udm=50, eligibilitate sau consimțământ.
TDD: extinde `e2e/google-preview.spec.ts` cu egalitate text vizibil / q decodat,
unul și mai multe cuvinte, nicio cerere înainte de activare, EN/RO × teme.

**E, nu elimina acum:** fără răspuns apare explicația condiției, nu linkul
(`ReflectionScreen.tsx:294`). Posibila presiune de a răspunde „Parțial” e o
ipoteză. Trei evaluatori consideră că tăcerea poate crea confuzie. Nu schimba
regula de acces pentru a rezolva o problemă de formulare.

### 2. D: aceeași alegere pe ecran și în jurnal

Chromium și WebKit: am întârziat confirmarea tranzacției IndexedDB după
„Păstrează acest pas” pentru pauză. Enter pe scriere schimbă aria-pressed,
dar Jurnalul redeschis arată pauza. În `ReflectionScreen.tsx:194–218`
folosește starea de salvare existentă și pentru opțiuni. Test cu promisiune
controlată, click și tastatură, succes, eroare și reîncercare. Verifică
valoarea persistentă, nu doar butonul. Înainte de A: defect cert, cost mic.

### 3. A: revalidare între taburi

Tab A salvează anxietate, B încarcă Jurnalul, A răspunde „Nu prea”.
Detaliul deschis ulterior în B arată „Ce ai numit”; abia după reload apare
„Alegerea ta nu s-a potrivit”. Reprodus în Chromium normal și în WebKit
cu BroadcastChannel și evenimentele de revalidare blocate în B.

`src/data/guarded-store.ts:121–141` verifică cheia și ștergerile, nu valoarea
modificată. Începe cu testul de mai sus. Citește și validează rândul la
deschidere, actualizează sursa comună a listei și rezumatelor. Pentru
revalidarea listelor, folosește un marcaj de modificare în aceeași tranzacție
cu scrierea, separat de generația de ștergere. Notificarea doar accelerează;
fără ea verifică la următoarea accesare. Nu reîncărca istoricul la fiecare
randare. Testează și ștergerea concurentă, rând absent, rezumate la prag și
istorice de 5.000. Impactul asupra tiparelor este dedus, nu măsurat între taburi.

### 4. C: decide ce reprezintă statisticile

Piept → căldură moderată → bifă „iubire” → Parțial. Am duplicat înregistrarea
în IndexedDB cu ID-uri diferite până la trei. Rezumatul arată „iubire 3”,
deși toate trei sunt parțiale. Este politica actuală, testată explicit în
`src/__tests__/session-policy.test.ts:23`, nu o eroare de numărare.
Recomand excluderea răspunsurilor explicit parțiale din vocabular și valență
dacă rezumatul reprezintă potriviri, nu toate cuvintele explorate. Alternativ:
denumește-l explicit „cuvinte explorate”. Decide înainte de implementare.
Teste la pragul 2/3, cu și fără bifă, răspunsuri istorice ambigue, confirmare,
respingere. Păstrează observațiile corporale și datele individuale; fără migrare.

### 5. B și G: continuitatea focusului

- **B.** Cu 41 de reflecții, pagina 2, ultimul rând → Înapoi: focus pe titlu,
  rândul la y≈2673 px. În `JournalScreen` și navigare restaurează ID-ul după
  revalidare, nu indexul. Testează Înapoi intern și Back nativ; titlul rămâne
  alternativa când rândul a dispărut. Refolosește `focusDestination`.
- **G.** „Alege Fericit ca răspuns” cu Enter → focus pe body, apoi Tab pe
  „Șterge tot”. În `WordLadderScreen` focalizează continuarea la alegerea
  explicită dacă focusul s-a pierdut. Fără avans automat. UX a dat 9,
  psihologia 5: protejează explorarea mai multor cuvinte. Testează cuvinte
  intermediare și terminale, vizibilitate și selecție multiplă.

### 6. F: export degradat, declarat

După o salvare, am simulat SecurityError la citirea proprietății localStorage
în ecranul de confidențialitate. Exportul afișează eroare, fără descărcare.
`src/data/storage.ts:77` accesează proprietatea înainte de try.
Izolează citirea preferințelor la export, marchează explicit absența lor în
JSON și UI, fără valori implicite inventate. Păstrează formatul normal;
testează getter și getItem blocate. Dacă una dintre bazele IndexedDB nu e
citibilă, nu raporta succes complet. Condiție simulată, prevalență necunoscută.

Separat: [dependențele](dependency-security.md) rămân de reverificat la
publicarea unor versiuni compatibile, fără override forțat.
