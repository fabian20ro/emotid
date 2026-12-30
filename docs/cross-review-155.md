# Emot-ID după #155: evaluare pe cinci axe

30 decembrie 2026. Main 3eecc8d, arbore identic cu versiunea testată local.
[Pages și smoke](https://github.com/fabian20ro/emotid/actions/runs/52715561252) verzi, 72/72 regresii live în 4,7 min.
Audit, nu implementare. Date sintetice în contexte locale izolate. Nicio măsurare pe telefon fizic sau cu participanți.

## Metodă și clasament

Cinci agenți AI au propus independent câte două intervenții (P5–6, U5–6, C5–6, R5–6, V5–6).
Am adăugat două experimente (T, L) și 12 restanțe din [evaluarea anterioară](cross-review-146.md).
Fiecare agent a votat toate propunerile, inclusiv cele proprii, înainte de rezultatele finale ale probelor.
Note 1–10 pentru prioritate, ținând cont de impact, risc, frecvență estimată și cost. Nu sunt probabilități sau date clinice.

P psihologie 25%, U UX și accesibilitate 20%, C comportament 15%, R arhitectură 15%, V confidențialitate 25%.
Pentru produs, o preferință modestă pentru autonomie și date sensibile. Coloana M: medie simplă; W: ponderată.
Top 3 identic. Nu trata diferențe de câteva sutimi ca decisive. O regresie confirmată de siguranță, divulgare
sau pierdere de date din utilizare normală blochează lansarea indiferent de medie. CI are criterii tehnice separate.

| Loc W | Intervenție | P | U | C | R | V | M | W |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | V5 Export limitat la câmpurile contractuale | 9 | 9 | 8 | 9 | 8 | 8.6 | 8.60 |
| 2 | A Separă „Niciunul” de „Nu știu încă” | 9 | 9 | 9 | 7 | 7 | 8.2 | 8.20 |
| 3 | V6 Validare strictă a tipului crisisTier | 8 | 8 | 7 | 9 | 7 | 7.8 | 7.75 |
| 4 | U4 Înapoi la formularul sursă | 7 | 9 | 8 | 8 | 6 | 7.6 | 7.45 |
| 5 | D Salvează doar observația | 9 | 7 | 9 | 6 | 6 | 7.4 | 7.40 |
| 6 | P5 Titlu neutru pentru „Nu prea” | 8 | 7 | 8 | 8 | 6 | 7.4 | 7.30 |
| 7 | H Verifică cheia și ID-ul la citiri integrale | 6 | 7 | 6 | 7 | 9 | 7.0 | 7.10 |
| 8 | C1 Înlocuiește direct din comparație | 8 | 8 | 9 | 7 | 4 | 7.2 | 7.00 |
| 9 | P6 Feedback fără verdict de validitate | 7 | 8 | 7 | 7 | 5 | 6.8 | 6.70 |
| 10 | C2 Pas anterior în diferențiere | 7 | 8 | 8 | 7 | 4 | 6.8 | 6.60 |
| 10 | P1 Anunț neîntreruptiv nivel 1 | 6 | 9 | 7 | 5 | 6 | 6.6 | 6.60 |
| 12 | B Diferențiază extremele hărții | 8 | 8 | 6 | 6 | 4 | 6.4 | 6.40 |
| 13 | C5 Compară și selecțiile anterioare | 7 | 8 | 7 | 6 | 4 | 6.4 | 6.30 |
| 13 | U3 Ignoră drag pornit în afara hărții | 7 | 6 | 7 | 7 | 5 | 6.4 | 6.30 |
| 15 | U5 Eroare accesibilă pentru spații la Situație | 6 | 6 | 8 | 7 | 5 | 6.4 | 6.20 |
| 16 | L Profilarea încărcării istoricului mare | 5 | 6 | 6 | 8 | 6 | 6.2 | 6.05 |
| 17 | T Pilot CI cu doi workeri pe shard | 5 | 5 | 5 | 9 | 5 | 5.8 | 5.60 |
| 18 | C6 Anunță ultimul pas prin „Încheie” | 6 | 7 | 6 | 6 | 3 | 5.6 | 5.45 |
| 19 | E Înapoi în tutorialul reluat | 5 | 7 | 7 | 6 | 3 | 5.6 | 5.35 |
| 20 | C3 Progres după răspuns | 5 | 7 | 6 | 5 | 3 | 5.2 | 5.05 |
| 21 | V2 Confirmare suplimentară la export | 6 | 4 | 4 | 4 | 5 | 4.6 | 4.75 |
| 22 | R5 Reutilizează sumarul jurnalului la revenire | 4 | 4 | 6 | 5 | 4 | 4.6 | 4.45 |
| 23 | U6 Leagă „din N” de câmpul paginii | 4 | 3 | 5 | 6 | 4 | 4.4 | 4.25 |
| 24 | R6 Un singur build CI cu artefact comun | 2 | 2 | 2 | 3 | 2 | 2.2 | 2.15 |

## Propuneri de livrare

1. **V5 + V6, două commit-uri.** În Chromium și WebKit am injectat local într-o sesiune sintetică
   un câmp suplimentar la rădăcină și unul în rezultat. Ambele au apărut în JSON. Un tablou cu șirul
   tier3 a trecut de validare. Vezi src/data/record-validation.ts:56,104 și src/data/user-data.ts:35.
   Export local, nu transmisie externă; nu am identificat un producător normal al marcajelor.
   Mai întâi teste de compatibilitate pentru versiuni vechi și noi, apoi proiecție explicită la export
   pentru sesiuni, exerciții, extras, rezultate și etichete. Inventariază și câmpurile reale, nu doar tipurile:
   scorul somatic există la runtime. Compară cu exporturile legitime anterioare, păstrează verificarea
   ambelor baze după serializare. Fără migrare sau filtrare a bazei. Separat, cere șir primit, nu conversie
   String(); testează toate nivelurile și valorile invalide. Nu bloca accesul întregului jurnal printr-o
   validare mai strictă fără testul recuperării unei înregistrări invalide dintre cele bune. Nu recalcula sprijinul.
2. **A + P6 + C6.** În ambele motoare: trei opțiuni + „Nu știu încă”, feedback despre validitatea alegerii,
   ultimul buton „Continuă”. În src/components/GranularityTraining.tsx:61–78,120–140 separă răspunsul
   „Niciunul dintre acestea” de incertitudine, fără a-l trata ca ID emoțional. Feedback neutru:
   „Ai ales {emotion}. Poți alege alt cuvânt.” Ultimul buton „Încheie exercițiul”. Fără stocare nouă.
   EN/RO × teme × 320 px, Tab, feedback anunțat o dată, reluare; C2 separat dacă necesită istoric de pași.
3. **U4.** src/App.tsx:205 și src/components/ChainAnalysis.tsx:58–78. Lista e impusă la detaliu.
   Păstrează originea formular/listă și restaurează elementul inițiator. Verifică Back nativ și intern,
   focus, ciornă, ștergere în alt tab. Constatare statică și reproducere în raportul anterior.
4. **D + U5.** Doar observația lasă salvarea dezactivată, reprodus în ambele motoare.
   Înainte de relaxare: teste pentru titlu, listă, detaliu și export fără situație, intrări vechi și autorizație de salvare.
   Schimbă împreună condițiile din ChainAnalysis și useChainDraft, nu doar butonul.
   Mesaj după blur dacă niciun câmp eligibil nu conține text util. Nu cere situația dacă observația e suficientă.
5. **P5**, independent și ieftin. Am reprodus în ambele motoare „Alegerea ta nu s-a potrivit” lângă „Nu prea”
   pentru no fără categoricalNo. Folosește „Alegerea inițială” în prezentarea istorică, nu schimba eligibilitatea
   pentru tipare, exportul sau răspunsul. Verifică EN/RO și refuzul categoric, separat de răspunsurile automate vechi.

Restul: H numai dacă se poate produce în mod normal, fără scanare suplimentară la fiecare citire.
C1 înainte de C5: înlocuire explicită, fără dubluri, verifică ce se păstrează în reflecție.
U3: ignoră gestul început în exterior; B: texte distincte fără a infera severitate.
P1 și U6 necesită verificarea verbalizării înainte de schimbare (câmpul paginii are deja max).
Amână E, C3, R5 și V2 până apar dovezi de confuzie, încetinire ori export accidental. Nu toate
restanțele au fost reproduse din nou. Cele două alerte de dezvoltare #26/#29 rămân de urmărit
la următoarea versiune Workbox compatibilă, conform evaluării #155; nu s-a rulat alt audit npm.

## Performanța aplicației

Build local: 31.010/50.000 B gzip entry, 108.791/150.000 B JS inițial, 828.787/960.000 B active.
npm run test:performance: 25/25, contexte proaspete fără service worker, proxy desktop.
Istoric: mediane ms de la eveniment la două cadre, nu INP. 12 observații pe celulă, EN/RO × teme × 3.

| Înregistrări per colecție | Jurnal Chromium / WebKit | Lista exercițiilor Chromium / WebKit |
|---:|---:|---:|
|100|110 / 326|329 / 327|
|1.000|109 / 325|329 / 327|
|5.000|244 / 326|329 / 327|

La 5.000, tastarea: 25 / 16 ms mediană. Probă separată cu test:hydration:run, RO dark,
0 și 5.000 per colecție, 4/4 scenarii, trei repetări per variantă. În controlul de producție,
timp până la secțiunea recentă pregătită: 97 → 389 ms Chromium, 123 → 182 ms WebKit.
Nu este timp până la primul control utilizabil. În buildul instrumentat, la volum mare, citirea
domină decodarea. Nu aduna timpii colecțiilor paralele. Jurnalul Chromium a avut 111 ms la 5.000
în acest protocol care așteaptă încărcarea; nu atribui exclusiv randării creșterea din primul tabel.

Probă exploratorie cu jurnal gol, câte cinci cicluri/motor, clic DOM → formular + cadru:
prima deschidere 317–335 ms, revenire 13–25 ms. Importarea prealabilă a modulului ChainAnalysis
a dat 17–30 ms în WebKit, dar 327–333 ms în Chromium. Așteptarea pasivă 500 ms nu elimină diferența.
Nu e demonstrată cauza. **Experiment L:** separă întârzierile de încărcare a modulului, afișarea
fallback-ului și citirea IndexedDB. Compară încălzirea aceleiași promisiuni de rută doar la intenție,
nu încarcă tot la pornire. Acceptă numai cu câștig repetabil, fără regresie de rețea, offline sau tab vechi.
Nu introduce acum cache de sumar, virtualizare ori rescriere IndexedDB.

## Durata CI

Cinci rulări Pages reușite, pull_request, de la creare la final, fără rulări anulate, CodeQL sau alte fluxuri:
[#151](https://github.com/fabian20ro/emotid/actions/runs/52593899645) 42:31,
[#152](https://github.com/fabian20ro/emotid/actions/runs/52616819293) 42:07,
[#153](https://github.com/fabian20ro/emotid/actions/runs/52630392540) 44:34,
[#154](https://github.com/fabian20ro/emotid/actions/runs/52642601577) 43:42,
[#155](https://github.com/fabian20ro/emotid/actions/runs/52693551615) 44:38.
Mediană 43:42. Suma joburilor 448,6 min; 421,3 min în joburile de browser, inclusiv 413,6 min
strict în pasul de test (92,2%). Nu sunt minute facturate. Cele două joburi rulează simultan.
Pe #155 timpul între pornirea și terminarea jobului browser mai lung a fost 43:55; testul însuși 43:12.
R6 ar serializa pornirea pentru economii de ordinul secundelor. Nu-l recomand.

**T, pilot separat.** Același lot local de 38 teste (google-drag, google-preview, storage-boundaries,
crisis-routes), build de producție, fără retry: 1 worker ≈1,7 min, 2 workeri 52,4 s, toate verzi.
O singură pereche, ordine fixă, Mac, nu predicție pentru CI Linux. Compară pe același SHA cu două
sharduri, schimbă numai workers în .github/workflows/deploy.yml:174. Măsoară timpii pe spec,
numărul și identitatea testelor, retry, memorie și minute-runner. Întâi lot reprezentativ cu WebKit,
două taburi și stocare; apoi rulări integrale alternante pe Linux. Propun prag de adoptare:
mediană cu minimum 20% mai mică pe cel puțin trei perechi, fără teste lipsă, instabilitate nouă
sau creștere de minute-runner. Revino la un worker dacă nu trece. Nu relaxa timeout-urile,
testele de siguranță, smoke-ul sau protecția publicării.
