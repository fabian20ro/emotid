# Evaluare încrucișată după #69

19 decembrie 2026 · `9c715f6` · evaluare euristică AI, nu studiu cu utilizatori sau evaluare clinică.

[Publicare și smoke](https://github.com/fabian20ro/emotid/actions/runs/50484203587)
reușite, CodeQL verde, 72/72 regresii live și 52/52 teste locale selectate
(citirea exercițiilor, paginare, ștergere individuală).

## Decizie

Începe cu B, apoi E. Ambele pot păstra pe dispozitiv informații pe care utilizatorul
le credea private sau șterse. E urcă față de medie deoarece am reprodus scrierea
după ștergere, chiar dacă sunt necesare condiții neobișnuite. Nu am observat
transmitere externă în aceste probe. Nu estimăm frecvența din teste sintetice.

**Actualizare după evaluare:** B este implementată în această schimbare.
Traseele ghidate fixează restricția la pornire, iar traseul rapid la prima
selecție. Schimbarea cuvântului nu ridică restricția. Mesajul descrie
reflecția curentă, nu preferința globală. [Testele cu două file](../e2e/private-start.spec.ts)
verifică zero înregistrări și apoi salvarea unei reflecții noi. E rămâne
separată: un draft care putea fi salvat înaintea unei ștergeri.

## Clasament

Patru agenți au propus independent câte două idei. Fiecare a notat toate ideile,
inclusiv propriile propuneri, pe aceeași listă fără autori și fără notele celorlalți.
Scor de prioritate acum: 1 evită, 5 amânabil, 8 mare, 10 urgent. Medie aritmetică
neponderată. P = psihologie, U = UX mobil, C = comportament, A = arhitectură.

| Loc | Propunere | Autor | P | U | C | A | Medie |
|---:|---|:-:|---:|---:|---:|---:|---:|
| 1 | B. Păstrează privată reflecția începută fără salvare | A | 10 | 9 | 9 | 9 | 9,25 |
| 2 | H. Ținte distincte pe roata îngustă | U | 8 | 9 | 8 | 9 | 8,50 |
| 3 | D. O singură reflecție rapidă fără salvare | C | 9 | 8 | 8 | 8 | 8,25 |
| 3 | F. Poziție pe hartă fără etichetă | P | 9 | 8 | 8 | 8 | 8,25 |
| 5 | A. Toate interpretările în previzualizarea Plutchik | P | 8 | 8 | 8 | 8 | 8,00 |
| 5 | E. Reîncercare după ștergere și eroare de deschidere | A | 9 | 7 | 9 | 7 | 8,00 |
| 7 | G. Clarifică soarta textului nesalvat la ștergere | C | 8 | 7 | 7 | 7 | 7,25 |
| 8 | C. Focus după salvarea exercițiului | U | 6 | 7 | 7 | 7 | 6,75 |

## Verificare și ordine de implementare

Probe exploratorii Playwright independente pe build local de producție, Chromium și
WebKit, EN light, date sintetice, profiluri noi. Nu sunt teste permanente. Fiecare
pas începe cu testul care reproduce problema, apoi corecție și regresii. Pentru UI:
RO/EN, light/dark, tastatură și atingere. Nu deducem pronunția cititoarelor de ecran.

### 1. B: privat de la început, nu doar la finalizare

Fila A cu salvare oprită: alege Happy pe traseul cuvintelor. În B reactivează
salvarea din Setări înainte de prima finalizare. În A, Continue with Happy:
confirmare de salvare și o sesiune în IndexedDB. La Body Compass (Chest, Pressure,
Mild) acțiunea vizibilă se schimbă din Continue without saving în Keep this body
observation; apăsarea persistă o sesiune. Nu este o scriere fără acțiune.

În `useCheckInWorkflow.ts`, resetarea pornește cu private=false, iar canSave
fixează restricția abia la scriere. Testează întâi început privat, reactivare,
finalizare, modificare și revenire. Leagă restricția de reflecție de la început,
fără relaxare până la o reflecție nouă. Păstrează verificarea preferinței curente
la scriere. Aceeași decizie pentru buton și persistență. Extinde
`e2e/body-observation.spec.ts` (acum reactivează după prima finalizare) și traseul
cuvintelor: cu și fără notificări, zero înregistrări, apoi una la reflecția nouă.

### 2. E: ștergerea trebuie să reziste reîncercării

În A blochează BroadcastChannel și evenimentele storage, focus, pageshow,
visibilitychange. Simulează UnknownError la deschiderea emot-id-sessions de la
pornire. Continuă rapid cu anxiety. După eroare, B șterge toate datele locale și
primește confirmarea. Restabilește accesul în A, Try saving again: o sesiune în
loc de zero. Este prima persistență a unui draft vechi, nu recuperarea unui rând șters.

În `src/data/guarded-store.ts` prima deschidere reușită citește generația deja
schimbată. Test cu două instanțe și control fără ștergere. Verifică dacă există
un reper durabil independent disponibil înaintea erorii. Dacă validitatea nu poate
fi stabilită, nu scrie automat draftul vechi; explică situația și păstrează textul
în memorie. Nu dezactiva reîncercările valide. Verifică separat exercițiile.

### 3. H și A: Plutchik

- **H.** Patru perechi de butoane se intersectează la 320 px (aprox. 30 × 9 px)
  și 360 px (18 × 4 px), zero la 393 și 430 px. `e2e/layout-mobile.spec.ts`
  verifică limitele, nu intersecțiile. Testează toate perechile și atingerea
  marginilor. În `PlutchikWheel.tsx` și CSS, folosește o grilă 2 × 4 doar când
  nu încape cercul. Păstrează ordinea, selecția și țintele de minimum 44 px.
- **A.** Trust + sadness arată doar compassion înainte, apoi și sentimentality.
  `ModelCheckInScreen.tsx` citește combos[0]. Afișează toate interpretările din
  aceeași sursă, fără rang implicit. Testează paritatea pentru una și mai multe
  interpretări, inclusiv în grila îngustă. Ancorarea este o ipoteză, nu o măsurătoare.

### 4. D și F: opțiuni fără obligații suplimentare

- **D.** Today, anxiety, Continue: Reflection saved înainte de întrebarea despre
  potrivire. Mesajul despre salvare apare după istoricul recent. Oferă o acțiune
  secundară privată doar când salvarea este activă. Refolosește B; fără dialog
  sau schimbarea preferinței globale. Verifică zero scrieri inclusiv după feedback.
- **F.** Pe hartă, după poziționare apar trei sugestii și acțiunea rămâne
  dezactivată. `ModelCheckInScreen.tsx` cere selecție și rezultat. Permite o
  observație numai după poziționare explicită, prin hartă sau glisoare. Verifică
  jurnalul, redeschiderea și excluderea din tiparele lexicale; fără emoție dedusă.
  Necesită verificarea formatului de stocare înainte de a extinde modelul.

### 5. G și C: exerciții

- **G.** Salvează un exercițiu, scrie altul, șterge exercițiile salvate. Textul
  nesalvat rămâne, intenționat (`e2e/draft-lifecycle.spec.ts`). Dialogul nu spune
  asta. Clarifică numai când există text. Dacă adaugi opțiunea de eliminare,
  implicit nebifată, șterge textul doar după succes. Anulare și eroare îl păstrează.
  Acest flux nu este ștergerea tuturor datelor.
- **C.** Enter pe Save reflection lasă focusul pe body în ambele motoare.
  În Chromium următorul Tab ajunge la Read saved reflections, nu Done.
  În `ChainAnalysis.tsx`, mută focusul pe titlul Saved numai la succes.
  Testează vizibilitatea și navigarea la Done cu navigare completă din tastatură.
  Evită dublarea anunțului live.
