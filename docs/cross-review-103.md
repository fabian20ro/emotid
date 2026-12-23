# Evaluare interdisciplinară după #103

23 decembrie 2026 · main `1d4e302`. #103 a schimbat doar documentația.
Patru agenți AI au analizat independent codul, câte două propuneri fiecare.
În runda a doua fiecare a evaluat lista comună, inclusiv ideile proprii,
fără autorii declarați sau notele celorlalți. Prioritate 1–10 după impact,
probabilitate estimată și cost. Medie aritmetică, ponderi egale.
P = psihologie, U = UX mobil, C = comportament, A = arhitectură.
Nu sunt sesiuni cu participanți sau evaluări clinice. Frecvența reală și
efectele psihologice nu au fost măsurate.

| Loc | Propunere | Autor | P | U | C | A | Medie |
|---:|---|:-:|---:|---:|---:|---:|---:|
| 1 | F. Nu readuce sugestii respinse ca alegeri | P | 10 | 10 | 10 | 10 | 10,00 |
| 2 | H. Înapoi nu restaurează cuvinte eliminate | C | 9 | 9 | 9 | 9 | 9,00 |
| 3 | C. Un cuvânt ales de două ori apare o singură dată | C | 8 | 8 | 8 | 9 | 8,25 |
| 4 | G. Săgețile pe marker nu mută plasarea | U | 7 | 7 | 6 | 7 | 6,75 |
| 4 | A. Plutchik: focus și nume explicit la eliminare | U | 6 | 8 | 7 | 6 | 6,75 |
| 6 | E. Ștergerea întârziată nu închide altă reflecție | A | 6 | 7 | 6 | 7 | 6,50 |
| 6 | D. Arată observația corporală înaintea interpretării | P | 7 | 7 | 7 | 5 | 6,50 |
| 8 | B. Retrage confirmarea unei salvări șterse între taburi | A | 5 | 6 | 5 | 7 | 5,75 |

## Validare și ordine recomandată

Probe exploratorii Playwright locale pe buildul de producție, Chromium și
WebKit mobil, 320×568, EN light, date sintetice, service worker blocat.
Toate cele opt observații reproduse în ambele motoare. Pentru F și control
RO dark după reload. Nu sunt teste permanente sau o nouă rulare live.
În fiecare PR: întâi test care eșuează pe main, apoi remediere minimă,
control negativ, regresii pe ambele motoare. Extinde UI la EN/RO × light/dark.

### 1. F · Reflecție

Corp → Piept → Căldură → Moderată → iubire → Nu prea → mândrie →
Gata pentru acum → reload → Jurnal. „Cuvinte alese” conține iubire și
mândrie, identic cu traseul fără „Nu prea”. Sugestiile inițiale sunt
afișate separat, corect. În `src/data/session-policy.ts:28`, relația
`chosen` este eligibilă pentru tipare. La implementarea #104 am verificat
și agregatele: după trei corecții identice, ambele motoare numărau două
emoții distincte înainte de remediere și una după, cu trei apariții.

În `src/screens/ReflectionScreen.tsx:156`, tratează prima bifare nouă
după respingere ca începutul unei selecții noi. Nu transforma debifarea
unei opțiuni deja respinse în confirmarea celorlalte. Păstrează sugestiile
originale. Verifică separat respingerea fără corecție, retragerea explicită
a răspunsului, selecția multiplă normală și alegerea din nou a aceluiași
cuvânt. Verifică payload-ul, jurnalul după reload și eligibilitatea pentru
tipare. Nu deduce intenția retrospectiv pentru înregistrările vechi.

### 2. H + C · Word Ladder

- H: Happy → Choose Happy as the answer → explorează Sad → Remove Happy.
  Lista sare la rădăcină deși traseul rămâne activ. Back one level readuce
  Happy, iar Continue îl salvează. În `src/models/wheel/index.ts:115`
  păstrează ramura la eliminare. În `src/screens/WordLadderScreen.tsx:98`
  restaurează navigarea cu selecțiile curente, nu cu instantaneul anterior.
  Testează și cu două selecții, revenire pe două niveluri și focusul #101.
- C: repetă Happy → Playful → Energized. Apar două butoane de eliminare,
  iar Continue, reflecția și jurnalul conțin „Energized, Energized”.
  În `src/models/wheel/index.ts:111` fă alegerea terminală idempotentă
  după ID, fără a reordona alte selecții. Test: un ID, o etichetă în
  jurnal, o singură eliminare. Nu deduplica exclusiv în interfață.

Același model, două teste și două corecții distincte într-un PR.

### 3. G + A · Tastatură

- G: pe hartă, dreapta și sus, apoi stânga pe markerul Amused. Plasarea
  devine neutră pe axa plăcerii, iar focusul ajunge pe BODY. În
  `src/components/DimensionalField.tsx:140` acceptă săgețile de plasare
  doar pe hartă. Verifică poziția, lista și focusul pe marker, Enter/Space
  pentru selecție și ajustarea normală pe hartă.
- A: Plutchik → joy + trust → Enter pe joy în rezumat. Focusul ajunge
  pe BODY. Butonul de 40 px are numele emoției, fără acțiune explicită.
  În `src/screens/ModelCheckInScreen.tsx:78` nume localizat „Elimină …”,
  focus vizibil pe opțiunea deselectată, țintă recomandată de 44 px.
  Verifică reselecția cu Enter și eliminarea ultimei opțiuni.

### 4. E · Navigare după ștergere

Salvează anxiety, apoi joy. Întârzie livrarea `oncomplete` pentru tranzacția
de ștergere joy, nu blocarea bazei. Browser Back → deschide anxiety →
eliberează confirmarea. Jurnalul înlocuiește detaliul anxiety, care rămâne
salvat. În `src/App.tsx:181` verifică eliminarea redirecționării necondiționate:
efectul de la linia 225 gestionează deja dispariția sesiunii active.
Testează și ștergerea obișnuită, eșecul și revenirea după reload.

### 5. D · Context corporal

Același traseu corporal ca F → Explore further → More context. Fiecare
sugestie repetă Chest; Warmth și Moderate apar în jurnal, nu aici.
Nu e pierdere de date. În `src/screens/ReflectionScreen.tsx:340` afișează
o singură dată observația, separat de sugestii, cu etichetele din jurnal.
Testează schimbarea senzației și mai multe regiuni. Nu prezenta asocierea
ca diagnostic sau cauzalitate certă.

### 6. B · Confirmarea unui exercițiu

A salvează un exercițiu și rămâne pe confirmare. B îl șterge individual.
La revenirea în A lista dispare, dar mesajul „This reflection is now in
your journal.” rămâne. În `src/hooks/useChainDraft.ts:39` reține ID-ul salvat;
în `src/components/ChainAnalysis.tsx:80` retrage confirmarea dacă istoricul
verificat nu-l mai conține. Nu confunda încărcarea sau eroarea cu ștergerea.
Testează cu/fără notificări după reverificare, ștergerea altui ID și
păstrarea unui draft nesalvat.
