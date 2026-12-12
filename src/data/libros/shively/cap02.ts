// Shively, L.S. — Introducción a la Geometría Moderna. Capítulo 2: Semejanza.
// Páginas del PDF 19–28 (impresas 23–32).
import type { Capitulo } from '../tipos';

const cap02: Capitulo = {
  id: 'c2',
  num: 'Capítulo 2',
  titulo: 'Semejanza',
  pagina: 19,
  explicacion: String.raw`El capítulo parte de los **polígonos semejantes** y pasa a las **figuras homotéticas** (semejantes y semejantemente colocadas respecto a un centro), con la **simetría respecto a un punto** como caso de razón $-1$. Introduce las **líneas antiparalelas**, que caracterizan a los **cuadriláteros cíclicos**, y prueba el **teorema de Ptolomeo**. Después estudia dos circunferencias como figuras homotéticas: sus dos **centros de homotecia**, los **puntos homólogos y antihomólogos**, la **circunferencia de similitud** y el **círculo de Apolonio**. Cierra con **construcciones basadas en la similitud** (inscribir un cuadrado en un triángulo).`,
  temas: [
    {
      id: 'c2-s1',
      temarioId: 'geo_moderna_1:4',
      titulo: '2.1 Polígonos semejantes',
      pagina: 19,
      explicacion: String.raw`Dos polígonos con el mismo número de lados son **semejantes** si sus lados correspondientes son proporcionales y sus ángulos correspondientes son iguales. La correspondencia es biunívoca y tal que a cada par de lados consecutivos de un polígono, con el ángulo entre ellos, le corresponde un par de lados consecutivos del otro con el ángulo incluido.

Son **directamente semejantes** si las partes correspondientes están en el mismo orden, e **inversamente semejantes** si están en orden inverso.

En geometría elemental se prueba que, para **triángulos**, la igualdad de los ángulos implica la proporcionalidad de los lados y recíprocamente.`,
    },
    {
      id: 'c2-s2',
      temarioId: 'geo_moderna_1:4',
      titulo: '2.2 Figuras homotéticas',
      pagina: 19,
      explicacion: String.raw`Si se unen los vértices de un polígono con un punto $O$ y cada segmento de unión se divide en la misma razón, los puntos de división son vértices de un polígono semejante. En general, para una figura plana formada por puntos $A, B, C, \dots$, si $A', B', C', \dots$ están en las líneas $OA, OB, OC, \dots$ y existe un número $k$ con
$$k = \frac{OA'}{OA} = \frac{OB'}{OB} = \frac{OC'}{OC} = \cdots,$$
la figura $A'B'C'\dots$ es **semejante** a la dada y está **semejantemente colocada**. Si tres o más puntos de la figura están en una recta, sus correspondientes también, y las dos rectas son **paralelas**.

Dos figuras semejantes y semejantemente colocadas son **homotéticas**; $O$ es su **centro de homotecia** y $k$ su **razón de homotecia** (también **razón de similitud**, y $O$ **centro de similitud**).`,
    },
    {
      id: 'c2-s3',
      temarioId: 'geo_moderna_1:4',
      titulo: '2.3 Simetría con respecto a un punto',
      pagina: 20,
      explicacion: String.raw`La razón de similitud puede ser positiva o negativa. El caso especial $k = -1$ da figuras **simétricas** respecto al punto $O$, el **centro de simetría**.

Por ejemplo, un diámetro divide una circunferencia en dos semicircunferencias simétricas respecto al centro; por eso se dice que la circunferencia es simétrica respecto a su centro. El cuadrado, el rectángulo y el rombo también son simétricos respecto a su centro.`,
    },
    {
      id: 'c2-s4',
      temarioId: 'geo_moderna_1:4',
      titulo: '2.4 Líneas antiparalelas',
      pagina: 20,
      explicacion: String.raw`Si dos pares de líneas están dispuestos de modo que la bisectriz $l$ del ángulo formado por el primer par ($a$, $b$) es transversal al segundo par ($c$, $d$) y los ángulos interiores del mismo lado de la transversal son iguales, las líneas $c$ y $d$ son **antiparalelas** respecto a $a$ y $b$ (Fig. 9: $c$ y $d$ forman ángulos iguales $\alpha$ y $\beta$ con $l$).

Si una de las antiparalelas se gira $180^\circ$ alrededor de la bisectriz $l$, queda paralela a la otra: de ahí el nombre.

Como $c$, $d$ y $l$ forman un triángulo isósceles, la bisectriz de un ángulo formado por $c$ y $d$ es perpendicular a $l$, y entonces $a$, $b$ y esa bisectriz también forman un triángulo isósceles. Resulta:

**Teorema.** Si el primer par de líneas es antiparalelo respecto al segundo, el segundo es antiparalelo respecto al primero.

(Notas al pie del libro: si $c$ y $d$ se cortan sobre $l$ el triángulo degenera en un punto y la definición se ajusta; el lector debe discutir las antiparalelas respecto a dos paralelas.)

**Ejemplos.**
- **(a)** En un triángulo rectángulo, la altura sobre la hipotenusa y uno de los catetos son antiparalelos respecto a los otros dos lados.
- **(b)** Los lados no paralelos de un trapecio son antiparalelos respecto a los lados paralelos.
- **(c)** Dos paralelas son antiparalelas respecto a otras dos si son perpendiculares a la bisectriz de uno de sus ángulos. En un rectángulo, cada par de lados opuestos es antiparalelo respecto al otro par; las bases de un trapecio isósceles son antiparalelas respecto a los lados no paralelos.`,
    },
    {
      id: 'c2-s5',
      temarioId: 'geo_moderna_1:3',
      titulo: '2.5 Cuadriláteros cíclicos',
      pagina: 21,
      explicacion: String.raw`Puntos que están en una misma circunferencia son **concíclicos**; un cuadrilátero con vértices concíclicos es un **cuadrilátero cíclico**.

Cuando los dos pares de líneas de la Fig. 9 se cortan en cuatro puntos distintos y forman un cuadrilátero convexo, sus ángulos opuestos son suplementarios; si forman un cuadrilátero cruzado, esos ángulos son iguales en magnitud. En ambos casos los cuatro puntos son concíclicos.

**Teorema.** Si dos líneas antiparalelas respecto a otras dos las cortan en cuatro puntos distintos, esos puntos son los vértices de un cuadrilátero cíclico; e inversamente, en un cuadrilátero cíclico cada par de lados opuestos es antiparalelo respecto al otro par.`,
    },
    {
      id: 'c2-s6',
      temarioId: 'geo_moderna_1:3',
      titulo: '2.6 Teorema de Ptolomeo',
      pagina: 21,
      explicacion: String.raw`Teorema de los cuadriláteros cíclicos debido a Ptolomeo (150 d. C.), usado en el *Almagesto*:

**Teorema.** El producto de las diagonales de un cuadrilátero cíclico es igual a la suma de los productos de los lados opuestos:
$$AD\cdot BC + AB\cdot CD = AC\cdot BD.$$

*Prueba (Fig. 10).* Se traza $AE$ formando el ángulo $DAE$ igual al ángulo $CAB$, con $E$ sobre $DB$. Los triángulos $DAE$ y $CAB$ son semejantes, de donde $AD\cdot BC = ED\cdot AC$. Los triángulos $ADC$ y $AEB$ también son semejantes, y dan $AB\cdot CD = BE\cdot AC$. Sumando y usando $BE + ED = BD$ sale el resultado.

El recíproco también es cierto; su prueba se deja como ejercicio (ejercicio 13).`,
    },
    {
      id: 'c2-ej1',
      titulo: 'Ejercicios (2.1–2.6)',
      pagina: 22,
      explicacion: String.raw`Diecinueve ejercicios. En resumen piden:

- **1–3:** la altura sobre la hipotenusa divide al triángulo rectángulo en dos triángulos directamente semejantes entre sí e inversamente semejantes al dado; dos líneas antiparalelas a una misma tercera respecto a un par son paralelas; el triángulo de los puntos medios es homotético al dado.
- **4–7:** colocar triángulos en posición homotética con razón negativa; si tres o más triángulos directamente semejantes tienen un conjunto de vértices correspondientes coincidentes y otro colineal (o concíclico), el tercero también es colineal (o concíclico); dos polígonos homotéticos a un tercero son homotéticos entre sí.
- **8–9:** en un triángulo inscrito, una paralela a la tangente en $A$ es antiparalela a $BC$ respecto a $AB$ y $AC$; con $DB$ diámetro en la Fig. 10, deducir $\operatorname{sen}(x+y) = \operatorname{sen}x\cos y + \cos x\operatorname{sen}y$ del teorema de Ptolomeo.
- **10–13:** Ptolomeo para un cuadrilátero cíclico cruzado; verificarlo numéricamente (cuadrado, trapecio isósceles con un lado diámetro, rectángulo $1:2$, en circunferencia de radio uno); obtener Pitágoras como caso del rectángulo; probar el recíproco.
- **14–17:** construir un cuadrilátero cíclico dados sus lados; si las diagonales de $ABCD$ cíclico convexo se cortan en $O$, $AB\cdot BC\cdot OD = CD\cdot DA\cdot BO$; razón diagonal/lado del pentágono regular para probar $\cos 36^\circ = \frac{\sqrt5+1}{4}$ y que lado/radio es $\tfrac12\sqrt{10-2\sqrt5}$.
- **18–19:** construir la figura simétrica a un triángulo con el centro dentro, en un lado, en un vértice y fuera; probar que existen tres pares de líneas cada uno antiparalelo respecto a los otros dos.`,
    },
    {
      id: 'c2-s7',
      temarioId: 'opt_BI_6:1',
      titulo: '2.7 Circunferencias homotéticas',
      pagina: 23,
      explicacion: String.raw`Dos circunferencias **concéntricas** son homotéticas, con el centro común como centro de homotecia y la razón de los radios como razón.

Si no son concéntricas, se une el centro $O$ de una con un punto $A$ de ella (no colineal con los centros) y se traza el diámetro de la otra paralelo a $OA$, que la corta en $A'$ y $A''$. Si $AA'$ y $AA''$ cortan la línea de los centros en $H$ y $K$, los triángulos $OAH$ y $O'A'H$ son semejantes, igual que $OAK$ y $O'A''K$. Por eso las dos circunferencias son homotéticas **de dos maneras**, con centros de homotecia $H$ y $K$, que dividen el segmento $OO'$ interna y externamente en la razón de los radios:
$$\frac{OH}{HO'} = -\frac{OK}{KO'} = \frac{r}{r'}.$$

Si tienen tangentes externas comunes, éstas se cortan en $K$ sobre la línea de los centros; si tienen tangentes internas comunes, se cortan en $H$.

**Teorema.** Si dos circunferencias tienen tangentes externas comunes, éstas pasan por uno de los centros de homotecia; y si tienen tangentes internas comunes, éstas pasan por el otro.`,
    },
    {
      id: 'c2-s8',
      temarioId: 'opt_BI_6:1',
      titulo: '2.8 Puntos homólogos y antihomólogos',
      pagina: 24,
      explicacion: String.raw`Si una recta por un centro de similitud de dos circunferencias no concéntricas corta a una en dos puntos, corta también a la otra en dos puntos. Los cuatro puntos son homotéticos por pares, y los puntos de cada par homotético son **homólogos**. Si se aparean de modo que cada par tenga un punto en cada circunferencia pero no sean homotéticos, son **antihomólogos** respecto al centro de similitud de esa recta.

En la Fig. 12, $A, A'$ y $B, B'$ son homólogos; $A, B'$ y $A', B$ son antihomólogos respecto a $K$.`,
    },
    {
      id: 'c2-s9',
      temarioId: 'opt_BI_6:1',
      titulo: '2.9 Propiedades de los puntos homólogos y antihomólogos',
      pagina: 24,
      explicacion: String.raw`En la Fig. 12, $A', B$ y $C', D$ son pares antihomólogos respecto al mismo centro de similitud $K$ en rectas distintas; $A, A'$; $B, B'$; $C, C'$; $D, D'$ son homólogos. Entonces:

1. $B'D'$ es paralela a $BD$, y los triángulos $KB'D'$ y $KBD$ son directamente semejantes.
2. $A'C'$ es antiparalela a $BD$ respecto a $A'B$ y $C'D$, y los triángulos $KA'C'$ y $KDB$ son inversamente semejantes: el ángulo $C'A'B'$ es suplemento de $B'D'C'$ y por tanto de $BDC$, así que $A'C'DB$ es cíclico (sección 2.5).
3. El producto $KA'\cdot KB$ es constante, por la semejanza de $KA'C'$ y $KDB$.
4. Cada uno de los conjuntos $A', C', D, B$ y $A, C, D', B'$ es concíclico.
5. Las tangentes a las circunferencias en $A'$ y $B$ forman ángulos iguales con la recta $A'B$; si se cortan en $E$, el triángulo $EA'B$ es isósceles.`,
    },
    {
      id: 'c2-s10',
      temarioId: 'opt_BI_6:1',
      titulo: '2.10 Circunferencia de similitud',
      pagina: 25,
      explicacion: String.raw`La **circunferencia de similitud** de dos circunferencias no concéntricas es la que tiene por diámetro el segmento que une sus centros de similitud $H$ y $K$.

**Teorema.** La circunferencia de similitud de dos circunferencias no concéntricas es el lugar geométrico de los puntos (1) cuyas distancias a los centros están en la razón de los radios, y (2) desde los cuales las dos circunferencias subtienden ángulos iguales.

*Idea de la prueba.* Si $PO : PO' = r : r'$, como $OH : HO' = r : r'$, $PH$ es bisectriz del ángulo interior en $P$ del triángulo $OPO'$ y $PK$ la del exterior; son perpendiculares, así que $P$ está en la circunferencia de diámetro $HK$. Recíprocamente, si $P$ está en ella, se toma $O''$ en la línea de los centros con $PH$ bisectriz de $O'PO''$; como $PH \perp PK$,
$$\frac{O''H}{HO'} = -\frac{O''K}{KO'},\qquad \frac{OH}{HO'} = -\frac{OK}{KO'},$$
de donde $\dfrac{HO''}{O''K} = \dfrac{HO}{OK}$ y, por la sección 1.3, $O''$ coincide con $O$; luego $PO : PO' = r : r'$. La parte (2) sale de los triángulos rectángulos semejantes que se forman al trazar tangentes desde $P$ y unir cada punto de tangencia con su centro.

Si las circunferencias son iguales, la circunferencia de similitud degenera en la mediatriz del segmento de los centros y la línea al infinito.`,
    },
    {
      id: 'c2-s11',
      temarioId: 'opt_BI_6:1',
      titulo: '2.11 Círculo de Apolonio',
      pagina: 26,
      explicacion: String.raw`**Teorema.** El lugar geométrico de los puntos cuya razón de distancias a dos puntos fijos es constante es un círculo, el **círculo de Apolonio**.

*Prueba.* Sean $O$ y $O'$ los puntos fijos y $r : r'$ la razón de las distancias de $P$ a ellos. Se construyen circunferencias con centros $O$ y $O'$ cuyos radios estén en razón $r : r'$; por la sección anterior, el lugar de los puntos $P$ es su circunferencia de similitud. Es decir, el lugar de los puntos con
$$\frac{PO}{PO'} = \frac{r}{r'} \quad (\text{constante})$$
es la circunferencia de similitud de esas dos circunferencias.`,
    },
    {
      id: 'c2-ej2',
      titulo: 'Ejercicios (2.7–2.11)',
      pagina: 26,
      explicacion: String.raw`Quince ejercicios. En resumen piden:

- **1:** construir un triángulo dada su base, su altura y la razón de los otros dos lados.
- **2–5:** si una circunferencia es tangente a dos circunferencias no concéntricas, los puntos de tangencia son antihomólogos; la circunferencia de similitud de dos circunferencias secantes pasa por sus puntos de intersección; las líneas del punto de intersección a los centros de similitud bisecan los ángulos de los radios a ese punto; dar todos los conjuntos de cuatro puntos concíclicos de la Fig. 12.
- **6–7:** con $A$ en la circunferencia de similitud de dos circunferencias de centros $O$, $O'$, obtener $AO'' = k\cdot AO'$ y la circunferencia de centro $O''$ y radio $k$ veces el de $O'$, homotéticas a la de $O$ con centro $A$; si $P, P'$ son antihomólogos y $A$ el centro de similitud en $PP'$, ¿son semejantes $APO$ y $AP'O'$?
- **8–9:** lugar del pie $L$ de la bisectriz en $A$ si $C$ recorre una circunferencia de centro $A$ con $B$ fijo; hallar el centro de la circunferencia de similitud dadas la distancia entre centros y los radios $a$, $b$.
- **10–13:** la tangente en $A$ al circuncírculo de $ABC$ es paralela a la tangente en $L$ al circuncírculo del triángulo medial $LMN$; una recta por un centro de similitud determina cuerdas en razón constante; lugar de los puntos que dividen $PQ$ en razón dada (circunferencia); las intersecciones de tangentes internas con externas son concíclicas.
- **14–15:** hallar un punto cuyas distancias a tres puntos dados tengan razones dadas (discutir el número de soluciones); discutir la sección 2.7 con radios iguales.`,
    },
    {
      id: 'c2-s12',
      temarioId: 'geo_moderna_1:4',
      titulo: '2.12 Construcciones basadas en la similitud',
      pagina: 27,
      explicacion: String.raw`Muchas construcciones se basan directamente en la teoría de la similitud: se construye primero una figura con la forma deseada y luego se ajusta su tamaño o posición con una homotecia.

**Problema.** Inscribir un cuadrado en un triángulo dado $ABC$.

*Construcción (Fig. 14).* Sobre la recta del lado $AC$ se toma un segmento arbitrario $PS$ y sobre él se construye el cuadrado $PQRS$, del mismo lado de $AC$ que el triángulo. Por $Q$ y $R$ se trazan paralelas a $AB$ y $BC$, que con $AC$ forman el triángulo $A'B'C'$ (semejante al dado, con el cuadrado inscrito). Se fija $Q'$ dividiendo $AB$ en la misma razón en que $Q$ divide a $A'B'$, y por $Q'$ se trazan la perpendicular y la paralela a $AC$, que cortan a $AC$ y a $BC$ en $P'$ y $R'$. La perpendicular $R'S'$ a $AC$ la corta en $S'$, y $P'Q'R'S'$ es el cuadrado buscado.`,
    },
    {
      id: 'c2-ej3',
      titulo: 'Ejercicios (2.12)',
      pagina: 28,
      explicacion: String.raw`Dieciocho problemas de construcción. En resumen piden construir:

- **1–5:** un triángulo semejante a uno dado con perímetro dado; un rectángulo semejante a uno dado dada la suma de un lado y una diagonal; un cuadrado cuya circunferencia inscrita y dos lados adyacentes sean tangentes a una circunferencia dada; un rombo dado su perímetro y la razón de sus diagonales; un pentágono regular dada la diferencia entre radio y apotema.
- **6–9:** tres circunferencias tangentes exteriormente entre sí, dada la suma de los radios y segmentos proporcionales a ellos; la línea $PA$ hacia el punto inaccesible $A$ donde se cortan dos rectas; una circunferencia tangente a dos rectas y que pase por un punto (¿solución única?); un triángulo semejante a uno dado con vértices en tres paralelas.
- **10–14:** inscribir en un triángulo otro con ángulos dados; resolver el problema de la sección 2.12 por otro método; inscribir en una semicircunferencia un cuadrilátero dado con dos vértices en el diámetro y los otros dos en la circunferencia; un triángulo dado un lado, el ángulo opuesto y la razón de los otros dos; un triángulo isósceles inscrito en una circunferencia dada la suma de base y altura.
- **15–18:** un punto de una recta equidistante de un punto y de otra recta; una circunferencia por dos puntos tangente a una recta; un triángulo dado un ángulo, la suma de los lados que lo forman y la suma de otro par de lados; un triángulo dados sus ángulos, el circuncentro y el incentro.`,
    },
  ],
};

export default cap02;
