// Shively, L.S. — Introducción a la Geometría Moderna. Capítulo 7: Inversión.
// Páginas del PDF 86–99 (impresas 93–106).
import type { Capitulo } from '../tipos';

const T = 'opt_BI_6:2';

const cap07: Capitulo = {
  id: 'c7',
  num: 'Capítulo 7',
  titulo: 'Inversión',
  pagina: 86,
  explicacion: String.raw`La **inversión** respecto a una circunferencia de centro $O$ y radio $r$ manda cada punto $P$ al punto $P'$ de la semirrecta $OP$ con $OP\cdot OP' = r^2$. El capítulo estudia qué hace con las rectas y las circunferencias (las manda a rectas o circunferencias), que **conserva los ángulos** (cambiando su signo), un mecanismo que la realiza (la **celda de Peaucellier**), y la usa como herramienta: prueba el **teorema de Feuerbach**, obtiene teoremas nuevos **invirtiendo** teoremas conocidos, define la **circunferencia de antisimilitud**, invierte dos circunferencias en circunferencias iguales o en sí mismas, y resuelve la construcción de circunferencias que cortan a una dada en un ángulo dado.`,
  temas: [
    {
      id: 'c7-s1',
      titulo: '7.1 Puntos inversos',
      pagina: 86,
      temarioId: T,
      explicacion: String.raw`Si $P$ y $P'$ son colineales con el centro $O$ de una circunferencia de radio $r > 0$, en el mismo lado de $O$, y
$$OP\cdot OP' = r^2,$$
cada uno es el **inverso** del otro respecto a la circunferencia. $O$ es el **centro de inversión**, la circunferencia es la **circunferencia de inversión** y $r$ el **radio de inversión**. La relación es simétrica: se habla de **puntos inversos**.

Hechos inmediatos, respecto a una circunferencia dada:
- **(a)** Todo punto del plano, excepto el centro, tiene un solo inverso.
- **(b)** Un punto de la circunferencia de inversión es su propio inverso.
- **(c)** De dos puntos inversos distintos, uno está dentro de la circunferencia y el otro fuera.`,
    },
    {
      id: 'c7-s2',
      titulo: '7.2 Curvas inversas',
      pagina: 86,
      temarioId: T,
      explicacion: String.raw`Si $P$ recorre una curva, su inverso $P'$ recorre otra; ambas son, por definición, **inversas** una de la otra (**mutuamente inversas**).

- El inverso de una circunferencia con centro en el centro de inversión es una circunferencia concéntrica; la circunferencia de inversión es su propia inversa.
- Una recta por el centro de inversión es su propia inversa.
- Si dos curvas inversas se cortan, todos sus puntos de intersección están en la circunferencia de inversión; y si una de ellas corta la circunferencia de inversión, la otra la corta en el mismo punto.`,
    },
    {
      id: 'c7-s3',
      titulo: '7.3 Circunferencia que pasa por puntos inversos',
      pagina: 87,
      temarioId: T,
      explicacion: String.raw`**Teorema.** Cualquier circunferencia que pasa por un par de puntos inversos distintos es su propia inversa y es ortogonal a la circunferencia de inversión; recíprocamente, cualquier circunferencia ortogonal a la de inversión es su propia inversa.

*Idea:* si $PP'$ corta la circunferencia de inversión $O$ en $A$ y $A'$, como $OP\cdot OP' = OA^2$, los puntos $A$ y $A'$ son conjugados armónicos respecto a $P$ y $P'$; por 4.10, toda circunferencia por $P$ y $P'$ es ortogonal a la circunferencia $O$. Invirtiendo los pasos: si una circunferencia es ortogonal a $O$, el inverso de cualquiera de sus puntos $P$ es el punto $P'$ donde $OP$ la corta de nuevo, y al recorrer $P$ la circunferencia, $P'$ recorre la misma.

**Son sus propios inversos** respecto a una circunferencia de inversión dada:
- **(a)** la circunferencia de inversión;
- **(b)** las rectas por el centro de inversión;
- **(c)** las circunferencias ortogonales a la de inversión.`,
    },
    {
      id: 'c7-s4',
      titulo: '7.4 El inverso de una línea recta',
      pagina: 87,
      temarioId: T,
      explicacion: String.raw`**Teorema.** El inverso de una recta que no pasa por el centro de inversión es una circunferencia que pasa por el centro de inversión; y recíprocamente, el inverso de una circunferencia de radio finito que pasa por el centro de inversión es una recta que no pasa por él. Además, la recta es perpendicular al diámetro de la circunferencia que pasa por el centro de inversión.

(Nota del libro: «radio finito» significa un radio distinto de cero; una recta puede verse como el caso límite de una circunferencia cuyo radio crece indefinidamente, y a veces se le llama *circunferencia de radio infinito*.)

*Idea:* si $A$ es el pie de la perpendicular de $O$ a la recta y $P$ un punto cualquiera de ella, los triángulos $OPA$ y $OA'P'$ son inversamente semejantes ($A'$, $P'$ inversos de $A$, $P$). Así el ángulo $OP'A'$ es recto y $P'$ está en la circunferencia de diámetro $OA'$. Recorriendo al revés los pasos se obtiene el recíproco.

**Corolario.** Rectas paralelas que no pasan por el centro de inversión se invierten en circunferencias tangentes entre sí en el centro de inversión.`,
    },
    {
      id: 'c7-s5',
      titulo: '7.5 El inverso de una circunferencia',
      pagina: 88,
      temarioId: T,
      explicacion: String.raw`Ya se conocen los inversos de las circunferencias por el centro de inversión, de las circunferencias puntuales y de las de radio infinito (rectas). Para las demás:

**Teorema.** El inverso de una circunferencia de radio finito que no pasa por el centro de inversión es una circunferencia de radio finito que no pasa por ese punto.

*Idea:* sea $P$ un punto de la circunferencia $A$ y $Q$ la segunda intersección de $OP$ con ella. Por el inverso $P'$ de $P$ trácese la paralela a $QA$, que corta $OA$ en $B$. Como $OP\cdot OP' = r^2$ y $OP\cdot OQ = k$ (constante: la potencia de $O$), la razón $OP'/OQ$ es constante, y
$$\frac{OP'}{OQ} = \frac{OB}{OA} = \frac{BP'}{AQ},$$
de modo que $B$ es fijo y $BP'$ es finito y constante: $P'$ recorre una circunferencia de radio finito. Como ningún punto de la circunferencia dada está en el infinito, la inversa no pasa por $O$.

(Nota del libro: para que $B$ quede determinado de manera única hace falta que $P$ no esté en la recta $OA$; una vez hallado $B$, el argumento vale también para esos puntos.)

El centro de inversión respecto al cual dos circunferencias $A$ y $B$ son inversas es un **centro de homotecia** de ambas.`,
    },
    {
      id: 'c7-ej1',
      titulo: 'Ejercicios (7.1–7.5)',
      pagina: 89,
      temarioId: T,
      explicacion: String.raw`Dieciséis ejercicios: el inverso de un punto exterior está en la cuerda de contacto de sus tangentes; si dos circunferencias secantes son ortogonales a una tercera, sus puntos comunes están alineados con el centro de esta; el inverso de la línea al infinito; cuatro puntos armónicos invertidos desde un punto de su recta siguen siendo armónicos; un resultado $AB = BD$ con centro de inversión en un punto de una circunferencia; invertir un cuadrado con sus diagonales desde un vértice; los puntos límite de un sistema coaxial son inversos respecto a cualquier circunferencia del sistema; una circunferencia, su inversa y la de inversión son coaxiales; ¿el centro de una circunferencia se invierte en el centro de su inversa?; inversos de conjuntos coaxiales (secantes o ajenos) desde distintos puntos; inverso del circuncírculo respecto al incírculo; triángulos $OPQ$ y $OP'Q'$ inversamente semejantes y $P, P', Q, Q'$ en una circunferencia ortogonal; dos inversos y los cortes de su recta con la circunferencia forman una hilera armónica; inversión respecto a dos circunferencias concéntricas da figuras homotéticas; el inverso de un haz de rectas paralelas como conjunto coaxial, y el de su conjunto ortogonal.`,
    },
    {
      id: 'c7-s6',
      titulo: '7.6 Ángulos conservados por la inversión',
      pagina: 90,
      temarioId: T,
      explicacion: String.raw`**Teorema.** Si dos curvas se cortan en un punto distinto del centro de inversión, su ángulo de intersección en ese punto es igual en magnitud, pero opuesto en signo, al ángulo de intersección de las curvas inversas en el punto inverso.

*Idea:* sean las curvas que se cortan en $P \ne O$; trácense $OP$ y otra recta por $O$ que corte las curvas en $Q$ y $R$, con inversos $P', Q', R'$. Como $OP\cdot OP' = OQ\cdot OQ'$, $PQ$ es antiparalela a $P'Q'$ respecto a $OP$ y $OQ$, de donde
$$\angle QPO = \angle OQ'P',\qquad \angle RPO = \angle OR'P',$$
y restando
$$\angle QPR = -\angle Q'P'R'.$$
Si la recta $OQ$ gira alrededor de $O$ y tiende a $OP$, los ángulos $QPR$ y $Q'P'R'$ tienden a los ángulos de intersección de las curvas.

Por eso se dice que las curvas inversas son **isogonales**, o que la inversión **conserva los ángulos**. **Corolario:** si dos curvas son tangentes en $P$, sus inversas son tangentes en $P'$.`,
    },
    {
      id: 'c7-s7',
      titulo: '7.7 Celda de Peaucellier',
      pagina: 91,
      temarioId: T,
      explicacion: String.raw`La **celda de Peaucellier** es un mecanismo articulado que construye el inverso de una curva dada.

Los vértices $A$ y $B$ de un rombo $PAP'B$ se unen a un punto fijo $O$ con barras iguales $OA$ y $OB$ ($OA > PA$). Si todo se mueve libremente salvo $O$, los puntos $P$ y $P'$ describen curvas inversas respecto a $O$ con radio de inversión dado por $r^2 = OA^2 - PA^2$. Con $C$ la intersección de $PP'$ y $AB$, y como $O, P, P'$ son colineales,
$$OP\cdot OP' = (OC - PC)(OC + PC) = OC^2 - PC^2 = OC^2 + CA^2 - (PC^2 + CA^2) = OA^2 - PA^2.$$

Si $P$ describe un arco de circunferencia que pasa por $O$, $P'$ describe un segmento de recta. Con barras rígidas articuladas y una barra adicional $DP = DO$ que une un punto fijo $D$ con $P$, al girar $DP$ alrededor de $D$ el punto $P'$ traza un segmento de recta. La celda interesa porque fue uno de los primeros métodos inventados para **trazar una línea recta sin regla**.`,
    },
    {
      id: 'c7-s8',
      titulo: '7.8 Teorema de Feuerbach',
      pagina: 92,
      temarioId: T,
      explicacion: String.raw`Ejemplo del poder del método: se prueba la propiedad enunciada sin prueba en 5.6.

**Teorema.** La circunferencia de los nueve puntos de un triángulo es tangente a la circunferencia inscrita y a cada una de las excritas.

*Idea (incírculo $I$ y excírculo $I'$):* sea $B'C'$ la tangente interior común (distinta de $BC$) y $A'$ su intersección con $BC$. $A$ y $A'$ son los centros de similitud de las dos circunferencias, conjugados armónicos respecto a $I$ e $I'$. Como $I'X'$, $IX$ y $AD$ son perpendiculares a $BC$, los puntos $X', X, A', D$ son armónicos. $L$, punto medio de $BC$, es también punto medio de $X'X$; así, respecto a la circunferencia de centro $L$ y radio $LX$, **$A'$ y $D$ son inversos**.

También son inversos $S$ y $M$, con $S$ la intersección de $B'C'$ y $LM$: como
$$X'X = BC - 2\,XC = a - 2(s - c) = c - b,$$
el radio de inversión es $\frac{c-b}{2}$; además $LM = \frac c2$, y por los triángulos semejantes $B'SM$ y $B'C'A$,
$$SM = \frac{C'A\cdot B'M}{B'A} = \frac{CA\,(BA - MA)}{BA} = \frac{2bc - b^2}{2c},\qquad LS = \frac c2 - \frac{2bc - b^2}{2c} = \frac{(c-b)^2}{2c}.$$
Luego $LS\cdot LM = \frac{(c-b)^2}{4}$, el cuadrado del radio.

El inverso de la recta $B'C'$ es entonces una circunferencia por $L$, $D$ y $M$: la **circunferencia de los nueve puntos**. Las circunferencias $I$ e $I'$ son ortogonales a la de inversión, así que son sus propias inversas. Como $B'C'$ es tangente a $I$ e $I'$ y la inversión conserva la tangencia, la circunferencia de los nueve puntos es tangente a $I$ y a $I'$. Igual se prueba para los demás excírculos.`,
    },
    {
      id: 'c7-s9',
      titulo: '7.9 Inversión de un teorema',
      pagina: 93,
      temarioId: T,
      explicacion: String.raw`Por inversión se pueden deducir teoremas nuevos a partir de otros conocidos; a esto se le llama **inversión de un teorema**.

**Ejemplo.** Dos circunferencias $S$ y $S'$ se cortan en $A$ y $O$. Los diámetros $EO$ y $FO$ de $S'$ y $S$ cortan a $S$ y $S'$ en $B$ y $C$. Entonces el eje radical $AO$ pasa por el centro de la circunferencia $S''$ determinada por $O$, $B$ y $C$.

*Por qué:* se invierte la figura con centro $O$, y $A', B', C'$ son los inversos de $A, B, C$. Las rectas $AO$, $FO$, $EO$ se invierten en sí mismas, y $S$, $S'$, $S''$ en las rectas $A'B'$, $A'C'$, $B'C'$. Como cada diámetro corta su circunferencia ortogonalmente, por la propiedad isogonal $B'O$ y $C'O$ son alturas del triángulo $A'B'C'$; así $A'O$ es perpendicular a $B'C'$. Por tanto $AO$ es ortogonal a $S''$ y pasa por su centro.

El teorema sobre circunferencias se obtuvo, por inversión, del teorema conocido sobre las alturas de un triángulo. El método da pruebas sencillas de teoremas que por otro camino son más difíciles.`,
    },
    {
      id: 'c7-s10',
      titulo: '7.10 Circunferencia de antisimilitud',
      pagina: 94,
      temarioId: T,
      explicacion: String.raw`Una **circunferencia de antisimilitud** de dos circunferencias es una circunferencia respecto a la cual las dos son mutuamente inversas.

Si dos circunferencias son mutuamente inversas, el centro de inversión es un centro de similitud, y cualquier par de puntos inversos son antihomólogos respecto a ese centro. Por eso dos circunferencias tienen **a lo más dos** circunferencias de antisimilitud.

- Si **no se cortan**, los segmentos de un centro de similitud $O$ a un par de puntos antihomólogos $P, P'$ tienen el mismo signo solo para uno de los dos centros: el externo si son exteriores entre sí, el interno si una está dentro de la otra. Hay una sola circunferencia de antisimilitud, de radio $r$ con $r^2 = OP\cdot OP'$. Lo mismo si son tangentes.
- Si **se cortan**, los dos centros de similitud sirven como centro de inversión y hay dos circunferencias de antisimilitud, cada una por los puntos comunes de las dadas.

**Teorema.** Dos circunferencias que se cortan tienen dos circunferencias de antisimilitud, con centros en los centros de similitud y que pasan por los puntos comunes. Dos circunferencias tangentes o que no se cortan tienen una, con centro en su centro de similitud interno o externo según que una esté dentro de la otra o sean mutuamente exteriores.`,
    },
    {
      id: 'c7-s11',
      titulo: '7.11 Inversión de circunferencias en circunferencias iguales',
      pagina: 95,
      temarioId: T,
      explicacion: String.raw`**Teorema.** Dos circunferencias pueden siempre invertirse en dos circunferencias iguales.

**Lema.** Si una circunferencia y dos puntos inversos respecto a ella se invierten con centro en un punto cualquiera de la circunferencia, se transforman en una recta y dos puntos simétricos respecto a ella.

*Idea del lema:* con $P, P'$ inversos respecto a $C$ y centro $O$ en $C$: $C$ se vuelve una recta; la recta $PP'$, una circunferencia ortogonal a esa recta; y la circunferencia de diámetro $PP'$, otra circunferencia ortogonal a la misma recta. Los transformados de $P$ y $P'$ son los puntos de intersección de dos circunferencias con centros en la recta, así que son simétricos respecto a ella.

*Idea del teorema:* invertir las dos circunferencias con centro en un punto de una de sus circunferencias de antisimilitud. Esta se vuelve una recta respecto a la cual los transformados de los pares de puntos correspondientes son simétricos; así las dos circunferencias se transforman en circunferencias iguales.

**Tres circunferencias.** Si las circunferencias de antisimilitud de dos pares de las circunferencias dadas se cortan, la transformación de tres circunferencias en tres iguales es posible. Una discusión completa muestra que hay a lo más ocho de esos puntos de intersección, y a veces ninguno. Cuando cada circunferencia corta a las otras dos, la transformación es posible.`,
    },
    {
      id: 'c7-s12',
      titulo: '7.12 Inversión de circunferencias en sí mismas',
      pagina: 96,
      temarioId: T,
      explicacion: String.raw`**Teorema.** Cualquier par de circunferencias no concéntricas puede invertirse en sí mismas de una infinidad de formas.

*Idea:* si se toma como circunferencia de inversión cualquier circunferencia ortogonal a ambas, cada una se invierte en sí misma (7.3). Siempre hay infinitas circunferencias ortogonales a dos circunferencias no concéntricas (6.5).

Tres circunferencias pueden invertirse en sí mismas si existe una circunferencia ortogonal a las tres; esto ocurre cuando el **centro radical** es un punto finito fuera de las tres circunferencias.`,
    },
    {
      id: 'c7-s13',
      titulo: '7.13 Circunferencias que intersecan una circunferencia dada en un ángulo dado',
      pagina: 97,
      temarioId: T,
      explicacion: String.raw`**Problema.** Construir una circunferencia que pase por dos puntos dados y corte a una circunferencia dada en un ángulo dado.

*Construcción:* sean $C$ la circunferencia y $A$, $B$ los puntos. Se invierte respecto a la circunferencia de centro $A$ ortogonal a $C$: $C$ se invierte en sí misma, y la circunferencia buscada (que pasa por $A$) se invierte en una recta que pasa por $B'$, el inverso de $B$. Esa recta debe cortar a $C$ en el ángulo dado. Todas las rectas que cortan a $C$ en ese ángulo son tangentes a una circunferencia $C'$ concéntrica con $C$, fácil de construir. Basta trazar por $B'$ una tangente a $C'$ e invertirla para obtener la circunferencia pedida.

Hay **dos soluciones, una o ninguna**, según que $B'$ esté fuera, sobre o dentro de $C'$.`,
    },
    {
      id: 'c7-ej2',
      titulo: 'Ejercicios (7.6–7.13)',
      pagina: 97,
      temarioId: T,
      explicacion: String.raw`Treinta ejercicios. Propiedades: una circunferencia y dos inversos respecto a ella se invierten en una circunferencia y dos inversos respecto a esta; el inverso del centro de una de dos circunferencias ortogonales respecto a la otra es el punto medio de la cuerda común; una tangente a una de dos curvas inversas desde el centro también es tangente a la otra; si dos circunferencias tienen dos de antisimilitud, estas son ortogonales; antisimilitud de concéntricas; $\frac{AB\cdot CD}{AC\cdot BD} = \frac{A'B'\cdot C'D'}{A'C'\cdot B'D'}$ para cuatro puntos colineales y sus inversos; $\frac{AB}{p_1} = \frac{BC}{p_2} + \frac{CA}{p_3}$ para cuatro puntos concíclicos; la razón $AP : AP'$ es constante para $A$ en la circunferencia de inversión; el inverso del centro de una circunferencia es el inverso del centro de inversión respecto a la inversa. Inversiones posibles: tres circunferencias en otras con centros colineales; tres con un punto común en un triángulo y sus bisectrices; cuatro puntos no concíclicos en un grupo ortocéntrico; dos ajenas en dos concéntricas; tres secantes en tres iguales; los vértices de un triángulo en los de uno semejante a uno dado; cuatro puntos en los vértices de un rectángulo. Invertir teoremas (ángulo inscrito en una semicircunferencia, puntos concíclicos, línea de centros perpendicular a la cuerda común) y la figura de un triángulo y sus circunferencias respecto a la de nueve puntos. Construcciones por inversión: circunferencia por un punto tangente a dos dadas, y por un punto que corte a dos dadas en ángulos dados.`,
    },
  ],
};

export default cap07;
