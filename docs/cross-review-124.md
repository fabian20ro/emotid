# Evaluare interdisciplinară după #124

25 decembrie 2026 · main 91ba5d0, același arbore ca 3d3bb24.
[Pages 51840782005](https://github.com/fabian20ro/emotid/actions/runs/51840782005):
deploy și smoke reușite; 72/72 regresii live fără retry. Acestea verifică
stocarea, exportul, Google și PWA, nu toate constatările de mai jos.

Patru agenți AI: psihologie P (B, I), UX mobil U (A, J), comportament C
(D, F), arhitectură A (C, H). E, G, K, L sunt reluări din evaluarea după
#120 (E, G, J, K). Literele sunt locale acestui raport. După propuneri,
fiecare a evaluat toate soluțiile, inclusiv proprii, fără notele celorlalți.
Prioritate 1–10: impact, frecvență estimată, risc și cost de implementare.
Media aritmetică nu reprezintă frecvențe măsurate sau consens clinic.
Validare proprie Playwright exploratorie, build local, profil sintetic
320 × 568 în Chromium EN; B și I și în WebKit RO dark, C și în RO.
Fără participanți umani sau verificări de voce.

| Propunere | P | U | C | A | Medie |
|---|---:|---:|---:|---:|---:|
| B. Descriere neutră pentru furie + anticipare | 9 | 9 | 9 | 9 | 9,00 |
| I. Clarifică ce se păstrează de pe hartă | 9 | 9 | 9 | 9 | 9,00 |
| C. Un singur contor pentru același cuvânt | 8 | 7 | 7 | 9 | 7,75 |
| E. Separă selecția respinsă de cea activă | 8 | 8 | 8 | 7 | 7,75 |
| A. Focus la dispariția punctului SVG | 7 | 8 | 7 | 8 | 7,50 |
| D. Păstrează modul de alegere a zonei corporale | 6 | 9 | 8 | 7 | 7,50 |
| J. Expune accesibil indicația „Opțional” | 7 | 8 | 7 | 7 | 7,25 |
| F. Nu propune imediat cuvântul eliminat | 6 | 8 | 8 | 6 | 7,00 |
| K. Pas anterior în exercițiul de vocabular | 6 | 9 | 7 | 5 | 6,75 |
| G. Elimină loaderul nefolosit BubbleField | 4 | 6 | 6 | 9 | 6,25 |
| H. Amână modelul somatic în Jurnal | 4 | 5 | 5 | 8 | 5,50 |
| L. Explică eligibilitatea sumarului săptămânal | 7 | 6 | 5 | 4 | 5,50 |

## Ordine recomandată și criterii de acceptare

### 1. B + I: ce sugerează aplicația și ce reține

B. Explore → Plutchik → Anger + Anticipation → Reflect. Atât înainte,
cât și după continuare apare „aggression” / „agresivitate”. Aplicația
spune că e o posibilitate, dar cuvântul poate sugera o conduită pe care
persoana nu a descris-o. În src/models/catalog/plutchik-variants.json:155
folosește „furie amestecată cu anticipare” / „anger mixed with anticipation”,
după precedentul joy + disgust. Păstrează ID-ul aggression și componentele.
Verifică vechile intrări cu eticheta canonică, fără rescrierea datelor.
Google: aceeași formulă, udm=50, aceleași reguli de acord, fără date noi;
numele din întrebare trebuie să coincidă cu previzualizarea. Nu promite
URL identic pentru o etichetă redenumită. Am parcurs cele 28 de perechi:
trust + sadness are două rezultate de păstrat; „submission” și „dominance”
merită revizie editorială separată, nu înlocuire automată.

I. Hartă → Glisoare → Alege mijlocul → prima sugestie → continuă → Gata
→ Jurnal: apare „contemplativ”, nu și poziția. Fără cuvânt se poate păstra
observația. Acesta e contractul actual, nu corupere de date:
useCheckInWorkflow.ts:161 și record-validation.ts:82. În ModelCheckInScreen,
lângă acțiune, numai când există poziție, cuvinte și salvare activă:
„În jurnal rămân cuvintele, nu și punctul de pe hartă.” / „The journal
keeps the words, not the point on the map.” Leagă prin aria-describedby.
Folosește saveSessions furnizat de CheckInFlowHost, nu reciti preferința.
Verifică deselectare, punct șters, revizuire, modul privat și reload.
Nu extinde schema în acest PR: un tab vechi poate respinge forma mixtă.

### 2. C: fidelitatea sumarului

Două Quick → Overwhelmed și o alegere Words → Bad → Stressed → Overwhelmed,
toate confirmate. Jurnal: 3 intrări, „2 cuvinte diferite”, „copleșit 2”
și „copleșit 1”. journal-evidence.ts:32 numără ID-uri. Catalogul conține
două grupuri de etichete bilingve duplicate: overwhelmed / overwhelmed_bad /
overwhelmed_fear și disappointed_disg / disappointed_sad. Verifică sensurile;
grupează numai aliasurile aprobate înainte de uniqueEmotionCount și top 6.
Nu uni arbitrar după textul unei limbi. Testează schimbarea limbii,
intrări vechi, omonime, două variante în aceeași sesiune și excluderea
respingerilor. Păstrează ID-urile, sursele și contribuțiile la valență.

### 3. A + J: accesibilitate

A. Glisoare → mijloc → o sugestie → șterge plasarea → Hartă → Tab de pe
hartă la punctul selectat → Enter: document.activeElement este BODY.
#124 acoperă butonul din rezumat, nu punctul SVG. DimensionalField.tsx:105,
:162 și :331: dacă punctul focalizat va dispărea, mută focusul pe hartă.
Verifică Enter, Space, următoarea săgeată, punct încă sugerat și mouse/touch.

J. Journal → Unpack a moment: cele trei câmpuri opționale au „Optional”
în label, dar nu în numele accesibil (ariaSnapshot). În ChainAnalysis.tsx:177
folosește aria-describedby pentru indicația vizibilă, păstrând numele
întrebării și selectorii existenți. Testează descrierea fiecărui câmp.

### 4. E + D, apoi F: revizuire

E. Piept → Căldură → moderată → două bife → Nu prea → debifează una:
2 → 0. Politica protejează refuzul, însă aspectul sugerează editare
obișnuită. În ReflectionScreen prezintă vechea alegere separat și oferă
revizuire explicită. Nu reactiva cuvinte, linkuri sau statistici implicit.
D. List → Chest → Warmth → Moderate → None → Revise my selection:
semnalul rămâne, List trece pe false. BodyCompassScreen.tsx:55: păstrează
modul în draft, nu și starea de eroare a hărții. Resetează la sesiune nouă.
F. Words → Happy → Choose Happy as the answer → Happy → Remove Happy.
Rămâne „Continue with Happy”; o nouă apăsare salvează Happy, nu eliminarea
în sine. WordLadderScreen.tsx:113: retrage CTA dacă ramura curentă coincide
cu selecția eliminată; testează și eliminarea altui cuvânt fără pierderea
ramurii curente. Decizie UX, nu defect de stocare.

### 5. G + H: performanță măsurată

G. Cache Storage conține BubbleField (6.385 octeți necomprimați).
Words solicită WordLadderScreen, nu BubbleField. Doar affect și plutchik
folosesc vizualizarea generică în features/check-in/registry.tsx. Elimină
loaderul WHEEL din models/registry.ts:31 și actualizează registry.test.ts,
nu modelul WHEEL. Verifică manifestul, cache-ul, deschiderea offline și
update-ul PWA. Mută G înainte dacă bugetul devine blocant: #124 are
48.231/50.000 entry gzip și 957.047/960.000 total. Nu presupune economie netă.

H. Cu service worker blocat, Jurnal gol cere modulul somatic de 16.632
octeți necomprimați. Import static JournalScreen.tsx:7 pentru un rezumat
afișat doar la evidence.somatic. Nu atribui și chunk-ul comun modelului.
Încarcă secțiunea la nevoie numai dacă măsurătorile justifică; compară
profil gol, trei observații corporale, schimbarea limbii și offline.

### 6. K și L: decizii secundare

K. Practică → Nu știu încă → Continuă → Înapoi → redeschidere: 2/5 revine
la 1/5. Oferă pas anterior local fără a schimba funcția de ieșire sau a
persista exercițiul. L. Trei Happy din Words dau Happy 3, fără sumar pe
7 zile. Corect după regula de eligibilitate din journal-evidence.ts.
Explică pragul în context dacă e nevoie, fără a inventa valențe.

Pentru fiecare PR: test roșu pe cazul reprodus, remediu minim, control
negativ, EN/RO × light/dark Chromium și WebKit, npm run check și bugete.
