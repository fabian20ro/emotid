# Evaluare interdisciplinară după #126

26 decembrie 2026 · main 3b05545, același arbore ca 28c16fb.
[Pages și smoke](https://github.com/fabian20ro/emotid/actions/runs/51893081018) verzi.
72/72 regresii live în 4,6 minute. Suita nu acoperă cursa de la A.

Patru agenți AI: psihologie P (C, H), UX mobil U (B, F), comportament
Co (D, E), arhitectură Ar (A, G). I–L reluate din #124. Litere locale.
Întâi propuneri independente, apoi fiecare a notat toate opțiunile, inclusiv
propriile propuneri, fără notele celorlalți. Pentru H am exclus schimbarea
interogării Google înainte de vot. Prioritate 1–10: impact, frecvență
estimată, risc și cost. Media nu măsoară prevalența sau efecte clinice.

| Propunere | P | U | Co | Ar | Medie |
|---|---:|---:|---:|---:|---:|
| K. Separă alegerea respinsă de cea activă | 9 | 9 | 10 | 9 | 9,25 |
| B. Nu plasa punctul la scroll pe hartă | 8 | 10 | 9 | 9 | 9,00 |
| A. Verifică revizia editărilor înainte de export | 9 | 8 | 8 | 10 | 8,75 |
| C. Fără calificative comparative la sugestiile corporale | 10 | 7 | 8 | 7 | 8,00 |
| D. Explică trecerea de la Toate la bife | 8 | 8 | 8 | 8 | 8,00 |
| F. Focus la salvarea eșuată a exercițiului | 7 | 8 | 8 | 8 | 7,75 |
| E. Semnalează anularea pasului mic la editare | 7 | 8 | 7 | 7 | 7,25 |
| J. Descriere accesibilă pentru Opțional | 7 | 8 | 7 | 7 | 7,25 |
| I. Focus la dispariția markerului SVG | 7 | 7 | 7 | 7 | 7,00 |
| L. Elimină loaderul nefolosit BubbleField | 2 | 5 | 3 | 8 | 4,50 |
| G. Citire punctuală după două editări ale aceleiași intrări | 3 | 4 | 4 | 6 | 4,25 |
| H. Mai mult context lângă Google la acord parțial | 3 | 5 | 5 | 4 | 4,25 |

## Dovezi și ordine recomandată

Playwright exploratoriu pe build local, Chromium 320×568 EN light, date
sintetice. A și în WebKit. Fără participanți, cititor de ecran sau telefon
fizic. Comportamentele observate sunt distincte de riscurile interpretate.

### 1. K + D: ce am ales, ce am respins

Corp → Piept → Căldură → moderată. Două bife → Not really → debifez
una: 2 → 0. Refuzul trebuie protejat; bifele rămase sugerează însă că
editarea este obișnuită. Separat, All lasă zero bife; prima bifă schimbă
întrebarea și restrânge acordul la un cuvânt. Nu e o pierdere demonstrată
din stocare. În ReflectionScreen.tsx:149–172,470 prezintă selecția
respinsă ca rezumat, cu revizuire explicită; după All indică efectul
bifelor. Refuzul rămâne salvat până la alegerea explicită. Nu reactiva
implicit Google, sumarul sau pașii. Testează și Some, Back, reload,
istoric și export. Evită un al doilea model de stare.

### 2. B + I: harta

Glisare verticală în grafic, Chromium CDP touch: trei pointermove urmate
de pointercancel, fără click, au produs o plasare. În DimensionalField.tsx
tratează separat tap confirmat, scroll și drag intenționat; nu dezactiva
scroll-ul. Testează hartă goală și plasare preexistentă, fără salt la sugestii.
Separat: ArrowRight → sugestie → Clear placement → focus pe hartă → Tab
→ Enter pe marker: focus BODY. Dacă markerul dispare, revino pe hartă.
Acoperă Space, săgeata următoare, marker încă vizibil, mouse și touch.

### 3. A: export coerent între taburi

Tab scriitor: Quick anxiety. În celălalt tab suspendă livrarea citirii
finalizate a sesiunilor cu e2e/held-reads.ts. Salvează Not really în primul
tab, apoi deblochează exportul. Primul JSON nu include reflectionAnswer;
următorul are no pentru același ID. Reprodus și în WebKit cu BroadcastChannel
oprit în cititor. Este o copie mai veche la descărcare, nu o transmitere
externă și nu o pierdere în jurnal. În guarded-store.ts:212–227 verifică
și EDIT.revision în tranzacțiile existente, nu contorul local. Refolosește
eroarea de export schimbat. Verifică și crearea, ștergerea, resetarea,
lipsa notificărilor și retry. Nu promite atomicitate între baze separate.

### 4. C + E: ce sugerează corpul și ce se schimbă la editare

Piept → Tensiune: mild → possible match, moderate → closer match pentru
anxiety. Intensitatea nu este acordul utilizatorului. Elimină comparația
din prezentare, fără schimbări de scor, ordine sau reguli de siguranță.
Cu o bifă → Yes → Explore further → Try one small step → Write down →
Back de două ori, avertismentul despre pasul nesalvat dispare la a doua
bifă. Explică anularea doar când exista un pas; nu păstra pasul invalid.

### 5. F + J: exercițiul din jurnal

Unpack a moment → completează situația → Enter pe Save. Eroarea imediată
de deschidere a păstrat focusul; abort de tranzacție cu notificare întârziată
300 ms a lăsat BODY. În ChainAnalysis.tsx restaurează focusul pe Save
doar dacă s-a pierdut, fără a-l fura. Verifică retry. Cele trei texte
Optional apar separat în arbore, nu în numele câmpurilor. Asociază-le
prin aria-describedby și testează descrierile, nu pronunția.

### Condiționat, nu acum

L: BubbleField apare în dist/sw.js, 6.385 bytes necomprimați; buget rămas
2.476 bytes. Dacă un PR depășește bugetul, investighează loaderul înainte
de a crește plafonul. Măsoară diferența netă și testează PWA offline/update.
G: guarded-store.ts:149 recitește tot la o diferență de peste o revizie.
Nu optimiza fără benchmark pe istoric mare și control cu ID-uri diferite.
H: avertismentul aiPartialFit există deja. Păstrează formula, udm=50,
previzualizarea și consimțământul. Nu adăuga text fără dovadă de confuzie.

Rămân secundare din #124, nereevaluate aici: modul List la revizuirea
corpului, CTA după eliminarea cuvântului, încărcarea modelului somatic,
pasul anterior în practică și pragul sumarului săptămânal.

Fiecare PR: repro roșu, remediu minim, control negativ, npm run check,
buget neschimbat, Playwright Chromium/WebKit EN/RO × light/dark.
