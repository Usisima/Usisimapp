// Shively, L.S. — Introducción a la Geometría Moderna. Capítulo 4: Puntos y líneas armónicos.
// Páginas del PDF 37–49 (impresas 41–53).
import type { Capitulo } from '../tipos';

const cap04: Capitulo = {
  id: 'c4',
  num: 'Capítulo 4',
  titulo: 'Puntos y líneas armónicos',
  pagina: 37,
  explicacion: String.raw`El capítulo define la **división armónica** de un segmento (dividirlo interna y externamente en la misma razón), muestra que es recíproca, da una construcción del **conjugado armónico** y tres propiedades de las hileras armónicas (permutaciones, **media armónica** y $\overline{OB}^2 = OC\cdot OD$). Pasa a los **haces armónicos** de líneas, prueba que toda transversal de un haz armónico es una hilera armónica, estudia **hileras armónicas en perspectiva** y los haces con un par de **conjugadas perpendiculares** (bisectrices). Relaciona lo armónico con las **circunferencias ortogonales** y termina con el **cuadrángulo** y el **cuadrilátero completos**, el **principio de dualidad** y sus propiedades armónicas.`,
  temas: [
    {
      id: 'c4-s1',
      temarioId: 'opt_BI_6:3',
      titulo: '4.1 División armónica',
      pagina: 37,
      explicacion: String.raw`El segmento $AB$ está **dividido armónicamente** por $C$ y $D$ si
$$AC : CB = -AD : DB.$$
Entonces $C$ y $D$ son **conjugados armónicos** respecto a $A$ y $B$. Equivale a decir que dos puntos dividen un segmento armónicamente si lo dividen interna y externamente en la misma razón (sección 1.3).

Ya aparecieron ejemplos: las bisectrices de un ángulo interior de un triángulo y de su ángulo exterior correspondiente dividen armónicamente el lado opuesto; y los centros de similitud de dos circunferencias son conjugados armónicos respecto a los centros de las circunferencias.`,
    },
    {
      id: 'c4-s2',
      temarioId: 'opt_BI_6:3',
      titulo: '4.2 La naturaleza recíproca de la división armónica',
      pagina: 37,
      explicacion: String.raw`De la proporción $AC : CB = -AD : DB$ se sigue
$$CA : AD = -CB : BD.$$
Así que si $C$ y $D$ dividen $AB$ armónicamente, también $A$ y $B$ dividen $CD$ armónicamente.

**Teorema.** Si $C$ y $D$ son conjugados armónicos respecto a $A$ y $B$, entonces $A$ y $B$ son conjugados armónicos respecto a $C$ y $D$.

Cuatro puntos de una recta tales que cada uno de los pares $A, B$ y $C, D$ es conjugado armónico respecto al otro forman una **hilera armónica**; se dice que son **cuatro puntos armónicos**. Si dos de ellos coinciden, un tercero también coincide con ellos.`,
    },
    {
      id: 'c4-s3',
      temarioId: 'opt_BI_6:3',
      titulo: '4.3 Construcción de conjugados armónicos',
      pagina: 38,
      explicacion: String.raw`Una manera sencilla de construir $D$, el conjugado armónico de $C$ respecto a $A$ y $B$ (el libro da otras más adelante):

*Construcción (Fig. 19).* Por $A$ y $B$ se trazan dos paralelas cualesquiera, y por $C$ una recta que las corta en $P$ y $Q$. En $QB$ se toma $R$ con $QB = BR$. La recta $PR$ corta a $AB$ en el punto $D$ buscado.

*Por qué.* De los triángulos semejantes $APC$ y $BQC$, $AC : CB = AP : QB$; de los semejantes $APD$ y $BRD$, $AD : DB = -AP : BR$. Como $QB = BR$, resulta $AC : CB = -AD : DB$.

La construcción muestra que, dados tres puntos de una recta, el conjugado armónico de uno respecto a los otros dos **siempre existe y es único**. Si $C$ es el punto medio de $AB$, $D$ es el **punto al infinito** de la recta $AB$.

En la notación del libro, cuando $A, B, C, D$ son armónicos, los pares conjugados son $A, B$ y $C, D$, y uno y solo uno de cada par está en el segmento determinado por el otro par.`,
    },
    {
      id: 'c4-s4',
      temarioId: 'opt_BI_6:3',
      titulo: '4.4 Propiedades de los puntos armónicos',
      pagina: 38,
      explicacion: String.raw`Si $A, B, C, D$ son cuatro puntos armónicos:

- **(a)** Cada una de las otras siete permutaciones que conservan los pares conjugados es armónica: $A,B,D,C$; $B,A,C,D$; $B,A,D,C$; $C,D,A,B$; $C,D,B,A$; $D,C,A,B$; $D,C,B,A$. Es consecuencia inmediata de la definición.
- **(b)** Los segmentos $AC$, $AB$, $AD$ están en **progresión armónica**, e inversamente:
$$\frac{2}{AB} = \frac{1}{AC} + \frac{1}{AD}.$$
Se dice que $AB$ es la **media armónica** de $AC$ y $AD$.
- **(c)** Si $O$ es el punto medio de $AB$, $\overline{OB}^2 = OC\cdot OD$, e inversamente.

*Prueba de (b).* De $AC : CB = -AD : DB$ se obtiene $\frac{CB}{AB\cdot AC} = \frac{BD}{AB\cdot AD}$, es decir $\frac{AB - AC}{AB\cdot AC} = \frac{AD - AB}{AB\cdot AD}$, luego $\frac{1}{AC} - \frac{1}{AB} = \frac{1}{AB} - \frac{1}{AD}$. Los pasos al revés dan el recíproco.

*Prueba de (c) (Fig. 20).* Escribiendo los segmentos desde $O$ y sustituyendo $AO$ por $OB$, la proporción $AC : CB = -AD : DB$ equivale a
$$\frac{OB + OC}{OB - OC} = \frac{OD + OB}{OD - OB},$$
que a su vez equivale a $OB : OC = OD : OB$, es decir, $\overline{OB}^2 = OC\cdot OD$. El recíproco es obvio.`,
      subtemas: [
        {
          id: 'c4-s4-a',
          titulo: '(a) Permutaciones armónicas',
          pagina: 38,
          explicacion: String.raw`Intercambiar los puntos dentro de un par, o intercambiar los pares, conserva la armonía. Con $A, B, C, D$ hay ocho ordenaciones armónicas: la original y $A,B,D,C$; $B,A,C,D$; $B,A,D,C$; $C,D,A,B$; $C,D,B,A$; $D,C,A,B$; $D,C,B,A$.`,
        },
        {
          id: 'c4-s4-b',
          titulo: '(b) Media armónica',
          pagina: 39,
          explicacion: String.raw`$$\frac{2}{AB} = \frac{1}{AC} + \frac{1}{AD}$$
$AB$ es la media armónica de $AC$ y $AD$. Se obtiene despejando en la definición: $\frac{1}{AC} - \frac{1}{AB} = \frac{1}{AB} - \frac{1}{AD}$.`,
        },
        {
          id: 'c4-s4-c',
          titulo: '(c) Desde el punto medio',
          pagina: 39,
          explicacion: String.raw`Con $O$ punto medio de $AB$,
$$\overline{OB}^2 = OC\cdot OD.$$
Sale de escribir $AC = OB + OC$, $CB = OB - OC$, $AD = OD + OB$, $DB = OB - OD$ en la definición.`,
        },
      ],
    },
    {
      id: 'c4-s5',
      temarioId: 'opt_BI_6:3',
      titulo: '4.5 Líneas armónicas',
      pagina: 40,
      explicacion: String.raw`Las líneas $OA$ y $OB$ están **separadas armónicamente** por $OC$ y $OD$, con $O$ cualquier punto finito del plano, si
$$\frac{\operatorname{sen} AOC}{\operatorname{sen} COB} = -\frac{\operatorname{sen} AOD}{\operatorname{sen} DOB}.$$
Entonces $OC$ y $OD$ son **conjugadas armónicas** respecto a $OA$ y $OB$. De la definición se sigue que si $OA$ y $OB$ están separadas armónicamente por $OC$ y $OD$, también $OC$ y $OD$ lo están por $OA$ y $OB$.

**Teorema.** Si cuatro líneas de un haz son tales que un par es conjugado armónico respecto al otro, el segundo par es conjugado armónico respecto al primero.

Ese haz es un **haz armónico** y sus líneas son **cuatro líneas armónicas**. Como con los puntos, si dos líneas de un haz armónico coinciden, una tercera coincide con ellas; y dadas tres líneas de un haz, la cuarta existe y es única (el libro dice que se demuestra fácilmente).`,
    },
    {
      id: 'c4-s6',
      temarioId: 'opt_BI_6:3',
      titulo: '4.6 Transversal de un haz armónico',
      pagina: 40,
      explicacion: String.raw`**Teorema.** La hilera de puntos en que las líneas de un haz armónico cortan a cualquier recta que no pase por el vértice es una hilera armónica; e inversamente, el haz que se obtiene uniendo cuatro puntos armónicos con cualquier punto fuera de su recta es un haz armónico.

*Prueba (Fig. 22).* Si los dos miembros de
$$\frac{\operatorname{sen} AOC}{\operatorname{sen} COB} = -\frac{\operatorname{sen} AOD}{\operatorname{sen} DOB}$$
se multiplican por $OA/BO$, la ecuación se reduce, por el teorema de la sección 1.5, a $AC : CB = -AD : DB$. Inversamente, se parte de esta última y se llega a la primera.

**Corolario.** Si una transversal corta un haz de cuatro líneas en una hilera armónica, cualquier otra transversal del haz también lo corta en una hilera armónica.`,
    },
    {
      id: 'c4-s7',
      temarioId: 'opt_BI_6:3',
      titulo: '4.7 Hileras armónicas en perspectiva',
      pagina: 41,
      explicacion: String.raw`**Teorema.** Si las hileras armónicas $A, B, C, D$ y $A, B', C', D'$ están en rectas distintas (con el punto $A$ común), entonces (1) $BB'$, $CC'$ y $DD'$ son concurrentes, y (2) $BB'$, $C'D$ y $CD'$ son concurrentes.

*Prueba de (1) (Fig. 23).* Sea $O$ la intersección de $BB'$ y $CC'$. Se traza $OD$, que corta a $AB'$ en $D''$. Por el corolario de la sección anterior, $A, B', C', D''$ son armónicos; por la unicidad del conjugado, $D''$ coincide con $D'$.

La parte (2) se prueba igual, notando que $A, B', D', C'$ es una de las permutaciones armónicas de $A, B', C', D'$.`,
    },
    {
      id: 'c4-s8',
      temarioId: 'opt_BI_6:3',
      titulo: '4.8 Líneas conjugadas perpendiculares',
      pagina: 41,
      explicacion: String.raw`**Teorema.** Si en un haz armónico de líneas distintas un par de conjugadas es perpendicular, estas líneas bisecan los ángulos formados por las otras dos; e inversamente, si en un haz de cuatro líneas distintas un par biseca los ángulos formados por el otro par, el haz es armónico.

*Prueba (Fig. 24).* En el haz armónico $O(ABCD)$ (el haz de líneas $OA$, $OB$, $OC$, $OD$), sea $OC \perp OD$. La transversal paralela a $OD$ corta a $OA$, $OB$, $OC$ en $A'$, $B'$, $C'$. El conjugado de $C'$ respecto a $A'$ y $B'$ es el punto al infinito de esa transversal, así que $C'$ es el punto medio de $A'B'$ (sección 4.3); los triángulos rectángulos $A'C'O$ y $OC'B'$ son congruentes y $OC$ biseca el ángulo $AOB$. Entonces $OD$ biseca el ángulo $BOA''$.

*Recíproco.* Si $OC$ y $OD$ son las bisectrices de los ángulos formados por $OA$ y $OB$, entonces $\operatorname{sen} AOC = \operatorname{sen} COB$ y $\operatorname{sen} AOD = -\operatorname{sen} DOB$, porque $AOD$ es suplemento de $DOA''$, que es igual al negativo de $DOB$. De estas igualdades sale la relación armónica.`,
    },
    {
      id: 'c4-s9',
      temarioId: 'opt_BI_6:1',
      titulo: '4.9 Curvas ortogonales',
      pagina: 42,
      explicacion: String.raw`El **ángulo de intersección** de dos curvas en un punto común es el ángulo entre sus tangentes en ese punto. Dos curvas son **ortogonales** si se cortan en ángulo recto.

Hechos evidentes sobre circunferencias (Fig. 25):

1. Si dos circunferencias se cortan, sus ángulos de intersección en los dos puntos comunes son iguales.
2. Si dos circunferencias son ortogonales, la tangente a una en un punto de intersección pasa por el centro de la otra; y si el radio de una trazado a un punto común es tangente a la otra, son ortogonales.
3. El cuadrado de la distancia entre los centros de dos circunferencias ortogonales es igual a la suma de los cuadrados de sus radios:
$$\overline{OO'}^2 = r^2 + r'^2.$$`,
    },
    {
      id: 'c4-s10',
      temarioId: 'opt_BI_6:1',
      titulo: '4.10 Una propiedad armónica en relación con circunferencias ortogonales',
      pagina: 42,
      explicacion: String.raw`Sea una circunferencia de diámetro $AB$ y centro $O$, y una segunda circunferencia que corta la recta de ese diámetro en $C$ y $D$, conjugados armónicos respecto a $A$ y $B$ (Fig. 26). Si $P$ es un punto de intersección de las dos y $OP$ el radio de la primera, como $\overline{OB}^2 = OC\cdot OD$ (sección 4.4), también $\overline{OP}^2 = OC\cdot OD$; por eso $OP$ es tangente a la segunda circunferencia y las dos son ortogonales.

Recíprocamente, si las dos circunferencias son ortogonales y el diámetro de la primera corta a ambas en $A, B$ y $C, D$, entonces $\overline{OB}^2 = \overline{OP}^2 = OC\cdot OD$, y $A, B, C, D$ son armónicos.

**Teorema.** La circunferencia de diámetro $AB$ es ortogonal a cualquier circunferencia que pase por $C$ y $D$, un par de conjugados armónicos de $A$ y $B$; e inversamente, si dos circunferencias ortogonales se cortan con una recta que pasa por el centro de una de ellas, los cuatro puntos de intersección forman una hilera armónica.`,
    },
    {
      id: 'c4-ej1',
      titulo: 'Ejercicios (4.1–4.10)',
      pagina: 43,
      explicacion: String.raw`Dieciséis ejercicios. En resumen piden:

- **1–3:** si $A, B, C, D$ son armónicos y $O$, $O'$ son puntos medios de $AB$ y $CD$, entonces $\overline{OB}^2 + \overline{O'C}^2 = \overline{OO'}^2$; si $A, A'$ y $B, B'$ dividen armónicamente dos diámetros de una circunferencia, $AB$ y $A'B'$ son antiparalelas respecto a los diámetros (¿y $AB'$, $A'B$?); las líneas de un punto de una circunferencia a los vértices de un cuadrado inscrito forman un haz armónico.
- **4:** si $AL$ y $AM$ son las medias aritmética y geométrica de $AC$ y $AD$, entonces $AM$ es media proporcional entre $AL$ y $AB$: las medias aritmética, geométrica y armónica de dos segmentos están en progresión geométrica.
- **5–8:** con $L, M, N$ puntos medios de los lados, el haz $L(MNAB)$ es armónico; con $AP, BQ, CR$ alturas, $P(QRAB)$ es armónico; si $A$ y $B$ se unen con otros cuatro puntos de una circunferencia, el haz de centro $A$ es armónico si y solo si lo es el de centro $B$; y los teoremas análogos cuando uno de los cuatro puntos es $A$, o uno es $A$ y otro $B$.
- **9–11:** la bisectriz en $A$ corta $BC$ en $P$ y $Q$, $R$ son los pies de las perpendiculares desde $B$ y $C$ a $AP$: $A, P, Q, R$ son armónicos; construir el conjugado de $C$ respecto a $A, B$ con un punto $P$ tal que $PC$ biseque el ángulo $APB$ y la perpendicular a $PC$ por $P$; con $O$ en la altura $AD$, el ángulo $EDF$ es bisecado por $DA$.
- **12–16:** dados $A, B, C, D$ colineales, hallar $P, Q$ conjugados armónicos respecto a $A, B$ y a $C, D$ a la vez (discutir los casos); si $P$ y $Q$ son centros de dos circunferencias cuyas tangentes comunes exteriores se cortan en $R$ y las interiores en $S$, existen circunferencias de centros $R$ y $S$ cuyas tangentes exteriores se cortan en $P$ y las interiores en $Q$; definir haz armónico con vértice $O$ al infinito; si las tangentes en $P$ y $Q$ se cortan en $A$ y la circunferencia de diámetro $BC$ pasa por $A$, $A$ y $Q$ están separados armónicamente por los cortes de su línea con $PB$ y $PC$; qué pasa si uno de esos puntos es ideal.`,
    },
    {
      id: 'c4-s11',
      temarioId: 'opt_BI_6:1',
      titulo: '4.11 Cuadrángulos completos',
      pagina: 44,
      explicacion: String.raw`Un triángulo consta de tres puntos no colineales y los tres segmentos que los unen por pares; un cuadrángulo, de cuatro puntos (de tres en tres no colineales) y cuatro segmentos que los unen. Estas figuras se generalizan tomando los puntos y **todas** las líneas completas que determinan por pares (idea sugerida en la sección 3.1).

La figura de cuatro puntos, tres cualesquiera no alineados, y las **seis** líneas que determinan es un **cuadrángulo completo**. Los cuatro puntos son sus **vértices** y las seis líneas sus **lados**. Dos lados son **opuestos** si no tienen vértice común; hay tres pares de lados opuestos.

Los tres puntos donde se cortan los pares de lados opuestos son los **puntos diagonales**, y el triángulo que forman es el **triángulo diagonal**. En la Fig. 27, $PQR$ es el triángulo diagonal del cuadrángulo completo $ABCD$.`,
    },
    {
      id: 'c4-s12',
      temarioId: 'opt_BI_6:1',
      titulo: '4.12 Cuadrilátero completo',
      pagina: 45,
      explicacion: String.raw`La figura formada por cuatro líneas, tres de las cuales nunca pasan por un mismo punto, y los **seis** puntos en que se cortan es un **cuadrilátero completo**. Las cuatro líneas son sus **lados** y los seis puntos sus **vértices**. Dos vértices son **opuestos** si no están en un mismo lado; hay tres pares de vértices opuestos.

Las tres líneas determinadas por los pares de vértices opuestos son las **diagonales**, y el triángulo que forman es el **triángulo diagonal**. En la Fig. 28, $pqr$ es el triángulo diagonal del cuadrilátero completo de lados $a, b, c, d$.`,
    },
    {
      id: 'c4-s13',
      temarioId: 'opt_BI_6:3',
      titulo: '4.13 Principio de dualidad',
      pagina: 46,
      explicacion: String.raw`En las definiciones de cuadrángulo y cuadrilátero completos, si se intercambian las palabras «punto» y «recta» (con pequeños ajustes de lenguaje), una se convierte en la otra. Es un ejemplo del **principio de dualidad**: aplicado a un enunciado o teorema de naturaleza **proyectiva**, produce otro, su **dual**, y se puede probar que el dual de un teorema verdadero también es verdadero.

Ejemplos:
- **(a)** Dos puntos determinan una línea. **(a')** Dos rectas determinan un punto.
- **(b)** Tres puntos de un plano están alineados o determinan un triángulo. **(b')** Tres rectas de un plano pasan por un punto o determinan un **trilátero**.
- **(c)** Un haz de rectas consiste en líneas que pasan todas por un mismo punto. **(c')** Una hilera de puntos consiste en puntos que están todos en una línea.

(Nota del libro: un **trilátero** es la figura de tres líneas no concurrentes y los tres puntos que determinan; es el dual del triángulo, y la figura de un triángulo es también trilateral.)`,
    },
    {
      id: 'c4-s14',
      temarioId: 'opt_BI_6:3',
      titulo: '4.14 Propiedades armónicas de cuadrángulos y cuadriláteros',
      pagina: 46,
      explicacion: String.raw`Dos teoremas duales:

**Teorema.** En cada diagonal de un cuadrilátero completo hay una hilera armónica formada por los dos vértices que están en la diagonal y los puntos donde la cortan las otras dos diagonales.

**Teorema.** Por cada punto diagonal de un cuadrángulo completo pasan cuatro líneas armónicas: los dos lados que pasan por el punto y las líneas que lo unen con los otros dos puntos diagonales.

*Prueba del primero (Fig. 29).* En el cuadrilátero completo de lados $AB$, $BC$, $CD$, $DA$ con triángulo diagonal $PQR$, se quiere ver que $BDQR$ es armónica. En el triángulo $ABD$ las líneas $AQ$, $BE$, $DF$ concurren en $C$, y la transversal $FE$ corta a $BD$ en $R$; por el teorema de la sección 3.6, $Q$ y $R$ dividen $BD$ interna y externamente en la misma razón. Así, $BDQR$ es armónica; de modo análogo, $FEPR$ y $ACPQ$.

*Prueba del segundo (Fig. 30).* En el cuadrángulo completo $ABCD$, si $PQ$ corta a $AD$ en $R'$, por la sección 3.6 $ADR'R$ es una hilera armónica, así que $P(ADR'R)$ es un haz armónico. Igual con los haces de centro $Q$ y $R$.`,
    },
    {
      id: 'c4-s15',
      temarioId: 'opt_BI_6:3',
      titulo: '4.15 Cuadrángulos y cuadriláteros con triángulo diagonal común',
      pagina: 47,
      explicacion: String.raw`Siempre se puede obtener un cuadrángulo completo con el mismo triángulo diagonal que un cuadrilátero completo dado. Una manera: unir cada punto de intersección de dos diagonales del cuadrilátero con los dos vértices de éste que están en la tercera diagonal. Por las propiedades armónicas, las seis líneas así trazadas pasan de tres en tres por cuatro puntos, y son por tanto los seis lados de un cuadrángulo completo, que tiene el triángulo diagonal en común con el cuadrilátero dado. Aplicando el principio de dualidad paso a paso se obtiene el resultado análogo partiendo de un cuadrilátero completo.

En la configuración resultante: por cada vértice del cuadrilátero pasa un lado del cuadrángulo. Cada vértice del cuadrángulo es un centro de perspectiva y le corresponde un lado del cuadrilátero que es el eje de perspectiva del triángulo diagonal, del triángulo formado por los vértices restantes del cuadrángulo y del triángulo cuyos lados son los lados restantes del cuadrilátero.`,
    },
    {
      id: 'c4-ej2',
      titulo: 'Ejercicios (4.11–4.15)',
      pagina: 48,
      explicacion: String.raw`Quince ejercicios. En resumen piden:

- **1–2:** con los teoremas de hileras en perspectiva, probar que $FEPR$ y $ACPQ$ son armónicas en la Fig. 29; tres puntos en los lados de un triángulo, unidos sus conjugados armónicos (respecto a los vértices) con los vértices opuestos, dan líneas concurrentes si y solo si los tres puntos son colineales.
- **3–6:** construir un cuadrilátero completo con un triángulo diagonal dado (¿hay más de uno?); examinar Desargues con el principio de dualidad; probar $PA\cdot PC\cdot RB\cdot RD = RA\cdot RC\cdot PB\cdot PD$ en la Fig. 30; ¿pueden ser colineales los puntos diagonales de un cuadrángulo completo?
- **7:** los puntos medios de las diagonales de un cuadrilátero completo son colineales (sugerencia con la Fig. 31: puntos medios de los lados del triángulo $CEB$ y Menelao).
- **8–10:** si cinco pares de lados correspondientes de dos cuadrángulos completos se cortan en una recta, el sexto también, y las cuatro líneas que unen vértices correspondientes concurren; enunciar el dual y dibujarlo; cada triángulo formado por tres lados de un cuadrilátero completo está en perspectiva con su triángulo diagonal.
- **11–13:** detallar la prueba de 4.15; dibujar la figura de 4.15 con sus cuatro conjuntos de triángulos en perspectiva, centros y ejes; con un cuadrángulo de vértices los de un triángulo y su baricentro, construir su triángulo diagonal y un cuadrilátero con el mismo triángulo diagonal.
- **14:** construir un cuadrilátero completo con exactamente un vértice ideal; con dos; cuyo triángulo diagonal tenga exactamente un vértice ideal; dos.
- **15:** en el cuadrángulo $ABCD$ con puntos diagonales $P, Q, R$ en $AB, AC, AD$ y los cortes $E, F, G, H, L, K$ indicados, probar la colinealidad de $L, E, G$; $H, K, E$; $G, K, F$ y $L, H, F$, y hallar otros cinco cuadrángulos completos con sus triángulos diagonales.`,
    },
  ],
};

export default cap04;
