# Evaluare interdisciplinară după #137

27 decembrie 2026 · main b81920f, arbore identic cu 53a5fcf.
[Pages și smoke PWA](https://github.com/fabian20ro/emotid/actions/runs/52082700886)
trecute. 72/72 regresii live în 4,7 minute. Build local: 825.914/960.000 B,
JS inițial gzip 108.814/150.000 B, modul principal 48.468/50.000 B.

## Metodă și clasament

Patru agenți AI: psihologie P (C,D), UX mobil U (E,F), comportament Co
(G,I), arhitectură Ar (J,K). Două propuneri independente fiecare, apoi
verificări exploratorii locale și vot separat pe toate 11, inclusiv cele
proprii și restanțele A,B,H din [raportul anterior](cross-review-134.md).
Literele celorlalte propuneri sunt locale. Prioritate 1–10: impact,
frecvență estimată, risc și cost. Media simplă nu măsoară incidența,
preferințele reale sau efectele psihologice. Locurile egale sunt păstrate.

| Loc | Intervenție | P | U | Co | Ar | Media |
|---:|---|---:|---:|---:|---:|---:|
| 1 | G. Revizuire rapidă în același regim privat | 10 | 10 | 9 | 9 | 9,50 |
| 2 | J. Protejarea draftului la ștergerea exercițiilor | 9 | 9 | 8 | 10 | 9,00 |
| 3 | C. Observație corporală fără etichetă sugerată | 9 | 9 | 9 | 8 | 8,75 |
| 4 | K. Reîncărcarea istoricului fără restart | 8 | 8 | 8 | 8 | 8,00 |
| 5 | D. Exercițiu pornind doar de la observație | 9 | 8 | 8 | 6 | 7,75 |
| 6 | I. Explicarea opririi salvării în subecrane | 8 | 8 | 7 | 7 | 7,50 |
| 6 | F. Izolarea fundalului dialogurilor destructive | 7 | 8 | 7 | 8 | 7,50 |
| 6 | B. Rezumate distincte pentru pozițiile extreme | 7 | 8 | 8 | 7 | 7,50 |
| 9 | E. Înapoi închide tutorialul reluat | 6 | 8 | 7 | 8 | 7,25 |
| 9 | A. „Niciunul” separat de „Nu știu încă” | 8 | 7 | 8 | 6 | 7,25 |
| 11 | H. Concordanță cheie–ID în citirile integrale | 4 | 4 | 4 | 4 | 4,00 |

## Primele trei PR-uri

Probe Playwright locale separate de suita live, date sintetice, viewport
320 × 568, Chromium și WebKit. Fără evaluare audio sau dispozitive fizice.

### #138 G: continuitatea alegerii private

Salvare automată activă → anxietate → Doar acum, fără salvare → Nu →
Revizuiește selecția → bucurie → continuare standard → Gata. În ambele
browsere Jurnalul conține numai bucurie. Primul răspuns nu este salvat;
opțiunea privată este oferită din nou, dar revizuirea devine o sesiune nouă.
Riscul: utilizatorul se așteaptă ca aceeași alegere de confidențialitate
să se aplice până la finalul revizuirii.

1. TDD: separă Revizuiește de Înapoi și de o sesiune independentă.
   Verifică explicit absența scrierii, nu doar textul de confirmare.
2. ReflectionScreen.tsx:517, App.tsx:162–164, TodayScreen.tsx:38 și
   useCheckInWorkflow.ts:156–165. Transmite intenția de revizuire prin
   fluxul existent. Refolosește starea privată a draftului, nu o
   preferință globală. Nu transforma o revizuire publică într-o editare
   a istoricului. Delimitează anularea și ieșirea din flux.
3. EN/RO × light/dark: revizuiri repetate, Gata, anulare, Back/Forward,
   următoarea sesiune independentă, IndexedDB și export. Două taburi,
   cu și fără notificări: reactivarea salvării nu completează retroactiv
   o sesiune începută privat.

### #139 J: nu șterge draftul în curs de salvare

Un exercițiu salvat, al doilea în curs. Am anulat tranzacția IndexedDB
pe entries și am întârziat livrarea erorii. Între timp, confirmarea
„Șterge exercițiile” promite doar eliminarea celor salvate. După livrarea
erorii, câmp gol și nicio alertă în ambele browsere. Pierdere demonstrată
într-o ordine forțată a evenimentelor, nu o estimare de probabilitate.

- useChainDraft.ts:28–32 tratează saving ca salvat; resetarea invalidează
  eroarea întârziată. ChainAnalysis.tsx:129,214 permite ștergerea.
- Extinde injectorul din e2e/draft-lifecycle.spec.ts. Două teste actuale
  (:175,245) presupun că ștergerea este disponibilă în timpul salvării;
  schimbă explicit acel contract, păstrând testele de focus și ștergere.
- Blochează doar ștergerea colecției în cursul scrierii, inclusiv la
  confirmare. După eșec: text intact, alertă, ștergere doar a celor
  salvate, retry o singură dată. După succes: ștergere funcțională.
  Nu slăbi ștergerea totală din Confidențialitate sau sincronizarea între file.

### #140 C: observație corporală fără interpretare

Piept → Tensiune → Moderată oferă o singură continuare spre sugestii;
în Chromium apare „anxiety”. Utilizatorul poate respinge ulterior
rezultatul, dar nu poate evita sugestia pe acel traseu.

- Înainte de UI, verifică ce combinații de semnale activează sprijinul.
  build-completion.ts:18–19 calculează nivelul din rezultate, iar
  record-validation.ts:76,86 permite body-observation doar cu nivel none.
  Nu înlocui pur și simplu rezultatele cu []: ai putea suprima sprijinul.
- Refolosește body-observation pentru selecții eligibile, fără a dubla
  acțiunea când nu există sugestii. Păstrează traseul protejat pentru
  orice nivel diferit de none. Dacă nu se poate garanta echivalența,
  amână C și ia K înainte.
- TDD și Playwright: aceleași semnale pe ambele trasee, editare, sprijin,
  istoric vechi, export, fără emoții deduse în statistici sau Google
  pentru observația simplă. Testează și salvarea oprită.

## Restul clasamentului

- **K**. După o eroare injectată în getAll pentru sessions, am restabilit
  citirea. Jurnalul cere în continuare redeschiderea. În useHistoryRecords.ts
  oferă retry explicit separat pe colecție; nu reseta drafturi, nu scrie
  date, nu accepta rezultate vechi după ștergere sau schimbarea epocii.
- **D**. Completează numai „Ce ai observat?”: salvarea rămâne blocată.
  Validează situație SAU observație în formular și hook; elimină required
  exclusiv pe situație, explică grupul în EN/RO. Verifică spații goale,
  citirea, exportul și înregistrările vechi fără a inventa un eveniment.
- **I**. Două taburi: aleg grounding, opresc salvarea în cealaltă filă.
  În explorare dispare previzualizarea fără explicație; după Gata rămâne
  doar anxietatea. Pasul următor spune că se termină fără salvare, dar
  nu explică ce s-a păstrat (verificat în Chromium). Refolosește
  changesNotSaved din ReflectionScreen.tsx:457 numai când există deja
  o versiune salvată. Nu confunda cu ștergerea sau pornirea privată.
- **F**. Dialogul Șterge toate datele: fundalul nu este inert și acceptă
  focus programatic. Nu dovedește o problemă TalkBack. În ModalShell
  izolează fundalul și restaurează starea anterioară înainte de focus;
  verifică anulare, Escape, Tab, eroare și dialogurile existente.
- **B**. În toate cele patru direcții, o apăsare și cinci dau aceleași
  texte RO. În placement.ts descrie poziția, nu intensitatea emoției.
  Testează ±0,2, ±1, centru, glisoare, Azi, Jurnal și istoricul existent.
- **E**. Setări → Reia introducerea → browser Back: overlay-ul rămâne
  peste Azi. Integrează reluarea în navigare; verifică Back/Forward,
  închiderea explicită și revenirea focusului fără rescrierea preferințelor.
- **A**. Prima triadă RO oferă doar anxietate, îngrijorare, frică sau
  „Nu știu încă”. În GranularityTraining adaugă „Niciunul” cu feedback
  distinct, fără scor sau evaluarea drept răspuns greșit.
- **H**. O sesiune introdusă artificial sub cheia A cu id B apare în
  Jurnal și în export ca B. Fără producător normal identificat. Dacă se
  intervine, verifică perechile în aceeași tranzacție la citiri complete
  în guarded-store.ts:150,210,223. Nu șterge date; măsoară istorii mari.
