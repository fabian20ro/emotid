# Evaluare interdisciplinară după #80

21 decembrie 2026 · main `8486557` · [Pages și smoke PWA](https://github.com/fabian20ro/emotid/actions/runs/50687715254) reușite.
Deployment 8712739401, SHA verificat. 72/72 regresii live din prima în 4,7 minute
(Chromium și WebKit). Acestea nu acoperă toate constatările de mai jos.

## Metodă

Patru agenți AI au analizat independent codul și testele, câte două propuneri.
În runda a doua fiecare a notat toate opțiunile, inclusiv pe ale sale, fără
autorii sau voturile celorlalți. P = psihologie, U = UX mobil, C = comportament,
A = arhitectură. Prioritate acum: 1 de evitat, 5 amânabil, 8 mare, 10 urgent.
Medie aritmetică, ponderi egale. Notele nu măsoară frecvența sau efectul clinic.
E a fost reformulată înainte de vot: psihologul propusese schimbarea întrebării.
Păstrăm interogarea Google, udm=50, eligibilitatea și acordul.

| Loc | Propunere | Autor | P | U | C | A | Medie |
|---:|---|:-:|---:|---:|---:|---:|---:|
| 1 | C. Nevoia care va fi salvată, vizibilă la finalizare | C | 9 | 10 | 9 | 9 | 9,25 |
| 1 | G. Separarea bifării personale de curiozitatea pentru Google | C | 10 | 9 | 10 | 8 | 9,25 |
| 3 | A. Lista de zone când harta nu se încarcă | A | 7 | 9 | 8 | 9 | 8,25 |
| 4 | F. Oprirea exportului în pregătire la ieșire, cu avertizare | A | 8 | 9 | 7 | 8 | 8,00 |
| 5 | E. Clarificarea formulării standard după „Parțial” | P | 8 | 6 | 8 | 7 | 7,25 |
| 6 | B. Pasul curent anunțat în exercițiul de vocabular | U | 6 | 8 | 7 | 7 | 7,00 |
| 6 | H. Sursa sugestiilor de nevoi pentru mai multe emoții | P | 8 | 7 | 6 | 7 | 7,00 |
| 8 | D. Ultima reflecție vizibilă după dezvăluire | U | 5 | 8 | 6 | 6 | 6,25 |

Verificări proprii: Playwright pe buildul local de producție, RO dark 320×568,
date sintetice, Chromium dacă nu este indicat altfel. Nu sunt sesiuni cu oameni
sau teste audio. Constatările despre interfață sunt observate; reacțiile umane
sunt ipoteze. Fără trimitere către Google.

## Ordine recomandată și criterii de acceptare

### #81 · C + G: ce ajunge în jurnal

- **C.** Anxietate → Parțial → Explorează mai mult → ancorare → Gata pentru acum.
  În explorare lipsește rezumatul de la finalizare, deși în detaliul salvat apare
  „Nevoie posibilă: ancorare”. În `src/screens/ReflectionScreen.tsx:302` refolosește
  blocul de la :312, inclusiv eliminarea, descrierea accesibilă și focusul pe
  Gata. Nu adăuga dialog sau confirmare suplimentară. Nu promite salvarea în
  modul privat sau când salvarea e indisponibilă. TDD: păstrează/elimină,
  termină direct, verifică după reload, scriere eșuată și mod privat.
- **G.** Piept → Căldură → moderată → explorare. Mesajul cere să bifezi
  pentru a explora; după revenire și bifare „iubire”, jurnalul afișează
  „Cuvinte alese”. Bifa se salvează deja la schimbare dacă salvarea este activă
  (:155–162). Efectul asupra rezumatelor depinde de răspunsul explicit (#78).
  Nu afirmăm că oamenii bifează artificial. Propunere: „Bifa înseamnă că ai
  ales cuvântul pentru tine. Linkul Google apare pentru cuvintele bifate sau
  dacă toate ți se potrivesc.” Verifică și EN. Acesta e un caz mai precis decât
  propunerea de eliminare a mesajului din evaluarea #75. Nu scoate explicația.
  Extinde `e2e/google-preview.spec.ts`: fără bifă, Parțial, Da, subset, retragere,
  AI oprit; previzualizare identică cu q, nicio cerere înainte de activare.

### #82 · A: harta opțională nu trebuie să blocheze lista

Incident 503 la #79, absent în suita live #80. Am simulat local un singur 503
pe BodyRegionMap. Eroarea înlocuiește tot traseul; după Înapoi și redeschidere,
aceeași eroare, o singură cerere în total. Cauza inițială a 503 nu e stabilită.
În `src/screens/BodyCompassScreen.tsx:201`, izolează eroarea la hartă, activează
lista existentă (:166), anunță motivul și păstrează selecțiile. Evită reîncercări
automate în buclă. Playwright fără service worker: interceptează doar modulul,
termină textual fără reload. Test separat pentru hartă funcțională și offline.

### #83 · F: durata de viață a exportului

Am întârziat livrarea citirii IndexedDB, am apăsat Exportă → Înapoi și am eliberat
citirea. Fișierul a pornit în Setări. Nu e transfer extern. Înapoi nu înseamnă
neapărat anulare, de aceea afișează regula în timpul pregătirii. Leagă operația
de ecran în `src/screens/PrivacyDataScreen.tsx:34`; verifică anularea în
`src/App.tsx:167` înainte de a crea descărcarea. Nu încerca să retragi un fișier
deja lansat. Testează Back nativ/intern, ieșire și reintrare, zero descărcări
tardive, apoi export nou unic, inclusiv cazul parțial #80.

### #84 · B + D: orientare și vizibilitate

- **B.** Arborele accesibil arată „Pasul 1 din 5”, apoi o bară fără nume și
  întrebarea fără descriere. `src/components/GranularityTraining.tsx:113`:
  leagă textul existent prin aria-labelledby și aria-describedby. Verifică
  fiecare pas și restartul, fără o a doua regiune live. Audio nevalidat.
- **D.** Cu butonul la baza zonei derulabile, Enter dezvăluie rezumatul la
  y=502,23, în timp ce zona vizibilă se termină la y=502. Reprodus și în WebKit;
  când butonul era mai sus, rezumatul era vizibil. În
  `src/components/RecentThread.tsx:64` derulează minim după revalidare numai
  dacă este decupat și persoana nu a navigat mai departe. Păstrează focusul,
  ascunderea la schimbarea tabului și protecția la ștergere. Testează geometria
  față de main, nu doar vizibilitatea CSS, în ambele poziții.

### Decizii editoriale: E și H

- **E.** Parțial → previzualizare „Simt anxietate.” Formulare standard, nu
  dovadă că persoana a confirmat emoția. Dacă alegem clarificarea, integreaz-o
  în descrierea existentă (:285), doar în starea relevantă. Verifică
  lungimea la 320 px și egalitatea textului întrebării cu q. Fără avertisment duplicat.
- **H.** Fericit + Trist → explorare → „compasiune”, fără sursă explicită.
  Lista deduplică ID-urile (:45). O asociere prea fermă poate părea prescriptivă.
  Prototypează doar la rezultate multiple, la cerere, fără preselecție.
  Testează nevoi comune, distincte și filtrarea după schimbarea bifelor.

Pentru fiecare PR: test care reproduce problema înainte de remediere,
`npm run check`, Playwright pe build de producție EN/RO × light/dark în ambele
motoare, apoi Pages, smoke și cele 72 de regresii după merge. Nicio telemetrie nouă.
