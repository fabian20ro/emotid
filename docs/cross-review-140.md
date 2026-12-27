# Emot-ID după #140: consiliu extins

27 decembrie 2026. main 7764adc, același conținut ca 71cc8ff.
G, J și C din [evaluarea anterioară](cross-review-137.md) au fost implementate.
Evaluare locală, nu verificare de deployment.

## Metodă

Cinci agenți AI cu roluri separate: psihologie P, UX mobil U, comportament C,
arhitectură R, confidențialitate V. Ultimul rol urmărește cine poate vedea
informația, unde rămâne și ce control are persoana, inclusiv după întreruperi.
Fiecare a propus două intervenții noi. Fiecare a votat independent pe toate
cele 18, inclusiv propriile propuneri și opt restanțe cu litera originală.
Note 1–10 pentru prioritatea implementării: impact, frecvență estimată,
risc și cost. Media aritmetică, ponderi egale. Nu sunt estimări clinice,
date de utilizare sau interviuri. Un vot nu autorizează reducerea sprijinului.

| Loc | Intervenție | P | U | C | R | V | Medie |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1 | U1. Separă țintele Piept și Brațe | 8 | 10 | 10 | 9 | 8 | 9,0 |
| 2 | R1. Recuperarea conexiunii IndexedDB | 8 | 9 | 9 | 9 | 9 | 8,8 |
| 3 | K. Reîncearcă citirea istoricului | 8 | 9 | 9 | 9 | 8 | 8,6 |
| 4 | V1. Remascarea Jurnalului la revenire | 9 | 8 | 8 | 8 | 9 | 8,4 |
| 5 | I. Explică oprirea salvării în subecrane | 8 | 8 | 8 | 8 | 9 | 8,2 |
| 6 | P2. Ancorare adaptabilă simțurilor disponibile | 9 | 8 | 8 | 7 | 7 | 7,8 |
| 6 | U2. Focus după reîncercarea salvării | 8 | 8 | 8 | 8 | 7 | 7,8 |
| 6 | F. Fundal inert în dialoguri | 7 | 9 | 7 | 8 | 8 | 7,8 |
| 9 | C1. Înlocuire direct din comparație | 8 | 8 | 9 | 7 | 6 | 7,6 |
| 9 | D. Exercițiu doar cu observație | 9 | 8 | 8 | 7 | 6 | 7,6 |
| 11 | R2. Păstrează reîncercarea resetării parțiale | 7 | 7 | 7 | 8 | 8 | 7,4 |
| 12 | A. Niciunul separat de Nu știu încă | 8 | 7 | 8 | 6 | 7 | 7,2 |
| 13 | B. Descrieri distincte la extremele hărții | 7 | 7 | 7 | 6 | 6 | 6,6 |
| 14 | C2. Pas anterior în diferențiere | 7 | 7 | 7 | 6 | 5 | 6,4 |
| 14 | E. Înapoi la reluarea introducerii | 6 | 8 | 6 | 7 | 5 | 6,4 |
| 16 | V2. Confirmare suplimentară la export | 7 | 5 | 5 | 5 | 7 | 5,8 |
| 17 | P1. Sprijin nivel 1: anunț neîntreruptiv | 7 | 6 | 5 | 5 | 5 | 5,6 |
| 18 | H. Concordanță cheie–ID în citiri integrale | 4 | 4 | 4 | 4 | 4 | 4,0 |

## Ordine recomandată

Probe exploratorii Playwright pe buildul local, Chromium și WebKit, date
sintetice. Nu am testat dispozitive fizice, audio sau capturi ale sistemului.

### #141 U1: corectează toate țintele hărții

Reprodus: atingerea centrului orizontal la 75% din înălțimea țintei Piept,
încă în dreptunghiul vizibil, deschide Brațe. 8/8 combinații EN/RO ×
320×568 și 393×742 × două motoare. Reprodus și cu mouse. Centre SVG
148 și 180, înălțime 48: suprapunere 16. Pe spate am măsurat și intersecțiile
upper-back/shoulders și lower-back/arms la 320 px; nu am verificat activarea
fiecărei margini. Extinderea la spate e constatare ulterioară votului.

- Întâi test geometric pentru toate perechile vizibile pe fiecare parte,
  apoi test de activare reală pe margine și în centru, fără force.
- Repoziționează ancorele în src/components/body-paths.ts:59,88 și verifică
  src/components/BodyRegionMap.tsx:125. Nu micșora țintele și nu inversa
  ordinea de desenare ca substitut pentru separare.
- Verifică și focus, Enter, listă, EN/RO, ambele teme, fără decuparea
  textului sau schimbarea selecției la comutarea vederii.

### #142 R1: recuperează conexiunea, nu rescrie automat

Simulare: închidere manuală a conexiunii sessions și emitere sintetică
a evenimentului close înainte de tranzacție. Salvarea și reîncercarea au
eșuat în ambele motoare. Nu estimează frecvența unei închideri reale.
src/data/guarded-store.ts:35,52 memorează conexiunea și tratează upgrade-ul,
nu și pierderea conexiunii.

- Testează întâi redeschiderea aceleiași baze și ștergerea în alt tab între
  închidere și retry, cu și fără notificări. Include baza recreată fără metadate.
- Invalidează doar conexiunea închisă. Compară cu epoca deja verificată
  înainte să o suprascrii. Nu pierde marcajele pentru editări/ștergeri și
  nu retrimite automat scrieri cu rezultat incert. Păstrează blocajul de upgrade.
- Acceptare: draft intact, reîncercare explicită, o singură înregistrare,
  nicio restaurare după ștergere, verificări pentru sessions și entries.

### #143 K + U2: recuperare vizibilă

K: după o singură eroare getAll injectată pentru sessions, Jurnalul încă
cere redeschiderea aplicației. U2: la a doua eroare de scriere injectată,
Enter pe retry lasă focusul pe BODY în ambele browsere.
Expune reîncărcarea pe colecție în src/hooks/useHistoryRecords.ts:63–88,
fără resetarea drafturilor. Respinge citirile întârziate după invalidare.
În src/screens/ReflectionScreen.tsx:456–477 păstrează reperul pe status
doar după retry explicit, fără furt de focus. Testează eroare repetată,
succes, navigare și cealaltă colecție independentă. Două commit-uri distincte.

### #144 V1, apoi #145 I

V1: după evenimente sintetice pagehide/pageshow rândul cu anxietate rămâne
vizibil în Jurnal. Nu e transmitere externă. Azi are deja previzualizare
mascată. La ascundere reală sau pagehide, retrage conținutul sensibil din
DOM și arborele accesibil; revenire explicită la aceeași pagină. Verifică
și detaliile, exercițiile, schimbarea filei și focusul. Nu promite
autentificare. Nu masca la simpla pierdere a focusului. Evaluează costul
unei apăsări suplimentare înainte de a extinde comportamentul.

I: am oprit salvarea din alt tab în explorare. Mesajul despre versiunea
deja salvată apare doar la întoarcere pe rezultat. Refolosește
changesNotSaved în explorare și pasul următor numai dacă există deja
o versiune păstrată. Separă privat, șters și modificat. Testează două
file cu/fără notificări și conținutul efectiv după reîncărcare.

## Alte constatări și limite

- P2: instrucțiunea de ancorare enumeră toate simțurile. Permite explicit
  omiterea pașilor înainte de enumerare, EN/RO; păstrează oprirea și nivelurile
  2–3. P1: rolul alert la nivel 1 este confirmat în DOM, nu efectul audio.
  Nu schimba anunțarea fără validare asistivă și paritate de sprijin.
- F: focus programatic pe fundal posibil în dialogul de ștergere. Izolează
  fundalul în ModalShell și restaurează starea și focusul. E: Back în
  tutorialul reluat lasă dialogul peste Azi. Ambele reproduse în ambele motoare.
- R2: eroare injectată la eliminarea unei preferințe, apoi redeschidere și
  anulare a dialogului de ștergere: retry dispare. Separă resetIncomplete
  de mesajul temporar în PrivacyDataScreen.tsx:120–124; testează și export,
  fără repetarea ștergerii. Nu am observat o a doua ștergere automată.
- V2: exportul produce direct un JSON după clic. Avertismentul existent
  explică persistența fișierului. Nu adăuga automat încă un dialog.
- D: completarea doar a observației lasă salvarea dezactivată, reprodus.
  Acceptă situație SAU observație după verificarea compatibilității.
- C1: WordLadderScreen.tsx:244–285 compară fără înlocuire directă. Testează
  înlocuirea explicită, fără duplicate. C2 și A: GranularityTraining.tsx:45–88
  resetează la ieșire; separă revenirea la pasul anterior și alegerea
  „Niciunul” de incertitudine. Evaluare de cod, nu dovadă de abandon.
- B și H: probele din raportul anterior, nerepetate. Diferențiază extremele
  poziției fără a sugera severitate. Pentru cheia diferită de ID nu avem
  un producător normal identificat; nu introduce scanări costisitoare.

Buget local: JS principal 48.602/50.000 B gzip, inițial 108.948/150.000 B,
active 827.174/960.000 B. Păstrează modificările specifice în modulele
încărcate la cerere și măsoară fiecare PR.
