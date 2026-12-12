import type { Capitulo } from '../tipos';

// Shively, «Introducción a la Geometría Moderna», capítulo 9 (págs. impresas 115–127; del PDF 108–120).
// Las páginas de este archivo son las del PDF (la impresa es la del PDF + 7).
const capitulo: Capitulo = {
  id: 'c9',
  num: 'Capítulo 9',
  titulo: 'Razón cruzada',
  pagina: 108,
  explicacion: String.raw`El capítulo generaliza la división armónica: para cuatro puntos colineales cualesquiera define la **razón cruzada** $\{ABCD\}$, y para cuatro rectas concurrentes la razón cruzada del haz. El teorema base es que un haz y cualquier transversal tienen la misma razón cruzada. Siguen los **seis valores** que toma la razón cruzada al permutar los puntos, la construcción del cuarto punto, las propiedades de razón cruzada en una **circunferencia**, y con ellas los teoremas de **Pascal**, **Brianchon** y **Pappus**. Termina con los **puntos autocorrespondientes**, la **regla geométrica de la falsa posición** y el **problema de Apolonio** resuelto por el método de Casey.`,
  temas: [
    {
      id: 'c9-s1',
      temarioId: 'opt_BI_6:4',
      titulo: '9.1 Definiciones',
      pagina: 108,
      explicacion: String.raw`En la división armónica, el segmento $AB$ está dividido por $C$ y $D$ en razones cuyo cociente es $-1$. Si los cuatro puntos colineales $A, B, C, D$ están en posiciones cualesquiera, la razón de razones
$$\{ABCD\} = \frac{AC}{CB}\Big/\frac{AD}{DB}$$
se llama **razón cruzada** de los cuatro puntos (los segmentos son dirigidos).

Si $OA$, $OB$, $OC$, $OD$ son cuatro rectas concurrentes en un punto finito $O$, su razón cruzada es
$$O\{ABCD\} = \frac{\operatorname{sen} AOC}{\operatorname{sen} COB}\Big/\frac{\operatorname{sen} AOD}{\operatorname{sen} DOB},$$
y $\{abcd\}$ denota la razón cruzada de cuatro rectas concurrentes $a, b, c, d$. (El caso en que el vértice del haz está al infinito se trata en 9.2.)

Los términos **razón anarmónica** y **razón doble** se usan como sinónimos de razón cruzada.

Hechos básicos:

- Cuatro elementos son **armónicos** si y sólo si su razón cruzada vale $-1$.
- Si $A, B, C$ son tres puntos colineales distintos: $\{ABCC\} = 1$, $\{ABCB\} = 0$ y $\{ABCA\} = \infty$. Inversamente, si la razón cruzada de cuatro puntos vale $1$, $0$ o $\infty$, dos de los puntos coinciden.
- Dados $A, B, C$ distintos y colineales y un real $\lambda$ cualquiera, existe un **único** punto $D$ colineal con ellos tal que $\{ABCD\} = \lambda$.
- Los pares $A, B$ y $C, D$ (puntos distintos) **se separan** mutuamente o no según que $\{ABCD\}$ sea **negativa** o **positiva**.`,
    },
    {
      id: 'c9-s2',
      temarioId: 'opt_BI_6:4',
      titulo: '9.2 Relaciones de razón cruzada de hileras y haces',
      pagina: 109,
      explicacion: String.raw`**Teorema.** La razón cruzada de un haz de cuatro rectas es igual a la razón cruzada de la hilera de cuatro puntos en que **cualquier transversal** que no pase por el vértice corta las cuatro rectas.

Cuando el vértice es finito, la prueba es semejante a la de la sección 4.6 (transversal de un haz armónico). Si el vértice está al infinito, de modo que las cuatro rectas son paralelas, el contenido del teorema se toma como **definición** de la razón cruzada del haz.

**Corolarios.**

1. Si dos transversales de un haz de cuatro rectas, que no pasan por el vértice, las cortan en $A, B, C, D$ y en $A', B', C', D'$, entonces $\{ABCD\} = \{A'B'C'D'\}$.
2. Si dos haces con vértices $O$ y $O'$ son subtendidos por la misma hilera $A, B, C, D$, entonces $O\{ABCD\} = O'\{ABCD\}$.
3. Si $A, B, C, D$ y $A', B', C', D'$ son dos hileras en rectas distintas con $\{ABCD\} = \{A'B'C'D'\}$, y $O$, $O'$ son dos puntos distintos colineales con $A$ y $A'$, entonces los puntos de intersección de los pares de rectas $OB, O'B'$; $OC, O'C'$ y $OD, O'D'$ son **colineales**.`,
    },
    {
      id: 'c9-s3',
      temarioId: 'opt_BI_6:4',
      titulo: '9.3 Los seis valores de la razón cruzada',
      pagina: 110,
      explicacion: String.raw`Con cuatro letras hay 24 permutaciones, y por tanto 24 razones cruzadas de cuatro puntos colineales; pero no son todas distintas. Se agrupan en **seis grupos de cuatro** con el mismo valor: si uno de los valores es $\lambda$, los otros son
$$\frac{1}{\lambda},\quad 1-\lambda,\quad \frac{1}{1-\lambda},\quad \frac{\lambda-1}{\lambda},\quad \frac{\lambda}{\lambda-1}.$$

**Cómo se obtienen.**

- Si $\{ABCD\} = \lambda$, de la definición se ve que $\{BADC\}$, $\{CDAB\}$ y $\{DCBA\}$ también valen $\lambda$.
- Del mismo modo, $\{ABDC\}$, $\{BACD\}$, $\{CDBA\}$ y $\{DCAB\}$ valen $1/\lambda$.
- Para $\{ACBD\}$ se usa la identidad de la sección 1.2,
$$AB\cdot CD + AC\cdot DB + AD\cdot BC = 0.$$
Dividiendo entre $AD\cdot BC$ y reordenando queda
$$\frac{AB}{BC}\Big/\frac{AD}{DC} = 1 - \frac{AC}{CB}\Big/\frac{AD}{DB},$$
es decir, $\{ACBD\} = 1 - \lambda$. Intercambiando $B$ y $D$: $\{ACDB\} = \dfrac{1}{1-\lambda}$.
- Razonando igual: $\{ADBC\} = 1 - \dfrac{1}{\lambda} = \dfrac{\lambda-1}{\lambda}$ y $\{ADCB\} = \dfrac{\lambda}{\lambda-1}$.

A cada uno de estos valores le corresponden cuatro permutaciones. Conclusión: **la razón cruzada no cambia** si se intercambian dos puntos y, a la vez, se intercambian los otros dos.`,
    },
    {
      id: 'c9-s4',
      temarioId: 'opt_BI_6:4',
      titulo: '9.4 Construcción del cuarto elemento dados tres',
      pagina: 111,
      explicacion: String.raw`**Problema.** Dados tres puntos colineales distintos $A, B, C$, construir un cuarto punto $D$ colineal con ellos tal que $\{ABCD\}$ sea igual a un número dado $\lambda$.

**Construcción.** Por $C$ se traza cualquier recta que corte la recta dada, y en ella se toman $A'$ y $B'$ de modo que $\dfrac{CA'}{CB'} = \lambda$. Si $AA'$ y $BB'$ se cortan en $D'$, por $D'$ se traza la paralela a $CB'$, que corta la recta dada en $D$. Ese es el punto buscado, porque
$$\frac{BD}{BC} = \frac{DD'}{CB'}\qquad\text{y}\qquad \frac{AD}{AC} = \frac{DD'}{CA'},$$
y dividiendo y reordenando
$$\frac{AC}{CB}\Big/\frac{AD}{DB} = \frac{CA'}{CB'} = \lambda.$$
La existencia y la unicidad de $D$ se ven en la construcción misma.

El problema dual, **construir una recta por el punto de intersección de tres rectas concurrentes de modo que la razón cruzada de las cuatro tenga un valor dado**, se reduce de inmediato a éste mediante las relaciones de la sección 9.2.`,
    },
    {
      id: 'c9-s5',
      temarioId: 'opt_BI_6:4',
      titulo: '9.5 Propiedades de razón cruzada de una circunferencia',
      pagina: 112,
      explicacion: String.raw`Tres propiedades:

**1. Cuatro puntos de una circunferencia vistos desde otro punto de ella.** Si $A, B, C, D$ son concíclicos y $O$, $O'$ son dos puntos de la misma circunferencia, entonces
$$O(ABCD) = O'(ABCD).$$
Es consecuencia inmediata de la igualdad de los ángulos correspondientes de los dos haces (ángulos inscritos que abarcan los mismos arcos).

**2. Cuatro tangentes fijas y una tangente variable.** Si las tangentes en cuatro puntos fijos $A, B, C, D$ de una circunferencia cortan a una tangente en un punto variable $P$ en $A', B', C', D'$, la razón cruzada $\{A'B'C'D'\}$ es **constante**. En la Fig. 80 los lados correspondientes de los ángulos $A'OC'$ y $APC$ son perpendiculares, así que los senos de esos ángulos son iguales; lo mismo pasa con los demás ángulos de los haces $O(A'B'C'D')$ y $P(ABCD)$. Por tanto esos haces tienen la misma razón cruzada, y como $P(ABCD)$ no depende de $P$ (propiedad 1), $\{A'B'C'D'\}$ es constante.

**3. Una circunferencia que corta las cuatro rectas de un haz.** Si una circunferencia corta las cuatro rectas de un haz cuyo vértice $O$ no está en ella, en los pares $A, A'$; $B, B'$; $C, C'$; $D, D'$, y $S$, $S'$ son dos puntos cualesquiera de la circunferencia, entonces los haces $S(ABCD)$ y $S'(A'B'C'D')$ tienen la misma razón cruzada. Se demuestra viendo que las intersecciones de $AB'$ y $A'B$, de $AC'$ y $A'C$, y de $AD'$ y $A'D$ están todas en la **polar del vértice $O$** (capítulo 8). Entonces
$$A'\{ABCD\} = A\{A'B'C'D'\},$$
y de aquí
$$S\{ABCD\} = S'\{A'B'C'D'\}.$$`,
    },
    {
      id: 'c9-s6',
      temarioId: 'opt_BI_6:4',
      titulo: '9.6 Teorema de Pascal',
      pagina: 113,
      explicacion: String.raw`Teorema descubierto por Blas Pascal a los 16 años, en 1639. Aquí se da para un hexágono inscrito en una **circunferencia**; existe un teorema similar para un hexágono inscrito en cualquier **sección cónica**, y por eso es claro que el recíproco del teorema de la circunferencia no es verdadero.

**Teorema.** Los puntos de intersección de los lados opuestos de un hexágono inscrito en una circunferencia son **colineales**.

**Idea de la demostración (Fig. 82).** En el hexágono inscrito $ABCDEF$ sean $P$, $Q$, $R$ las intersecciones de los pares de lados opuestos $AB, DE$; $BC, EF$; $CD, FA$. Sea $H$ el punto donde $AF$ corta a $ED$ y $K$ donde $EF$ corta a $CD$. Por 9.5, $A\{EBDF\} = C\{EBDF\}$; cortando el primer haz con $ED$ y el segundo con $EF$:
$$\{EPDH\} = \{EQKF\}.$$
Uniendo $R$ con estas dos hileras,
$$R\{EPDH\} = R\{EQKF\}.$$
La primera, tercera y cuarta rectas de los dos haces coinciden ($RE$; $RD = RK$; $RH = RF$), así que también coinciden las segundas: $P$, $Q$ y $R$ son colineales.

La recta que contiene a $P$, $Q$, $R$ es la **línea de Pascal** del hexágono. Uniendo los mismos seis puntos en otro orden se obtienen otros hexágonos con los mismos vértices; cada uno tiene su línea de Pascal, y se puede demostrar que las **sesenta** líneas de los sesenta hexágonos posibles son distintas (el libro remite a Lachlan, *Modern Pure Geometry*, págs. 113–117).`,
    },
    {
      id: 'c9-s7',
      temarioId: 'opt_BI_6:4',
      titulo: '9.7 Teorema de Brianchon',
      pagina: 113,
      explicacion: String.raw`De las varias formas de probarlo, el libro elige la que refleja cómo fue descubierto: es el **dual** del teorema de Pascal, y como éste se aplica a hexágonos circunscritos a cualquier cónica; aquí se enuncia y prueba para una circunferencia.

**Teorema.** Las rectas que unen los vértices opuestos de un hexágono circunscrito a una circunferencia son **concurrentes**.

**Idea de la demostración (Fig. 83).** Sea $ABCDEF$ circunscrito a la circunferencia $O$ y $A'B'C'D'E'F'$ el hexágono formado por los puntos de tangencia. Sean $P = A'B'\cap D'E'$, $Q = B'C'\cap E'F'$, $R = C'D'\cap F'A'$. Como las polares de $A$ y de $D$ pasan por $P$, la polar de $P$ es $AD$; del mismo modo las polares de $Q$ y $R$ son $BE$ y $CF$. Por el teorema de Pascal, $P$, $Q$, $R$ son colineales, así que sus polares $AD$, $BE$, $CF$ son concurrentes.

El punto de concurrencia es el **punto de Brianchon** del hexágono. Hay sesenta hexágonos cuyos lados están en las mismas seis tangentes, y sus sesenta puntos de Brianchon son todos distintos.`,
    },
    {
      id: 'c9-s8',
      temarioId: 'opt_BI_6:4',
      titulo: '9.8 Teorema de Pappus',
      pagina: 114,
      explicacion: String.raw`**Teorema.** Si los vértices de un hexágono están **alternativamente en dos rectas**, los puntos de intersección de sus pares de lados opuestos son **colineales**.

Puede verse como un caso especial del teorema de Pascal para un hexágono inscrito en una sección cónica (el par de rectas). Con la notación de la sección 9.6, la prueba dada allí se aplica sin modificación a este teorema.`,
    },
    {
      id: 'c9-s9',
      temarioId: 'opt_BI_6:4',
      titulo: '9.9 Puntos autocorrespondientes',
      pagina: 114,
      explicacion: String.raw`Si $A, B, C$ y $A', B', C'$ son dos ternas de puntos en la misma recta, a cada punto $D$ de la recta le corresponde un punto $D'$ tal que $\{ABCD\} = \{A'B'C'D'\}$. La pregunta es si existe un punto $D$ que se corresponda **a sí mismo**:
$$\{ABCD\} = \{A'B'C'D\}.$$
Tal punto se llama **punto autocorrespondiente**. Puede haber **dos, uno o ninguno**.

**Construcción (Fig. 85).** Se dibuja cualquier circunferencia en el plano y se toma en ella un punto $O$. Se une $O$ con cada punto dado, y se llaman $A_1, B_1, C_1, A_1', B_1', C_1'$ las segundas intersecciones de esas rectas con la circunferencia. Sea $P = A_1B_1'\cap A_1'B_1$ y $Q = A_1C_1'\cap A_1'C_1$. Si la recta $PQ$ corta la circunferencia en $D_1$ y $E_1$, las rectas $OD_1$ y $OE_1$ cortan la recta dada en los puntos autocorrespondientes $D$ y $E$.

**Prueba.** Sea $S$ la intersección de $PQ$ con $A_1A_1'$. Entonces
$$\{ABCD\} = O\{A_1B_1C_1D_1\} = A_1'\{A_1B_1C_1D_1\} = \{SPQD_1\} = A_1\{A_1'B_1'C_1'D_1\} = O\{A_1'B_1'C_1'D_1\} = \{A'B'C'D\}.$$
Así $D$ es autocorrespondiente, y lo mismo $E$.

También se demuestra que si existe un punto autocorrespondiente $D$, la recta $PQ$ debe pasar por $D_1$, es decir, tener un punto en común con la circunferencia. Por eso: si $PQ$ es **tangente** a la circunferencia hay **uno y sólo uno** autocorrespondiente, y si **no la corta** no hay ninguno. La recta $PQ$ es la **línea de Pascal** del hexágono $A_1B_1'C_1A_1'B_1C_1'$, de modo que $B_1C_1'$ y $B_1'C_1$ también se cortan en ella.

La misma construcción da los **rayos autocorrespondientes** de dos haces con vértice común, definidos de forma análoga.`,
    },
    {
      id: 'c9-s10',
      temarioId: 'opt_BI_6:4',
      titulo: '9.10 Regla geométrica de la falsa posición',
      pagina: 116,
      explicacion: String.raw`La regla se ilustra con un problema.

**Problema.** Construir un triángulo cuyos vértices estén en los lados de un triángulo dado $pqr$ y cuyos lados pasen por los vértices de un segundo triángulo dado $ABC$ (Fig. 86).

**Solución.** Se empieza con un punto cualquiera $P$ en $p$: se traza $PA$, que corta a $q$ en $Q$; luego $QB$, que corta a $r$ en $R$; luego $RC$, que corta a $p$ en $P'$. Si $P$ coincide con $P'$, el problema está resuelto. Si no, se repite el proceso desde otros dos puntos arbitrarios $P_1$ y $P_2$ de $p$, obteniendo $P_1'$ y $P_2'$. Si ni $P_1$ y $P_1'$ ni $P_2$ y $P_2'$ coinciden, se construyen los **puntos autocorrespondientes** $M$ y $N$ determinados por las ternas $P, P_1, P_2$ y $P', P_1', P_2'$ (sección 9.9). Si existen, y se parte de uno de ellos, digamos $M$, siguiendo la misma secuencia de operaciones se regresa a $M$, y se tiene una solución.

- Dos puntos autocorrespondientes: **dos soluciones**.
- Ninguno: **no hay solución**.

La solución puede verse como una construcción lograda después de **tres intentos infructuosos**: los resultados de esos fracasos son la base del éxito.`,
    },
    {
      id: 'c9-s11',
      temarioId: 'opt_BI_6:4',
      titulo: '9.11 Problema de Apolonio',
      pagina: 117,
      explicacion: String.raw`El **problema de Apolonio** es dibujar una circunferencia tangente a tres circunferencias dadas. Revisando los casos, el número de soluciones va de ninguna a un **máximo de ocho**. Hay muchos métodos, algunos elementales; otros más elegantes usan inversión, polos y polares y razón cruzada. El que se presenta, suponiendo que los centros son finitos y no colineales, se debe a **Casey**.

**Análisis (Fig. 87).** Supóngase que existe una circunferencia $O$ que toca a las tres dadas, de centros $O_1, O_2, O_3$, en $P, Q, R$. Entonces los triángulos $O_1O_2O_3$ y $PQR$ están en **perspectiva**, y el centro de perspectiva es el centro de la circunferencia tangente. Como una circunferencia tangente a otras dos las toca en un par de **puntos antihomólogos**, el eje de perspectiva pasa por tres **centros de homotecia** $H, K, L$ de las circunferencias dadas tomadas por pares.

**Construcción.** Por $H$ se traza cualquier recta que corte las circunferencias $O_2$ y $O_3$ en puntos antihomólogos $Q_1$ y $R_1$. Se trazan $KR_1$ y $LQ_1$, y se llaman $P_1$ y $P_1'$ los puntos antihomólogos de $R_1$ y $Q_1$ donde esas rectas cortan la circunferencia $O_1$. Del mismo modo se obtienen otros dos pares $P_2, P_2'$ y $P_3, P_3'$ en $O_1$. Si los dos puntos de alguno de esos pares coinciden, se ha encontrado un punto de tangencia de $O$ con una de las circunferencias. Si no, se consideran los haces $S(P_1P_2P_3P_4)$ y $S(P_1'P_2'P_3'P_4')$, donde $P_4, P_4'$ es un cuarto par de puntos correspondientes y $S$ un punto cualquiera de la misma circunferencia. Por simetría y por la propiedad de razón cruzada de 9.5, esos haces tienen la misma razón cruzada. Entonces, si se determina $P$ en $O_1$ tal que
$$S\{P_1P_2P_3P\} = S\{P_1'P_2'P_3'P\},$$
ese punto es un punto de tangencia con $O$. Después se encuentran $Q$ y $R$ y se traza la circunferencia por los tres. Como en 9.9, puede haber **dos** puntos autocorrespondientes así.

**Número de soluciones.** Los seis centros de similitud están, de tres en tres, en **cuatro rectas**, y hay dos soluciones para cada una: de ahí el máximo de **ocho**. Si para algunas de esas rectas no existen los dos puntos autocorrespondientes, el número de soluciones es menor.`,
    },
    {
      id: 'c9-ej',
      temarioId: 'opt_BI_6:4',
      titulo: 'Ejercicios',
      pagina: 119,
      explicacion: String.raw`El capítulo cierra con 16 ejercicios. En resumen piden:

- Mostrar que para cuatro puntos armónicos las razones cruzadas en todas sus permutaciones valen $-1$, $2$ y $\tfrac12$ (1); que siempre se puede escoger haz y transversal para que una razón simple de dos segmentos iguale una razón cruzada dada (2).
- Probar con razón cruzada el teorema de Desargues de triángulos en perspectiva (3).
- Probar que la razón cruzada de cuatro puntos de una recta es igual a la de sus polares respecto a cualquier circunferencia (4) y a la de sus inversos respecto a un centro de inversión colineal con ellos (5).
- Construcciones: un segmento con extremos en dos rectas que subtienda ángulos dados desde dos puntos (6); inscribir en una circunferencia un triángulo cuyos lados pasen por tres puntos dados (7); un segmento de longitud dada con extremos en dos rectas que subtienda un ángulo recto en un punto (8).
- Problema de Apolonio: casos con centros colineales (9) y una solución a partir de los problemas de la circunferencia por dos puntos tangente a otra y por un punto tangente a otras dos (10).
- Probar el teorema de Pappus sin razón cruzada (11); encontrar $D$ con $\{ABCD\} = \{BACD\}$ (12); por el punto medio $M$ de una cuerda $AB$ se trazan las cuerdas $CD$ y $EF$; si $DE$ y $CF$ cortan a $AB$ en $G$ y $H$, probar que $M$ es punto medio de $GH$ (13).
- Si $OA\cdot OA' = OB\cdot OB' = OC\cdot OC'$, probar $\{AA'BC\} = \{A'AB'C'\}$ (14; en el escaneo la hipótesis aparece impresa como «$OA\cdot OA = OB\cdot OB''$», una errata evidente).
- Si los lados de un triángulo variable pasan por tres puntos fijos colineales y dos vértices se mueven en rectas fijas, el tercero también (15), y enunciar y probar el dual (16).`,
    },
  ],
};

export default capitulo;
