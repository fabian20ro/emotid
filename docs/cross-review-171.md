# Emot-ID după #171: evaluare pe cinci axe

[Pages și smoke PWA](https://github.com/fabian20ro/emotid/actions/runs/53140152968), main 8eac2ff.
72/72 regresii live în 4,7 min, fără retry. Probe exploratorii suplimentare
pe build local echivalent, Playwright Chromium și WebKit, touch, 320×568,
RO dark, date sintetice, service worker blocat. Nu sunt teste clinice,
sesiuni cu utilizatori sau verificări de vorbire TalkBack.

## Vot

Cinci agenți AI au propus independent câte două intervenții, apoi au notat
toate zece, inclusiv propriile propuneri. Vot final după probe. 1–10 pentru
prioritate netă: impact, frecvență estimată, certitudine și cost. Nu sunt
probabilități. P psihologie 25%, U UX/accesibilitate 20%, C comportament
15%, R arhitectură 15%, V confidențialitate 25%. M medie simplă, W ponderată.
Primele trei rămân aceleași fără ponderi. V penalizează puternic intervențiile
neutre pentru confidențialitate; diferența de 0,05 dintre P9 și U1 nu e decisivă.

| Loc | Intervenție | P | U | C | R | V | M | W |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | V9 Opțiuni private pentru textul liber | 7 | 8 | 7 | 9 | 9 | 8 | 8 |
| 2 | C9 Păstrează progresul la vizitarea Setărilor | 8 | 9 | 8 | 8 | 5 | 7.6 | 7.45 |
| 3 | R10 Recuperare concurentă cu revenirea în prim-plan | 6 | 7 | 8 | 8 | 7 | 7.2 | 7.05 |
| 4 | R9 Eroare tardivă după verificare reușită | 6 | 6 | 7 | 8 | 7 | 6.8 | 6.7 |
| 5 | P9 Starea nu definește valoarea persoanei | 9 | 8 | 8 | 7 | 2 | 6.8 | 6.6 |
| 6 | U1 Descriere accesibilă pentru zona corporală | 8 | 7 | 8 | 8 | 3 | 6.8 | 6.55 |
| 7 | U2 Focus pe semnalul vecin după eliminare | 6 | 7 | 7 | 7 | 4 | 6.2 | 6 |
| 8 | P10 Acord parțial cu un singur cuvânt | 8 | 6 | 7 | 6 | 2 | 5.8 | 5.65 |
| 9 | V10 Confirmare suplimentară la export | 4 | 5 | 4 | 4 | 7 | 4.8 | 4.95 |
| 10 | C10 Păstrează pagina exercițiilor după Setări | 4 | 6 | 5 | 5 | 2 | 4.4 | 4.2 |

## Ordine de implementare și acceptare

1. **V9**. Jurnal → Desfă un moment. Cele patru textarea din
   `src/components/ChainAnalysis.tsx:177` au spellcheck activ, fără atribute
   explicite de autocorectare/completare. Nu am observat sau demonstrat
   transmisia textului. Setează spellCheck=false, autoCorrect=off și
   autoComplete=off pe elementul comun, fără blocarea sugestiilor manuale
   sau a lipirii. Verifică atributele, diacritice, editare, draft, salvare
   și export exact, EN/RO × light/dark. Nu promite controlul tastaturilor terțe.
2. **C9**. Explorează → practică → răspuns → Continuă → Setări → Înapoi:
   progres 2/5 → 1/5 chiar fără schimbarea limbii. Starea locală din
   `src/components/GranularityTraining.tsx:35` se pierde la demontare
   (`src/App.tsx:366`). Păstrează temporar poziția și ID-urile răspunsurilor
   în flux, nu în storage. Acoperă limba schimbată, răspunsuri revizuite,
   pas anterior, focus și progres nedublat. Resetează la ieșire explicită,
   repornire și ștergere. După finalizare nu relua un pas activ.
3. **R10 + R9**, un PR, două teste de regresie distincte. Ordine impusă
   artificial în ambele browsere; incidența normală e necunoscută.
   - R10: forțează primul getAll sessions să eșueze. La Reîncarcă eliberează
     citirea datelor, ține verificarea A, declanșează focus B, livrează B
     apoi A cu e2e/held-reads.ts. Eroarea reapare deși ambele citiri au
     reușit. `src/hooks/useHistoryRecords.ts:47` interpretează false ca eșec.
   - R9: salvează o reflecție, deschide Jurnal, întârzie livrarea onabort
     a verificării A până după succesul B. Lista trece de la 1 la 0, apoi
     revine la 1 după retry. Nu s-a demonstrat pierdere de date.
   - `src/data/guarded-store.ts:215,248`: distinge rezultatul depășit de
     eroarea curentă; revalidează cel mult o dată când recuperarea o cere.
     Nu transforma false în succes. Nu ignora invalidarea globală, schimbarea
     epocii, ștergerea, ID-ul invalid sau eroarea celei mai recente citiri.
     Testează și B eșuat, ștergere concurentă, ambele depozite, două taburi
     cu și fără notificări. Păstrează protecția detaliului activ.
4. **P9 + P10**, microtexte bilingve. Scara cuvintelor → Temător → Slab
   oferă „Lipsit de valoare” și „Nesemnificativ” fără contextul rezervat
   lui bad (`src/screens/WordLadderScreen.tsx:336`). Extinde și la inferior,
   folosind ID-uri DOM unice. Exemplu: „Așa te poți simți acum. Asta nu
   spune cât valorezi.” La anxietate → Parțial apare „Pot rămâne doar
   posibilități” (`src/screens/ReflectionScreen.tsx:536`). Pentru un cuvânt:
   „Cuvântul poate surprinde doar o parte din ce simți.” Păstrează pluralul
   pentru grup. Nu schimba ID-uri, praguri de criză, istoric sau Google.
5. **U1 + U2**. Busola corporală → Listă → Piept → Căldură → Moderată:
   textul apare în arbore, însă butonul are numele Piept, fără descriere
   asociată. Leagă rezumatul cu aria-describedby și ID unic, testează
   actualizarea și evită dublarea. După eliminarea cu Enter a celui de-al
   treilea din patru semnale, focusul sare la primul. Preferă următorul,
   apoi precedentul, apoi selectorul. `src/screens/BodyCompassScreen.tsx:132,214`.
6. **Amână V10 și C10.** Exportă datele descarcă direct JSON, dar există
   deja avertisment despre persistența fișierului. Nu adăuga modal fără
   dovezi că avertismentul este insuficient. Din 23 de exerciții, pagina
   cu ultimele 3 revine la primele 20 după Setări. Dacă se prioritizează,
   reutilizează paginarea sesiunilor pentru restaurare și limite după ștergere.

## Restanțe

U8 și P7 din evaluarea precedentă nu au dovezi noi. Nu modifica Google.
Cele trei alerte de dezvoltare din #170 rămân de reevaluat la schimbări
Workbox sau backport; nu s-a rulat un nou audit de dependențe aici.
