import type { Capitulo } from '../tipos';

// Shively, «Introducción a la Geometría Moderna», capítulo 11 (págs. impresas 139–152; del PDF 131–144).
// Las páginas de este archivo son las del PDF (la impresa es la del PDF + 8).
const capitulo: Capitulo = {
  id: 'c11',
  num: 'Capítulo 11',
  titulo: 'Construcciones con regla y compás',
  pagina: 131,
  explicacion: String.raw`El capítulo estudia qué se puede construir con los instrumentos clásicos y qué pasa si se cambian. Empieza con los **tres problemas famosos** de los griegos y la prueba de que la duplicación del cubo y la trisección del ángulo son imposibles con regla y compás; recuerda el resultado de **Gauss** sobre los polígonos regulares construibles. Después muestra que se puede trabajar con **menos instrumentos**: con la **regla sola** (si se tienen ciertos datos), con la **regla y una circunferencia fija con su centro** (Poncelet–Steiner) y con el **compás solo** (Mascheroni). Termina con la división de la circunferencia en arcos iguales con compases fijos y con los criterios de **simplicidad y exactitud** de Lemoine.`,
  temas: [
    {
      id: 'c11-s1',
      titulo: '11.1 Introducción',
      pagina: 131,
      temarioId: 'geo_moderna_1:2',
      explicacion: String.raw`La geometría elemental (y buena parte de la de las cónicas) quedó organizada siglos antes de la era cristiana, y con ella el marco para sus construcciones: deben hacerse **solo con regla y compás**. La restricción suele atribuirse a **Platón**.

El libro hace dos observaciones:

- Es **una convención, no una necesidad lógica**: cualquier otro instrumento podría sustituir a la regla, al compás o a ambos, o usarse junto con ellos, sin alterar el aspecto lógico del problema de construcción.
- La restricción es **más rigurosa en apariencia que en realidad**: aunque la regla sin marcas solo traza rectas y el compás solo circunferencias, muchas más cosas son construibles de lo que parece al principio.

El problema de construir con instrumentos distintos de la regla y el compás se ha investigado sistemáticamente; el capítulo presenta algunos de esos resultados.`,
    },
    {
      id: 'c11-s2',
      titulo: '11.2 Los tres problemas famosos',
      pagina: 131,
      temarioId: 'geo_moderna_1:2',
      explicacion: String.raw`Tres problemas interesaron a los griegos y pasaron de generación en generación:

1. la **trisección del ángulo**;
2. la **duplicación del cubo**;
3. la **cuadratura del círculo**.

En los tres se entiende que la construcción debe hacerse **solo con regla y compás**. Atrajeron a muchos de los mejores matemáticos, pero todos los intentos fracasaron, porque en el **siglo XIX** se demostró que son **imposibles**.

Eso no quiere decir que un ángulo no pueda trisecarse, ni que no exista el cubo doble o el cuadrado equivalente a un círculo: si se **modifica adecuadamente la restricción** de instrumentos, cada problema se resuelve con rapidez. Varios geómetras griegos encontraron soluciones así hace más de dos mil años (el libro remite a la *History of Mathematics* de Sanford).`,
    },
    {
      id: 'c11-s3',
      titulo: '11.3 Construcciones con regla y compás',
      pagina: 132,
      temarioId: 'geo_moderna_1:2',
      explicacion: String.raw`Existe un criterio para decidir si un problema puede o no resolverse con regla y compás. Gauss contribuyó de forma importante al estudiar la **división de la circunferencia en $n$ partes iguales**.`,
      subtemas: [
        {
          id: 'c11-s3-a',
          titulo: 'Polígonos regulares construibles',
          pagina: 132,
          explicacion: String.raw`Desde Euclides se sabía dividir la circunferencia en $n$ partes cuando $n$ es de la forma $a\cdot 2^{\alpha}$ con $a = 2, 3, 5, 15$ y $\alpha = 1, 2, 3, \dots$, y durante dos mil años se creyó que no había otros casos.

**Gauss** descubrió que el **polígono regular de 17 lados** es construible y, más en general, que si $p$ es un **primo de la forma** $2^{2^t}+1$ el polígono regular de $p$ lados es construible. Para $t = 0, 1, 2, 3, 4$ estos primos son $3, 5, 17, 257, 65\,537$. **Euler** mostró que para $t = 5$ el número no es primo:
$$2^{32}+1 = 641\cdot 6\,700\,417.$$

El resultado completo es el

**Teorema.** Una condición necesaria y suficiente para que un polígono regular de $n$ lados pueda inscribirse en un círculo con regla y compás es que
$$n = 2^{\alpha}\cdot p_1\cdot p_2\cdots,$$
donde $p_1, p_2, \dots$ son **primos distintos** de la forma $2^{2^t}+1$. (El libro remite a la monografía de Dickson, *Constructions with Ruler and Compasses*.)`,
        },
        {
          id: 'c11-s3-b',
          titulo: 'Imposibilidad de duplicar el cubo y trisecar el ángulo',
          pagina: 133,
          explicacion: String.raw`Se usa, sin demostración (el libro remite a Dickson y a Klein), el

**Teorema.** No es posible construir con regla y compás un segmento cuya longitud sea raíz de una **ecuación cúbica con coeficientes racionales que no tiene raíz racional**.

**Duplicación del cubo.** Si el cubo dado tiene arista $1$, la arista del cubo de volumen doble es raíz de $x^3 - 2 = 0$, que no tiene raíces racionales. Por el teorema, esa arista no se puede construir.

**Trisección.** Basta ver que no se puede construir un ángulo de $40^\circ$, y por tanto no se puede trisecar $120^\circ$. De la identidad
$$4\cos^3\theta - 3\cos\theta = \cos 3\theta$$
con $\theta = 40^\circ$ (y $\cos 120^\circ = -\tfrac12$) resulta $4\cos^3 40^\circ - 3\cos 40^\circ + \tfrac12 = 0$. Con $x = 2\cos 40^\circ$ queda
$$x^3 - 3x + 1 = 0.$$
Sus únicas posibles raíces racionales serían divisores enteros del término constante, y ni $1$ ni $-1$ lo son. Luego $2\cos 40^\circ$ no es construible, ni el ángulo de $40^\circ$, y $120^\circ$ no se puede trisecar con regla y compás. De paso: **no se puede inscribir con regla y compás un polígono regular de nueve lados**.

**Cuadratura del círculo.** Quedó descartada cuando **Lindemann** demostró en **1882** que $\pi$ es **trascendente**. Por eso el círculo no se puede rectificar con regla y compás, ni construir una figura rectilínea de área igual a la de un círculo dado.`,
        },
      ],
    },
    {
      id: 'c11-s4',
      titulo: '11.4 Construcciones con regla solamente',
      pagina: 134,
      temarioId: 'geo_moderna_1:2',
      explicacion: String.raw`Con la regla sola, en general **no** se puede trazar la paralela a una recta dada. Pero sí se puede si en la recta hay **tres puntos $A, B, C$ con $AB = BC$**.

**Construcción (Fig. 95).** Sea $P$ un punto fuera de la recta. Se unen $P$ con $A$ y con $C$, y una recta arbitraria por $B$ corta estas líneas en $Q$ y $S$. Entonces $AS$ y $CQ$ se cortan en $R$, y la recta $PR$ es la paralela buscada (el libro remite a la sección 3.6).

**Recíprocamente**, si se tienen dos rectas paralelas, un segmento en una de ellas puede **bisecarse con la regla sola**; los pasos, dice el libro, son obvios.

De ambas cosas se obtiene la solución de: *trazar con la regla sola una recta por un punto dado, paralela a dos rectas paralelas dadas.*`,
    },
    {
      id: 'c11-s5',
      titulo: '11.5 Construcciones con regla y circunferencia dada',
      pagina: 134,
      temarioId: 'geo_moderna_1:2',
      explicacion: String.raw`**Poncelet**, en su *Traité des propriétés projectives des figures* (1822), sugirió que bastaban la regla y **una circunferencia dada con su centro**; **Steiner** lo demostró 11 años después: *toda construcción posible con regla y compás puede hacerse con la regla sola, si en el plano se da una circunferencia y su centro.*

**Idea de la prueba.** Toda construcción con regla y compás se reduce a hallar: (a) la intersección de dos rectas; (b) las intersecciones de una recta y una circunferencia; (c) las intersecciones de dos circunferencias. La (a) se hace con la regla sola. Falta ver que con regla y la circunferencia fija se puede (1) cortar una recta $l$ con una circunferencia de centro $C$ y radio $r$ dados, y (2) cortar dos circunferencias de centros $C, C'$ y radios $r, r'$ dados. El libro resuelve tres problemas básicos para esto:`,
      subtemas: [
        {
          id: 'c11-s5-p1',
          titulo: 'Problema 1. Paralela por un punto a una recta dada',
          pagina: 135,
          explicacion: String.raw`Sea $E$ un punto cualquiera de la recta $l$ y $C$ el centro de la circunferencia fija (Fig. 96). La recta $EC$ contiene segmentos adyacentes iguales $RC$ y $CQ$ (dos radios), así que, por 11.4, se puede trazar la cuerda $AB$ paralela a $CQ$. Los diámetros $AA'$ y $BB'$ determinan la cuerda $A'B'$; las rectas $AB$ y $A'B'$ cortan $l$ en $D$ y $F$, y resulta $DE = EF$. Con ese segmento bisecado sobre $l$ ya se puede trazar (11.4) la paralela a $l$ por $P$. Si la recta dada corta la circunferencia fija, la construcción se hace con menos pasos.`,
        },
        {
          id: 'c11-s5-p2',
          titulo: 'Problema 2. Perpendicular por un punto a una recta dada',
          pagina: 135,
          explicacion: String.raw`Sea $E$ un punto de $l$ y $C$ el centro de la circunferencia fija; la recta $CE$ la corta en $Q$ y $R$ (Fig. 97). Por $R$ se traza la cuerda $RS$ paralela a $l$. Como $QR$ es un diámetro, $QS \perp RS$, es decir, $QS$ es **perpendicular a $l$**; solo falta trazar por $P$ una paralela a $QS$.`,
        },
        {
          id: 'c11-s5-p3',
          titulo: 'Problema 3. Cuarta proporcional a tres segmentos',
          pagina: 136,
          explicacion: String.raw`Sean los segmentos $a = AB$, $b$, $c$ (Fig. 98). Se trazan rectas arbitrarias $l$ y $l'$ que se cortan en $P$. Por el centro $C$ se trazan paralelas a $a$ y a $l$ que cortan la circunferencia en $D$ y $E$. Por $A$ y $B$ se trazan paralelas a $DE$ y a $CE$ que se cortan en $N$; se dibuja $NP$ y por $B$ la paralela a ella, que corta $l$ en $Q$: entonces $PQ = AB$. Del mismo modo se obtienen $QR = b$ en $l$ y $PS = c$ en $l'$. La recta por $R$ paralela a $QS$ determina el otro extremo de $ST$, que es la **cuarta proporcional**.

**Corolario.** Todo lo construible con regla y compás se puede construir con **regla y compás de radio fijo**. En general, el número de pasos con regla y compás fijo es menor que con regla y circunferencia fija con su centro.`,
        },
      ],
    },
    {
      id: 'c11-s6',
      titulo: '11.6 Geometría de Mascheroni del compás',
      pagina: 136,
      temarioId: 'geo_moderna_1:2',
      explicacion: String.raw`El italiano **L. Mascheroni** estudió las construcciones con **el compás solo** y publicó sus resultados en 1797 en *Geometría del compasso*. Gran parte de la obra trata de la división del círculo en partes iguales, pero también contiene muchas construcciones exactas y aproximadas, y se demuestra que **todo lo construible con regla y compás puede construirse con el compás solo**. Se entiende que una recta queda «construida» cuando se tienen dos de sus puntos.

Mascheroni sostiene que sus construcciones son más elegantes y **más exactas** que las clásicas de Euclides: los puntos se determinan como intersecciones de arcos y, en los problemas que siguen, el ángulo de intersección suele ser grande, así que el punto queda bien determinado.

Otro rasgo de su trabajo, sobre todo en la división de la circunferencia, es el uso de **compases de radio fijo** (*fidèles compas*): si una construcción necesita circunferencias de varios radios, se usa un compás distinto para cada radio, ajustado una vez y sin cambiarlo. Así la abertura se conserva exactamente.`,
    },
    {
      id: 'c11-s7',
      titulo: '11.7 Construcciones fundamentales con el compás',
      pagina: 137,
      temarioId: 'geo_moderna_1:2',
      explicacion: String.raw`Se hacen con el compás solo varias construcciones básicas. Las demostraciones de las más sencillas se omiten y las de las demás solo se indican. Al final se concluye que la intersección de dos rectas y la de una recta con una circunferencia se obtienen con el compás solo; por tanto **toda construcción posible con regla y compás es posible con el compás solo**.`,
      subtemas: [
        {
          id: 'c11-s7-p1',
          titulo: 'Problema 1. Simétrico de un punto respecto a una recta',
          pagina: 137,
          explicacion: String.raw`Para el simétrico de $C$ respecto a la recta $AB$ (Fig. 99) se trazan las circunferencias de centros $A$ y $B$ con radios $AC$ y $BC$; su segundo punto de intersección, $D$, es el simétrico de $C$.`,
        },
        {
          id: 'c11-s7-p2',
          titulo: 'Problema 2. Duplicar, triplicar, etc. un segmento',
          pagina: 137,
          explicacion: String.raw`Con centro $B$ y radio $AB$ se traza una circunferencia y, desde $A$, con el mismo radio se marcan los arcos iguales $AC$, $CD$, $DE$ (Fig. 100). Entonces $A, B, E$ son colineales y $AE = 2AB$ (se recorre media circunferencia con tres cuerdas iguales al radio). Repitiendo se halla $F$ en la recta con $AF = 3AB$, y así sucesivamente.`,
        },
        {
          id: 'c11-s7-p3',
          titulo: 'Problema 3. Cuarta proporcional a tres segmentos',
          pagina: 137,
          explicacion: String.raw`Con segmentos dados $a, b, c$ se trazan circunferencias concéntricas (centro $O$) de radios $a$ y $b$. Con radio $c$ y centro en un punto $P$ de la primera, se marca otro punto $Q$ de esa misma circunferencia. Con un radio conveniente y centros sucesivos $P$ y $Q$ se cortan arcos en la segunda circunferencia, en $P'$ y $Q'$ (Fig. 101). El segmento $P'Q'$ es la cuarta proporcional. La prueba se apoya en la semejanza de los triángulos $OPQ$ y $OP'Q'$, que sale de la congruencia de $OPP'$ y $OQQ'$.`,
        },
        {
          id: 'c11-s7-p4',
          titulo: 'Problema 4. Bisecar un segmento',
          pagina: 138,
          explicacion: String.raw`Mascheroni dio varias soluciones; esta se obtiene de las anteriores (Fig. 102). Se toman dos puntos $C, D$ con $AC = BC = AD = BD$. Se construye la cuarta proporcional al diámetro de una circunferencia, su radio y $AB$, y también la cuarta proporcional al diámetro, el radio y $CD$. Con la primera como radio y centro $A$ se traza un arco; con la segunda como radio y centro $C$, otro que lo corte. Uno de los dos puntos de intersección, $E$, queda dentro del rombo $ACBD$ y es el **punto medio** de $AB$.`,
        },
        {
          id: 'c11-s7-p5',
          titulo: 'Problema 5. Intersección de dos rectas',
          pagina: 138,
          explicacion: String.raw`Sean $AB$ y $CD$ las rectas (Fig. 103). Se construyen los simétricos $C'$ y $D'$ de $C$ y $D$ respecto a $AB$, y después $E$ tal que $CC'ED$ sea un paralelogramo; entonces $D', D, E$ son colineales. Se construye la cuarta proporcional de $D'E$, $D'D$ y $C'E$, y con ella como radio y centros $D$ y $D'$ se halla un punto $F$ que está en $CD$, $C'D'$ y $AB$: es la intersección buscada.`,
        },
        {
          id: 'c11-s7-p6',
          titulo: 'Problema 6. Bisecar un arco de centro conocido',
          pagina: 139,
          explicacion: String.raw`Para el arco $AB$ de centro $O$ (Fig. 104) se determinan $C$ y $D$ tales que $ACOB$ y $AODB$ sean paralelogramos. Con centros $C$ y $D$ y radios iguales a $CB$ se trazan arcos que se cortan en $E$. Con radio $OE$ y centro $C$ se traza un arco que corta $AB$ en $F$; se puede mostrar que $F$ es el **punto medio del arco** $AB$.`,
        },
        {
          id: 'c11-s7-p7',
          titulo: 'Problema 7. Intersecciones de una circunferencia y una recta',
          pagina: 139,
          explicacion: String.raw`Si no se tiene el centro, se halla con las construcciones anteriores. Sea la recta dada por $A$ y $B$ y sea $O$ el centro (Fig. 105). Se construye $O'$, simétrico de $O$ respecto a $AB$. Si $O' \ne O$, la circunferencia de centro $O'$ y el mismo radio corta la dada en los puntos comunes con $AB$, si existen.

Si $O'$ coincide con $O$, la recta pasa por el centro; entonces las intersecciones son los **puntos medios de los arcos** $PQ$, donde $P$ es cualquier punto de la circunferencia y $Q$ su simétrico respecto a $AB$ (problema 6).`,
        },
      ],
    },
    {
      id: 'c11-ej1',
      titulo: 'Ejercicios (secciones 11.1–11.7)',
      pagina: 140,
      temarioId: 'geo_moderna_1:2',
      explicacion: String.raw`Ocho ejercicios. Piden:

1. Decir qué polígonos regulares con $n \le 100$ son construibles con regla y compás.
2. Mostrar que un ángulo se puede trisecar con una **regla con un segmento marcado** y compás (procedimiento indicado con la Fig. 106).
3. Probar que es imposible, con regla y compás, trazar por el vértice $A$ de un rectángulo $ABCD$ una recta en la que $CD$ y la prolongación de $BC$ determinen un segmento $PQ$ de longitud dada (Fig. 107).
4. Demostrar que no se puede construir un ángulo de $1^\circ$ con regla y compás.
5. Trazar la paralela por un punto con una **regla de lados paralelos**, más elemental que la de 11.4.
6. Dividir en $n$ partes iguales, con la regla sola, un segmento $AB$ de una recta en la que $AB = BC$.
7. Con un paralelogramo dado, trazar con la regla sola la paralela a una recta por un punto.
8. Resolver los problemas sugeridos en 11.5 para completar la prueba de que regla y circunferencia fija bastan.`,
    },
    {
      id: 'c11-s8',
      titulo: '11.8 División de la circunferencia en arcos iguales',
      pagina: 140,
      temarioId: 'geo_moderna_1:3',
      explicacion: String.raw`Con lo anterior ya se divide la circunferencia en 2, 3 y 6 partes iguales. Sean $AB$, $BC$, $CD$ arcos de un sexto de circunferencia (Fig. 108) y $a$ el radio. Con centros $A$ y $D$ y radio $AC$ se trazan arcos que se cortan en $E$. Entonces
$$AC = a\sqrt3,\qquad OE = a\sqrt2.$$
Con radio $OE$ y centro $A$ se corta la circunferencia en $F$ y $G$: los puntos $A, F, D, G$ la dividen en **cuatro** arcos iguales. De ahí el arco $BF$ es **un doceavo**, y con el compás de radio $AB$ se obtienen los demás puntos de la división en **doce**.

Siguiendo a Mascheroni, los compases fijos de radios $a$, $a\sqrt3$ y $a\sqrt2$ se llaman **primero, segundo y tercer compás**.

Con el primer compás y centro $E$ se cortan arcos en $H$ y $K$ (Fig. 109): $A, H, F, K, D$ dividen la semicircunferencia en arcos de un **octavo**; los de la otra mitad salen con el tercer compás. Estas construcciones dan además un arco $HB$ igual a **un veinticuatroavo** de la circunferencia, y los demás puntos de la división en 24 se obtienen usando repetidamente los tres compases.`,
    },
    {
      id: 'c11-s9',
      titulo: '11.9 Divisiones adicionales de la circunferencia',
      pagina: 141,
      temarioId: 'geo_moderna_1:3',
      explicacion: String.raw`Con la circunferencia ya dividida en 24 partes, y siendo $L, M, H, B, N$ los puntos de división del cuadrante $AF$ (Fig. 109), se toma un **cuarto compás** de radio $EM$, que mide
$$EM = a\sqrt{3-\sqrt2}.$$
Con él y centros $A$ y $D$ se trazan arcos que se cortan en $R$. Con el primer compás y centro $R$ se corta $LM$ en $T$: los arcos $LT$ y $TM$ son iguales y cada uno es **un cuarentaiochoavo** de la circunferencia. Para verificarlo se muestra que
$$OR = a\sqrt{2-\sqrt2},\qquad \operatorname{sen}\widehat{AT} = \frac{\sqrt{2-\sqrt2}}{2},$$
de modo que $\widehat{AT} = 22\tfrac12^\circ$ y $\widehat{LT} = 7\tfrac12^\circ$. Los demás puntos de la división en **48** salen con los cuatro compases ya usados.

Para dividir en **cinco** partes se usa un compás de radio $AS$, donde $S$ es la intersección de los arcos con centros $M$ y su simétrico $M'$ respecto a $OF$ y radio el del tercer compás. Este **quinto compás** tiene radio
$$\frac a2\sqrt{10-2\sqrt5},$$
y por eso el arco $AQ$ cuya cuerda es ese radio es **un quinto** de la circunferencia.

Todas estas divisiones usan **cinco compases fijos** y, salvo el centro y puntos de la circunferencia, solo los puntos auxiliares $E$, $R$ y $S$. Se puede mostrar que con ellos se determinan también las divisiones en 10, 20, 120 y 240 partes iguales.`,
    },
    {
      id: 'c11-s10',
      titulo: '11.10 Simplicidad y exactitud de las construcciones',
      pagina: 142,
      temarioId: 'geo_moderna_1:2',
      explicacion: String.raw`Ante varias soluciones de un mismo problema cabe preguntar cuál es la **más simple** y cuál la **más exacta**. **Lemoine** dio definiciones basadas en cinco operaciones con regla y compás:

1. colocar el filo de la regla en un punto dado;
2. dibujar una recta;
3. colocar una punta del compás en un punto dado;
4. colocar una punta del compás en una línea (recta o curva);
5. dibujar una circunferencia o un arco.

La **simplicidad** $S$ es el número total de veces que se realizan estas operaciones en la construcción; la **exactitud** $E$ es el número de veces que se realizan las operaciones 1, 3 y 4.

**Ejemplo.** En la bisección ordinaria de un ángulo, $S = 9$ y $E = 5$: la operación 1 se hace dos veces, la 2 una, la 3 tres y la 5 tres.

El criterio no es del todo satisfactorio: por ejemplo, el punto de intersección de dos rectas queda mejor determinado si se cortan en ángulo grande que si son casi paralelas (y entonces la intersección se aleja de los puntos que las determinan), y el criterio de Lemoine no distingue estos casos.`,
    },
    {
      id: 'c11-ej2',
      titulo: 'Ejercicios (secciones 11.8–11.10)',
      pagina: 143,
      temarioId: 'geo_moderna_1:2',
      explicacion: String.raw`Diez ejercicios. Piden:

1. Construir los 24 puntos de división de la circunferencia con solo el primer, segundo y tercer compás.
2. Completar la división en 48 partes sugerida en 11.9.
3. Construir con compás un pentágono regular sin usar el quinto compás.
4. Construir con compás solo un arco de $3^\circ$.
5. Calcular $E$ y $S$ de la construcción de la sección 2.12.
6. Construir un pentágono regular de la forma más sencilla posible, primero con compás solo y luego con regla y compás, y comparar $E$ y $S$.
7. Comparar $E$ y $S$ de la cuarta proporcional del problema 3 de 11.7 con la de un libro de geometría de secundaria.
8. Con compás solo, construir la polar de un punto y su inverso respecto a una circunferencia.
9. Con compás solo, construir una circunferencia ortogonal a tres circunferencias dadas.
10. Dados un triángulo, su circunferencia circunscrita y su circuncentro, construir con regla sola su punto mediano, su incentro y su ortocentro.`,
    },
  ],
};

export default capitulo;
