// Shively, L.S. — Introducción a la Geometría Moderna. Capítulo 6: Circunferencias coaxiales.
// Páginas del PDF 75–85 (impresas 80–91).
import type { Capitulo } from '../tipos';

const T = 'opt_BI_6:1';

const cap06: Capitulo = {
  id: 'c6',
  num: 'Capítulo 6',
  titulo: 'Circunferencias coaxiales',
  pagina: 75,
  explicacion: String.raw`El capítulo parte de la **potencia de un punto** respecto a una circunferencia y, con ella, define el **eje radical** de dos circunferencias y el **centro radical** de tres. Estudia las circunferencias **ortogonales** a dos dadas y aplica todo al incírculo y los excírculos. Después introduce los **conjuntos coaxiales** de circunferencias, en sus dos tipos (que se cortan y que no se cortan, con sus **puntos límites**), su relación con las **circunferencias de Apolonio**, la **red ortogonal** que forman dos conjuntos coaxiales conjugados y una aplicación al **cuadrilátero completo**.`,
  temas: [
    {
      id: 'c6-s1',
      titulo: '6.1 Potencia de un punto',
      pagina: 75,
      temarioId: T,
      explicacion: String.raw`Si por un punto $P$ se traza una recta que corta una circunferencia en $A$ y $B$, el producto $PA\cdot PB$ es constante (no depende de la recta).

**Definición.** La **potencia** de un punto respecto a una circunferencia es el producto de sus distancias (dirigidas) a cualquier par de puntos de la circunferencia colineales con él.

- Es negativa, cero o positiva según el punto esté dentro, sobre o fuera de la circunferencia.
- Para cualquier posición de $P$, si la circunferencia tiene centro $O$ y radio $r$, la potencia es
$$PO^2 - r^2.$$
- Si $P$ está fuera, la potencia es el cuadrado de la longitud de la tangente desde $P$.

Un punto puede verse como una circunferencia de radio cero (**circunferencia nula** o **puntual**). La definición se aplica también a ella: la potencia de $P$ respecto a la circunferencia nula $O$ es $PO^2$.`,
    },
    {
      id: 'c6-s2',
      titulo: '6.2 Eje radical',
      pagina: 75,
      temarioId: T,
      explicacion: String.raw`El **eje radical** de dos circunferencias es el lugar geométrico de los puntos que tienen la misma potencia respecto a ambas.

**Es una recta perpendicular a la línea de los centros.** Sean dos circunferencias no concéntricas de centros $O, O'$ y radios $r, r'$, y $P$ un punto de igual potencia; trácese $PM \perp OO'$. Entonces
$$PO^2 - r^2 = PO'^2 - r'^2,$$
y restando $MP^2$,
$$OM^2 - r^2 = MO'^2 - r'^2.$$
Como $OM + MO' = OO'$,
$$OM - MO' = \frac{r^2 - r'^2}{OO'}.$$
Solo un punto $M$ de $OO'$ cumple esto: si $N$ también lo cumpliera, $OM - MO' = ON - NO'$, de donde $MN = 0$. Así, todo punto de igual potencia está en la perpendicular a $OO'$ por $M$; recíprocamente, invirtiendo los pasos, todo punto de esa perpendicular tiene igual potencia.

**Casos especiales:**
- Si los centros de dos circunferencias de radios distintos se acercan, $M$ se va al infinito: el eje radical de dos circunferencias **concéntricas desiguales** se define como la línea al infinito.
- El de dos concéntricas **iguales** queda indefinido, y nada de lo dicho sobre el eje radical se les aplica.
- Si las circunferencias se cortan, el eje radical pasa por sus puntos comunes; si son tangentes, es la tangente común en el punto de contacto.`,
    },
    {
      id: 'c6-s3',
      titulo: '6.3 Centro radical',
      pagina: 76,
      temarioId: T,
      explicacion: String.raw`**Teorema.** Los ejes radicales de tres circunferencias, tomadas por pares, son concurrentes.

*Idea:* si los centros no son colineales, sea $P$ la intersección del eje radical de la primera y la segunda con el de la segunda y la tercera. $P$ tiene igual potencia respecto a las tres, así que también está en el eje radical de la primera y la tercera.

Si los centros son colineales, los ejes radicales son paralelos y distintos, o dos coinciden y el común es paralelo al tercero, o coinciden los tres; en todos estos casos se consideran concurrentes en un punto al infinito.

El punto de concurrencia es el **centro radical** de las tres circunferencias. (Nota al pie del libro: debe notarse el caso en que el centro radical es indeterminado.)`,
    },
    {
      id: 'c6-s4',
      titulo: '6.4 Construcción del eje radical',
      pagina: 77,
      temarioId: T,
      explicacion: String.raw`Para dos circunferencias no concéntricas: trácese una circunferencia cualquiera que corte a las dadas en $A, A'$ y en $B, B'$ respectivamente. Por $P$, intersección de $AA'$ y $BB'$, trácese la perpendicular a la línea de los centros de las circunferencias dadas. Esa perpendicular es el eje radical.

La justificación es el centro radical: $AA'$ y $BB'$ son ejes radicales de la circunferencia auxiliar con cada una de las dadas, así que $P$ tiene igual potencia respecto a las dos dadas.`,
    },
    {
      id: 'c6-s5',
      titulo: '6.5 Circunferencias ortogonales a dos circunferencias',
      pagina: 77,
      temarioId: T,
      explicacion: String.raw`**Teorema.** El centro de una circunferencia que corta ortogonalmente a dos circunferencias está en el eje radical de estas; y si una circunferencia con centro en el eje radical de dos circunferencias es ortogonal a una de ellas, también es ortogonal a la otra.

*Idea:* si $P$ es el centro de una circunferencia ortogonal a $O$ y $O'$, de los triángulos rectángulos $PAO$ y $O'A'P$,
$$PA^2 = PO^2 - OA^2,\qquad PA'^2 = PO'^2 - O'A'^2,$$
así que $P$ tiene igual potencia respecto a ambas. Recíprocamente, si $P$ está en el eje radical y su circunferencia corta ortogonalmente a $O$, la igualdad de potencias y el ángulo recto $OAP$ dan que $PA'O'$ también es recto.

**Teorema.** Todas las circunferencias que cortan ortogonalmente a dos circunferencias **que no se intersecan** cortan la línea de sus centros en los mismos dos puntos.

**Teorema.** Una circunferencia que corta ortogonalmente a dos circunferencias **que se intersecan** no corta la línea de sus centros.

*Idea del primero:* con $M$ la intersección del eje radical con $OO'$: como las circunferencias no se cortan, $OM > OA$, así que $PM < PA$ y la circunferencia $P$ corta $OO'$ en $L$ y $L'$. Entonces
$$PL^2 = LM^2 + MP^2 = OM^2 + MP^2 - OA^2,\qquad LM^2 = OM^2 - OA^2,$$
y la posición de $L$ no depende de $P$: toda circunferencia ortogonal a $O$ y $O'$ pasa por $L$ y por $L'$, y $LL'$ es bisecado por $M$.

*Idea del segundo:* si se cortan, $M$ está dentro de ambas, $OM < OA$, $PM > PA$, y la circunferencia $P$ no corta $OO'$.`,
    },
    {
      id: 'c6-s6',
      titulo: '6.6 Ejes radicales de incírculo y excírculos',
      pagina: 78,
      temarioId: T,
      explicacion: String.raw`**Teorema.** Los ejes radicales de la circunferencia inscrita y de las excritas de un triángulo, tomadas por pares, son las bisectrices de los ángulos del triángulo cuyos vértices son los puntos medios $L, M, N$ de los lados del triángulo dado.

*Idea (incírculo y un excírculo):* por 5.3, $L$ es punto medio de los dos puntos de contacto en $BC$, así que tiene la misma potencia respecto a $I$ y a $I_1$: el eje radical pasa por $L$. Además es perpendicular a $II_1$, que es la bisectriz del ángulo interior $A$; esta es paralela a la bisectriz del ángulo $MLN$, así que el eje radical es la bisectriz del ángulo **exterior** en $L$ del triángulo $LMN$. Se prueba fácilmente que la bisectriz del ángulo interior en $L$ es el eje radical de los otros dos excírculos.

En consecuencia, el centro radical de los tres excírculos es el **incentro de $LMN$**, y el de dos excírculos con el incírculo es uno de sus **excentros**. Como estas circunferencias no se cortan, todos los centros radicales están fuera de ellas. **Los cuatro centros radicales forman un grupo ortocéntrico de puntos.**`,
    },
    {
      id: 'c6-ej1',
      titulo: 'Ejercicios (6.1–6.6)',
      pagina: 79,
      temarioId: T,
      explicacion: String.raw`Veinticuatro ejercicios. Lugares geométricos: puntos de potencia constante respecto a una circunferencia; de suma de potencias constante respecto a dos (concéntricas o no); de diferencia constante (una recta paralela al eje radical); de razón de potencias constante (una circunferencia con centro en la línea de los centros); centros de las circunferencias que bisecan a dos dadas. Propiedades: el eje radical biseca el segmento de tangente común; las tangentes en puntos antihomólogos se cortan en el eje radical; el eje radical de una pareja es la línea de centros de otra pareja ortogonal; secantes desde un punto del eje radical dan cuatro puntos concíclicos; la diferencia de los cuadrados de las tangentes es el doble del producto de la distancia al eje radical por la distancia entre centros. Construcciones: el eje radical sin usar los centros; circunferencias ortogonales a dos dadas por un punto; una circunferencia con eje radical dado respecto a otra; una circunferencia cuyas tangentes desde tres puntos tengan longitudes dadas. También: el eje radical del circuncírculo y la de nueve puntos; completar la prueba de 6.6; circunferencia ortogonal a los tres excírculos; colinealidad de $X, Y, Z$ (cortes de los lados del triángulo pedal con los del triángulo) y su perpendicularidad a la línea de Euler; centro radical de circunferencias sobre cevianas concurrentes (el ortocentro); y el caso de dos circunferencias concéntricas.`,
    },
    {
      id: 'c6-s7',
      titulo: '6.7 Circunferencias coaxiales',
      pagina: 81,
      temarioId: T,
      explicacion: String.raw`Un conjunto de circunferencias es **coaxial** si la misma recta es el eje radical de cada par; esa recta es el **eje radical del conjunto coaxial**.

Consecuencias inmediatas:
- Los centros de un conjunto coaxial son colineales.
- Si dos de las circunferencias se cortan, todas pasan por esos mismos dos puntos.
- El eje radical del conjunto es el lugar de los puntos con potencias iguales respecto a todas sus circunferencias.
- Dos circunferencias distintas pertenecen a un solo conjunto coaxial, y lo determinan de modo único.
- Si dos puntos distintos tienen potencias iguales respecto a tres o más circunferencias, estas son coaxiales.

Por 6.5, si una circunferencia corta ortogonalmente a dos circunferencias de un conjunto coaxial, corta ortogonalmente a todas.`,
    },
    {
      id: 'c6-s8',
      titulo: '6.8 Circunferencias coaxiales que se intersecan',
      pagina: 81,
      temarioId: T,
      explicacion: String.raw`Si una circunferencia del conjunto corta al eje radical en dos puntos, todas pasan por esos dos puntos y la línea de los centros es la mediatriz de la cuerda común. Según que $r$ sea menor, igual o mayor que la mitad de la cuerda común, hay ninguna, una o dos circunferencias del conjunto de radio $r$.

De 6.5 se obtiene:

**Teorema.** Todas las circunferencias ortogonales a dos circunferencias que no se cortan pertenecen a un conjunto coaxial de circunferencias que se intersecan, cuya línea de los centros es el eje radical de las dos circunferencias.`,
    },
    {
      id: 'c6-s9',
      titulo: '6.9 Circunferencias coaxiales que no se intersecan',
      pagina: 82,
      temarioId: T,
      explicacion: String.raw`El eje radical puede no cortar a las circunferencias del conjunto; entonces ninguna corta a otra.

Sean dos de ellas con centros $O, O'$ y $M$ el punto donde el eje radical corta la línea de los centros. Trácense las tangentes $MP$ y $MP'$ a ambas y la circunferencia de centro $M$ y radio $MP$, que corta la línea de los centros en $L$ y $L'$. Esta circunferencia es ortogonal a las dadas y, por tanto, a todas las del conjunto.

**Construcción de las demás:** como la tangente en $P$ a la circunferencia $M$ pasa por $O$, en cualquier punto $S$ de la circunferencia $M$ se traza su tangente; si corta la línea de los centros en $O''$, la circunferencia de centro $O''$ y radio $O''S$ pertenece al conjunto.

Para cada $r \ge 0$ hay dos circunferencias del conjunto de radio $r$. Las circunferencias nulas $L$ y $L'$ del conjunto son sus **puntos límites**. Ninguna circunferencia del conjunto tiene su centro en un punto interior del segmento $LL'$.`,
    },
    {
      id: 'c6-s10',
      titulo: '6.10 Relación con las circunferencias de Apolonio',
      pagina: 82,
      temarioId: T,
      explicacion: String.raw`**Teorema.** Cada circunferencia de un conjunto coaxial de circunferencias ajenas (que no se cortan) es una circunferencia de Apolonio respecto a los puntos límites del conjunto.

*Idea:* sean $B$ y $B'$ los puntos donde una circunferencia $O$ del conjunto corta la línea de los centros. Las circunferencias de diámetros $LL'$ y $BB'$ son ortogonales, así que $L$ y $L'$ están separados armónicamente por $B$ y $B'$. Por tanto la circunferencia de Apolonio (lugar de los puntos cuya razón de distancias a $L$ y $L'$ es $LB : L'B$) pasa por $B$ y $B'$ como extremos de un diámetro. Como solo hay una circunferencia con diámetro $BB'$, la circunferencia $O$ es esa circunferencia de Apolonio.`,
    },
    {
      id: 'c6-s11',
      titulo: '6.11 Sistemas de circunferencias ortogonales',
      pagina: 83,
      temarioId: T,
      explicacion: String.raw`Por 6.8, toda circunferencia ortogonal a cada circunferencia de un conjunto coaxial ajeno pertenece a un conjunto coaxial secante cuya línea de centros es el eje radical del primero. Además, las circunferencias ortogonales a todas las de un conjunto coaxial secante tienen sus centros en el eje radical de ese conjunto; y forman un conjunto coaxial: desde el centro de cualquiera del conjunto secante, las tangentes a las ortogonales son sus radios y por tanto iguales, así que ese centro tiene igual potencia respecto a todas ellas. Estas ortogonales son coaxiales, con la línea de centros del otro conjunto como eje radical; ninguna corta a ese eje ni a otra del mismo conjunto.

**Resumen.** Dados dos puntos distintos $A$ y $B$, existen dos conjuntos coaxiales con estas propiedades:
1. Las circunferencias de un conjunto tienen $AB$ como eje radical; todas pasan por $A$ y $B$, y la mediatriz de $AB$ es su línea de centros.
2. Las del otro conjunto, ajenas, tienen como eje radical la mediatriz de $AB$; $A$ y $B$ son sus puntos límites y la recta $AB$ es su línea de centros.
3. Por cada punto finito del plano distinto de $A$ y $B$ pasa una y solo una circunferencia de cada conjunto.
4. Cada circunferencia de un conjunto corta ortogonalmente a todas las del otro.

Los dos conjuntos forman una **red ortogonal** de circunferencias en el plano.`,
    },
    {
      id: 'c6-s12',
      titulo: '6.12 Aplicación al cuadrilátero completo',
      pagina: 84,
      temarioId: T,
      explicacion: String.raw`**Teorema.** Las circunferencias cuyos diámetros son las diagonales de un cuadrilátero completo son coaxiales; los ortocentros de los cuatro triángulos determinados por los lados del cuadrilátero tomados de tres en tres son colineales; y los puntos medios de las diagonales son colineales.

*Idea:* en el cuadrilátero completo de lados $p, q, r, s$, sea $H_1$ el ortocentro del triángulo $ABC$ y $A', B', C'$ los pies de las alturas por $A, B, C$. Como $A, C, C', A'$ y $B, C, C', B'$ son concíclicos,
$$H_1A\cdot H_1A' = H_1B\cdot H_1B' = H_1C\cdot H_1C'.$$
$AA'$, $BB'$, $CC'$ son cuerdas de las circunferencias de diámetros $AF$, $BE$ y $CD$ (las diagonales), así que $H_1$ tiene la misma potencia respecto a las tres. Lo mismo ocurre con los ortocentros de $ADE$, $BDF$, $CEF$. Luego las tres circunferencias son coaxiales, los cuatro ortocentros están en su eje radical, y sus centros —los puntos medios de las diagonales— están en una recta. Además, la recta de los ortocentros es perpendicular a la de los puntos medios de las diagonales.`,
    },
    {
      id: 'c6-ej2',
      titulo: 'Ejercicios (6.7–6.12)',
      pagina: 85,
      temarioId: T,
      explicacion: String.raw`Dieciséis ejercicios: dos circunferencias pertenecen a un solo conjunto coaxial; los ejes radicales de una circunferencia dada con las de un conjunto coaxial concurren; los puntos de contacto de una tangente común son conjugados armónicos respecto a los cortes de esa tangente con cualquier otra circunferencia coaxial; igualdad de potencias respecto a tres o más implica coaxialidad; estudiar las circunferencias ortogonales a una fija; las cuatro circunferencias con diámetros en las tangentes comunes de dos circunferencias son coaxiales (cuando la suma de radios es menor que la distancia entre centros); dos circunferencias y su circunferencia de similitud son coaxiales; casos límite de conjuntos coaxiales (tangentes en un punto, concéntricas, rectas concurrentes); ortogonales a una dada con centros colineales son coaxiales; construir una del conjunto tangente a una recta o a una circunferencia dadas; los tres pares de puntos límite de tres circunferencias ajenas son concíclicos; razones $PQ:QR = P'Q':Q'R'$; el centro radical como centro de la ortogonal a tres o de la que las corta en puntos diametralmente opuestos; centros radicales de cuatro circunferencias y el cuadrángulo completo; y construir cuatro circunferencias cuyos centros radicales sean un grupo ortocéntrico dado.`,
    },
  ],
};

export default cap06;
