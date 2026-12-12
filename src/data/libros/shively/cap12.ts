import type { Capitulo } from '../tipos';

// Shively, «Introducción a la Geometría Moderna», capítulo 12 (págs. impresas 153–172; del PDF 145–164).
// Las páginas de este archivo son las del PDF (la impresa es la del PDF + 8). La pág. 165 del PDF
// es la bibliografía del libro (no se explica aquí).
const capitulo: Capitulo = {
  id: 'c12',
  num: 'Capítulo 12',
  titulo: 'Teoremas y problemas selectos',
  pagina: 145,
  explicacion: String.raw`Capítulo de cierre con teoremas y problemas importantes, muchos demostrados con las herramientas de los capítulos anteriores (inversión, involución, centros de similitud, polos y polares, Menelao). Recorre el **problema de las bisectrices** (bisectrices iguales ⇒ isósceles), el **teorema de Stewart**, la **distancia entre incentro y circuncentro** (Euler), el **teorema de Miquel** y sus consecuencias (cuadrilátero completo, recta de Simson), el **teorema de Carnot**, el **problema de Apolonio** (solución de Gergonne), las **cadenas de Steiner**, el **árbelos** y la **circunferencia de Spieker**. Termina con quince ejercicios del capítulo y cien **ejercicios suplementarios variados**.`,
  temas: [
    {
      id: 'c12-s1',
      titulo: '12.1 El problema de las bisectrices de los ángulos',
      pagina: 145,
      temarioId: 'geo_moderna_1:2',
      explicacion: String.raw`Es el recíproco de un teorema que cualquier principiante demuestra con facilidad, pero su prueba es más difícil de lo que parece. El libro da una prueba simple por el **método indirecto**.

**Teorema.** *Si las bisectrices de dos ángulos interiores de un triángulo son iguales, el triángulo es isósceles.*

**Prueba (Fig. 110).** En $ABC$ sean iguales las bisectrices $BM$ y $CN$ de los ángulos $CBA$ y $ACB$, y supóngase $\angle CBA > \angle ACB$. Entonces $\angle CBM > \angle NCB$, de donde $CM > BN$.

Se trazan $BL$ y $CL$ paralelas a $NC$ y $NB$ y se dibuja $ML$. Así $BL = NC = BM$, y los ángulos $MLB$ y $BML$ son iguales. Como $LC = BN$, se tiene $CM > LC$ y $\angle CLM > \angle LMC$; sumando, $\angle CLB > \angle BMC$, de donde $\angle BNC > \angle BMC$. Comparando los ángulos de los triángulos $BON$ y $MOC$ ($O$ es el punto donde se cortan las bisectrices), esta desigualdad lleva a $\angle MBA < \angle ACN$, lo que **contradice** la suposición. Del mismo modo se llega a contradicción suponiendo el primer ángulo menor que el segundo. Luego son iguales y el triángulo es isósceles.`,
    },
    {
      id: 'c12-s2',
      titulo: '12.2 Teorema de Stewart',
      pagina: 146,
      temarioId: 'geo_moderna_1:4',
      explicacion: String.raw`**Teorema.** *Si $a, b, c$ son las longitudes de los lados $BC, CA, AB$ del triángulo $ABC$, $D$ es un punto de $BC$ con $BD = p$, $DC = q$, y $x = AD$, entonces*
$$a x^2 = p b^2 + q c^2 - a p q.$$

**Prueba (Fig. 111).** Por la ley de los cosenos en $ABD$ y $ADC$:
$$c^2 = x^2 + p^2 - 2xp\cos ADB,\qquad b^2 = x^2 + q^2 + 2xq\cos ADB.$$
Multiplicando la primera por $q$ y la segunda por $p$ (para que se cancele el coseno), sumando y usando $p + q = a$ se obtiene la fórmula.

El teorema da la longitud de $AD$ cuando se conoce la razón en que $D$ divide a $BC$ (con sus signos). En particular, permite hallar las **medianas**, las **simedianas** y las **bisectrices** de un triángulo.

**Otra prueba de 12.1.** Si $AD$ biseca el ángulo $A$, entonces $p = \frac{ac}{b+c}$ y $q = \frac{ab}{b+c}$, y Stewart da
$$\overline{AD}^2 = bc\left[1 - \frac{a^2}{(b+c)^2}\right];$$
análogamente, el cuadrado de la bisectriz de $B$ es $ca\left[1 - \frac{b^2}{(c+a)^2}\right]$. Igualando ambas expresiones, la ecuación se reduce a $(a-b)\cdot f(a,b,c) = 0$, donde $f$ tiene solo términos positivos; luego $a = b$.`,
    },
    {
      id: 'c12-s3',
      titulo: '12.3 Distancia entre los centros del incírculo y el circuncírculo',
      pagina: 146,
      temarioId: 'opt_BI_6:2',
      explicacion: String.raw`Sean $I$ y $O$ el incentro y el circuncentro de $ABC$; $D, E, F$ los puntos de tangencia de la circunferencia inscrita con $BC, CA, AB$; $r$ y $R$ los radios inscrito y circunscrito; $d$ la distancia entre los centros, y $P, Q$ los puntos donde la recta $IO$ corta la circunscrita (Fig. 112).

**Idea: invertir respecto al incírculo.** El vértice $A$ se invierte en $A'$, punto medio de $EF$ (y lo mismo para $B$ y $C$). Así la circunferencia circunscrita se transforma en la **circunferencia de los nueve puntos del triángulo $DEF$**, cuyo diámetro es $r$. Los inversos $P', Q'$ de $P, Q$ forman un diámetro de esa circunferencia, y
$$IP' = \frac{r^2}{IP} = \frac{r^2}{R-d},\qquad IQ' = \frac{r^2}{IQ} = \frac{r^2}{R+d}.$$
Sumando (con los signos debidos), $IP' + IQ' = r$, que es el resultado, debido a **Euler**:

**Teorema.** *Los radios $r$ y $R$ de las circunferencias inscrita y circunscrita y la distancia $d$ entre sus centros cumplen*
$$\frac1r = \frac1{R-d} + \frac1{R+d}.$$`,
    },
    {
      id: 'c12-s4',
      titulo: '12.4 Teorema de Miquel',
      pagina: 147,
      temarioId: 'geo_moderna_1:5',
      explicacion: String.raw`**Teorema.** *Si $D, E, F$ son tres puntos cualesquiera de los lados $BC, CA, AB$ del triángulo $ABC$, las circunferencias que pasan por las ternas $B, D, F$; $C, E, D$; $A, F, E$ tienen un punto en común.*

Primero se prueba un

**Lema.** *Si por un punto cualquiera del plano de un triángulo de lados $a, b, c$ se trazan rectas $p, q, r$ tales que $p$ y $b$ sean antiparalelas respecto a $a$ y $q$, y $p$ y $c$ sean antiparalelas respecto a $a$ y $r$, entonces $q$ y $c$ son antiparalelas respecto a $b$ y $r$.*

Como el antiparalelismo depende solo de las direcciones, se puede tomar el punto de intersección $O$ de $p, q, r$ dentro del triángulo (Fig. 113), con $OD, OE, OF$ como $p, q, r$. Del antiparalelismo dado,
$$\angle DOE = 180^\circ - C,\qquad \angle FOD = 180^\circ - B,$$
y de ahí $\angle EOF = 180^\circ - A$, así que $q$ y $c$ son antiparalelas respecto a $r$ y $b$.

**Prueba del teorema.** Sea $O$ el punto común de las circunferencias por $B, D, F$ y por $C, E, D$. El lema garantiza que $OF$ y $EA$ son antiparalelas respecto a $OE$ y $FA$; por lo tanto $A, F, E, O$ son concíclicos.

**Nombres.** $O$ es el **punto de Miquel** de la terna $D, E, F$ respecto a $ABC$; cuando $D, E, F$ no son colineales, $DEF$ es el **triángulo de Miquel** de $O$, y las tres circunferencias son las **circunferencias de Miquel** de $D, E, F$. Las consecuencias del teorema son numerosas.`,
    },
    {
      id: 'c12-s5',
      titulo: '12.5 Cuadrilátero completo y la línea de Simson',
      pagina: 148,
      temarioId: 'geo_moderna_1:5',
      explicacion: String.raw`Dos teoremas del capítulo 5 resultan **corolarios del teorema de Miquel**.

**Teorema (sección 5.11).** *Las circunferencias circunscritas a los cuatro triángulos formados por los lados de un cuadrilátero completo, tomados de tres en tres, tienen un punto en común.*

Sean las cuatro rectas del cuadrilátero y $O$ el punto de Miquel de la terna colineal $D, E, F$ respecto a $ABC$ (Fig. 114). Considerando también el triángulo $FBD$ y la terna $C, E, A$, dos de cuyas circunferencias de Miquel pasan por $O$, la tercera (la que pasa por $A, B, C$) también pasa por $O$.

**Teorema (sección 5.8, recta de Simson).** *Si desde cualquier punto de la circunferencia circunscrita a un triángulo se bajan perpendiculares a los tres lados, los pies están en una recta.*

Sea $O$ en la circunscrita de $ABC$, $D, E, F$ los pies de las perpendiculares y $EF$ que corta $BC$ en $D'$ (Fig. 115). Las cuatro circunferencias de los triángulos del cuadrilátero completo de lados $AB, BC, CA, FD'$ pasan por $O$, y una de ellas es la circunscrita a $CED'$. Pero también $O, E, D, C$ son concíclicos. Las dos circunferencias que tienen en común $O, C, E$ coinciden, así que $D'$ coincide con $D$ y los puntos $D, E, F$ son colineales.`,
    },
    {
      id: 'c12-s6',
      titulo: '12.6 Teorema de Carnot',
      pagina: 149,
      temarioId: 'opt_BI_6:4',
      explicacion: String.raw`**Teorema.** *Si una circunferencia corta los lados $BC, CA, AB$ del triángulo $ABC$ en $D, D'$; $E, E'$; $F, F'$, respectivamente, entonces*
$$\frac{AF}{FB}\cdot\frac{BD}{DC}\cdot\frac{CE}{EA}\cdot\frac{AF'}{F'B}\cdot\frac{BD'}{D'C}\cdot\frac{CE'}{E'A} = 1.$$

**Prueba (Fig. 116).** Sean $G$ y $G'$ los puntos donde $DE$ y $D'E'$ cortan a $AB$. Por **Menelao** en $ABC$ con las transversales $EG$ y $E'G'$:
$$\frac{AG}{GB}\cdot\frac{BD}{DC}\cdot\frac{CE}{EA} = -1,\qquad \frac{AG'}{G'B}\cdot\frac{BD'}{D'C}\cdot\frac{CE'}{E'A} = -1.$$
Además, $AB$ es una transversal que corta los lados del cuadrángulo inscrito $DED'E'$ y la circunferencia en puntos en **involución** (sección 10.9), de donde
$$\{ABF'G'\} = \{BAFG\} = \{ABGF\},$$
es decir,
$$\frac{AF}{FB}\cdot\frac{AF'}{F'B} = \frac{AG}{GB}\cdot\frac{AG'}{G'B}.$$
Multiplicando las dos ecuaciones de Menelao y usando esta relación se obtiene el teorema.

**Aplicación: hexágono de Pascal (sección 9.6).** En el hexágono inscrito $ABCDEF$ cuyos lados se cortan como en la Fig. 117, se quiere probar que $P, Q, R$ son colineales. El libro no da los detalles: se aplica sucesivamente Menelao al triángulo $LMN$ con las transversales $PDE$, $QCB$ y $RFA$, se multiplican las ecuaciones, se simplifica con el teorema de Carnot y se interpretan los resultados.`,
    },
    {
      id: 'c12-s7',
      titulo: '12.7 El problema de Apolonio',
      pagina: 151,
      temarioId: 'opt_BI_6:3',
      explicacion: String.raw`Ya se dio una solución (sección 9.11, ejercicio 10). Por su interés histórico se da otra, muy conocida, de **Gergonne**, aplicable cuando **los centros de las tres circunferencias no son colineales**.

**Contactos semejantes.** Si una circunferencia es tangente a otras dos, los puntos de contacto son **antihomólogos** respecto a uno de los centros de similitud de las dos. Se dice que el contacto es **semejante** o **no semejante** según sean antihomólogos respecto al centro de similitud externo o interno. Una circunferencia que contiene a ambas, o a ninguna, tiene contactos semejantes con ellas; si contiene a una y no a la otra, los contactos son no semejantes.

**La solución (Fig. 118).** Sean $A, B, C$ las circunferencias dadas, exteriores entre sí, y $P, P'$ las dos circunferencias con contacto semejante con cada par. Sean $D, E, F$ los centros de similitud externos de $B, C$; $C, A$; $A, B$. Por el recíproco de Menelao en el triángulo de los centros, $D, E, F$ están en una recta, que es el **eje radical** de $P$ y $P'$: si $B_1, C_1$ y $B'_1, C'_1$ son los contactos de $B$ y $C$ con $P$ y $P'$, entonces $DB_1\cdot DC_1 = DB'_1\cdot DC'_1$, así que $D$ tiene igual potencia respecto a $P$ y $P'$, y lo mismo $E$ y $F$.

La circunferencia $C$ tiene contactos no semejantes con $P$ y $P'$, así que $C_1C'_1$ pasa por el centro de similitud interno de $P$ y $P'$; lo mismo ocurre con las rectas de contactos de $B$ y de $A$, y ese punto común es el **centro radical** de $A, B, C$.

Como las tangentes a dos circunferencias en puntos antihomólogos se cortan en su eje radical, las tangentes a $C$ en $C_1$ y $C'_1$ se cortan sobre la recta $DF$; así el **polo** de $DF$ respecto a $C$ está en $C_1C'_1$. (El texto del libro dice que $C_1C'_1$ es «la polar de $F$ respecto a la circunferencia $C$»; lo que se usa es que el polo de $DF$ está en esa recta.) Por eso los puntos donde $P$ y $P'$ tocan a $C$ son las intersecciones de $C$ con la recta que une el polo de $DF$ respecto a $C$ con el centro radical de las tres circunferencias. Igual se hallan los contactos con las otras dos, y se dibujan $P$ y $P'$.

Los centros de similitud están de tres en tres en **cuatro rectas**; repitiendo el proceso con cada una se obtienen las demás circunferencias tangentes, por pares, cuando existen. Qué pares existen depende de si las rectas que unen el centro radical con los tres polos de la recta correspondiente cortan las circunferencias respectivas.`,
    },
    {
      id: 'c12-s8',
      titulo: '12.8 Cadena de Steiner de circunferencias',
      pagina: 153,
      temarioId: 'opt_BI_6:2',
      explicacion: String.raw`**Definición.** Una serie finita de circunferencias, cada una tangente a dos circunferencias fijas que no se cortan y tangente además a otras dos de la serie, es una **cadena de Steiner de circunferencias**; se dice que las dos circunferencias fijas tienen una cadena de Steiner.

Sean $c_1, \dots, c_n$ los miembros, tangentes a $C_1$ y $C_2$, con $c_i$ tangente a $c_{i-1}$ y $c_{i+1}$ ($c_0 = c_n$, $c_{n+1} = c_1$). Existe una inversión (I) que lleva $C_1$ y $C_2$ a dos **circunferencias concéntricas** desiguales $C'_1$, $C'_2$ de centro $O$. Las $c_i$ pasan a una serie de **circunferencias iguales** $c'_i$ en la corona entre $C'_1$ y $C'_2$, con la misma tangencia con sus vecinas: es la **cadena de Steiner asociada**.

Las circunferencias de la cadena asociada pueden **girarse** cíclicamente dentro de la corona de infinitas formas; invirtiendo cada nueva posición con (I) se obtiene otra cadena de Steiner para $C_1$ y $C_2$. De ahí el

**Teorema.** *Si dos circunferencias tienen una cadena de Steiner, tienen un número infinito, todas con el mismo número de circunferencias.*

Si las $n$ circunferencias $c'_i$ rodean $p$ veces la corona, cada una subtiende en $O$ el ángulo $\frac{2\pi p}{n}$. Al aplicar (I), $C'_1$ y $C'_2$ vuelven a $C_1$ y $C_2$, que determinan un **grupo coaxial** cuyos puntos límite son el centro de inversión $L$ y el inverso $L'$ de $O$ (Fig. 119). Las rectas por $O$ tangentes a las $c'_i$ se transforman en circunferencias tangentes a las $c_i$ en sus puntos de contacto con las vecinas, que pasan por $L$ y $L'$, son ortogonales a $C_1$ y $C_2$, y dos adyacentes se cortan con ángulo $\frac{2\pi p}{n}$.

Si $r_1, r_2$ son los radios de las concéntricas de la cadena asociada y las $n$ circunferencias rodean la corona $p$ veces,
$$\operatorname{sen}\frac{\pi p}{n} = \frac{r_2 - r_1}{r_2 + r_1}.$$`,
    },
    {
      id: 'c12-s9',
      titulo: '12.9 El árbelos',
      pagina: 154,
      temarioId: 'geo_moderna_1:3',
      explicacion: String.raw`Sea $C$ un punto del segmento $AB$ entre $A$ y $B$; se trazan, del mismo lado de $AB$, semicircunferencias de diámetros $AB$, $AC$, $CB$. La figura limitada por ellas es un **árbelos** o **navaja de zapatero**, nombre dado por **Arquímedes**, que estudió sus propiedades (Fig. 120).

Sean $r, r_1, r_2$ los radios de las semicircunferencias sobre $AB$, $AC$, $CB$. La perpendicular a $AB$ por $C$ corta la mayor en $D$; $E$ y $F$ son los contactos de la tangente común directa a las semicircunferencias sobre $AC$ y $CB$. Se verifican fácilmente:

- **(a)** el perímetro del árbelos es igual a la circunferencia de diámetro $AB$;
- **(b)** el área del árbelos es igual al área del círculo de diámetro $CD$;
- **(c)** $EF = CD$, y estos segmentos se bisecan en $H$; $ECFD$ es un rectángulo y el centro de su circunferencia circunscrita es $H$;
- **(d)** $A, E, D$ son colineales, y también $B, F, D$.

Y se prueba:

- **(e)** *Si se dibuja una circunferencia tangente a $CD$ y a las semicircunferencias de diámetros $AB$ y $AC$, y otra tangente a $CD$ y a las de diámetros $AB$ y $CB$, estas dos circunferencias son iguales.*

La primera toca $CD$ en $P$, la semicircunferencia $AC$ en $Q$ y la $AB$ en $R$; $SP$ es su diámetro por $P$ (Fig. 121). Se demuestra que las ternas $A, Q, P$; $A, S, R$; $B, P, R$ y $C, Q, S$ son colineales, y que si $T$ es la intersección de $AS$ y $CD$, las rectas $BT$ y $CS$ son paralelas. De ahí
$$\frac{SP}{AC} = \frac{ST}{AT} = \frac{CB}{AB}.$$
De la proporción, $SP = \dfrac{AC\cdot CB}{AB} = \dfrac{2r_1 r_2}{r}$; el libro imprime $SP = \dfrac{r_1 r_2}{r}$, que es el radio de esa circunferencia y no su diámetro (probable errata). Por simetría, el diámetro de la otra circunferencia tiene la misma longitud.

- **(f)** $RB$ y $AB$ son antiparalelas respecto a $CD$ y $AR$, y $A, R, P, C$ son concíclicos.
- **(g)** $B$ tiene igual potencia respecto a las circunferencias de diámetros $SP$ y $AC$; por eso la tangente común a ellas en $Q$ pasa por $B$.`,
    },
    {
      id: 'c12-s10',
      titulo: '12.10 La circunferencia de Spieker',
      pagina: 156,
      temarioId: 'geo_moderna_1:5',
      explicacion: String.raw`Análoga en varios sentidos a la circunferencia de los nueve puntos (sección 5.5): la **circunferencia de Spieker** es la **circunferencia inscrita al triángulo cuyos vértices son los puntos medios** de los lados de un triángulo dado. Su diámetro es la mitad del del incírculo.

**Notación (Fig. 122).** Las usuales para vértices, puntos medios de los lados, pies de las alturas, área $\Delta$, ortocentro, circuncentro, incentro $I$ y punto mediano $G$; $s$ es el semiperímetro. $S$ es el centro de la circunferencia de Spieker; $X$ y $X'$ son los puntos donde $BC$ toca la inscrita y la excrita tangente al lado $BC$; $T$ es el **punto de Nagel** (ejercicio 10, pág. 59); $D$ es el pie de la altura desde $A$ y $L$ el punto medio de $BC$. Se usan:

- **(a)** $BX = X'C = s - b$; $BX' = s - c$; $XL = \dfrac{b-c}{2}$. (El libro imprime $BD = X'C$; como en (c) se usa $BD = c\cos B$, debe leerse $BX$.)
- **(b)** $IX = \dfrac{\Delta}{s}$; $AD = \dfrac{2\Delta}{a}$.
- **(c)** $DX' = BX' - BD = s - c - c\cos B = \dfrac{s(b-c)}{a}$.
- **(d)** $AX' = \dfrac sa\cdot AT$ (Menelao en $ABX'$ con la transversal $CT$).

De (a), (b), (c), $IX : XL = AD : DX'$, así que los triángulos rectángulos $IXL$ y $ADX'$ son semejantes: $IL \parallel AX'$ y, por (b) y (d), $AT = 2IL$. Entonces $ILG$ y $TAG$ son semejantes, $I, G, T$ son colineales y $GT = 2IG$.

Si $S'$ es el punto medio de $IT$, por la semejanza de $LS'G$ y $AIG$, $LS' \parallel AI$, de modo que $LS'$ biseca el ángulo $MLN$; por tanto $S'$ coincide con $S$.

**Teorema.** *El punto de Nagel, el punto mediano, el centro de la circunferencia de Spieker y el incentro de un triángulo son colineales y están separados armónicamente; más aún, el punto de Nagel y el punto mediano son los centros de homotecia de la circunferencia de Spieker y de la circunferencia inscrita.*

Si $P, Q, R$ son los puntos medios de $AT, BT, CT$, el triángulo $PQR$ es homotético a $ABC$ en razón $1:2$ con centro $N$ (así dice el libro). Los triángulos $PQR$ y $LMN$ son congruentes y ambos están circunscritos a la circunferencia de Spieker. También se puede mostrar que $AT$ pasa por el punto de tangencia de $MN$ con la circunferencia de Spieker, que $TX$ pasa por el punto donde esta toca a $QR$, y que esos puntos de tangencia son colineales con $S$. La analogía con la circunferencia de los nueve puntos es evidente.`,
    },
    {
      id: 'c12-ej',
      titulo: 'Ejercicios',
      pagina: 157,
      explicacion: String.raw`Quince ejercicios. Piden:

1. Probar el teorema de Carnot solo con teoremas conocidos por Euclides.
2. Hallar medianas y simedianas en función de los lados.
3. Mostrar que los centros de un conjunto de circunferencias de Miquel son vértices de un triángulo semejante al dado.
4. Construir un árbelos dados el radio de la semicircunferencia mayor y el diámetro de las circunferencias inscritas en los triángulos curvilíneos que forma la perpendicular en $C$ (Fig. 121).
5. Con radios $R > r$ y distancia $d$ entre centros que cumplen $\frac1r = \frac1{R-d} + \frac1{R+d}$, mostrar que hay infinitos triángulos con esas circunferencias circunscrita e inscrita.
6. Hallar la distancia entre el circuncentro y el centro de una excircunferencia en función de los radios.
7. Construir una cadena de Steiner de seis circunferencias con circunferencias fijas no concéntricas.
8. Una cadena de quince circunferencias da dos vueltas a la corona entre dos concéntricas: hallar la razón de los radios.
9. En el árbelos de la Fig. 121, con la tangente por $A$ a la semicircunferencia $CB$ (contacto $F$), $BF$ corta $CD$ en $G$: hallar $G'$ que con $A, B, G$ forme un grupo ortocéntrico.
10. Invertir el árbelos y sus circunferencias inscritas con centro $A$ y radio $AB$, y estudiar la figura.
11. Construir las dos circunferencias tangentes a $CD$ y a dos semicircunferencias del árbelos (Fig. 120).
12. Mostrar que el incentro es el punto de Nagel del triángulo medial.
13. En la Fig. 122, mostrar que $IL$ y $TX$ se cortan en la circunferencia de Spieker, en el punto medio de $TX$.
14. Con el argumento de 12.7, mostrar que tres circunferencias que se cortan dos a dos tienen ocho circunferencias tangentes a las tres.
15. Hallar en qué razón la recta del incentro al punto medio de un lado divide el segmento que une los puntos medios de los otros dos lados.`,
    },
    {
      id: 'c12-sup',
      titulo: 'Ejercicios suplementarios variados',
      pagina: 158,
      explicacion: String.raw`Cien ejercicios (págs. 158–164 del PDF) que repasan todo el libro. Por grupos:

- **Construcciones** (la mayoría): triángulos con datos variados (ángulos y área, alturas, dos lados y la diferencia de los ángulos opuestos, ortocentro, incentro y un vértice, triángulo de Brocard dado…), triángulos inscritos con lados paralelos a rectas dadas o equiláteros en un cuadrado o en otro triángulo, cuadriláteros y paralelogramos con datos dados, rectángulos y cuadrados inscritos, circunferencias tangentes (por un punto y tangente a dos dadas; tangente a tres que pasan por un punto, por inversión), cuerda trisecada por dos radios dados, tangentes con regla sola (73) y construcciones con **compás solo** (98–100: inscrita y circunscrita de un equilátero, equilátero inscrito en un cuadrado, división en media y extrema razón comparando exactitud y simplicidad).
- **Teoremas del triángulo**: alturas y áreas, medianas (la suma de los cuadrados), exradios e inradio, punto mediano, circunferencia de los nueve puntos, circunferencia polar, excentros, triángulos equiláteros sobre los lados (concurrencia de $AD, BE, CF$), recíprocos de las relaciones entre lados y ángulos.
- **Circunferencias y cuadriláteros cíclicos**: fórmula del área $\sqrt{(s-a)(s-b)(s-c)(s-d)}$ (25) y $\sqrt{abcd}$ si además es circunscrito (26), diagonales y Ptolomeo (30, 49, 81), cuadrilátero bicéntrico (78), lugares geométricos, eje radical, ortogonalidad.
- **Geometría moderna**: inversión (43, 49, 60), razón cruzada y conjugados armónicos (38, 46, 50, 52), relaciones entre puntos colineales (43, 74), puntos en dos rectas con rectas concurrentes (51), pares antihomólogos y eje radical (57).
- **Varios**: razones de áreas y perímetros de polígonos, desigualdades (69, 72, 77, 95).`,
    },
  ],
};

export default capitulo;
