// Shively, L.S. — Introducción a la Geometría Moderna. Capítulo 1: Introducción.
// Páginas del PDF 10–18 (impresas 13–21). Solo texto y figuras: las figuras son redibujos en SVG
// (contenido/figuras-libros/shively/c1-f<n>.svg) de las del libro, comprobados contra el escaneo.
import type { Capitulo, Figura } from '../tipos';

const fig = (n: number, alt: string, pie: string, pagina: number): Figura => ({
  id: `c1-f${n}`,
  src: `libros/shively/c1-f${n}.svg`,
  tipo: 'dibujo',
  alt,
  pie,
  pagina,
});

const cap01: Capitulo = {
  id: 'c1',
  num: 'Capítulo 1',
  titulo: 'Introducción',
  pagina: 10,
  explicacion: String.raw`El capítulo prepara el lenguaje que usa todo el libro. Introduce:

- los **segmentos dirigidos**, que llevan signo según el sentido en que se recorren ($AB = -BA$);
- la **razón de partición** $AP : PB$ de un segmento, también con signo (positiva si $P$ está entre $A$ y $B$, negativa si está fuera);
- los **ángulos dirigidos**, con signo según el sentido de giro, que permiten tratar juntos casos que parecían distintos;
- una **generalización del teorema de la bisectriz**, que se usará en los capítulos siguientes;
- las **correspondencias biunívocas** (uno a uno) entre conjuntos;
- los **elementos al infinito** (puntos al infinito y la línea al infinito), que quitan las excepciones causadas por el paralelismo;
- las **hileras** de puntos y los **haces** de líneas.`,
  temas: [
    {
      id: 'c1-s1',
      titulo: '1.1 Segmentos lineales dirigidos',
      pagina: 10,
      figuras: [
        fig(1, 'Una recta horizontal con tres puntos marcados, de izquierda a derecha: A, B y C; B y C están más cerca entre sí que A y B.', 'Figura 1 — Puntos A, B y C sobre una recta.', 10),
      ],
      explicacion: String.raw`El libro parte de una analogía con el álgebra: la inclusión de los números negativos fue un adelanto notable en el sistema numérico y trajo avances mayores de los que se preveían. Algo parecido ocurre en geometría cuando a un segmento se le asocia, además de su longitud, una **dirección**.

Si en una recta se toman dos puntos distintos $A$ y $B$, queda determinado un segmento. En geometría elemental se le llama simplemente «el segmento $AB$» y solo interesa su longitud.

[[figura:c1-f1]]

La idea nueva es fijarse en el sentido del recorrido:

- si la porción de recta entre los dos puntos se imagina recorrida **de $A$ a $B$**, se tiene el **segmento dirigido $AB$**;
- si se recorre **de $B$ a $A$**, se tiene el **segmento dirigido $BA$**.

Los dos tienen la **misma magnitud** pero **direcciones opuestas**. Esta diferencia es análoga a la diferencia de signo entre números algebraicos, y conviene indicarla precisamente con un signo: uno de los dos segmentos se toma positivo y el otro negativo.

**Convención del libro.** En lo sucesivo, «segmento de línea» significa **segmento dirigido**, salvo que claramente se trate del segmento no dirigido.`,
    },
    {
      id: 'c1-s2',
      titulo: '1.2 Relaciones entre segmentos lineales dirigidos',
      pagina: 10,
      explicacion: String.raw`**Cambio de sentido.** Como $AB$ y $BA$ son iguales en magnitud pero opuestos en dirección, se escribe
$$AB = -BA,$$
o, de forma equivalente,
$$AB + BA = 0.$$

**Tres puntos en una recta.** Si $A$, $B$ y $C$ son tres puntos distintos de una recta, entonces
$$AB + BC + CA = 0.$$
La relación vale **cualquiera que sea el orden** de los tres puntos en la recta: es justamente lo que ganan los segmentos dirigidos. Por ejemplo, con el orden $A$, $B$, $C$ de la figura 1, el recorrido de $A$ a $B$ y luego de $B$ a $C$ es el mismo que de $A$ a $C$, es decir, $AB + BC = AC = -CA$; con otro orden, algunos de los segmentos cambian de signo y la suma sigue siendo cero.

**Puntos que coinciden.** Si $A$ y $B$ coinciden, se considera que determinan un segmento $AB$ de **longitud cero**. Todas las relaciones de la sección siguen valiendo cuando, por coincidencias, alguno o todos los segmentos tienen longitud cero.

**Más de tres puntos.** Las relaciones anteriores tienen extensiones obvias cuando se consideran más de tres puntos de la misma recta (el libro deja la generalización como ejercicio 5).

**Teorema de Euler.** Si $A$, $B$, $C$ y $D$ son cuatro puntos cualesquiera de una recta, los segmentos que determinan cumplen la identidad
$$AB\cdot CD + AC\cdot DB + AD\cdot BC = 0.$$

*Prueba.* Cada segmento se escribe como diferencia de segmentos que salen de $D$, usando $XY = XD + DY = DY - DX$:
$$AB = DB - DA,\qquad AC = DC - DA,\qquad BC = DC - DB.$$
Con esto el miembro izquierdo queda
$$(DB - DA)\,CD + (DC - DA)\,DB + (DC - DB)\,AD,$$
y al desarrollar y simplificar (recordando que $CD = -DC$ y $AD = -DA$) todos los términos se cancelan, de modo que la suma es cero.`,
    },
    {
      id: 'c1-s3',
      titulo: '1.3 Razón de partición de un segmento de línea',
      pagina: 11,
      figuras: [
        fig(2, 'Una recta horizontal con cuatro puntos, de izquierda a derecha: A, P, B y Q. P queda entre A y B; Q queda fuera del segmento AB, a la derecha de B.', 'Figura 2 — P divide a AB internamente y Q externamente.', 12),
      ],
      explicacion: String.raw`**Definición.** Si $P$ es cualquier punto de la recta $AB$ (con $A$ distinto de $B$), ya sea entre $A$ y $B$ o fuera del segmento, se dice que $P$ **divide** al segmento $AB$ en la razón
$$AP : PB.$$

Como los segmentos son dirigidos, esta razón tiene signo:

- Si $P$ está **entre** $A$ y $B$, divide al segmento **internamente**: $AP$ y $PB$ tienen el mismo sentido y la razón es **positiva**.
- Si $P$ está **fuera** del segmento $AB$, lo divide **externamente**: $AP$ y $PB$ tienen sentidos opuestos y la razón es **negativa**.

[[figura:c1-f2]]

En la figura 2, $P$ y $Q$ dividen a $AB$ interna y externamente en las razones $AP : PB$ y $AQ : QB$, respectivamente.

**División impropia.** Si $P$ coincide con $A$ o con $B$, el segmento no está *propiamente* dividido por $P$; se dice que lo divide *impropiamente*, y la razón de partición vale **cero** (si $P = A$, porque $AP = 0$) o **infinito** (si $P = B$, porque $PB = 0$). El libro menciona además, como caso poco frecuente pero importante, aquel en que el propio segmento $AB$ tiene longitud cero, y lo deja para discutir.

**Misma razón, interna y externa.** Cuando cuatro puntos $A$, $B$, $P$ y $Q$ están situados de modo que $P$ y $Q$ dividen a $AB$ interna y externamente en razones **numéricamente iguales**, es decir,
$$AP : PB = -AQ : QB,$$
se dice que $P$ y $Q$ dividen al segmento $AB$ **interna y externamente en la misma razón**. (Esta situación es la base de la división armónica, que el libro estudia más adelante.)

**Unicidad.** Es fácil demostrar que si dos puntos dividen un segmento en razones iguales (con signo), los dos puntos coinciden. El libro lo deja como ejercicio 15. En otras palabras, un punto de la recta $AB$ queda determinado por la razón en que divide a $AB$.`,
    },
    {
      id: 'c1-s4',
      titulo: '1.4 Ángulos dirigidos',
      pagina: 12,
      figuras: [
        fig(3, 'Ángulo con vértice O: un lado horizontal que va de O hacia A, a la derecha, y otro que sube desde O hacia B, arriba a la derecha.', 'Figura 3 — El ángulo formado por las líneas OA y OB.', 12),
        fig(4, 'Tres dibujos, 4a, 4b y 4c. En cada uno, una recta horizontal y otra inclinada se cortan en O; una flecha curva gira desde la parte horizontal derecha hasta la parte inclinada superior, en sentido contrario a las manecillas del reloj. En 4a, A está a la derecha y B arriba; en 4b, A está a la izquierda y B arriba; en 4c, A está a la derecha y B abajo. En los tres casos el ángulo dirigido AOB es el mismo.', 'Figuras 4a, 4b, 4c — El ángulo AOB entre las líneas completas OA y OB.', 13),
        fig(5, 'Circunferencia con los puntos A y B a la izquierda y a la derecha, unidos por una cuerda. Arriba de AB hay dos puntos P′ y P, y abajo otro punto P′. Desde A y B se trazan segmentos a cada uno de esos puntos.', 'Figura 5 — Cuatro puntos P, P′, A, B en una circunferencia: P′ del mismo lado de AB que P, o del lado opuesto.', 13),
      ],
      explicacion: String.raw`Así como a los segmentos, conviene asociar la idea de dirección también a los ángulos.

**Ángulo como giro.** El ángulo formado por las líneas $OA$ y $OB$ puede generarse con una línea en movimiento que gira alrededor de $O$:

- de la posición $OA$ a la posición $OB$ en sentido **contrario** al avance de las manecillas del reloj, o bien
- de la posición $OB$ a la posición $OA$ en el sentido **del** avance de las manecillas.

[[figura:c1-f3]]

Si en cada una de estas rotaciones la línea barre la misma porción de plano, los dos ángulos generados son **iguales en magnitud pero opuestos en signo**. Por convención:

- la rotación en sentido **contrario a las manecillas** da un ángulo **positivo**;
- la rotación en el sentido **de las manecillas** da un ángulo **negativo**.

De los dos ángulos descritos, el positivo se designa **ángulo $AOB$** y el negativo **ángulo $BOA$**.

En la figura 3 se observa además que hay un ángulo **positivo** $BOA$ y también un ángulo **negativo** $BOA$: el positivo es la rotación de $OB$ alrededor de $O$, en sentido contrario a las manecillas, que lleva a $OB$ a coincidir con $OA$. (Nota al pie del libro: en realidad hay un número ilimitado de rotaciones que hacen esto, así que hay infinitos ángulos positivos $BOA$, e igualmente infinitos negativos.)

**Ángulo entre líneas completas.** Por su utilidad, con frecuencia es ventajoso considerar el ángulo positivo $AOB$ como la rotación de la **línea completa** $OA$ alrededor de $O$, en sentido contrario a las manecillas, que **por primera vez** la lleva a coincidir con la **línea completa** $OB$. Como se trata de líneas completas y no de semirrectas, no importa de qué lado de $O$ queden los puntos $A$ y $B$: en las figuras 4a, 4b y 4c el ángulo $AOB$ es el mismo.

[[figura:c1-f4]]

**Para qué sirve.** Esta definición quita ambigüedades. Por ejemplo, la conocida afirmación

> si los lados de dos ángulos son paralelos respectivamente, los ángulos son iguales o suplementarios

se convierte, con ángulos dirigidos en este sentido, en

> si los lados de dos ángulos son paralelos respectivamente, los ángulos son **iguales**.

Así, si en una prueba se afirma que dos ángulos son iguales porque sus lados son respectivamente paralelos, se entiende que se trata de ángulos dirigidos en el sentido anterior. El libro sugiere dibujar varias figuras para comprobarlo.

**Casos que se vuelven uno.** La definición identifica situaciones que, con ángulos no dirigidos, serían distintas. Con ángulos **no dirigidos**:

- si $P$ y $P'$ están del **mismo lado** de la línea $AB$, la condición necesaria y suficiente para que los cuatro puntos $P$, $P'$, $A$, $B$ estén en una circunferencia es que el ángulo $APB$ sea **igual** al ángulo $AP'B$;
- si $P$ y $P'$ están en **lados opuestos** de $AB$, la condición es que el ángulo $APB$ sea el **suplemento** del ángulo $AP'B$.

[[figura:c1-f5]]

Con ángulos dirigidos, las dos situaciones no son esencialmente diferentes y el resultado se enuncia de una sola forma:

> la condición necesaria y suficiente para que cuatro puntos $P$, $P'$, $A$, $B$ estén en una circunferencia es que los ángulos $APB$ y $AP'B$ sean **iguales**.

En las pruebas de algunos teoremas aparecen varios casos que habría que tratar por separado si los ángulos fueran no dirigidos; con ángulos dirigidos, esos casos, que parecían fundamentalmente diferentes, resultan aspectos de una misma situación y se tratan juntos.

**Criterio del lector.** Cuándo un ángulo debe tomarse como dirigido (y en cuál de los sentidos anteriores) queda al criterio del lector. Normalmente no es más difícil que decidir si la palabra *línea* significa una línea curva o una recta y, si es recta, si se trata de la recta completa o de un segmento.`,
    },
    {
      id: 'c1-s5',
      titulo: '1.5 Una generalización importante',
      pagina: 14,
      figuras: [
        fig(6, 'Dos triángulos ABC con un segmento desde A hasta un punto L de la recta BC. En 6a, L está entre B y C. En 6b, L está sobre la prolongación de BC, más allá de C.', 'Figuras 6a, 6b — El segmento AL con L entre B y C, o fuera del segmento BC.', 14),
      ],
      explicacion: String.raw`En geometría elemental se demuestra el siguiente

**Teorema (de la bisectriz).** *La bisectriz de un ángulo de un triángulo divide el lado opuesto en segmentos cuya razón es la misma que la de los lados adyacentes al ángulo.*

En los capítulos siguientes el libro usa una generalización de este resultado, que vale para cualquier recta por el vértice y no solo para la bisectriz:

**Teorema.** *Si el vértice $A$ del triángulo $ABC$ se une con cualquier punto $L$ de la recta $BC$, entonces*
$$\frac{BL}{LC} = \frac{AB\cdot \operatorname{sen} BAL}{CA\cdot \operatorname{sen} LAC}.$$

[[figura:c1-f6]]

**Cómo se prueba.** Se aplica la ley de los senos a los triángulos $ABL$ y $ALC$:

- en $ABL$: $\dfrac{BL}{\operatorname{sen} BAL} = \dfrac{AB}{\operatorname{sen} ALB}$;
- en $ALC$: $\dfrac{LC}{\operatorname{sen} LAC} = \dfrac{CA}{\operatorname{sen} CLA}$.

En la figura 6a se ve que $\operatorname{sen} ALB = \operatorname{sen} CLA$ (los ángulos en $L$ son suplementarios), así que al dividir una igualdad entre la otra ese seno se cancela y queda la fórmula del teorema. El libro pide hacer la prueba cuidando especialmente los **signos algebraicos** en los dos casos: $L$ entre $B$ y $C$ (figura 6a) y $L$ fuera del segmento $BC$ (figura 6b), donde $BL : LC$ es negativa.

**Relación con el teorema clásico.** Si $AL$ es la bisectriz del ángulo $A$, los ángulos $BAL$ y $LAC$ son iguales, sus senos se cancelan y queda $BL : LC = AB : CA$, que es el teorema de la bisectriz.`,
    },
    {
      id: 'c1-s6',
      titulo: '1.6 Correspondencia uno a uno (biunívoca)',
      pagina: 14,
      figuras: [
        fig(7, 'Tres rayos salen del punto O: uno horizontal hacia A, uno más alto hacia B y uno intermedio. Un segmento une B con A y corta al rayo intermedio en el punto P.', 'Figura 7 — Cada línea por O dentro del ángulo AOB corta al segmento AB en un punto P.', 15),
      ],
      explicacion: String.raw`La idea de correspondencia biunívoca es fundamental en toda la estructura de las matemáticas.

**Definición.** Se consideran dos clases o conjuntos de objetos de cualquier tipo. Se dice que están en **correspondencia biunívoca** (o uno a uno) cuando a cada objeto de un conjunto le corresponde **uno y solo un** objeto del otro conjunto. Esto equivale a un **apareamiento** de los objetos de los dos conjuntos en el que:

- los dos objetos de cada par se toman uno de cada conjunto, y
- cada objeto se usa **una vez y solo una**.

**No importa cómo se haga el apareamiento**: basta con que cumpla esas condiciones.

**Ejemplos del libro.**

- **(a)** Los vértices de un triángulo y sus lados pueden ponerse en correspondencia biunívoca apareando cada vértice con su lado opuesto.
- **(b)** Si dos polígonos tienen el mismo número de lados, sus lados, y también sus ángulos, pueden ponerse en correspondencia biunívoca. Esta correspondencia es importante para estudiar la **semejanza** de polígonos, que se usa en el capítulo siguiente.
- **(c)** El conjunto de todas las líneas que pasan por $O$ contenidas en el ángulo agudo $AOB$ puede ponerse en correspondencia biunívoca con el conjunto de todos los puntos del segmento de línea $AB$ que están entre $A$ y $B$. Una manera de hacerlo es asociar cada línea con el punto $P$ en que corta a $AB$.

[[figura:c1-f7]]`,
    },
    {
      id: 'c1-s7',
      titulo: '1.7 Puntos al infinito',
      pagina: 15,
      figuras: [
        fig(8, 'Dos rectas horizontales paralelas: la de abajo es AB y la de arriba pasa por O. Una línea por O corta a la recta AB en el punto P.', 'Figura 8 — La línea OP corta a AB en P; la paralela a AB por O no la corta en ningún punto ordinario.', 15),
      ],
      explicacion: String.raw`**La excepción.** Se consideran una recta $AB$ y un punto $O$ fuera de ella. Cualquier línea que pasa por $O$ y **no es paralela** a $AB$ la corta en un punto $P$, y si esa línea gira alrededor de $O$, el punto $P$ se mueve a lo largo de $AB$. Más aún, cada punto de $AB$ queda determinado como la intersección de $AB$ con una línea que pasa por $O$.

[[figura:c1-f8]]

Si a cada punto $P$ de $AB$ se le asocia la línea $OP$, se establece una correspondencia uno a uno entre los puntos de $AB$ y las líneas que pasan por $O$, **con la sola excepción** de la línea que pasa por $O$ y es paralela a $AB$: a esa línea no le corresponde ningún punto.

**El punto ideal.** Según la definición euclidiana, dos rectas son paralelas si están en el mismo plano y no se cortan por mucho que se prolonguen; por eso se acostumbra pensar que dos paralelas no tienen ningún punto en común. Aunque ese punto de vista parezca más satisfactorio a la intuición, es lógicamente permisible, y aun deseable, asociar a la recta $AB$ un **punto ideal** llamado **punto al infinito** de $AB$, con la propiedad de que la línea por $O$ paralela a $AB$ corta a $AB$ en ese punto ideal.

Con esto la excepción desaparece: **cualquier** línea del plano que pasa por $O$ corta a la recta $AB$. Uno de los puntos de intersección es el punto al infinito de $AB$; todos los demás son los **puntos reales** (ordinarios) de $AB$.

**Consecuencias.**

- En cada conjunto de líneas paralelas del plano hay **uno y el mismo** punto al infinito. Esto sugiere que el punto al infinito de una recta es lógicamente **equivalente a la dirección** de esa recta.
- Como hay infinidad de direcciones en el plano, hay infinidad de puntos al infinito en el plano.
- El lugar geométrico de todos los puntos al infinito tiene la propiedad de que una recta arbitraria lo corta en uno y solo un punto (su punto al infinito). Por eso ese lugar geométrico se define como una **recta ideal**: la **línea al infinito**.

**La correspondencia, completa.** Volviendo al punto $O$ y a la recta $AB$, ahora sí se establece una correspondencia biunívoca entre **todas** las líneas del plano que pasan por $O$ y **todos** los puntos de $AB$ (incluido su punto al infinito), apareando cada línea con el punto en que corta a $AB$. Esta correspondencia sin excepciones muestra la utilidad de haber agregado los puntos ideales y la línea ideal a los puntos y líneas usuales del plano.`,
    },
    {
      id: 'c1-s8',
      titulo: '1.8 Hileras y haces',
      pagina: 16,
      explicacion: String.raw`**Hileras.** Los puntos que están en una misma recta se llaman **colineales**. Un conjunto de puntos colineales constituye una **hilera** de puntos, y la recta en la que están situados es la **base** de la hilera.

**Haces.** Las líneas que pasan por un mismo punto se llaman **concurrentes**. Un conjunto de líneas concurrentes constituye un **haz** de líneas. Las líneas individuales del haz suelen llamarse **rayos**, y el punto por el que pasan todas es el **centro** o **vértice** del haz.

**Con los elementos al infinito.**

- Un haz de líneas puede consistir en un conjunto de **líneas paralelas**: su vértice es entonces un **punto al infinito** (la dirección común de las paralelas).
- Una hilera puede consistir en un conjunto de **puntos al infinito**: su base es entonces la **línea al infinito**.

Así, hileras y haces se tratan sin excepciones, gracias a los elementos ideales de la sección 1.7.`,
    },
    {
      id: 'c1-ej',
      titulo: 'Ejercicios',
      pagina: 16,
      explicacion: String.raw`El capítulo cierra con dieciocho ejercicios (págs. 16–18 del PDF). Su contenido es el siguiente:

**1.** Establecer, de una manera distinta a la del ejemplo (a) de la sección 1.6, una correspondencia biunívoca entre los vértices y los lados de un triángulo.

**2.** Establecer, de forma diferente a la del ejemplo (c) de la sección 1.6, una correspondencia biunívoca entre las líneas y los puntos.

**3.** Mostrar cómo la cuenta ordinaria de los objetos de un grupo (por ejemplo, los estudiantes de una clase) ilustra la correspondencia biunívoca: uno de los conjuntos es el de los objetos contados; decir cuál es el otro, y mostrar que la forma particular del apareamiento es indiferente.

**4.** ¿De cuántas maneras pueden colocarse en una recta tres puntos distintos $A$, $B$, $C$? Comprobar que $AB + BC + CA = 0$ para cada una de esas formas.

**5.** Generalizar las ecuaciones del principio de la sección 1.2 cuando se consideran más de tres puntos en una recta.

**6.** ¿Qué se puede decir de la noción de segmento dirigido de la sección 1.1 cuando los puntos $A$ y $B$ no son distintos? Mostrar que $AB + BC + CA = 0$ es válida cuando los puntos $A$, $B$, $C$ no son todos distintos.

**7.** Si la longitud de $AB$ es 8 unidades, ¿cuál es el punto que divide a $AB$ en la razón $3 : 1$? ¿Y en la razón $3 : -1$?

**8.** Hacer una construcción geométrica para los puntos que dividen un segmento dado en las razones $a : b$ y $a : -b$ ($a$ y $b$ positivos).

**9.** Demostrar que los puntos de un segmento pueden ponerse en correspondencia biunívoca con los puntos de otro segmento dos veces más largo que el primero.

**10.** Mostrar que los enteros positivos pueden ponerse en correspondencia biunívoca con los enteros positivos pares.

**11.** Justificar las proposiciones siguientes:

- (a) toda línea en un plano corta a cualquier otra línea del plano;
- (b) el conjunto de todas las líneas de un plano que pasan por un punto puede ponerse en correspondencia biunívoca con el conjunto de todos los puntos de cualquier línea del plano;
- (c) una línea recta tiene un solo punto al infinito (¿es esto verdad sin excepción?);
- (d) un segmento $AB$ es dividido externamente por el punto al infinito de su línea en la razón $1 : -1$;
- (e) tres líneas en un plano determinan un triángulo, o todas pasan por un punto.

**12.** Usando el teorema de la sección 1.5, mostrar que si $P$ es el punto medio de $BC$ en el triángulo $ABC$ y $AB$ es menor que $CA$, entonces el ángulo $PAC$ es menor que el ángulo $BAP$.

**13.** Probar que si $A$, $B$, $C$ son tres puntos colineales y $D$ es cualquier cuarto punto,
$$\overline{DA}^2\cdot BC + \overline{DB}^2\cdot CA + \overline{DC}^2\cdot AB + AB\cdot BC\cdot CA = 0.$$
*Sugerencia del libro:* considerar primero el caso en que $D$ está en la línea; después trazar una perpendicular de $D$ a la línea.

**14.** ¿Qué teoremas de geometría elemental conoce el lector en los que intervenga la idea de división de un segmento en razones interna y externa iguales?

**15.** Mostrar que si dos puntos dividen un segmento en razones iguales, los dos puntos coinciden.

**16.** Las líneas de dos haces con vértices diferentes están en correspondencia biunívoca de tal manera que las intersecciones de líneas correspondientes son colineales. Encontrar un par de líneas perpendiculares del primer haz para el cual las líneas correspondientes del otro haz sean también perpendiculares.

**17.** Si $A$, $B$ y $C$ están en una misma recta y $P$, $Q$, $R$ son los puntos medios de $BC$, $CA$, $AB$ respectivamente, mostrar que el punto medio de $CR$ coincide con el de $PQ$.

**18.** Si $OA$, $OB$, $OC$, $OD$ son cuatro líneas de un haz cuyo vértice es $O$, demostrar que
$$\operatorname{sen} AOB\cdot\operatorname{sen} COD + \operatorname{sen} AOC\cdot\operatorname{sen} DOB + \operatorname{sen} AOD\cdot\operatorname{sen} BOC = 0.$$`,
    },
  ],
};

export default cap01;
