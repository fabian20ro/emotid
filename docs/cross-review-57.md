# Evaluare încrucișată după #57

18 decembrie 2026 · `bb238d1` · evaluare euristică, nu studiu clinic sau cu participanți.

Patru agenți AI cu roluri distincte au propus independent câte două schimbări.
După închiderea rundei, fiecare a primit aceeași listă A–H fără atribuiri sau
notele colegilor. Fiecare și-a evaluat și propriile propuneri. Autorii își pot
recunoaște ideile; nu este o evaluare oarbă. Note întregi pentru prioritatea
implementării acum: impact, dovezi, cost și risc. 1 = de evitat, 5 = util dar
amânabil, 8 = prioritate mare, 10 = urgent. Media aritmetică include toate cele
patru note. Egalitățile rămân; ordinea de lucru e o recomandare separată.

| Loc | Schimbare | Autor | Psihologie | UX | Comportament | Arhitectură | Medie |
|---:|---|---|---:|---:|---:|---:|---:|
| 1 | B. „Parțial” pentru grup, nu pentru fiecare cuvânt | Psihologie | 8 | 8 | 9 | 9 | 8,50 |
| 2 | A. Focus între pașii corporali | UX | 8 | 9 | 8 | 8 | 8,25 |
| 2 | E. Acțiunea enumeră toate cuvintele | UX | 8 | 9 | 8 | 8 | 8,25 |
| 2 | H. Continuare fără salvare | Comportament | 9 | 8 | 8 | 8 | 8,25 |
| 5 | C. Reîncercare reală IndexedDB | Arhitectură | 7 | 8 | 8 | 8 | 7,75 |
| 5 | D. Ultima reflecție doar la cerere | Comportament | 9 | 8 | 7 | 7 | 7,75 |
| 5 | G. Retragerea răspunsului | Psihologie | 8 | 7 | 9 | 7 | 7,75 |
| 8 | F. Sincronizare adăugări și editări | Arhitectură | 5 | 5 | 5 | 5 | 5,00 |

## Verificare și ordine de lucru

Am verificat independent în Chromium și WebKit, în engleză, cu profiluri
temporare și date sintetice. A, B, D, E, G, H pe Pages la 393 × 742; C și F
pe build local. Probele exploratorii nu fac parte din matricea de regresie.
Nu am măsurat frecvența, reacțiile oamenilor sau vorbirea nativă.

### 1. B: jurnal fidel răspunsului

Piept → căldură → moderat → patru sugestii → zero bifate → „Parțial”.
Detaliul listează toate patru la „Words that partly fit”. Utilizatorul a
evaluat ansamblul, fără să precizeze care cuvânt i se potrivește.
[Detaliu](../src/screens/SessionDetailScreen.tsx#L71) ·
[politica rezultatelor](../src/data/session-policy.ts#L20).

Primul PR: test eșuat pentru acest traseu. Afișează „Sugestii inițiale” și
separat „Potrivire cu ansamblul: parțială”. Verifică și rezumatele Astăzi /
Jurnal. Cu o bifă, calificativul aparține numai selecției; cu o singură
sugestie sau cuvinte numite direct, păstrează semantica actuală. Testează
după reload, inclusiv date vechi. Fără rescrierea istoricului, modificarea
statisticilor sau activarea Google pentru grupul neconfirmat.

### 2. E: ce se finalizează

După alegerea Happy și deschiderea ramurii Sad, „Continue with Sad” a
salvat Happy și Sad. [Acțiunea](../src/screens/WordLadderScreen.tsx#L119)
și [eticheta](../src/screens/WordLadderScreen.tsx#L171) folosesc informații
diferite. Derivă ambele din aceeași selecție, fără duplicate. Verifică
numele accesibil, ordinea, cuvinte lungi și rezultatul salvat la 320 și
393 px. Prioritar între egalități: alegerea precedă salvarea automată.

### 3. H și A: Body Compass

- **H.** Piept → presiune → ușor, salvare oprită: „Keep this body observation”
  duce la „This reflection will not be kept”. [Acțiune](../src/screens/BodyCompassScreen.tsx#L238).
  Diferențiază continuarea fără salvare de abandon înainte de apăsare.
  Verifică ambele preferințe după reload. Nu promite succesul scrierii.
- **A.** La alegerea zonei și a senzației, focusul a rămas pe BODY în
  ambele motoare. [Transferul actual](../src/screens/BodyCompassScreen.tsx#L53)
  tratează revenirea la regiune. Mută focusul pe titlul vizibil al pasului,
  testează înainte, înapoi și Tab. Păstrează revenirea la semnal după editare.
  Același traseu pentru H și A, teste distincte; evită anunțurile duble.

### 4. C, G și D: aceeași medie, compromisuri diferite

- **C.** Am injectat o singură excepție temporară la prima deschidere a
  bazei de reflecții. După „Try saving again”, o singură apelare totală
  a deschiderii, eroarea persistă. [Conexiune](../src/data/guarded-store.ts#L20).
  Eliberează doar promisiunea respinsă recuperabilă. Testează și eroarea
  asincronă, apeluri simultane, upgrade blocat și invalidarea la ștergere.
  Fără buclă automată. Prima alegere tehnică la egalitate.
- **G.** După două apăsări pe Yes, aria-pressed rămâne true.
  [Răspuns](../src/screens/ReflectionScreen.tsx#L141). Permite retragerea
  fără a pierde cuvintele bifate. Testează toate răspunsurile, salvarea
  întârziată, jurnalul, statisticile și accesul Google. Risc: retragere
  accidentală; starea trebuie să fie clară vizual și accesibil.
- **D.** După reload cu salvarea oprită, Astăzi arată cuvinte din ultima
  reflecție păstrată. [Rezumat](../src/screens/TodayScreen.tsx#L106).
  Oprirea salvării nu înseamnă ascunderea istoricului. Psihologia favorizează
  discreția (9); comportamentul și arhitectura penalizează pasul suplimentar
  (7). Decide explicit dacă rezumatul devine restrâns la fiecare revenire.
  Dacă da: text absent din DOM până la deschidere, acces cu tastatura,
  fără preferință nouă sau modificarea datelor.

### 5. F: amână sincronizarea completă

În două taburi, o salvare în B a lăsat Jurnalul din A gol; după reload a
apărut. O editare ulterioară în B a lăsat detaliul din A fără „Yes” până
la următorul reload. [Cache](../src/hooks/useHistoryRecords.ts#L28) ·
[revizia ștergerilor](../src/data/guarded-store.ts#L104). Nu este pierdere
de date. Unanimitate 5/10: beneficiul nu justifică încă riscul de concurență.
Dacă devine prioritar, verifică un marcaj atomic la revenire; fără citire
integrală când nu există modificări, fără suprascrierea ciornelor și fără
regresii la ștergere. Măsoară înainte de a introduce o abstracție.

Pentru fiecare intervenție: test de reproducere, schimbare minimă, EN/RO ×
ambele teme, Chromium/WebKit, [verificările proiectului](release-quality-gates.md).
Nicio implementare de produs inclusă în această evaluare.
