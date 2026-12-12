// Shively, L.S. — Introducción a la Geometría Moderna. Capítulo 3: Teoremas de Ceva y Menelao.
// Páginas del PDF 29–36 (impresas 33–40).
import type { Capitulo } from '../tipos';

const cap03: Capitulo = {
  id: 'c3',
  num: 'Capítulo 3',
  titulo: 'Teoremas de Ceva y Menelao',
  pagina: 29,
  explicacion: String.raw`El capítulo da dos herramientas para probar **concurrencia de líneas** y **colinealidad de puntos** en un triángulo: el **teorema de Ceva** (producto de razones igual a $1$) y el **teorema de Menelao** (producto igual a $-1$), cada uno con su forma trigonométrica y su recíproco. Combinándolos obtiene el **teorema de la división interna y externa**. Luego define las **figuras en perspectiva** y prueba, con Menelao, el **teorema de Desargues** sobre triángulos en perspectiva, y explica por qué es central en la geometría proyectiva.`,
  temas: [
    {
      id: 'c3-s1',
      temarioId: 'geo_moderna_1:5',
      titulo: '3.1 Concurrencia y colinealidad',
      pagina: 29,
      explicacion: String.raw`Muchas propiedades importantes de las figuras dependen de la **concurrencia** de líneas y de la **colinealidad** de puntos. El capítulo presenta dos teoremas útiles para establecerlas: uno debido a **Menelao de Alejandría** (hacia el final del siglo I d. C.) y otro publicado por el italiano **Ceva** en 1678.

Ambos se refieren a puntos en los lados de un triángulo, entendiendo los lados como **líneas completas** determinadas por pares de vértices; los segmentos son dirigidos, así que las razones llevan signo.`,
    },
    {
      id: 'c3-s2',
      temarioId: 'geo_moderna_1:5',
      titulo: '3.2 Teorema de Ceva',
      pagina: 29,
      explicacion: String.raw`**Teorema.** Si las líneas $AO$, $BO$, $CO$, trazadas por los vértices de un triángulo $ABC$ y un punto $O$ de su plano, cortan los lados opuestos en $L$, $M$, $N$, entonces
$$\frac{AN}{NB}\cdot\frac{BL}{LC}\cdot\frac{CM}{MA} = 1;$$
e inversamente, si $L$, $M$, $N$ están en los lados $BC$, $CA$, $AB$ y se cumple esa relación, $AL$, $BM$, $CN$ son concurrentes.

*Prueba (Fig. 15).* Sean $R$ y $S$ los puntos donde $BM$ y $CN$ cortan a la paralela a $BC$ por $A$. Por triángulos semejantes,
$$\frac{AN}{NB} = \frac{SA}{BC},\qquad \frac{BL}{LC} = \frac{AR}{SA},\qquad \frac{CM}{MA} = \frac{BC}{AR},$$
y al multiplicar todo se cancela.

*Recíproco.* Si $BM$ y $CN$ se cortan en $O$ y $AO$ corta a $BC$ en $L'$, por la parte directa $\frac{AN}{NB}\cdot\frac{BL'}{L'C}\cdot\frac{CM}{MA} = 1$. Comparando con la hipótesis, $\frac{BL'}{L'C} = \frac{BL}{LC}$, y $L$ coincide con $L'$ (sección 1.3): $AL$ pasa por $O$.`,
    },
    {
      id: 'c3-s3',
      temarioId: 'geo_moderna_1:5',
      titulo: '3.3 Forma trigonométrica del teorema de Ceva',
      pagina: 30,
      explicacion: String.raw`**Teorema.** Si se cumple la hipótesis del teorema de Ceva,
$$\frac{\operatorname{sen} ACN}{\operatorname{sen} NCB}\cdot\frac{\operatorname{sen} BAL}{\operatorname{sen} LAC}\cdot\frac{\operatorname{sen} CBM}{\operatorname{sen} MBA} = 1;$$
e inversamente, si $L$, $M$, $N$ están en $BC$, $CA$, $AB$ y vale esa relación, $AL$, $BM$, $CN$ son concurrentes.

*Prueba.* Por la sección 1.5,
$$\frac{AN}{NB} = \frac{CA\cdot\operatorname{sen} ACN}{BC\cdot\operatorname{sen} NCB},\quad \frac{BL}{LC} = \frac{AB\cdot\operatorname{sen} BAL}{CA\cdot\operatorname{sen} LAC},\quad \frac{CM}{MA} = \frac{BC\cdot\operatorname{sen} CBM}{AB\cdot\operatorname{sen} MBA}.$$
Al multiplicar, el lado izquierdo es $1$ por Ceva y los lados del triángulo se cancelan. Para el recíproco se recorren los pasos al revés hasta obtener la relación de Ceva.`,
    },
    {
      id: 'c3-s4',
      temarioId: 'geo_moderna_1:5',
      titulo: '3.4 Teorema de Menelao',
      pagina: 31,
      explicacion: String.raw`**Teorema.** Si una recta corta los lados $BC$, $CA$, $AB$ de un triángulo $ABC$ en $L$, $M$, $N$, entonces
$$\frac{AN}{NB}\cdot\frac{BL}{LC}\cdot\frac{CM}{MA} = -1;$$
e inversamente, si $L$, $M$, $N$ están en los lados y vale esa relación, $L$, $M$, $N$ son colineales.

*Prueba (Fig. 16).* Sean $AP$, $BQ$, $CR$ las perpendiculares de $A$, $B$, $C$ a la recta $LMN$. Por triángulos semejantes,
$$\frac{AN}{NB} = \frac{AP}{QB},\qquad \frac{BL}{LC} = \frac{QB}{CR},\qquad \frac{CM}{MA} = \frac{RC}{AP},$$
y al multiplicar resulta $-1$.

*Recíproco.* Se hace que $MN$ corte a $BC$ en $L'$ y se muestra, como en 3.2, que $L$ coincide con $L'$.

La expresión es la misma que en Ceva; lo que cambia es el valor: $1$ para concurrencia, $-1$ para colinealidad.`,
    },
    {
      id: 'c3-s5',
      temarioId: 'geo_moderna_1:5',
      titulo: '3.5 Forma trigonométrica del teorema de Menelao',
      pagina: 31,
      explicacion: String.raw`**Teorema.** Si se cumple la hipótesis del teorema de Menelao,
$$\frac{\operatorname{sen} ACN}{\operatorname{sen} NCB}\cdot\frac{\operatorname{sen} BAL}{\operatorname{sen} LAC}\cdot\frac{\operatorname{sen} CBM}{\operatorname{sen} MBA} = -1;$$
e inversamente, si $L$, $M$, $N$ están en $BC$, $CA$, $AB$ y vale esa relación, son colineales.

El libro no da las pruebas, porque son casi iguales a las de la forma trigonométrica de Ceva, y las deja al lector.`,
    },
    {
      id: 'c3-s6',
      temarioId: 'geo_moderna_1:5',
      titulo: '3.6 Teorema de la división interna y externa',
      pagina: 32,
      explicacion: String.raw`**Teorema.** Si $L$, $M$, $N$ son puntos de los lados $BC$, $CA$, $AB$ del triángulo $ABC$ tales que $AL$, $BM$, $CN$ son concurrentes, y la recta $MN$ corta a $BC$ en $L'$, entonces $L$ y $L'$ dividen al segmento $BC$ interna y externamente en la misma razón.

*Prueba (Fig. 17).* Por Ceva, $\frac{AN}{NB}\cdot\frac{BL}{LC}\cdot\frac{CM}{MA} = 1$; como $L'$, $M$, $N$ son colineales, por Menelao $\frac{AN}{NB}\cdot\frac{BL'}{L'C}\cdot\frac{CM}{MA} = -1$. Dividiendo,
$$\frac{BL}{LC} = -\frac{BL'}{L'C}.$$

Como solo hay un punto que divide un segmento externamente en la misma razón numérica en que otro lo divide internamente, $L'$ queda determinado por $B$, $L$, $C$. De ahí:

**Consecuencia.** Si $B$, $L$, $C$ son fijos en una recta, $A$ es cualquier punto fuera de ella, y $M$, $N$ son puntos de $CA$ y $AB$ tales que $AL$, $BM$, $CN$ concurren, la recta $MN$ corta a $BC$ en un **punto fijo**.`,
    },
    {
      id: 'c3-ej1',
      titulo: 'Ejercicios (3.1–3.6)',
      pagina: 33,
      explicacion: String.raw`Quince ejercicios. En resumen piden:

- **1:** con los teoremas del capítulo, probar que en todo triángulo concurren las medianas, las alturas, las bisectrices interiores, y dos bisectrices exteriores con la tercera interior; y que las bisectrices exteriores cortan los lados opuestos en tres puntos colineales.
- **2–3:** los seis centros de similitud de tres circunferencias tomadas por pares están de tres en tres en cuatro rectas; las seis bisectrices (exteriores e interiores) pasan de tres en tres por cuatro puntos.
- **4–6:** si $PQ \parallel BC$ y $BQ$, $CP$ se cortan en $O$, $AO$ es una mediana; trazar con regla sola por $P$ una paralela a un segmento $AB$ dado con su punto medio; hallar con regla sola el punto medio de un segmento situado en una de dos paralelas.
- **7–8:** en la figura de Ceva, $\frac{OL}{AL}+\frac{OM}{BM}+\frac{ON}{CN} = 1$; si $P$ es punto medio de $BC$ y $BQ$, $CR$ se cortan en $AP$, entonces $QR \parallel BC$.
- **9–12:** **punto de Gergonne** ($AP$, $BQ$, $CR$ concurren si $P, Q, R$ son los puntos de tangencia del incírculo); si una circunferencia corta los lados en $P, P'$; $Q, Q'$; $R, R'$ y $AP, BQ, CR$ concurren, también $AP', BQ', CR'$; cevianas concurrentes $AP, BQ, CR$ y los puntos $P', Q', R'$ donde $QR, RP, PQ$ cortan los lados son colineales; y $AP'$, $BQ'$, $CR'$ son concurrentes.
- **13:** una recta que corta los lados de un cuadrilátero $ABCD$ en $P, Q, R, S$ cumple $\frac{AP}{PB}\cdot\frac{BQ}{QC}\cdot\frac{CR}{RD}\cdot\frac{DS}{SA} = 1$.
- **14–15:** con $L, M, N$ puntos medios y $AD$, $BE$, $CF$ concurrentes, si $P, Q, R$ son los puntos medios de $AD$, $BE$, $CF$, entonces $PL$, $QM$, $RN$ concurren; con $X, Y, Z$ puntos medios de $EF$, $FD$, $DE$, también concurren $AX, BY, CZ$ y $LX, MY, NZ$.`,
    },
    {
      id: 'c3-s7',
      temarioId: 'opt_BI_7:1',
      titulo: '3.7 Figuras en perspectiva',
      pagina: 34,
      explicacion: String.raw`Dos figuras están **en perspectiva** si todas las líneas que unen puntos correspondientes de ellas son concurrentes; el punto común es el **centro de perspectiva**.

Las figuras homotéticas (sección 2.2) están en perspectiva, pero dos figuras en perspectiva no son necesariamente homotéticas, porque en general sus líneas correspondientes no son paralelas.`,
    },
    {
      id: 'c3-s8',
      temarioId: 'opt_BI_7:1',
      titulo: '3.8 Teorema de Desargues',
      pagina: 34,
      explicacion: String.raw`**Teorema.** Si dos triángulos están en perspectiva, los puntos de intersección de sus lados correspondientes son colineales; e inversamente, si esos puntos son colineales, los triángulos están en perspectiva.

*Prueba (Fig. 18).* Sean $ABC$ y $A'B'C'$ en perspectiva con centro $O$, y sean $P = AB \cap A'B'$, $Q = BC \cap B'C'$, $R = CA \cap C'A'$. Menelao en tres triángulos:
- en $ABO$ con la transversal $B'A'P$: $\frac{AP}{PB}\cdot\frac{BB'}{B'O}\cdot\frac{OA'}{A'A} = -1$;
- en $BCO$ con $B'C'Q$: $\frac{BQ}{QC}\cdot\frac{CC'}{C'O}\cdot\frac{OB'}{B'B} = -1$;
- en $CAO$ con $A'C'R$: $\frac{CR}{RA}\cdot\frac{AA'}{A'O}\cdot\frac{OC'}{C'C} = -1$.

Al multiplicar, los factores sobre las líneas por $O$ se cancelan y queda
$$\frac{AP}{PB}\cdot\frac{BQ}{QC}\cdot\frac{CR}{RA} = -1,$$
así que $P$, $Q$, $R$ son colineales (recíproco de Menelao en $ABC$).

*Recíproco.* Si $P$, $Q$, $R$ son colineales, los triángulos $AA'R$ y $BB'Q$ están en perspectiva con centro $P$; por la parte directa, las intersecciones de sus lados correspondientes, $O$, $C$ y $C'$, son colineales: la recta $CC'$ pasa por la intersección de $AA'$ y $BB'$.

La recta de $P$, $Q$, $R$ es el **eje de perspectiva** de los triángulos.`,
    },
    {
      id: 'c3-s9',
      temarioId: 'opt_BI_7:1',
      titulo: '3.9 Importancia del teorema de Desargues',
      pagina: 35,
      explicacion: String.raw`Las propiedades de las figuras se clasifican en **métricas** y **proyectivas**. A grandes rasgos, las métricas están ligadas (directa o implícitamente) a la noción de medida —igualdad de segmentos, semejanza de triángulos, antiparalelismo—, mientras que las proyectivas no dependen de la medida —concurrencia de líneas, colinealidad de puntos—. La **geometría proyectiva** estudia las propiedades proyectivas de una configuración.

El teorema de Desargues solo involucra propiedades proyectivas, y como concurrencia y colinealidad son básicas en la geometría proyectiva, es uno de los teoremas más importantes de ese campo; a veces se le toma como su **teorema fundamental**.

La prueba dada usa medidas (Menelao), aunque existe una demostración completamente no métrica, deseable para desarrollar la geometría proyectiva; aquí interesa ver cómo se obtiene a partir de Menelao.`,
    },
    {
      id: 'c3-ej2',
      titulo: 'Ejercicios (3.7–3.9)',
      pagina: 36,
      explicacion: String.raw`Siete ejercicios. En resumen piden:

- **1:** ¿qué recta es el eje de perspectiva de dos triángulos homotéticos?
- **2:** relacionar con Desargues el problema: dadas dos rectas y un punto fuera de ellas, trazar con regla sola la recta del punto al punto de intersección de las dos rectas sin usar ese punto.
- **3–4:** si tres triángulos tienen un centro de perspectiva común, sus tres ejes de perspectiva son concurrentes; si están en perspectiva por pares con un eje común, los tres centros son colineales.
- **5:** si $AA'$, $BB'$, $CC'$ concurren, los seis puntos de intersección de $AB, A'B'$; $BC, B'C'$; $CA, C'A'$; $A'B, AB'$; $B'C, BC'$; $C'A, CA'$ están de tres en tres en cuatro rectas.
- **6:** verificar que la configuración de Desargues (Fig. 18) tiene diez líneas y diez puntos, con tres puntos en cada línea y tres líneas por cada punto, y que contiene diez pares de triángulos en perspectiva.
- **7:** mostrar que siempre se puede trazar un triángulo en perspectiva con uno dado y semejante a otro dado.`,
    },
  ],
};

export default cap03;
