import type { Capitulo } from '../tipos';

// Shively, «Introducción a la Geometría Moderna», capítulo 8 (págs. impresas 107–114; del PDF 100–107).
// Las páginas de este archivo son las del PDF (la impresa es la del PDF + 7).
const capitulo: Capitulo = {
  id: 'c8',
  num: 'Capítulo 8',
  titulo: 'Polos y polares',
  pagina: 100,
  explicacion: String.raw`El capítulo define la **polar** de un punto y el **polo** de una recta respecto a una circunferencia, usando los puntos inversos del capítulo 7. Con eso se obtiene una correspondencia biunívoca entre puntos y rectas del plano. El resultado central es el **teorema fundamental** (si la polar de $P$ pasa por $Q$, la polar de $Q$ pasa por $P$), del que salen los puntos y rectas **conjugados**, varias **relaciones armónicas**, la construcción de la polar con regla sola a partir de un **cuadrángulo inscrito**, el **principio de dualidad**, los **triángulos autopolares** y la **circunferencia polar** de un triángulo obtusángulo.`,
  temas: [
    {
      id: 'c8-s1',
      temarioId: 'opt_BI_6:3',
      titulo: '8.1 Definiciones',
      pagina: 100,
      explicacion: String.raw`Sea $O$ el centro de una circunferencia dada y sean $P$ y $P'$ puntos inversos respecto a ella. La recta $p$ que pasa por $P'$ y es **perpendicular a $PP'$** es la **línea polar** (o simplemente la **polar**) de $P$; el punto $P$ es el **polo** de la recta $p$.

Según la posición del punto:

- si $P$ está **fuera** de la circunferencia, su polar la corta;
- si $P$ está **en** la circunferencia, su polar es la tangente en $P$;
- si $P$ está **dentro**, su polar no la corta.

Cuando $P$ es exterior se pueden trazar dos tangentes desde él; si $A$ y $B$ son los puntos de contacto, la cuerda $AB$ (la **cuerda de contacto**) es la polar de $P$.

Casos límite: la polar del centro $O$ se define como la **recta al infinito**, y el polo de un diámetro es un **punto al infinito**. Con estas convenciones, la relación polo–polar es una **correspondencia biunívoca entre todos los puntos y todas las rectas del plano**.`,
    },
    {
      id: 'c8-s2',
      temarioId: 'opt_BI_6:3',
      titulo: '8.2 Teorema fundamental',
      pagina: 100,
      explicacion: String.raw`**Teorema.** Si, respecto a una circunferencia dada, la polar de $P$ pasa por $Q$, entonces la polar de $Q$ pasa por $P$.

**Idea de la demostración.** Por hipótesis, la perpendicular a $OP$ en $P'$ (el inverso de $P$) pasa por $Q$. Sea $Q'$ el inverso de $Q$. Como $OP\cdot OP' = OQ\cdot OQ'$, las rectas $PQ'$ y $P'Q$ son **antiparalelas** respecto a $OP$ y $OQ$; como $P'Q$ es perpendicular a $OP$, resulta que $PQ'$ es perpendicular a $OQ$. Es decir, la polar de $Q$ pasa por $P$.

**Corolario.** Si $p$ y $q$ son rectas tales que el polo de $p$ está en $q$, entonces el polo de $q$ está en $p$.

De aquí se concluye que **las polares de los puntos de una hilera forman un haz** y que **los polos de las rectas de un haz forman una hilera**.

**Conjugados.** Dos puntos tales que la polar de uno pasa por el otro son **puntos conjugados**; dos rectas tales que el polo de cada una está en la otra son **rectas conjugadas**. Cada punto de una recta tiene en ella un conjugado: el punto donde la recta corta la polar del punto. Análogamente, cada recta por un punto tiene una conjugada por ese punto.

Propiedades que el libro da como evidentes:

- **(a)** De dos puntos conjugados distintos sobre una recta que corta la circunferencia, uno está dentro y el otro fuera.
- **(b)** De dos rectas conjugadas distintas que se cortan fuera de la circunferencia, una corta la circunferencia y la otra no.
- **(c)** Todo punto de la circunferencia es conjugado de todos los puntos de la tangente en él.
- **(d)** Toda tangente es conjugada de todas las rectas que pasan por su punto de contacto.`,
    },
    {
      id: 'c8-s3',
      temarioId: 'opt_BI_6:3',
      titulo: '8.3 Relaciones armónicas',
      pagina: 101,
      explicacion: String.raw`La teoría de polos y polares está muy ligada a la división armónica (capítulo 4). El libro da tres teoremas.

**Teorema 1.** Si dos puntos conjugados están en una recta que corta la circunferencia, están **separados armónicamente** por los puntos de intersección.

*Idea:* sean $A$ y $B$ conjugados y $A'$ el inverso de $A$. Entonces $A'B$ es la polar de $A$, así que el ángulo en $A'$ es recto y la circunferencia de diámetro $AB$ pasa por $A'$. Al pasar por los inversos $A$ y $A'$ es **ortogonal** a la circunferencia dada, y por eso $A$ y $B$ quedan separados armónicamente por los puntos donde su recta corta la circunferencia (sección 4.10).

*Consecuencia:* si una recta variable por un punto dado corta la circunferencia, los conjugados armónicos del punto respecto a las dos intersecciones están todos en la **polar del punto**.

**Teorema 2.** Si dos rectas conjugadas se cortan fuera de la circunferencia, están **separadas armónicamente por las tangentes** trazadas desde su punto de intersección.

*Idea:* sean $a$ y $b$ conjugadas que se cortan en $S$, exterior, y $p$, $q$ las tangentes desde $S$ con puntos de contacto $P$ y $Q$. La recta $PQ$ (polar de $S$) corta a $a$ y $b$ en $A$ y $B$. La polar de $B$ pasa por $S$; además el polo de $b$ es un punto $C$ de $a$, así que la polar de $B$ pasa por $C$. Como $S \neq C$ están ambos en $a$, la recta $a$ es la polar de $B$. Entonces $A$ y $B$ son conjugados, la hilera $ABPQ$ es armónica (teorema 1) y el haz $a, b, p, q$ es armónico.

**Teorema 3.** Si cuatro puntos de una recta son armónicos, **sus polares también son armónicas**.

*Idea:* sean $A, B, C, D$ armónicos. Sus polares $a, b, c, d$ pasan por $S$, el polo de la recta que los contiene. Cada polar es perpendicular a la recta que une su polo con el centro $O$, así que el ángulo entre dos rectas cualesquiera del haz $O(ABCD)$ es igual al ángulo entre las polares correspondientes; por tanto el haz de polares es armónico.`,
    },
    {
      id: 'c8-s4',
      temarioId: 'opt_BI_6:3',
      titulo: '8.4 Relación con un cuadrángulo inscrito',
      pagina: 103,
      explicacion: String.raw`Sean $A, B, C, D$ los vértices de un **cuadrángulo completo inscrito** en una circunferencia, y sean $P$, $Q$, $R$ los puntos donde se cortan los pares de lados opuestos (los vértices del **triángulo diagonal**, Fig. 72 del libro).

Como el haz $P(TT'RQ)$ es armónico, la recta $PR$ corta a $BC$ en el conjugado armónico de $Q$ respecto a $B$ y $C$, y corta a $AD$ en el conjugado de $Q$ respecto a $A$ y $D$. Por la sección 8.3, $PR$ es la **polar de $Q$**. Del mismo modo $QR$ es la polar de $P$, y por el teorema fundamental $PQ$ es la polar de $R$. Así:

- **cada lado del triángulo diagonal es la polar del vértice opuesto**;
- $Q$ y $R$ están separados armónicamente por los pares de puntos $S, S'$ y $T, T'$.

Si además se trazan las tangentes en $B$ y $C$, su intersección $L$ está en $PR$: la polar de $L$ es $BC$, que pasa por $Q$, y entonces la polar de $Q$, que es $PR$, pasa por $L$. En general, las tangentes en dos vértices cualesquiera del cuadrángulo se cortan en la polar del vértice del triángulo diagonal que está en el lado que pasa por los puntos de tangencia.

**Teorema.** Si los vértices de un cuadrángulo completo están en una circunferencia y los lados de un cuadrilátero completo son tangentes a ella en esos vértices, los seis vértices del cuadrilátero están, por pares, en los lados del triángulo diagonal del cuadrángulo.

**Construcción de la polar con regla sola.**

- Si $P$ no está en la circunferencia: por $P$ se trazan dos secantes, una que corta en $A$ y $B$, otra en $C$ y $D$. Si $Q = AD\cap BC$ y $R = AC\cap BD$, la recta $QR$ es la polar de $P$.
- Si $P$ está en la circunferencia, su polar es la tangente en $P$: se traza cualquier secante por $P$, se construye su polo $Q$ y la recta $PQ$ es la tangente buscada.`,
    },
    {
      id: 'c8-s5',
      temarioId: 'opt_BI_6:3',
      titulo: '8.5 Principio de dualidad',
      pagina: 104,
      explicacion: String.raw`La relación polo–polar es una correspondencia biunívoca entre los puntos y las rectas del plano (8.1); aquí se ve qué da el principio de dualidad (sección 4.13) en esta relación.

Desde el punto de vista de la dualidad, una curva puede verse como un **conjunto de puntos** o como un **conjunto de rectas**: la familia de rectas de las que la curva es la envolvente. Así, **punto en una curva** y **recta tangente a una curva** son elementos duales, y a todo teorema proyectivo que incluya uno o ambos le corresponde un segundo teorema, su **dual**.

La sección anterior muestra que toda la teoría de polos y polares puede referirse a cuadrángulos completos inscritos y cuadriláteros completos circunscritos, liberándola de relaciones métricas. Hecho esto, se ve que **el dual de un punto es su polar y el dual de una recta es su polo**. Por ejemplo, el teorema y el corolario de la sección 8.2 son duales uno del otro. El libro invita a revisar con este principio todas las discusiones que siguen.`,
    },
    {
      id: 'c8-s6',
      temarioId: 'opt_BI_6:3',
      titulo: '8.6 Triángulo autopolar',
      pagina: 104,
      explicacion: String.raw`Un triángulo es **autopolar** (o **autoconjugado**) respecto a una circunferencia cuando cada vértice es el polo del lado opuesto. Si sus vértices son todos finitos, se demuestran fácilmente estas propiedades:

- **(a)** Su ortocentro es el centro de la circunferencia.
- **(b)** Uno y sólo uno de sus vértices está dentro de la circunferencia.
- **(c)** El ángulo del triángulo cuyo vértice está dentro de la circunferencia es obtuso.

**Construcción.** Se toma un vértice arbitrario, un segundo vértice en la polar del primero, y el tercero en la intersección de las polares de los otros dos.

Ejemplo ya visto: el triángulo diagonal de un cuadrángulo completo inscrito (8.4) es autopolar.`,
    },
    {
      id: 'c8-s7',
      temarioId: 'opt_BI_6:3',
      titulo: '8.7 Circunferencia polar',
      pagina: 105,
      explicacion: String.raw`Respecto a una circunferencia dada hay una infinidad de triángulos autopolares; en cambio, hay **a lo más una** circunferencia respecto a la cual un triángulo dado es autopolar. Para que exista, el triángulo debe ser **obtusángulo**; en ese caso se llama **circunferencia polar del triángulo**.

**Construcción.** Para el triángulo obtusángulo $ABC$ (obtuso en $A$), la circunferencia polar tiene centro en el ortocentro $O$ y radio igual a la **media proporcional** de $OA$ y $OD$, donde $D$ es el pie de la altura por $A$:
$$r^2 = OA\cdot OD.$$

Como un vértice y el pie de la altura que pasa por él son inversos respecto a la circunferencia polar, **toda circunferencia que tenga una altura del triángulo como cuerda es ortogonal a la circunferencia polar**. En particular, las circunferencias que tienen por diámetros los lados del triángulo son ortogonales a ella.`,
    },
    {
      id: 'c8-s8',
      temarioId: 'opt_BI_6:3',
      titulo: '8.8 Circunferencias polares de triángulos de un grupo ortocéntrico',
      pagina: 105,
      explicacion: String.raw`De los cuatro triángulos de un grupo ortocéntrico, **tres son obtusángulos**. En la Fig. 74 del libro el cuadrángulo es tal que los triángulos $DAB$, $DBC$ y $DCA$ son obtusángulos en $D$. Sus circunferencias polares tienen centros en sus ortocentros $C$, $A$ y $B$; sean $r_1$, $r_2$, $r_3$ los radios de las circunferencias polares de centros $C$, $A$, $B$ respectivamente. Con $A_1$ el pie de la altura sobre $BC$:
$$r_3^2 = BA_1\cdot BC,\qquad r_1^2 = A_1C\cdot BC,$$
y entonces
$$r_3^2 + r_1^2 = (BA_1 + A_1C)\cdot BC = \overline{BC}^2,$$
lo que demuestra que las circunferencias de centros $B$ y $C$ son **ortogonales**.

Como $A_1$ y $C$ son inversos respecto a la circunferencia de centro $B$, la recta $A_1A$ es la polar de $C$ respecto a ella, y pasa por los puntos comunes a las circunferencias $B$ y $C$.

**Teorema.** Las circunferencias polares de los tres triángulos obtusángulos de un grupo ortocéntrico son **ortogonales por pares**, y sus puntos de intersección están en los tres lados del cuadrángulo que pasan por el vértice común de los ángulos obtusos.`,
    },
    {
      id: 'c8-ej',
      temarioId: 'opt_BI_6:3',
      titulo: 'Ejercicios',
      pagina: 106,
      explicacion: String.raw`El capítulo cierra con 18 ejercicios. En resumen piden:

- Describir la correspondencia entre los puntos del plano y sus conjugados polares (1); probar que las polares de dos puntos conjugados son conjugadas (2).
- Construcciones: la polar de un cuarto punto respecto a la circunferencia determinada por tres puntos sin dibujarla (3); la tangente en un punto con regla sola (4); una circunferencia respecto a la cual un punto y una recta dados sean polo y polar, discutiendo la unicidad (15); las tangentes desde el punto inaccesible donde se cortan dos rectas, con regla sola (18).
- Probar que el triángulo diagonal de un cuadrilátero completo circunscrito es autopolar (5).
- Circunferencia polar: el inverso de un lado respecto a ella es la circunferencia cuyo diámetro une el vértice opuesto con el ortocentro (6); el inverso de la circunferencia circunscrita de un obtusángulo es la de los nueve puntos (9); seis puntos concíclicos ligados a las alturas y a la circunferencia polar (11); completar los detalles de 8.8 (14).
- Lugares geométricos: el polo de $PP'$ cuando $PP'$ subtiende un ángulo constante desde un punto fijo es una circunferencia (7); el lugar de un punto cuyas polares respecto a dos circunferencias forman un ángulo fijo (8).
- Otros: una recta $PP'$ que pasa por un punto fijo (10); vértices de un cuadrado conjugados (12); puntos de contacto de una tangente común conjugados respecto a cualquier circunferencia coaxial (13); un punto diagonal que es polo de una recta dada y las polares de los otros dos (16, 17).`,
    },
  ],
};

export default capitulo;
