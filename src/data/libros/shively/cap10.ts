import type { Capitulo } from '../tipos';

// Shively, «Introducción a la Geometría Moderna», capítulo 10 (págs. impresas 128–138; del PDF 121–130).
// Las páginas de este archivo son las del PDF (la impresa es la del PDF + 7).
const capitulo: Capitulo = {
  id: 'c10',
  num: 'Capítulo 10',
  titulo: 'Involución',
  pagina: 121,
  explicacion: String.raw`Una **involución** en una recta es un emparejamiento de sus puntos en pares $A, A'$ tales que $OA\cdot OA'$ es constante respecto a un punto fijo $O$, el **centro**. El capítulo distingue las involuciones **hiperbólicas** (con dos puntos dobles) y **elípticas** (sin ellos), muestra que dos pares conjugados determinan la involución y da la relación de razón cruzada que caracteriza a seis puntos en involución. Después pasa, por dualidad, a los **haces de rectas en involución**, al haz con vértice en una circunferencia, a las rectas conjugadas perpendiculares, y termina con las involuciones que determinan los lados de un **cuadrángulo completo** sobre una transversal y con el **cuadrángulo ortocéntrico**.`,
  temas: [
    {
      id: 'c10-s1',
      temarioId: 'opt_BI_6:4',
      titulo: '10.1 Hilera de puntos en involución',
      pagina: 121,
      explicacion: String.raw`Si los pares de puntos $A, A'$; $B, B'$; $C, C'$; … están en una recta y respecto a un punto $O$ de ella se cumple
$$OA\cdot OA' = OB\cdot OB' = OC\cdot OC' = \cdots,$$
se dice que los puntos están **en involución**. El punto $O$ es el **centro** de la involución, los dos puntos de un mismo par son **puntos conjugados**, y la recta es la **base** de la involución.

**Ejemplos del libro.**

- **(a)** Si cada uno de los pares $A, A'$; $B, B'$; $C, C'$; … está separado armónicamente por dos puntos fijos $P$ y $Q$, los pares están en involución, con centro en el punto medio de $PQ$.
- **(b)** Sea un conjunto de circunferencias coaxiales que se cortan. Si una recta corta su eje radical en un punto finito distinto de los puntos comunes, los puntos donde la recta corta las circunferencias están en involución; los conjugados son los que están en la misma circunferencia, y el centro es la intersección de la recta con el eje radical.`,
    },
    {
      id: 'c10-s2',
      temarioId: 'opt_BI_6:4',
      titulo: '10.2 Dos clases de involución',
      pagina: 121,
      explicacion: String.raw`Los dos puntos de un par conjugado pueden estar del **mismo lado** del centro o en **lados opuestos**; y si eso ocurre con un par, ocurre con todos. La involución es **hiperbólica** si los dos puntos de un par están del mismo lado del centro, y **elíptica** si están en lados opuestos; es decir, según que $OA\cdot OA'$ sea **positivo** o **negativo**.

La involución del ejemplo (a) es hiperbólica. El ejemplo (b) ilustra ambos tipos: si la base corta el eje radical **entre** los puntos comunes de las circunferencias, la involución es elíptica; en los demás casos es hiperbólica.

**Puntos dobles.** En una involución hiperbólica hay dos puntos **autoconjugados** (cada uno es su propio conjugado): como $OA\cdot OA'$ es positivo, hay dos puntos $M$ y $N$ en la recta con
$$OA\cdot OA' = \overline{OM}^2 = \overline{ON}^2.$$
Son los **puntos dobles** de la involución. La involución elíptica no tiene puntos dobles.

Dicho de otro modo: si hay puntos dobles (involución hiperbólica), los segmentos $AA'$, $BB'$ están uno contenido en el otro o completamente fuera uno del otro, es decir, **no se traslapan**; si no hay puntos dobles, los segmentos **se traslapan** y la involución es elíptica.

Lo que sugiere el ejemplo (a) se prueba fácilmente: **una involución hiperbólica siempre consiste en pares conjugados armónicos respecto a un par de puntos fijos** (los puntos dobles).

**Involución elíptica y ángulo recto.** Toda involución elíptica de puntos puede verse como trazada en una recta por los lados de un **ángulo recto que gira alrededor de su vértice**. Como los segmentos $AA'$ y $BB'$ se traslapan, las circunferencias con esos segmentos como diámetros se cortan en dos puntos $H$ y $K$, simétricos respecto a la base, y
$$OA\cdot OA' = OB\cdot OB' = -\overline{OH}^2,$$
donde $O$ es el punto medio de $HK$. Si $C, C'$ es otro par conjugado, la circunferencia de diámetro $CC'$ también pasa por $H$ y $K$; por eso cada segmento $AA'$, $BB'$, $CC'$ subtiende un ángulo recto en $H$ y en $K$. Estos son los dos únicos puntos del plano con esa propiedad.`,
    },
    {
      id: 'c10-s3',
      temarioId: 'opt_BI_6:4',
      titulo: '10.3 Una involución determinada por pares de puntos conjugados',
      pagina: 123,
      explicacion: String.raw`**Teorema.** Dos pares de puntos conjugados de una involución determinan la involución.

**Idea de la demostración (Fig. 90).** Basta ver que el conjugado de un quinto punto arbitrario es único. Sean $A, A'$ y $B, B'$ los dos pares. Por un punto $P$ fuera de la base se dibujan las circunferencias por $P, A, A'$ y por $P, B, B'$; sea $Q$ su segundo punto de intersección. Para hallar el conjugado de un punto $C$ se dibuja la circunferencia por $P, Q, C$: el otro punto $C'$ donde corta la base es el conjugado de $C$, porque
$$OP\cdot OQ = OA\cdot OA' = OB\cdot OB' = OC\cdot OC'.$$
La unicidad de $C'$ sale de que hay una y sólo una circunferencia por $P$, $Q$, $C$. Además, el punto $O$ donde $PQ$ corta la base es el **centro** de la involución.

Si uno de los puntos, digamos $B'$, es el **punto ideal** de la recta, su conjugado $B$ es el centro. El libro deja como ejercicio ver que una involución queda determinada por **su centro y un par conjugado**; y si tiene puntos dobles, por **ellos**, o por **uno de ellos y el centro**.`,
    },
    {
      id: 'c10-s4',
      temarioId: 'opt_BI_6:4',
      titulo: '10.4 Relaciones de razón cruzada de los seis puntos de una involución',
      pagina: 123,
      explicacion: String.raw`Una propiedad de gran alcance de una involución es una relación de razón cruzada entre los seis puntos de tres pares conjugados cualesquiera.

**Teorema.** La razón cruzada de cuatro puntos cualesquiera de una involución en los que están representados tres pares conjugados es igual a la razón cruzada de sus cuatro conjugados. Inversamente, si seis puntos están relacionados por pares y la razón cruzada de cuatro de ellos que representan los tres pares es igual a la de los cuatro puntos correspondientes, entonces los pares son pares conjugados de una involución.

Si $A, A'$; $B, B'$; $C, C'$ son tres pares conjugados de una involución de centro $O$ y constante $K = OA\cdot OA'$, una de las muchas formas del teorema es
$$\{ABA'C'\} = \{A'B'AC\}.$$

**Idea de la demostración.** Hay que verificar
$$\frac{AA'}{A'B}\Big/\frac{AC'}{C'B} = \frac{A'A}{AB'}\Big/\frac{A'C}{CB'}.$$
Se sustituye $AA'$ por $OA' - OA$, y así todos los segmentos; luego, en el lado derecho, se pone $OA = \dfrac{K}{OA'}$ (y lo análogo para los demás). Con una reducción sencilla el lado derecho queda igual al izquierdo. Las otras formas del teorema se prueban igual. El **recíproco** puede apoyarse en que el cuarto elemento de una razón cruzada queda determinado de manera única por los otros tres y su valor (9.1, 9.4).

El teorema vale también cuando uno o ambos pares consisten en **puntos dobles**. Si $M$ y $N$ son los puntos dobles, por ejemplo,
$$\{AA'MB\} = \{A'AMB'\}\qquad\text{y}\qquad \{AMA'N\} = \{A'MAN\}.$$

**Consecuencia.** Si $A, A'$; $B, B'$; $C, C'$ son pares conjugados de una involución,
$$AB'\cdot BC'\cdot CA' + A'B\cdot B'C\cdot C'A = 0,$$
e inversamente: si esta relación se cumple, los puntos están en involución.`,
    },
    {
      id: 'c10-ej1',
      temarioId: 'opt_BI_6:4',
      titulo: 'Ejercicios (10.1–10.4)',
      pagina: 125,
      explicacion: String.raw`A mitad del capítulo hay 15 ejercicios sobre hileras en involución. En resumen piden:

- Probar que el conjugado del centro es el punto ideal de la base (1).
- Hacer depender la construcción de los puntos dobles de una involución hiperbólica de la construcción de las circunferencias que pasan por dos puntos dados y son tangentes a una recta dada (2).
- Discutir la prueba de 10.3 cuando $P$, $Q$ y $C$ son colineales (3); completar la prueba del recíproco de 10.4 y probar los enunciados de su último párrafo (4).
- A partir de la Fig. 91, construir el centro de una involución dados dos pares de conjugados, y el conjugado de un punto dado $C$ (5).
- Si $\{ABCD\} = \{A'B'C'D'\}$ con $A, A'$; $B, B'$; $C, C'$ en involución, $D$ y $D'$ también son conjugados (6).
- Puntos dobles e involuciones especiales: puntos a distancias iguales en lados opuestos de un punto fijo (7); un punto doble al infinito (8); conjugados armónicos (9, 10); los puntos límite de un sistema coaxial que no se corta son los puntos dobles de la involución que determina en la recta de los centros (11).
- En una involución elíptica, encontrar el único par que separa armónicamente a un par dado (12); probar $\tan PAO\cdot\tan PA'O = \tan PBO\cdot\tan PB'O$ para $P$ en la perpendicular a la base por $O$ (13); si $\{AA'BB'\} = -1$ y $L$, $M$ son los puntos medios de $AA'$ y $BB'$, entonces $A, A'$; $B, B'$; $L, M$ están en involución (14).
- Probar sin razón cruzada la relación $AB'\cdot BC'\cdot CA' + A'B\cdot B'C\cdot C'A = 0$ (15).`,
    },
    {
      id: 'c10-s5',
      temarioId: 'opt_BI_6:4',
      titulo: '10.5 Haces de líneas en involución',
      pagina: 126,
      explicacion: String.raw`Las propiedades de razón cruzada de la involución de puntos, junto con el principio de dualidad, sugieren la **involución de las rectas de un haz**. Un haz de rectas está **en involución** si sus rectas están emparejadas de modo que los puntos donde los pares cortan **cualquier transversal** que no pase por el vértice son pares conjugados de una involución de puntos.

- Si la involución de puntos resultante tiene puntos dobles, las rectas del haz que pasan por ellos son las **rectas dobles** de la involución.
- Las dos rectas de un mismo par son **rectas conjugadas**.
- Los términos **hiperbólico** y **elíptico** se usan para haces en el mismo sentido que para hileras.

De las propiedades de razón cruzada se concluye de inmediato que si un haz corta una transversal en una involución, corta en involución **cualquier** transversal que no pase por su vértice. Y si las rectas correspondientes de dos haces distintos se cortan en puntos colineales y uno de los haces está en involución, el otro también.`,
    },
    {
      id: 'c10-s6',
      temarioId: 'opt_BI_6:4',
      titulo: '10.6 Haz de involución con vértice en una circunferencia',
      pagina: 126,
      explicacion: String.raw`**Teorema.** Si la involución de rectas en la que $a, a'$; $b, b'$; $c, c'$ son pares conjugados tiene su vértice en una circunferencia, y esas seis rectas cortan la circunferencia de nuevo en $A, A', B, B', C, C'$, entonces las rectas $AA'$, $BB'$, $CC'$ son **concurrentes**.

**Idea de la demostración (Fig. 92, con $S$ el vértice del haz).** Por 10.4, $\{aa'bc\} = \{a'ab'c'\}$, y en consecuencia (9.5)
$$B'\{AA'BC\} = C\{A'AB'C'\}.$$
Si $BB'$, $CC'$ y $B'C$ cortan a $AA'$ en $O$, $L$ y $H$, cortando los haces con $AA'$:
$$\{AA'OH\} = \{A'AHL\},$$
de donde $L$ coincide con $O$: $AA'$, $BB'$ y $CC'$ son concurrentes.

Cuando la involución es **elíptica**, el punto $O$ está **dentro** de la circunferencia, porque las rectas conjugadas cortan la circunferencia (en puntos distintos del vértice) en pares de puntos que se separan mutuamente, ya que las rectas conjugadas se separan entre sí. Si la involución es **hiperbólica**, $O$ está **fuera**. Inversamente, según que $O$ esté dentro o fuera de la circunferencia, la involución es elíptica o hiperbólica.`,
    },
    {
      id: 'c10-s7',
      temarioId: 'opt_BI_6:4',
      titulo: '10.7 Líneas conjugadas en ángulos rectos',
      pagina: 127,
      explicacion: String.raw`En toda involución de rectas hay un par de rectas conjugadas **perpendiculares** entre sí. Se ve usando la construcción de 10.6: al menos un diámetro de la circunferencia (Fig. 92) pasa por el punto $O$, y las rectas del haz $S$ trazadas a sus extremos son un par de rectas conjugadas de la involución (perpendiculares, por estar inscritas en una semicircunferencia). Si por $O$ pasa más de un diámetro, $O$ es el centro y pasan todos; entonces cada par de rectas conjugadas es perpendicular.

**Teorema.** En una involución de un haz de rectas siempre hay un par de rectas conjugadas perpendiculares entre sí; y si hay más de un par de rectas conjugadas en ángulo recto, entonces todos los pares son perpendiculares y la involución es elíptica.`,
    },
    {
      id: 'c10-s8',
      temarioId: 'opt_BI_6:4',
      titulo: '10.8 Involución de puntos en una transversal que interseca los lados de un cuadrángulo completo',
      pagina: 127,
      explicacion: String.raw`**Teorema.** Los tres pares de lados opuestos de un cuadrángulo completo son cortados por cualquier transversal que no pase por un vértice en tres pares de puntos conjugados de una involución.

**Idea de la demostración (Fig. 93).** La transversal $u$ corta los lados del cuadrángulo completo $PQRS$ en $A, A'$; $B, B'$; $C, C'$ como en la figura. Considerando las intersecciones de $u$ con los haces $R(AQTS)$ y $P(AQTS)$ se obtiene
$$\{A'B'AC\} = \{A'C'AB\},$$
y como (9.3) la última razón cruzada es igual a $\{ABA'C'\}$, los puntos $A, A'$; $B, B'$; $C, C'$ son pares conjugados de una involución (10.4).

Este teorema da una **solución lineal** (con regla sola) al problema de construir el conjugado de un punto dado de una involución cuando se conocen dos pares conjugados.

**Teorema dual** (el libro lo enuncia sin prueba). Las rectas que unen un punto cualquiera, que no está en ninguno de los lados de un cuadrilátero completo, con los tres pares de vértices opuestos, son tres pares de rectas conjugadas de una involución.`,
    },
    {
      id: 'c10-s9',
      temarioId: 'opt_BI_6:4',
      titulo: '10.9 Involución de puntos en una transversal que interseca una circunferencia y los lados de un cuadrángulo inscrito',
      pagina: 128,
      explicacion: String.raw`**Teorema.** Si en un cuadrángulo inscrito en una circunferencia cualquier transversal que no pasa por un vértice corta la circunferencia y los pares de lados opuestos del cuadrángulo, esos puntos están en involución.

**Idea de la demostración (Fig. 94).** Sea $PQRS$ inscrito y $u$ la transversal, que corta la circunferencia y pares de lados opuestos como en la figura. Considerando las intersecciones de los haces $P(CSC'Q)$ y $R(CSC'Q)$ con $u$ (los dos haces tienen igual razón cruzada por 9.5):
$$\{CAC'B\} = \{CB'C'A'\}.$$
Permutando (9.3),
$$\{CAC'B\} = \{C'A'CB'\},$$
lo que muestra que los pares $A, A'$; $B, B'$; $C, C'$ están en involución (10.4). Los puntos donde el otro par de lados opuestos corta a $u$ también pertenecen a la involución.`,
    },
    {
      id: 'c10-s10',
      temarioId: 'opt_BI_6:4',
      titulo: '10.10 Cuadrángulo con pares ortogonales de lados opuestos',
      pagina: 129,
      explicacion: String.raw`Por 10.8, los puntos donde los pares de lados opuestos de un cuadrángulo completo cortan la **recta al infinito** están en involución. Por tanto, si por un punto cualquiera $P$ del plano se trazan paralelas a los lados del cuadrángulo, esas rectas forman un **haz en involución**. Si dos pares de lados opuestos del cuadrángulo son perpendiculares, lo mismo ocurre con las rectas correspondientes del haz $P$. Por el teorema de 10.7, entonces todos los pares de rectas conjugadas del haz son perpendiculares, y el tercer par de lados opuestos del cuadrángulo también es ortogonal.

**Teorema.** Si dos pares de lados opuestos de un cuadrángulo completo son ortogonales, el tercer par también es de lados ortogonales.

Un cuadrángulo con estas propiedades es un **cuadrángulo ortocéntrico** (sección 5.4).`,
    },
    {
      id: 'c10-ej2',
      temarioId: 'opt_BI_6:4',
      titulo: 'Ejercicios (10.5–10.10)',
      pagina: 130,
      explicacion: String.raw`El capítulo cierra con 10 ejercicios sobre haces en involución. En resumen piden:

- Si rectas relacionadas de un haz forman ángulos iguales en magnitud pero opuestos en dirección con una recta fija del haz, el haz está en involución hiperbólica; identificar sus rectas dobles (1).
- Si las rectas dobles son perpendiculares, bisecan los ángulos entre cada par de rectas conjugadas (2).
- Probar el último teorema de 10.8 (el dual) (3).
- Desde un punto exterior a una circunferencia, tres secantes la cortan en $A, A'$; $B, B'$; $C, C'$: unir esos puntos con otro punto de la circunferencia da un haz en involución (4).
- Dos haces en involución con el mismo vértice: ¿puede un par conjugado de uno coincidir con uno del otro, y puede haber más de uno? (5).
- Las circunferencias con diámetros las diagonales de un cuadrilátero completo: si dos se cortan, la tercera pasa por sus puntos comunes (6); interpretarlo con la colinealidad de los puntos medios de las diagonales (7).
- Construir con regla sola la conjugada de una recta dada del haz, dados dos pares conjugados (8).
- Rectas antiparalelas y la recta al infinito: una involución hiperbólica cuyos puntos dobles están en las bisectrices de los ángulos de uno de los pares dados (9).
- Si por un punto cualquiera $P$ se traza un par de rectas paralelas a los lados de un cuadrado y otros dos pares a sus vértices opuestos, esos pares son rectas conjugadas de una involución (10; en el escaneo la palabra parece «cuadrado», pero no se lee con total claridad).`,
    },
  ],
};

export default capitulo;
