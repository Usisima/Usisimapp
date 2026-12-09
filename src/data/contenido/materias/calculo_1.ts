import type { ContenidoMateria } from '../tipos';

// Cálculo Diferencial e Integral I. Demostraciones transcritas de «Notas en el paro, 1» (notas del curso
// en LaTeX, Facultad de Ciencias, UNAM, 2022). Cada pieza lleva en «fuente» su número en las notas.
// Las erratas evidentes del original (un signo, un subíndice, una referencia) se corrigieron al
// transcribir; no se añadieron pasos que no estén en las notas.
const contenido: ContenidoMateria = {
  fuente: 'Notas en el paro, 1',
  temas: [
    {
      id: 'axiomas-campo',
      titulo: 'Axiomas de ℝ: suma y producto',
      unidad: '2',
      intro: String.raw`Las demostraciones de esta sección usan solo los preaxiomas y los axiomas de la suma y el producto. Al principio cada paso cita el axioma que usa; más adelante se usan sin mencionarlos.`,
      items: [
        {
          id: 'axiomas-campo.0',
          tipo: 'definicion',
          titulo: 'Preaxiomas y axiomas de la suma y el producto',
          enunciado: String.raw`**Preaxiomas.**

- **Pre. 1.** $\forall a, b \in \mathbb{R}$, $a = b$ es lo mismo que $b = a$.
- **Pre. 2.** $\forall a, b, c \in \mathbb{R}$, si $a = b$ y $b = c$, entonces $a = c$.
- **Pre. 3.** Existe una operación llamada suma $(+)$ que cumple que $\forall a, b \in \mathbb{R}$, $a + b \in \mathbb{R}$.
- **Pre. 4.** Existe otra operación llamada producto $(\cdot)$ que cumple que $\forall a, b \in \mathbb{R}$, $a \cdot b = ab \in \mathbb{R}$.
- **Pre. 5.** $\forall a, b, c \in \mathbb{R}$, si $a = b$, entonces $a + c = b + c$ y $ac = bc$.

**Axiomas.**

- **Axioma 1.** $\forall a, b, c \in \mathbb{R}$, $(a + b) + c = a + (b + c)$. Asociatividad de la suma.
- **Axioma 2.** $\forall a, b \in \mathbb{R}$, $a + b = b + a$. Conmutatividad de la suma.
- **Axioma 3.** Existe un elemento de $\mathbb{R}$, llamado cero, denotado como $0$, que cumple que para todo $a \in \mathbb{R}$, $a + 0 = a$ (neutro aditivo).
- **Axioma 4.** $\forall a \in \mathbb{R}$ existe un número real, denotado como $-a$, tal que $a + (-a) = 0$ (inverso aditivo).
- **Axioma 5.** $\forall a, b, c \in \mathbb{R}$, $(ab)c = a(bc)$. Asociatividad del producto.
- **Axioma 6.** $\forall a, b \in \mathbb{R}$, $ab = ba$. Conmutatividad del producto.
- **Axioma 7.** Existe un elemento de $\mathbb{R}$, denotado como $1$ (neutro multiplicativo), tal que $1 \neq 0$ y para todo $a \in \mathbb{R}$, $a \cdot 1 = a$.
- **Axioma 8.** $\forall a \in \mathbb{R}$, $a \neq 0$, existe un elemento $a^{-1} \in \mathbb{R}$ tal que $a \cdot a^{-1} = 1$ (inverso multiplicativo).
- **Axioma 9.** $\forall a, b, c \in \mathbb{R}$, $a(b + c) = ab + ac$. Distributividad.

**Notación.** $a - b = a + (-b)$; si $a \neq 0$, $a^{-1} = \frac{1}{a}$, y si $b \neq 0$, $ab^{-1} = \frac{a}{b}$.`,
          fuente: 'Notas, §1.1 y §1.2',
        },
        {
          id: 'axiomas-campo.1',
          tipo: 'demostracion',
          titulo: 'El cero también es neutro por la izquierda',
          enunciado: String.raw`Para toda $a \in \mathbb{R}$, $0 + a = a$.`,
          solucion: String.raw`Sea $a \in \mathbb{R}$. Por la conmutatividad de la suma $0 + a = a + 0$. Por el Axioma 3, $a + 0 = a$. Finalmente por el Preaxioma 2 se tiene que
$$0 + a = a.$$
∎`,
          fuente: 'Observación 4',
        },
        {
          id: 'axiomas-campo.2',
          tipo: 'demostracion',
          titulo: 'El cero es su propio inverso',
          enunciado: String.raw`$0 + 0 = 0$ y $0 = -0$.`,
          solucion: String.raw`Por el Axioma 3 aplicado a $0$ se cumple que $0 + 0 = 0$.

Por el Axioma 4, se tiene que $0 + (-0) = 0$. Por otro lado, por los Axiomas 2 y 3 tenemos que $0 + (-0) = (-0) + 0$ y $(-0) + 0 = -0$. Ahora, por el Preaxioma 2, $0 + (-0) = -0$. Usando la primera igualdad y nuevamente el Preaxioma 2, tenemos que $0 = -0$. ∎`,
          fuente: 'Observación 5',
        },
        {
          id: 'axiomas-campo.3',
          tipo: 'demostracion',
          titulo: 'Ley de la cancelación de la suma',
          enunciado: String.raw`Sean $a, b, c \in \mathbb{R}$. Si $a + c = b + c$ o $c + a = c + b$, entonces $a = b$.`,
          solucion: String.raw`Supongamos que $a + c = b + c$. Por el Preaxioma 5,
$$(a + c) + (-c) = (b + c) + (-c).$$
Por la asociatividad de la suma, tenemos que
$$a + (c + (-c)) = b + (c + (-c)).$$
Usando el Axioma 4 y el Preaxioma 2, se sigue que $a + 0 = b + 0$. Finalmente, por el Axioma 3 y el Preaxioma 2, tenemos que $a = b$.

Por la conmutatividad de la suma también se vale que si $c + a = c + b \Rightarrow a = b$. ∎`,
          fuente: 'Proposición 6',
        },
        {
          id: 'axiomas-campo.4',
          tipo: 'demostracion',
          titulo: 'Unicidad del neutro aditivo',
          enunciado: String.raw`Si $a, b \in \mathbb{R}$ y $a + b = a$, entonces $b = 0$.`,
          solucion: String.raw`Sabemos que $a + b = a$ y $a = a + 0$, luego $a + b = a + 0$. Por la Ley de la cancelación de la suma se sigue que $b = 0$. ∎`,
          nota: String.raw`> Así existe un único elemento $b$ con $a + b = a$ para toda $a$; por eso tiene derecho a nombre: el cero.`,
          fuente: 'Proposición 7',
        },
        {
          id: 'axiomas-campo.5',
          tipo: 'demostracion',
          titulo: 'Unicidad del inverso aditivo',
          enunciado: String.raw`Sean $a, b, c \in \mathbb{R}$. Si $a + b = 0$ y $a + c = 0$, entonces $b = c$.`,
          solucion: String.raw`Como $a + b = 0$ y $0 = a + c$, entonces $a + b = a + c$. Por la Ley de la cancelación de la suma obtenemos que $b = c$. ∎`,
          fuente: 'Proposición 8',
        },
        {
          id: 'axiomas-campo.6',
          tipo: 'demostracion',
          titulo: 'Ley de la cancelación para el producto',
          enunciado: String.raw`Sean $a, b, c \in \mathbb{R}$, con $c \neq 0$. Si $ac = bc$, entonces $a = b$. Por la conmutatividad del producto también se tiene que si $ca = cb$, entonces $a = b$.`,
          solucion: String.raw`Supongamos que $ac = bc$. Por el Preaxioma 5, tenemos que
$$(ac)c^{-1} = (bc)c^{-1}.$$
Por la asociatividad del producto
$$a(c \cdot c^{-1}) = b(c \cdot c^{-1}).$$
Luego
$$a \cdot 1 = b \cdot 1.$$
Utilizando que $1$ es el neutro del producto concluimos que
$$a = b.$$
∎`,
          fuente: 'Proposición 10',
        },
        {
          id: 'axiomas-campo.7',
          tipo: 'demostracion',
          titulo: 'Unicidad del inverso multiplicativo',
          enunciado: String.raw`Sea $a \in \mathbb{R}$, con $a \neq 0$. Si $ab = 1$, entonces $b = a^{-1}$.`,
          solucion: String.raw`Supongamos que $ab = 1$. Luego
$$ab = 1 = a(a^{-1}).$$
Se sigue que
$$ab = a(a^{-1}).$$
Utilizando la Ley de la cancelación del producto, tenemos que
$$b = a^{-1}.$$
∎`,
          fuente: 'Proposición 11',
        },
        {
          id: 'axiomas-campo.8',
          tipo: 'demostracion',
          titulo: 'Unicidad del neutro multiplicativo',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$, con $a \neq 0$. Si $ab = a$, entonces $b = 1$.`,
          solucion: String.raw`Supongamos que $ab = a$. Luego
$$ab = a = a \cdot 1.$$
Por el Preaxioma 2, tenemos que
$$ab = a \cdot 1.$$
Por la Ley de la cancelación del producto, tenemos que
$$b = 1.$$
∎`,
          fuente: 'Proposición 12',
        },
        {
          id: 'axiomas-campo.9',
          tipo: 'demostracion',
          titulo: 'Distributividad por la derecha',
          enunciado: String.raw`Dados $a, b, c \in \mathbb{R}$, se cumple que $(b + c)a = ba + ca$.`,
          solucion: String.raw`Por el Axioma 9, se cumple que
$$(b + c)a = a(b + c) = ab + ac = ba + ca.$$
Por lo tanto,
$$(b + c)a = ba + ca.$$
∎`,
          fuente: 'Observación 13',
        },
        {
          id: 'axiomas-campo.10',
          tipo: 'demostracion',
          titulo: 'Todo número por cero es cero',
          enunciado: String.raw`$\forall a \in \mathbb{R}$, se cumple que $a \cdot 0 = 0$.`,
          solucion: String.raw`Sea $a \in \mathbb{R}$. Por el Axioma de distributividad y por la Observación 5 tenemos que
$$a \cdot 0 = a(0 + 0) = a \cdot 0 + a \cdot 0.$$
Luego
$$a \cdot 0 = a \cdot 0 + a \cdot 0.$$
Se sigue por el Axioma 3 que
$$a \cdot 0 + a \cdot 0 = a \cdot 0 + 0.$$
Usando la Ley de la cancelación para la suma, tenemos que
$$\cancel{a \cdot 0} + a \cdot 0 = \cancel{a \cdot 0} + 0.$$
Por lo tanto
$$a \cdot 0 = 0.$$
∎`,
          fuente: 'Proposición 14',
        },
        {
          id: 'axiomas-campo.11',
          tipo: 'demostracion',
          titulo: 'El cero no tiene inverso multiplicativo',
          enunciado: String.raw`$0 \in \mathbb{R}$ no tiene inverso multiplicativo.`,
          solucion: String.raw`La demostración la haremos por contradicción. Para este tipo de demostraciones suponemos que el enunciado es falso y la meta es llegar a una contradicción con los axiomas o alguna proposición que ya se haya demostrado; después de hallar la contradicción se concluye que el enunciado es verdadero.

Supongamos pues que $0$ tiene inverso multiplicativo, $0^{-1}$. Luego
$$0 \cdot 0^{-1} = 1.$$
Por la Proposición 14, tenemos que
$$0 \cdot 0^{-1} = 0.$$
Con lo cual se tiene que
$$0 = 1.$$
Esto es una contradicción, ya que en el Axioma 7 pedimos que $0 \neq 1$. Por lo tanto $0$ no tiene inverso multiplicativo. ∎`,
          nota: String.raw`> Por eso $\frac{a}{0}$ no tiene sentido: sería $a \cdot 0^{-1}$, y $0^{-1}$ no existe en $\mathbb{R}$. En cambio, si $b \neq 0$, $\frac{0}{b} = 0 \cdot b^{-1} = 0$.`,
          fuente: 'Proposición 17',
        },
        {
          id: 'axiomas-campo.12',
          tipo: 'demostracion',
          titulo: 'Ley de los signos',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$. Se cumplen los siguientes incisos.

1. $(-a)b = -(ab)$, que es conocido como $(-)(+) = -$.
2. $a(-b) = -(ab)$, que es conocido como $(+)(-) = -$.
3. $(-a)(-b) = ab$, que es conocido como $(-)(-) = +$.`,
          solucion: String.raw`**1.** Sabemos que
$$(a + (-a))b = 0b = 0,$$
por el Axioma 9, tenemos que
$$ab + (-a)b = 0.$$
Por otra parte
$$ab + (-(ab)) = 0.$$
Usando la Ley de la cancelación de la suma, tenemos que
$$\cancel{ab} + (-a)b = \cancel{ab} + (-(ab)).$$
Por lo tanto
$$(-a)b = -(ab).$$

**2.** Tenemos, por la propiedad de distributividad y por la Proposición 14, que
$$ab + a(-b) = a(b + (-b)) = a \cdot 0 = 0$$
y
$$0 = ab + (-(ab)).$$
Por la Ley de la cancelación de la suma y el Axioma 9 se sigue que
$$\cancel{ab} + a(-b) = 0 = \cancel{ab} + (-(ab)).$$
Por lo tanto
$$a(-b) = -(ab).$$

**3.** Por la distributividad tenemos que
$$(-a)(b + (-b)) = 0 = (-a)b + (-a)(-b).$$
Por el inciso 1 se sigue que
$$0 = (-a)b + (-a)(-b) = -(ab) + (-a)(-b).$$
Pero
$$0 = -(ab) + ab.$$
Con lo cual
$$-(ab) + ab = 0 = -(ab) + (-a)(-b).$$
Por la ley de la cancelación de la suma, obtenemos que
$$ab = (-a)(-b).$$
∎`,
          fuente: 'Proposición 19',
        },
        {
          id: 'axiomas-campo.13',
          tipo: 'demostracion',
          titulo: 'Multiplicar por −1',
          enunciado: String.raw`Dado $a \in \mathbb{R}$, $(-1)a = -a = a(-1)$.`,
          solucion: String.raw`Por la Proposición 19, inciso 1, se cumple que
$$(-1)a = -(1 \cdot a) = -a.$$
Por la Proposición 19, inciso 2, tenemos que
$$a(-1) = -(a \cdot 1) = -a.$$
∎`,
          fuente: 'Observación 20',
        },
        {
          id: 'axiomas-campo.14',
          tipo: 'demostracion',
          titulo: 'El inverso de una suma y la resta',
          enunciado: String.raw`Sean $a, b, c, d \in \mathbb{R}$. Entonces:

1. $-(a + b) = -a - b$.
2. $a(c - d) = ac - ad$.`,
          solucion: String.raw`**1.** Por la Observación 20 tenemos que
$$-(a + b) = (-1)(a + b).$$
Usando el Axioma 9, se sigue que
$$(-1)(a + b) = (-1)a + (-1)b.$$
Por la Observación 20, tenemos nuevamente que $(-1)a = -a$ y $(-1)b = -b$. Se sigue que
$$(-1)(a + b) = -a + (-b).$$
Por definición de resta, tenemos que
$$(-1)(a + b) = -a - b.$$
Por lo tanto $-(a + b) = -a - b$.

**2.** Por la definición de resta, se tiene que
$$a(c - d) = a(c + (-d)).$$
Por el Axioma 9, obtenemos que
$$a(c - d) = ac + a(-d).$$
Por la Proposición 19 se tiene que
$$a(c - d) = ac + (-ad).$$
Finalmente por la definición de resta concluimos que
$$a(c - d) = ac - ad.$$
∎`,
          nota: String.raw`> Con la misma idea se prueban $-(a - b) = -a + b$, $-(-a - b) = a + b$ y $-(-a + b) = a - b$ (Proposición 22).`,
          fuente: 'Proposición 21',
        },
        {
          id: 'axiomas-campo.15',
          tipo: 'demostracion',
          titulo: 'El producto de dos reales distintos de cero no es cero',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$, distintos de cero. Entonces $ab \neq 0$.`,
          solucion: String.raw`Demostración por contradicción.

Supongamos que $ab = 0$. Como $b \neq 0$, existe $b^{-1}$. Entonces
$$(ab)b^{-1} = 0b^{-1}.$$
Por la asociatividad del producto y la Proposición 14, tenemos que
$$a(bb^{-1}) = 0.$$
Se sigue que $a(1) = 0$. Luego $a = 0$, lo cual es una contradicción. Por lo tanto $ab \neq 0$. ∎`,
          fuente: 'Proposición 23',
        },
        {
          id: 'axiomas-campo.16',
          tipo: 'demostracion',
          titulo: 'Si b ≠ 0, entonces −b ≠ 0',
          enunciado: String.raw`Sea $b \in \mathbb{R}$. Si $b \neq 0$, entonces $-b \neq 0$.`,
          solucion: String.raw`Por contradicción.

Supongamos que $-b = 0$. Luego
$$(-1)(-b) = (-1)0.$$
Por las Leyes de los signos
$$(1b) = 0.$$
Se sigue que $b = 0$. Lo cual es una contradicción. Por lo tanto
$$-b \neq 0.$$
∎`,
          fuente: 'Observación 24',
        },
        {
          id: 'axiomas-campo.17',
          tipo: 'demostracion',
          titulo: 'Signos e inversos en fracciones',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$; se cumplen los siguientes incisos.

1. Si $b \neq 0$, entonces $-(b^{-1}) = (-b)^{-1}$.
2. Si $b \neq 0$, entonces $\frac{-a}{b} = \frac{a}{-b}$.
3. Si $c \in \mathbb{R}$ y $b \neq 0$, entonces $c\left(\frac{a}{b}\right) = \frac{ca}{b}$.
4. Si $a \neq 0$ y $b \neq 0$, entonces $a^{-1}b^{-1} = (ab)^{-1}$.`,
          solucion: String.raw`**1.** Por las Leyes de los signos, tenemos en la segunda igualdad que
$$(-b)(-b)^{-1} = 1 = (-b)(-b^{-1}).$$
Por lo tanto
$$(-b)(-b)^{-1} = (-b)(-b^{-1}).$$
Como $b \neq 0$, por la Observación 24, $-b \neq 0$. Con lo cual podemos aplicar la ley de la cancelación
$$\cancel{(-b)}(-b)^{-1} = \cancel{(-b)}(-b^{-1})$$
y obtenemos que $(-b)^{-1} = -b^{-1}$.

**2.** Sea $b \neq 0$. Por definición de fracciones y Leyes de los signos, tenemos que
$$\frac{-a}{b} = (-a)(b^{-1}) = a(-b^{-1}).$$
Nuevamente por la definición de fracción, tenemos que
$$\frac{-a}{b} = a(-b)^{-1} = \frac{a}{-b}.$$
Por lo tanto
$$\frac{-a}{b} = \frac{a}{-b}.$$

**3.** Sean $c \in \mathbb{R}$ y $b \neq 0$. Usando la definición de fracción y la asociatividad del producto, obtenemos que
$$c\,\frac{a}{b} = c(ab^{-1}) = (ca)b^{-1} = \frac{ca}{b}.$$
Por lo tanto
$$c\,\frac{a}{b} = \frac{ca}{b}.$$

**4.** Sean $a \neq 0$ y $b \neq 0$. Por la Proposición 23, $ab \neq 0$. Luego $ab$ tiene un inverso $(ab)^{-1}$. Usando la asociatividad del producto, la conmutatividad del producto y la definición de inverso multiplicativo, obtenemos que
$$(a^{-1}b^{-1})ba = 1 = (ab)^{-1}ab = (ab)^{-1}ba.$$
Por la Proposición 23, $ba \neq 0$; luego podemos aplicar la Ley de la cancelación del producto
$$(a^{-1}b^{-1})\cancel{ba} = (ab)^{-1}\cancel{ba}$$
y obtenemos que $a^{-1}b^{-1} = (ab)^{-1}$. ∎`,
          fuente: 'Proposición 25',
        },
        {
          id: 'axiomas-campo.18',
          tipo: 'demostracion',
          titulo: 'Suma y producto de fracciones',
          enunciado: String.raw`Sean $a, b, c, d \in \mathbb{R}$, con $b \neq 0$ y $d \neq 0$. Entonces:

1. $\frac{a}{b} + \frac{c}{d} = \frac{ad + bc}{bd}$.
2. $\frac{a}{b} \cdot \frac{c}{d} = \frac{ac}{bd}$.
3. Si $a \neq 0$, $(a^{-1})^{-1} = a$.
4. $\dfrac{a/b}{c/d} = \frac{ad}{bc}$.`,
          nota: String.raw`> En las notas se demuestran los tres primeros incisos; el último se deja de tarea.`,
          solucion: String.raw`**1.** Como $b$ y $d$ no son ceros, por la Proposición 23 tenemos que $bd \neq 0$ y por lo tanto tiene inverso multiplicativo. Por definición de fracción, tenemos que
$$\frac{ad + bc}{bd} = (ad + bc)(bd)^{-1}.$$
Usando la distributividad, tenemos que
$$\frac{ad + bc}{bd} = ad(bd)^{-1} + (bc)(bd)^{-1}.$$
Luego por la Proposición 25, inciso 4, tenemos que
$$\frac{ad + bc}{bd} = ad(d^{-1}b^{-1}) + bc(b^{-1}d^{-1}).$$
Entonces
$$\frac{ad + bc}{bd} = ab^{-1} + cd^{-1}.$$
Por lo tanto
$$\frac{ad + bc}{bd} = \frac{a}{b} + \frac{c}{d}.$$

**2.** Veamos que $\frac{a}{b} \cdot \frac{c}{d} = \frac{ac}{bd}$. Por la definición de fracción y la asociatividad del producto tenemos que
$$\frac{a}{b} \cdot \frac{c}{d} = (ab^{-1})(cd^{-1}) = a(b^{-1}(cd^{-1})).$$
Por la conmutatividad y la asociatividad del producto tenemos que
$$a(b^{-1}(cd^{-1})) = a(c(b^{-1} \cdot d^{-1})) = (ac)(b^{-1} \cdot d^{-1}).$$
Por la Proposición 25, inciso 4, obtenemos que
$$(ac)(b^{-1} \cdot d^{-1}) = (ac)(bd)^{-1}.$$
Por lo tanto
$$\frac{a}{b} \cdot \frac{c}{d} = (ac)(b^{-1} \cdot d^{-1}) = \frac{ac}{bd}.$$

**3.** Observa que $a^{-1}a = 1$; por la unicidad del inverso multiplicativo de $a^{-1}$ se sigue que $(a^{-1})^{-1} = a$. ∎`,
          fuente: 'Proposición 26',
        },
      ],
    },
    {
      id: 'axiomas-orden',
      titulo: 'Axiomas de orden',
      unidad: '2',
      items: [
        {
          id: 'axiomas-orden.0',
          tipo: 'definicion',
          titulo: 'Axiomas de orden y desigualdades',
          enunciado: String.raw`Existe un subconjunto $P \subseteq \mathbb{R}$ que cumple:

- **Axioma 10.** Para cada $a \in \mathbb{R}$ se cumple una y sólo una de las condiciones: $a = 0$; $a \in P$; $-a \in P$.
- **Axioma 11.** Si $a \in P$ y $b \in P$, entonces $a + b \in P$.
- **Axioma 12.** Si $a \in P$ y $b \in P$, entonces $ab \in P$.

Del Axioma 10, $0 \notin P$.

**Notación.** $a > b$ si $a - b \in P$; $a < b$ si $b > a$, es decir si $b - a \in P$; $a \geq b$ si $a > b$ o $a = b$ (análogamente $a \leq b$). Un número es **positivo** si $a > 0$ y **negativo** si $a < 0$. Se escribe $a^2 = a \cdot a$.`,
          fuente: 'Notas, §1.2',
        },
        {
          id: 'axiomas-orden.1',
          tipo: 'demostracion',
          titulo: 'P es el conjunto de los positivos',
          enunciado: String.raw`Sea $a \in \mathbb{R}$. Entonces $a \in P \iff a > 0$.`,
          solucion: String.raw`$\Rightarrow)$ Si $a \in P \Rightarrow a + 0 \in P \Rightarrow a + (-0) \in P$. Pero por definición de resta, $a - 0 \in P$. Luego $a > 0$.

$\Leftarrow)$ Si $a > 0$, por la definición de la desigualdad, $a - 0 \in P$. Pero $a - 0 = a$, luego $a \in P$. ∎`,
          fuente: 'Observación 31',
        },
        {
          id: 'axiomas-orden.2',
          tipo: 'demostracion',
          titulo: 'Caracterización de los negativos',
          enunciado: String.raw`$a < 0 \iff -a \in P$.`,
          solucion: String.raw`Sea $a \in \mathbb{R}$. Supongamos que $a < 0$; por definición de menor que, tenemos que $0 - a \in P$. Como $0 - a = -a$, entonces $-a \in P$.

Ahora supongamos que $-a \in P$. Como $-a = 0 - a$, entonces $0 - a \in P$. Por definición de mayor que, se sigue que $0 > a$; usando la definición de $<$ tenemos que $a < 0$. ∎`,
          fuente: 'Proposición 33',
        },
        {
          id: 'axiomas-orden.3',
          tipo: 'demostracion',
          titulo: 'Transitividad del orden',
          enunciado: String.raw`Sean $a, b, c \in \mathbb{R}$.

1. Si $a < b$ y $b < c$, entonces $a < c$.
2. Si $a > b$ y $b > c$, entonces $a > c$.`,
          solucion: String.raw`**1.** Supongamos que $a < b$ y $b < c$. Por definición de $<$, se tiene que $b - a \in P$ y $c - b \in P$. Por el Axioma 11
$$(b - a) + (c - b) \in P.$$
Con lo cual, usando los axiomas de $\mathbb{R}$, tenemos que $c - a \in P$. Por definición de $>$ se tiene que $c > a$, o lo que es lo mismo, $a < c$.

**2.** Supongamos que $a > b$ y $b > c$; entonces $a - b,\ b - c \in P$. Luego por el Axioma 11
$$(a - b) + (b - c) \in P.$$
Se sigue que $a - c \in P$; por definición de $>$, tenemos que $a > c$. ∎`,
          fuente: 'Proposiciones 35 y 36',
        },
        {
          id: 'axiomas-orden.4',
          tipo: 'demostracion',
          titulo: 'Tricotomía',
          enunciado: String.raw`Dados $a, b \in \mathbb{R}$, una y sólo una de las siguientes condiciones se cumple:
$$a = b \quad\text{o}\quad a > b \quad\text{o}\quad a < b.$$`,
          solucion: String.raw`Como $a - b \in \mathbb{R}$, por el Axioma 10 se cumple una y sólo una de las siguientes:

1. $a - b = 0 \iff a = b$.
2. $a - b \in P \iff a > b$.
3. $-(a - b) \in P \iff -a + b \in P \iff b - a \in P \iff b > a \iff a < b$.

Por las equivalencias anteriores se cumple uno y sólo uno de los incisos: $a = b$, $a > b$ o $a < b$. ∎`,
          nota: String.raw`> En consecuencia, $a \neq b \iff a > b$ o $a < b$ (Observación 38).`,
          fuente: 'Proposición 37',
        },
        {
          id: 'axiomas-orden.5',
          tipo: 'demostracion',
          titulo: 'Signo de una suma',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$.

1. Si $a > 0$ y $b > 0$, entonces $a + b > 0$.
2. Si $a < 0$ y $b < 0$, entonces $a + b < 0$.`,
          solucion: String.raw`**1.** Si $a > 0$ y $b > 0$, entonces $a \in P$ y $b \in P$. Por el Axioma 11 se cumple que $a + b \in P$. Por lo tanto $a + b > 0$.

**2.** Si $a < 0$ y $b < 0$, entonces $-a \in P$ y $-b \in P$. Por el Axioma 11 se cumple que $-a + (-b) \in P$. Luego $-(a + b) \in P$. Por lo tanto $a + b < 0$. ∎`,
          fuente: 'Proposición 39',
        },
        {
          id: 'axiomas-orden.6',
          tipo: 'demostracion',
          titulo: 'Signo de un producto',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$.

1. Si $a > 0$ y $b > 0$, entonces $ab > 0$.
2. Si $a > 0$ y $b < 0$, entonces $ab < 0$.
3. Si $a < 0$ y $b > 0$, entonces $ab < 0$.
4. Si $a < 0$ y $b < 0$, entonces $ab > 0$.`,
          solucion: String.raw`**1.** Si $a > 0$ y $b > 0$, entonces $a \in P$ y $b \in P$. Por el Axioma 12, $ab \in P$. Luego $ab - 0 \in P$. Por lo tanto $ab > 0$.

**2.** Si $a > 0$ y $b < 0$, entonces $a \in P$ y $-b \in P$. Por el Axioma 12, $a(-b) \in P$. Como $a(-b) = -(ab)$, tenemos que $-(ab) \in P$. Luego $0 - ab \in P$. Por lo tanto $0 > ab$, que es equivalente a que $ab < 0$.

**3.** Si $a < 0$ y $b > 0$, entonces $-a \in P$ y $b \in P$. Por el Axioma 12, $(-a)b \in P$. Como $(-a)b = -(ab)$, tenemos que $-(ab) \in P$. Por la definición de $<$ se tiene que $ab < 0$.

**4.** Si $a < 0$ y $b < 0$, entonces $-a \in P$ y $-b \in P$. Por el Axioma 12, $(-a)(-b) \in P$. Como $(-a)(-b) = ab$, se tiene que $ab \in P$. Por lo tanto $ab > 0$. ∎`,
          nota: String.raw`> En resumen: $(>0)(>0) > 0$, $(>0)(<0) < 0$, $(<0)(>0) < 0$ y $(<0)(<0) > 0$.`,
          fuente: 'Proposición 40',
        },
        {
          id: 'axiomas-orden.7',
          tipo: 'demostracion',
          titulo: 'Corolarios de la ley de los signos',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$.

1. Si $a \neq 0$ y $b \neq 0$, entonces $ab \neq 0$.
2. Si $a \neq 0$, entonces $a \cdot a > 0$.`,
          solucion: String.raw`**1.** En todos los casos, si $a \neq 0$ y $b \neq 0$, la tablita de la Proposición 40 nos dice que $ab > 0$ o $ab < 0$. Lo cual implica que $ab \neq 0$.

**2.** Si $a > 0$, entonces $a > 0$ y $a > 0$. Por la Proposición 40, $a \cdot a > 0$.

Si $a < 0$, entonces $a < 0$ y $a < 0$. Por la Proposición 40, $a \cdot a > 0$. ∎`,
          nota: String.raw`> De la misma tablita sale el contrapositivo: si $ab = 0$, entonces $a = 0$ o $b = 0$ (Observación 42).`,
          fuente: 'Corolarios 41 y 43',
        },
        {
          id: 'axiomas-orden.8',
          tipo: 'demostracion',
          titulo: 'Sumar preserva la desigualdad',
          enunciado: String.raw`Sean $a, b, c \in \mathbb{R}$. Si $a < b$, entonces $a + c < b + c$.`,
          solucion: String.raw`Como $a < b$, entonces $b - a \in P$. Pero
$$b - a = (b + c) - (a + c).$$
Por lo tanto $(b + c) - (a + c) \in P$. Se sigue que $(b + c) > (a + c)$, o equivalentemente $a + c < b + c$. ∎`,
          fuente: 'Proposición 47',
        },
        {
          id: 'axiomas-orden.9',
          tipo: 'demostracion',
          titulo: 'Uno es positivo',
          enunciado: String.raw`$1 > 0$.`,
          solucion: String.raw`$1 = 1 \cdot 1$. Por el Corolario 43,
$$1 \cdot 1 > 0.$$
Por lo tanto $1 > 0$. ∎`,
          fuente: 'Observación 48',
        },
        {
          id: 'axiomas-orden.10',
          tipo: 'demostracion',
          titulo: 'El número dos',
          enunciado: String.raw`$1 + 1 \neq 0$ y $1 + 1 \neq 1$.`,
          solucion: String.raw`Como $0 < 1$, por la Proposición 47 tenemos que
$$0 + 1 < 1 + 1,$$
por lo tanto $1 < 1 + 1$. Con lo cual
$$0 < 1 < 1 + 1.$$
Por la Proposición 35, $0 < 1 + 1$; luego $0 \neq 1 + 1$, y además ya sabíamos que $1 \neq 1 + 1$. Se sigue que $1 + 1$ es un nuevo número real distinto de $0$ y $1$. ∎`,
          nota: String.raw`> Se bautiza $2 = 1 + 1$, $3 = 2 + 1$, $4 = 3 + 1$, … y así se obtienen los naturales $0 < 1 < 2 < 3 < \cdots$, con $\mathbb{N} = \{1, 2, 3, \dots\}$.`,
          fuente: 'Observación 49',
        },
        {
          id: 'axiomas-orden.11',
          tipo: 'demostracion',
          titulo: 'Menos uno es negativo',
          enunciado: String.raw`$-1 < 0$.`,
          solucion: String.raw`Sabemos que $0 < 1$; por la Proposición 47,
$$-1 + 0 < -1 + 1.$$
Por lo tanto
$$-1 < 0.$$
∎`,
          nota: String.raw`> Siguiendo la idea de la Observación 49 se obtienen los enteros negativos y $\mathbb{Z} = \{\dots, -2, -1, 0, 1, 2, \dots\}$.`,
          fuente: 'Observación 50',
        },
        {
          id: 'axiomas-orden.12',
          tipo: 'demostracion',
          titulo: 'Multiplicar una desigualdad',
          enunciado: String.raw`Sean $a, b, c \in \mathbb{R}$.

1. Si $a > b$ y $c > 0$, entonces $ac > bc$.
2. Si $a > b$ y $c < 0$, entonces $ac < bc$.`,
          solucion: String.raw`**1.** Supongamos que $a > b$ y $c > 0$. Por definición de $>$ se cumple que $(a - b) \in P$ y $c \in P$. Por el Axioma 12, $(a - b)c \in P$. Luego, por la distributividad,
$$ac - bc \in P.$$
Por lo tanto $ac > bc$.

**2.** Supongamos que $a > b$ y $c < 0$. Por definición de mayor que, se sigue que $(a - b) \in P$ y $-c \in P$. Luego $(a - b)(-c) = -ac + bc \in P$. Por lo tanto $bc - ac \in P$. Así, $ac < bc$. ∎`,
          fuente: 'Proposición 51',
        },
      ],
    },
    {
      id: 'raiz-cuadrada',
      titulo: 'La raíz cuadrada',
      unidad: '2',
      intro: String.raw`Sea $a \geq 0$. Si existe $b \in \mathbb{R}$ con $b^2 = a$, decimos que $b$ es una **raíz cuadrada** de $a$. Por ahora se da por hecho (se demuestra con continuidad) que todo $a > 0$ tiene una raíz cuadrada positiva (Proposición 54).`,
      items: [
        {
          id: 'raiz-cuadrada.1',
          tipo: 'demostracion',
          titulo: 'Unicidad de la raíz cuadrada positiva',
          enunciado: String.raw`Sean $a > 0$, $b > 0$ y $c > 0$, tales que $b^2 = a$ y $c^2 = a$. Entonces $b = c$.`,
          nota: String.raw`> Se usa la Observación 55 (binomios): $(a + b)^2 = a^2 + 2ab + b^2$ y $a^2 - b^2 = (a - b)(a + b)$.`,
          solucion: String.raw`Como $b^2 = a = c^2$, entonces $b^2 = c^2$; se sigue que
$$b^2 - c^2 = 0.$$
Por la Observación 55
$$b^2 - c^2 = (b - c)(b + c).$$
Con lo cual
$$(b - c)(b + c) = 0. \tag{1}$$
Sabemos que $b > 0$ y $c > 0$. Por la Proposición 39 tenemos que $b + c > 0$. Por la ecuación (1) se sigue que $b - c = 0$. Por lo tanto $b = c$. ∎`,
          fuente: 'Proposición 56',
        },
        {
          id: 'raiz-cuadrada.2',
          tipo: 'demostracion',
          titulo: 'La raíz cuadrada preserva las desigualdades',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$. Si $0 < a < b$, entonces $\sqrt{a} < \sqrt{b}$.`,
          solucion: String.raw`Como $a < b$, entonces $b - a > 0$. Observemos que
$$b - a = (\sqrt{b})^2 - (\sqrt{a})^2.$$
Entonces, por la Observación 55, inciso 2,
$$b - a = \left(\sqrt{b} + \sqrt{a}\right)\left(\sqrt{b} - \sqrt{a}\right) > 0.$$
Como $\sqrt{b} + \sqrt{a} > 0$ y $(\sqrt{b} + \sqrt{a})(\sqrt{b} - \sqrt{a}) > 0$, entonces por la Proposición 40 tenemos que
$$(\sqrt{b} - \sqrt{a}) > 0.$$
Por lo tanto $\sqrt{b} > \sqrt{a}$. ∎`,
          fuente: 'Proposición 58',
        },
        {
          id: 'raiz-cuadrada.3',
          tipo: 'demostracion',
          titulo: 'Raíz de un cociente y de un producto',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$, con $a, b > 0$. Se cumplen las siguientes dos condiciones.

1. $\sqrt{\frac{a}{b}} = \frac{\sqrt{a}}{\sqrt{b}}$.
2. $\sqrt{ab} = \sqrt{a} \cdot \sqrt{b}$.`,
          solucion: String.raw`**(1)** Por definición de raíz cuadrada y por propiedades de las fracciones tenemos que
$$\left(\frac{\sqrt{a}}{\sqrt{b}}\right)^2 = \left(\frac{\sqrt{a}}{\sqrt{b}}\right)\left(\frac{\sqrt{a}}{\sqrt{b}}\right) = \frac{\sqrt{a} \cdot \sqrt{a}}{\sqrt{b} \cdot \sqrt{b}} = \frac{a}{b}.$$
Como la raíz cuadrada positiva es única, se sigue que
$$\sqrt{\frac{a}{b}} = \frac{\sqrt{a}}{\sqrt{b}}.$$

**(2)** Observamos que
$$(\sqrt{a} \cdot \sqrt{b})^2 = \sqrt{a} \cdot \sqrt{a} \cdot \sqrt{b} \cdot \sqrt{b} = ab.$$
Como la raíz cuadrada positiva es única, tenemos que
$$\sqrt{ab} = \sqrt{a} \cdot \sqrt{b}.$$
∎`,
          fuente: 'Proposición 59',
        },
      ],
    },
    {
      id: 'racionales',
      titulo: 'Números racionales',
      unidad: '2',
      intro: String.raw`Un número racional es de la forma $\frac{m}{n}$ con $m, n \in \mathbb{Z}$ y $n \neq 0$; se tiene $\mathbb{N} \subseteq \mathbb{Z} \subseteq \mathbb{Q} \subseteq \mathbb{R}$. Se da por hecho (Proposición 64) que $\mathbb{N}$ y $\mathbb{Z}$ son cerrados bajo la suma y el producto.`,
      items: [
        {
          id: 'racionales.1',
          tipo: 'demostracion',
          titulo: 'Signo del inverso',
          enunciado: String.raw`Sea $a \in \mathbb{R}$, con $a \neq 0$.

1. Si $a > 0$, entonces $\frac{1}{a} > 0$.
2. Si $a < 0$, entonces $\frac{1}{a} < 0$.`,
          solucion: String.raw`Por contradicción.

**1.** Si $a > 0$ y $\frac{1}{a} < 0$, entonces $a > 0$ y $a^{-1} < 0$. Como $a > 0$, por la Proposición 51 se cumple que
$$a \cdot a^{-1} < a \cdot 0.$$
Entonces $1 < 0$. Lo cual es una contradicción. Por lo tanto $\frac{1}{a} > 0$.

**2.** Si $a < 0$ y $\frac{1}{a} > 0$, entonces, por la Proposición 51,
$$a\,\frac{1}{a} < \frac{1}{a} \cdot 0.$$
Luego $1 < 0$. Lo cual es una contradicción. Por lo tanto $\frac{1}{a} < 0$. ∎`,
          fuente: 'Observación 60',
        },
        {
          id: 'racionales.2',
          tipo: 'demostracion',
          titulo: '1/n está entre 0 y 1',
          enunciado: String.raw`$\forall n \in \mathbb{N}$, con $n \geq 2$, se tiene que $0 < \frac{1}{n} < 1$.`,
          solucion: String.raw`Sea $n \geq 2$. Por la Observación 60, $0 < \frac{1}{n}$. Como $1 < n$, entonces
$$1 \cdot n^{-1} < n \cdot n^{-1}.$$
Entonces $\frac{1}{n} < 1$. Por lo tanto $0 < \frac{1}{n} < 1$. ∎`,
          nota: String.raw`> En particular, para $n \geq 2$, $\frac{1}{n}$ no es un número entero.`,
          fuente: 'Observación 61',
        },
        {
          id: 'racionales.3',
          tipo: 'demostracion',
          titulo: 'ℚ es cerrado bajo suma y producto',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$.

1. Si $a, b \in \mathbb{Q}$, entonces $a + b \in \mathbb{Q}$.
2. Si $a, b \in \mathbb{Q}$, entonces $ab \in \mathbb{Q}$.`,
          solucion: String.raw`Sean $a, b \in \mathbb{Q}$. Luego $a = \frac{m}{n}$, $b = \frac{p}{q}$, para $p, q, m, n \in \mathbb{Z}$, con $n, q \neq 0$. Entonces
$$a + b = \frac{m}{n} + \frac{p}{q} = \frac{mq + np}{nq} \in \mathbb{Q}$$
y
$$ab = \frac{m}{n} \cdot \frac{p}{q} = \frac{mp}{nq} \in \mathbb{Q},$$
ya que, por la Proposición 64, $mq + np \in \mathbb{Z}$ y $mp, nq \in \mathbb{Z}$. ∎`,
          fuente: 'Proposición 65',
        },
      ],
    },
    {
      id: 'valor-absoluto',
      titulo: 'Valor absoluto y distancia',
      unidad: '2',
      items: [
        {
          id: 'valor-absoluto.0',
          tipo: 'definicion',
          titulo: 'Valor absoluto',
          enunciado: String.raw`Sea $a \in \mathbb{R}$. El **valor absoluto** de $a$ es $|a| = \sqrt{a^2}$, es decir
$$|a| = \begin{cases} a, & \text{si } a > 0,\\ 0, & \text{si } a = 0,\\ -a, & \text{si } a < 0.\end{cases}$$
La **distancia** entre $a$ y $b$ es $d(a, b) = |b - a|$.`,
          fuente: 'Definiciones 66 y 105',
        },
        {
          id: 'valor-absoluto.1',
          tipo: 'demostracion',
          titulo: 'Propiedades del valor absoluto',
          enunciado: String.raw`1. $\forall a \in \mathbb{R}$, $|a| \geq 0$.
2. $|-1| = -(-1) = 1$, $|1| = 1$, $|0| = 0$.
3. $\forall a, b \in \mathbb{R}$, $|ab| = |a||b|$.
4. $\forall a \in \mathbb{R}$, $|-a| = |a|$.`,
          solucion: String.raw`**1.** Sea $a \in \mathbb{R}$. Como $\sqrt{a^2} \geq 0$ y $|a| = \sqrt{a^2}$, entonces $|a| \geq 0$.

**2.** Se obtienen del hecho de que el valor absoluto de un número $a$ toma el número positivo entre $a$ y $-a$.

**3.** Sean $a, b \in \mathbb{R}$.

a) Si $a, b \geq 0$, entonces $ab \geq 0$. Por lo tanto $|ab| = ab = |a||b|$.

b) Si $a \leq 0$ y $b \geq 0$, entonces $|a| = -a$, $|b| = b$. Además $ab \leq 0$, luego $|ab| = -(ab)$. Por lo tanto
$$|ab| = -(ab) = (-a)b = |a||b|.$$

c) Si $a \geq 0$ y $b \leq 0$, este caso es análogo al caso anterior.

**4.** Sea $a \in \mathbb{R}$. Como $(-a)^2 = a^2$, entonces $\sqrt{(-a)^2} = \sqrt{a^2}$. Por definición de valor absoluto, tenemos que $|a| = \sqrt{a^2}$ y $|-a| = \sqrt{(-a)^2}$. Por lo tanto
$$|a| = |-a|.$$
∎`,
          nota: String.raw`> El inciso 3 no trata el caso $a \leq 0$, $b \leq 0$ en las notas.`,
          fuente: 'Observación 67',
        },
        {
          id: 'valor-absoluto.2',
          tipo: 'demostracion',
          titulo: 'a y −a son menores o iguales que |a|',
          enunciado: String.raw`Sea $a \in \mathbb{R}$. Se cumplen los siguientes incisos:

1. $a \leq |a|$.
2. $-a \leq |a|$.`,
          solucion: String.raw`**1.** Si $a \geq 0$, entonces $|a| = a$, luego $a \leq |a|$.

Si $a < 0$, entonces $|a| = -a$. Se sigue que $-a \geq 0$ y $a < 0 \leq -a$. Por lo tanto $a \leq |a|$.

**2.** Por el inciso 1, $-a \leq |-a|$. Como $|-a| = |a|$, se sigue que $-a \leq |a|$. ∎`,
          fuente: 'Proposición 68',
        },
        {
          id: 'valor-absoluto.3',
          tipo: 'demostracion',
          titulo: 'Desigualdad del triángulo',
          enunciado: String.raw`Para todo $a, b \in \mathbb{R}$ se cumple que
$$|a + b| \leq |a| + |b|.$$`,
          solucion: String.raw`Sean $a, b \in \mathbb{R}$.

**Caso 1.** Si $a + b > 0$. Entonces $|a + b| = a + b$. Por la Proposición 68, inciso 1, $a \leq |a|$ y $b \leq |b|$. Se sigue que
$$a + b \leq |a| + |b|.$$
Por lo tanto $|a + b| \leq |a| + |b|$.

**Caso 2.** Si $a + b \leq 0$. Entonces
$$|a + b| = -(a + b) = -a - b.$$
Por la Proposición 68, inciso 2, $-a \leq |a|$ y $-b \leq |b|$. Entonces
$$-a - b \leq |a| + |b|.$$
Por lo tanto $|a + b| \leq |a| + |b|$.

En ambos casos llegamos a que
$$|a + b| \leq |a| + |b|.$$
∎`,
          fuente: 'Proposición 69',
        },
        {
          id: 'valor-absoluto.4',
          tipo: 'demostracion',
          titulo: 'Propiedades de la distancia',
          enunciado: String.raw`Sean $a, b, c \in \mathbb{R}$. Se cumplen los siguientes incisos.

1. $d(a, c) \leq d(a, b) + d(b, c)$.
2. Si $a < b$, $d\left(a, \frac{a+b}{2}\right) = d\left(\frac{a+b}{2}, b\right)$. Esto nos dice que $\frac{a+b}{2}$ es el punto medio entre $a$ y $b$.
3. Sean $x, y \in \mathbb{R}$ tales que $a \leq x \leq y \leq b$. Entonces $d(a, b) = d(x, a) + d(y, x) + d(y, b)$.
4. Sean $x, y \in \mathbb{R}$ tales que $a \leq x \leq b$ y $a \leq y \leq b$. Entonces $|x - y| \leq b - a$.`,
          solucion: String.raw`**1.** Sean $a, b, c \in \mathbb{R}$. Agregando un cero adecuado, tenemos que $|a - c| = |a - b + b - c|$. Por la desigualdad del triángulo, Proposición 69, tenemos que
$$|a - c| \leq |a - b| + |b - c|.$$
Por lo tanto
$$d(a, c) \leq d(a, b) + d(b, c).$$

**2.** Supongamos que $a < b$. Observa que
$$d\left(a, \frac{a+b}{2}\right) = \left|a - \frac{a+b}{2}\right| = \left|\frac{2a}{2} - \frac{(a+b)}{2}\right| = \left|\frac{a-b}{2}\right|.$$
Por lo tanto $d\left(a, \frac{a+b}{2}\right) = \left|\frac{a-b}{2}\right|$. Por otra parte
$$d\left(\frac{a+b}{2}, b\right) = \left|\frac{a+b}{2} - b\right| = \left|\frac{a+b}{2} - \frac{2b}{2}\right| = \left|\frac{a-b}{2}\right|.$$
Por lo tanto $d\left(a, \frac{a+b}{2}\right) = d\left(\frac{a+b}{2}, b\right)$.

**3.** Supongamos que $a \leq x \leq y \leq b$. Entonces
$$d(a, x) + d(x, y) + d(y, b) = (\cancel{x} - a) + (\cancel{y} - \cancel{x}) + (b - \cancel{y}) = b - a = d(a, b).$$
Por lo tanto $d(a, x) + d(x, y) + d(y, b) = d(a, b)$.

**4.** Este inciso se sigue rápidamente del inciso 3; los detalles de la demostración se dejan al lector. ∎`,
          fuente: 'Observación 109 (§3.1)',
        },
        {
          id: 'valor-absoluto.5',
          tipo: 'demostracion',
          titulo: 'Abrir la caja',
          enunciado: String.raw`Sean $a, b, c \in \mathbb{R}$, con $c \geq 0$. Entonces

1. $|a - b| \leq c \iff -c \leq a - b \leq c$.
2. $|a - b| < c \iff -c < a - b < c$.`,
          nota: String.raw`> Se demuestra solo el inciso 1; el segundo se demuestra de forma similar.`,
          solucion: String.raw`$\Rightarrow)$ Supongamos que $|a - b| \leq c$. Por la Proposición 68, tenemos que

a) $a - b \leq |a - b| \leq c$.

b) $-(a - b) \leq |a - b| \leq c$.

De a) y b) se sigue que $a - b \leq c$ y $-(a - b) \leq c$. Entonces $-c \leq a - b$. Por lo tanto $-c \leq a - b \leq c$.

$\Leftarrow)$ Supongamos que $-c \leq a - b \leq c$.

**Caso 1.** $0 \leq a - b$. Luego $0 \leq a - b \leq c$. Entonces $|a - b| = a - b$. Se sigue que $|a - b| \leq c$.

**Caso 2.** $a - b \leq 0$. Luego $|a - b| = -(a - b)$. Por hipótesis $-(a - b) \leq c$. Por lo tanto $|a - b| \leq c$.

En ambos casos se cumple que $|a - b| \leq c$. ∎`,
          fuente: 'Proposición 110 (§3.1)',
        },
      ],
    },
    {
      id: 'medias',
      titulo: 'Media aritmética vs media geométrica',
      unidad: '2',
      intro: String.raw`La media aritmética entre $a$ y $b$ es $\frac{a+b}{2}$, y la media geométrica es $\sqrt{ab}$, cuando $a, b \geq 0$.`,
      items: [
        {
          id: 'medias.1',
          tipo: 'demostracion',
          titulo: 'La media aritmética está entre a y b',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$. Si $a < b$, entonces $a < \frac{a+b}{2} < b$.`,
          solucion: String.raw`Supongamos que $a < b$. Observemos que $\frac{a}{2} < \frac{b}{2}$, luego
$$\frac{a}{2} + \frac{a}{2} < \frac{b}{2} + \frac{a}{2}.$$
Se sigue que $a < \frac{a+b}{2}$. Por otra parte
$$\frac{a}{2} + \frac{b}{2} < \frac{b}{2} + \frac{b}{2}.$$
Entonces $\frac{a+b}{2} < b$. Por lo tanto
$$a < \frac{a+b}{2} < b.$$
∎`,
          fuente: 'Proposición 70',
        },
        {
          id: 'medias.2',
          tipo: 'demostracion',
          titulo: 'La media geométrica está entre a y b',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$, tales que $0 < a < b$; entonces $a < \sqrt{ab} < b$.`,
          solucion: String.raw`Como $a > 0$ y $a < b$, tenemos que $a \cdot a < a \cdot b$; entonces $a^2 < ab$. Sacando raíz cuadrada de ambos lados de la desigualdad, tenemos que
$$|a| < \sqrt{ab}.$$
Como $|a| = a$, entonces $a < \sqrt{ab}$.

Por otra parte, como $b > 0$ y $a < b$, $ab < bb$. Entonces
$$ab < b^2;$$
sacando raíz cuadrada de ambos lados de la desigualdad obtenemos que
$$\sqrt{ab} < b.$$
Por lo tanto $a < \sqrt{ab} < b$. ∎`,
          fuente: 'Proposición 71',
        },
        {
          id: 'medias.3',
          tipo: 'demostracion',
          titulo: 'Desigualdad entre las medias',
          enunciado: String.raw`Sean $0 < a < b$. Entonces $\sqrt{ab} < \frac{a+b}{2}$.`,
          solucion: String.raw`Como $a \neq b$, $a - b \neq 0$. Luego $(a - b)^2 > 0$; desarrollando este binomio obtenemos que
$$a^2 - 2ab + b^2 > 0.$$
Luego, sumando $4ab$ de ambos lados de la desigualdad, tenemos que
$$a^2 + 2ab + b^2 > 4ab.$$
Con lo cual $(a + b)^2 > 4ab$; se sigue que
$$\sqrt{(a + b)^2} > \sqrt{4ab}.$$
Entonces $|a + b| > 2\sqrt{ab}$.

Como $a + b \geq 0$, tenemos que $|a + b| = a + b$. Se sigue que
$$a + b > 2\sqrt{ab}.$$
Luego
$$\frac{a + b}{2} > \sqrt{ab}.$$
Por lo tanto $\sqrt{ab} < \frac{a+b}{2}$. ∎`,
          nota: String.raw`> Por ejemplo, de $1 < 2$ se obtiene $1 < \sqrt{(2)(1)} < \frac{2+1}{2} < 2$, es decir, $1 < \sqrt{2} < \frac{3}{2} < 2$.`,
          fuente: 'Proposición 72',
        },
      ],
    },
    {
      id: 'induccion',
      titulo: 'Principio de inducción',
      unidad: '2',
      items: [
        {
          id: 'induccion.0',
          tipo: 'definicion',
          titulo: 'Principio de inducción',
          enunciado: String.raw`Sea $A \subseteq \mathbb{N}$. Supongamos que se cumplen las siguientes dos condiciones:

1. $1 \in A$.
2. Cada vez que $n \in A$, se verifica que $n + 1 \in A$.

Entonces $A = \mathbb{N}$.`,
          nota: String.raw`> En la práctica: si el $1$ cumple un enunciado y, suponiendo que $n$ lo cumple, se demuestra que $n + 1$ también lo cumple, entonces todo $n \in \mathbb{N}$ lo cumple. Un entero $a$ es **par** si $a = 2m$ para algún $m \in \mathbb{Z}$, e **impar** si $a = 2m + 1$ o $a = 2m - 1$. Para $a \in \mathbb{R}$ se define $a^1 = a$ y $a^{n+1} = a^n a$.`,
          fuente: 'Notas, §2.3',
        },
        {
          id: 'induccion.1',
          tipo: 'demostracion',
          titulo: 'Suma y producto de impares',
          enunciado: String.raw`Sean $a, b \in \mathbb{Z}$. Si $a$ y $b$ son impares, entonces:

1. $a + b$ es par.
2. $ab$ es impar.`,
          solucion: String.raw`Por hipótesis existen $k, r \in \mathbb{Z}$ tales que
$$a = 2k + 1, \qquad b = 2r + 1.$$

**1.** Luego $a + b = 2(k + r) + 2 = 2(k + r + 1)$. Por lo tanto $a + b$ es par.

**2.** Además,
$$ab = (2k + 1)(2r + 1) = 4kr + 2k + 2r + 1 = 2(2kr + r + k) + 1.$$
Sabemos que $2kr + r + k \in \mathbb{Z}$. Por lo tanto $ab = 2(2kr + r + k) + 1$ es un número impar. ∎`,
          nota: String.raw`> Corolario 77: si $a$ es impar, entonces $a^2$ es impar.`,
          fuente: 'Proposición 76',
        },
        {
          id: 'induccion.2',
          tipo: 'demostracion',
          titulo: 'Todo natural es par o impar',
          enunciado: String.raw`Todo número $n \in \mathbb{N}$ es par o impar.`,
          solucion: String.raw`Demostración por inducción.

**1.** El número $1$ cumple el enunciado ya que es impar; luego se cumple que es par o impar.

**2.** Supongamos que $n$ es par o impar. Veamos que $n + 1$ es par o impar.

Si $n$ es par, entonces $n = 2k$ para algún $k \in \mathbb{N}$. Luego
$$n + 1 = 2k + 1.$$
Por lo tanto $n + 1$ es impar.

Si $n$ es impar, entonces $n = 2r + 1$ para algún $r \in \mathbb{N}$. Luego
$$n + 1 = 2r + 1 + 1 = 2r + 2 = 2(r + 1).$$
Por lo tanto $n + 1$ es par.

Llegamos a que $n + 1$ es par o impar. Por el Principio de inducción, $\forall n \in \mathbb{N}$, $n$ es par o impar. ∎`,
          fuente: 'Proposición 78',
        },
        {
          id: 'induccion.3',
          tipo: 'demostracion',
          titulo: 'n² + n es par',
          enunciado: String.raw`$\forall n \in \mathbb{N}$, $n^2 + n$ es un número par.`,
          solucion: String.raw`Demostración por inducción.

**1.** $n = 1$ cumple que $1^2 + 1 = 2$ es un número par.

**2.** Supongamos que $n^2 + n$ es par. Veamos que $(n + 1)^2 + (n + 1)$ es un número par. Desarrollando esta expresión, tenemos que
$$(n + 1)^2 + n + 1 = n^2 + 2n + 1 + n + 1 = (n^2 + n) + 2n + 2.$$
Como $n^2 + n$ es un número par, se sigue por la expresión anterior que $(n + 1)^2 + (n + 1)$ es un número par.

Hemos probado que $(n + 1)^2 + (n + 1)$ es un número par. Por el principio de inducción, $\forall n \in \mathbb{N}$, $n^2 + n$ es un número par. ∎`,
          fuente: 'Proposición 79',
        },
        {
          id: 'induccion.4',
          tipo: 'demostracion',
          titulo: '2ⁿ < 3ⁿ',
          enunciado: String.raw`$\forall n \in \mathbb{N}$, $2^n < 3^n$.`,
          nota: String.raw`> Se usa la Observación 81 (se deja al lector): si $a > 0$, entonces $a^n > 0$ para toda $n$; $a^{n+m} = a^n a^m$ y $(a^n)^m = a^{nm}$.`,
          solucion: String.raw`**1.** Para $n = 1$, se tiene que $2^1 = 2 < 3^1 = 3$.

**2.** Supongamos que para $n$ se cumple que $2^n < 3^n$. Como $2 > 0$, entonces
$$2^n \cdot 2 < 3^n \cdot 2.$$
Por otra parte, sabemos que $2 < 3$ y, por la Observación 81, $3^n > 0$. Entonces
$$3^n \cdot 2 < 3^n \cdot 3.$$
Con lo cual tenemos que
$$2^n \cdot 2 < 3^n \cdot 3.$$
Por lo tanto
$$2^{n+1} < 3^{n+1}.$$
Por el Principio de inducción se cumple que $\forall n \in \mathbb{N}$, $2^n < 3^n$. ∎`,
          fuente: 'Proposición 82',
        },
        {
          id: 'induccion.5',
          tipo: 'demostracion',
          titulo: '1 + 2ⁿ ≤ 3ⁿ',
          enunciado: String.raw`$\forall n \in \mathbb{N}$, $1 + 2^n \leq 3^n$.`,
          solucion: String.raw`**1.** Para $n = 1$, $1 + 2 = 3$. Entonces
$$1 + 2^1 \leq 3^1.$$

**2.** Supongamos que para $n$ se cumple que $1 + 2^n \leq 3^n$. Entonces
$$1 + 2^{n+1} = (1 + 2^n) + 2^n \leq 3^n + 2^n.$$
Además, por la Proposición 82, $2^n \leq 3^n$. Luego
$$3^n + 2^n \leq 3^n + 3^n \leq 3^{n+1}.$$
Con lo cual obtenemos que $1 + 2^{n+1} \leq 3^{n+1}$.

Por lo tanto, por el Principio de inducción, $\forall n \in \mathbb{N}$, $1 + 2^n \leq 3^n$. ∎`,
          fuente: 'Proposición 83',
        },
        {
          id: 'induccion.6',
          tipo: 'demostracion',
          titulo: 'Suma de los primeros impares',
          enunciado: String.raw`$\forall n \in \mathbb{N}$, se tiene que
$$1 + 3 + 5 + \cdots + (2n - 1) = n^2. \tag{2}$$`,
          solucion: String.raw`**1.** $n = 1$ cumple que $2(1) - 1 = 1 = 1^2$. Por lo tanto $n = 1$ cumple (2).

**2.** Supongamos que $n$ cumple (2); luego
$$1 + 3 + 5 + \cdots + (2n - 1) = n^2.$$
Entonces
$$1 + 3 + 5 + \cdots + (2n - 1) + (2(n + 1) - 1) = n^2 + 2n + 1.$$
Por lo tanto $1 + 3 + 5 + \cdots + (2n - 1) + (2(n + 1) - 1) = (n + 1)^2$. Lo cual nos dice que $n + 1$ cumple (2).

Por el Principio de inducción, $\forall n \in \mathbb{N}$, $1 + 3 + 5 + \cdots + (2n - 1) = n^2$. ∎`,
          fuente: 'Proposición 84',
        },
        {
          id: 'induccion.7',
          tipo: 'demostracion',
          titulo: 'Potencias de racionales',
          enunciado: String.raw`Sea $a \in \mathbb{Q}$. Entonces $\forall n \in \mathbb{N}$, $a^n \in \mathbb{Q}$.`,
          solucion: String.raw`**1.** Para $n = 1$, $a^1 = a \in \mathbb{Q}$. Por lo tanto $n = 1$ cumple el enunciado.

**2.** Supongamos que $a^n \in \mathbb{Q}$. Entonces
$$a^{n+1} = a^n \cdot a.$$
Como $a^n \in \mathbb{Q}$ y $a \in \mathbb{Q}$, sabemos que $a^n \cdot a \in \mathbb{Q}$. Luego $a^{n+1} \in \mathbb{Q}$.

Por el principio de inducción, $\forall n \in \mathbb{N}$, $a^n \in \mathbb{Q}$. ∎`,
          fuente: 'Proposición 85',
        },
      ],
    },
    {
      id: 'irracionales',
      titulo: 'Divisibilidad y números irracionales',
      unidad: '2',
      intro: String.raw`Si $a = bc$ con $a, b, c \in \mathbb{Z}$, decimos que $b$ **divide** a $a$ ($b \mid a$). Un natural es **primo** si sólo tiene dos divisores naturales. Se dan por hechos la factorización en primos (Teorema 90) y que todo racional $\frac{m}{n}$ con $m, n \in \mathbb{N}$ se puede escribir sin divisores naturales comunes distintos de $1$ (Proposición 94). El conjunto de los irracionales se denota por $\mathbb{I}$.`,
      items: [
        {
          id: 'irracionales.1',
          tipo: 'demostracion',
          titulo: 'Divisibilidad de sumas y restas',
          enunciado: String.raw`Sean $a, b \in \mathbb{Z}$. Sea $c \in \mathbb{Z}$ tal que $c \mid a$ y $c \mid b$; entonces $c \mid (-b)$, $c \mid (a + b)$ y $c \mid (a - b)$.`,
          solucion: String.raw`Por hipótesis, existen $d, e \in \mathbb{Z}$ tales que $a = cd$ y $b = ce$. Se sigue que
$$a + b = c(d + e).$$
Por la Proposición 64, $d + e \in \mathbb{Z}$. Finalmente, por la definición de divisibilidad, $c \mid (a + b)$.

También se tiene que $-b = (-e)c$; luego $c \mid (-b)$. Como $c \mid (-b)$ y $c \mid a$, por el párrafo anterior se tiene que $c \mid (-b) + a$; por lo tanto $c \mid a - b$. ∎`,
          fuente: 'Proposición 87',
        },
        {
          id: 'irracionales.2',
          tipo: 'demostracion',
          titulo: 'Hay una infinidad de primos',
          enunciado: String.raw`El conjunto de números primos es infinito.`,
          solucion: String.raw`Supongamos que sólo hay una cantidad finita de números primos. Es decir, existe $n \in \mathbb{N}$ tal que los únicos números primos son $p_1, \dots, p_n$. Sea $p = p_1 \cdot p_2 \cdots p_n + 1$. Entonces para cada $1 \leq i \leq n$ se tiene que $p_i < p$; se sigue que $p$ no es un número primo, luego $p$ se puede dividir por un número primo. Entonces existe $1 \leq i \leq n$ tal que $p_i \mid p$. Observa que $p_i \mid (p - 1)$. Se sigue por la Proposición 87 que $p_i \mid (p - (p - 1))$, luego $p_i \mid 1$. Entonces $p_i = 1$, contradiciendo que $p_i$ es un número primo. ∎`,
          fuente: 'Proposición 92',
        },
        {
          id: 'irracionales.3',
          tipo: 'demostracion',
          titulo: 'Ningún entero es par e impar',
          enunciado: String.raw`No existe $a \in \mathbb{Z}$ tal que $a$ es par e impar a la vez.`,
          solucion: String.raw`Supongamos que existe $a \in \mathbb{Z}$ tal que $a$ es par e impar a la vez. Luego existen $n, m \in \mathbb{Z}$ tales que $a = 2n$, $a = 2m + 1$. Entonces
$$2n = a = 2m + 1.$$
De esto se deduce que $n - m = \frac{1}{2}$, lo cual es una contradicción, pues $\frac{1}{2} \notin \mathbb{Z}$. Por lo tanto $a$ no es par e impar a la vez. ∎`,
          fuente: 'Proposición 93',
        },
        {
          id: 'irracionales.4',
          tipo: 'demostracion',
          titulo: 'Paridad de n²',
          enunciado: String.raw`Sea $n \in \mathbb{N}$.

1. $n^2$ es par $\iff$ $n$ es par.
2. $n^2$ es impar $\iff$ $n$ es impar.`,
          solucion: String.raw`La implicación recíproca del inciso 1 se da de manera inmediata. La implicación recíproca del inciso 2 la vimos en el Corolario 77. Veamos las implicaciones de ida.

**1.** Supongamos que $n^2$ es par. Si $n$ es impar, entonces por el Corolario 77, $n^2$ es impar. Lo cual es una contradicción. Por lo tanto $n$ es par.

**2.** Supongamos que $n^2$ es impar. Si $n$ es par, entonces es inmediato que $n^2$ es par. Lo cual es una contradicción. Por lo tanto $n$ es impar. ∎`,
          fuente: 'Proposición 96',
        },
        {
          id: 'irracionales.5',
          tipo: 'demostracion',
          titulo: '√2 no es racional',
          enunciado: String.raw`$\sqrt{2}$ no es un número racional.`,
          solucion: String.raw`Supongamos que $\sqrt{2} \in \mathbb{Q}$. Entonces, por la Proposición 94, existen $m, n \in \mathbb{N}$ tales que $m$ y $n$ no tienen divisores naturales en común distintos de $1$, y
$$\sqrt{2} = \frac{m}{n}.$$
Luego $2 = \left(\frac{m}{n}\right)^2$. Entonces
$$2n^2 = m^2.$$
Se sigue que $m^2$ es par; entonces, por la Proposición 96, $m$ es par. Luego existe $p \in \mathbb{N}$ tal que $m = 2p$, con lo cual
$$2n^2 = (2p)^2 = 2(2p^2).$$
Entonces $n^2 = 2p^2$. Por lo tanto $n^2$ es par. Por la Proposición 96, $n$ es par. Tenemos que $m$ y $n$ son pares, luego tienen el $2$ como divisor en común. Lo cual contradice que $m$ y $n$ no tienen divisores en común distintos de $1$.

La contradicción vino de suponer que $\sqrt{2}$ es un número racional. Por lo tanto $\sqrt{2}$ no es un número racional. ∎`,
          fuente: 'Proposición 97',
        },
        {
          id: 'irracionales.6',
          tipo: 'demostracion',
          titulo: 'Racional más (o por) irracional',
          enunciado: String.raw`Sean $a \in \mathbb{Q}$ y $b \in \mathbb{I}$. Entonces:

1. $a + b \in \mathbb{I}$.
2. Si $a \neq 0$, entonces $ab \in \mathbb{I}$.`,
          solucion: String.raw`Por contradicción.

**1.** Supongamos que $a + b \in \mathbb{Q}$. Por propiedades de $\mathbb{Q}$, $-a \in \mathbb{Q}$. Sabemos que la suma de elementos de $\mathbb{Q}$ es un elemento de $\mathbb{Q}$. Entonces
$$(a + b) + (-a) \in \mathbb{Q}.$$
Haciendo estas operaciones, tenemos que $b \in \mathbb{Q}$, lo cual es una contradicción, ya que $b \notin \mathbb{Q}$. Por lo tanto $a + b \in \mathbb{I}$.

**2.** Supongamos que $ab \in \mathbb{Q}$. Sabemos que $\frac{1}{a} \in \mathbb{Q}$. Como el producto de elementos de $\mathbb{Q}$ es un elemento de $\mathbb{Q}$, tenemos que
$$ab\,\frac{1}{a} \in \mathbb{Q}.$$
Entonces $b \in \mathbb{Q}$. Lo cual es una contradicción. Por lo tanto $ab \in \mathbb{I}$. ∎`,
          nota: String.raw`> Así, $-\sqrt{2}$, $\frac{\sqrt{2}}{100}$, $\sqrt{2} + 25$ y, en general, $\frac{m}{n}\sqrt{2}$ y $\sqrt{2} + \frac{m}{n}$ (con $m \neq 0$ en el primero) son irracionales. Además, si $a \in \mathbb{I}$ entonces $a^{-1} \in \mathbb{I}$, porque si $a^{-1} \in \mathbb{Q}$ se tendría $(a^{-1})^{-1} = a \in \mathbb{Q}$.`,
          fuente: 'Observación 98',
        },
      ],
    },
    {
      id: 'max-min',
      titulo: 'Máximos y mínimos',
      unidad: '3',
      items: [
        {
          id: 'max-min.0',
          tipo: 'definicion',
          titulo: 'Máximo y mínimo; conjuntos finitos',
          enunciado: String.raw`Sean $A \subseteq \mathbb{R}$, con $A \neq \emptyset$, y $f : A \to \mathbb{R}$.

- $m$ es un **mínimo** de $A$ si $m \in A$ y $m \leq a$ para toda $a \in A$.
- $M$ es un **máximo** de $A$ si $M \in A$ y $x \leq M$ para toda $x \in A$.
- $f$ alcanza un **mínimo** en $x_0 \in A$ si $\forall x \in A$, $f(x_0) \leq f(x)$; alcanza un **máximo** en $y_0 \in A$ si $\forall x \in A$, $f(x) \leq f(y_0)$.
- Con $I_n = \{1, 2, \dots, n\}$: $A$ es **finito** si existe $n \in \mathbb{N}$ y una función biyectiva $f : I_n \to A$; en ese caso $A$ tiene **cardinalidad** $n$, $|A| = n$.

Para dos números, $\max\{a, b\} = \frac{a + b + |a - b|}{2}$ y $\min\{a, b\} = \frac{a + b - |b - a|}{2}$ (Observación 124, se deja de tarea).`,
          fuente: 'Definiciones 116 y 126',
        },
        {
          id: 'max-min.1',
          tipo: 'demostracion',
          titulo: 'Unicidad del mínimo',
          enunciado: String.raw`Sea $A \subseteq \mathbb{R}$, con $A \neq \emptyset$. Si $A$ tiene un mínimo, este es único.`,
          solucion: String.raw`Sea $m \in A$ un elemento mínimo de $A$, es decir
$$\forall x \in A,\ m \leq x. \tag{3}$$
Si $n \in A$ es otro elemento mínimo de $A$, es decir, que cumple que
$$\forall x \in A,\ n \leq x. \tag{4}$$
Entonces por (3), como $n \in A$, se cumple que $m \leq n$. Ahora por (4) se tiene que $n \leq m$. Como $m \leq n$ y $n \leq m$, entonces $n = m$. Esto nos dice que dos números que se comportan como el mínimo son iguales. Por lo tanto el mínimo de $A$ es único. ∎`,
          nota: String.raw`> De forma análoga, si $A$ tiene un elemento máximo, este es único (Proposición 119).`,
          fuente: 'Proposición 118',
        },
        {
          id: 'max-min.2',
          tipo: 'demostracion',
          titulo: '(0, 1] no tiene mínimo',
          enunciado: String.raw`Si $A = (0, 1] = \{x \in \mathbb{R} \mid 0 < x \leq 1\}$, entonces $\max(A) = 1$ y $A$ no tiene elemento mínimo.`,
          solucion: String.raw`Es claro que $\max(A) = 1$. Veamos que $A$ no tiene elemento mínimo. Supongamos que existe $x_0 \in A$ tal que
$$\forall x \in (0, 1],\ x_0 \leq x.$$
Como $x_0 \in A$, $0 < x_0$; observemos que $\frac{x_0}{2} \in (0, 1]$. Pero $x_0 \not\leq \frac{x_0}{2}$. Por lo tanto $x_0$ no puede ser un mínimo de $A$. ∎`,
          fuente: 'Ejemplo 121',
        },
        {
          id: 'max-min.3',
          tipo: 'demostracion',
          titulo: 'ℕ no tiene máximo',
          enunciado: String.raw`Si $A = \mathbb{N}$, es claro que $\min(A) = 1$. Veamos que $\max(A)$ no existe.`,
          solucion: String.raw`Supongamos que existe $n_0 \in \mathbb{N}$ tal que
$$\forall n \in \mathbb{N},\ n \leq n_0.$$
Entonces $n_0 + 1 \leq n_0$, lo cual implica que $1 \leq 0$. Esto es una contradicción. Por lo tanto $A$ no tiene máximo. ∎`,
          fuente: 'Ejemplo 122',
        },
        {
          id: 'max-min.4',
          tipo: 'demostracion',
          titulo: 'Máximo de 1/(1 + (x − 2)²)',
          enunciado: String.raw`Sea $f(x) = \frac{1}{1 + (x - 2)^2}$. Calcula el dominio de $f$. Demuestra que $f$ alcanza un máximo en $x = 2$ y que $f$ no tiene mínimos.`,
          solucion: String.raw`Esta demostración la haremos en tres partes.

**1.** Primero veremos cuál es el dominio de la función. Observemos que para que $f(x)$ tenga sentido, basta checar que $1 + (x - 2)^2 \neq 0$. Y esto se cumple para toda $x \in \mathbb{R}$, puesto que $1 > 0$, luego $1 + (x - 2)^2 > 0$. Por lo tanto $\operatorname{Dom}(f) = \mathbb{R}$.

**2.** Veamos que $f$ alcanza un máximo en $x = 2$. En $x = 2$, $f(2) = 1$. Observemos que
$$\forall x \in \mathbb{R},\ 1 \leq 1 + (x - 2)^2.$$
Entonces
$$\forall x \in \mathbb{R},\ \frac{1}{1 + (x - 2)^2} \leq 1 = f(2).$$
Por lo tanto $f$ alcanza un máximo en $x = 2$.

**3.** $f$ no tiene mínimos en $\mathbb{R}$. Supongamos que $f$ alcanza un mínimo en $x = x_0$. Luego
$$\forall x \in \mathbb{R},\ f(x_0) \leq f(x).$$
Entonces
$$\forall x \in \mathbb{R},\ \frac{1}{1 + (x_0 - 2)^2} \leq \frac{1}{1 + (x - 2)^2}.$$
Entonces
$$\forall x \in \mathbb{R},\ 1 + (x - 2)^2 \leq 1 + (x_0 - 2)^2.$$
Luego
$$\forall x \in \mathbb{R},\ (x - 2)^2 \leq (x_0 - 2)^2.$$
Continuamos con
$$\forall x \in \mathbb{R},\ \sqrt{(x - 2)^2} \leq \sqrt{(x_0 - 2)^2}.$$
Finalmente llegamos a que
$$\forall x \in \mathbb{R},\ |x - 2| \leq |x_0 - 2|. \tag{5}$$
Tenemos dos casos.

**Caso 1.** Si $x_0 > 2$, entonces $|x_0 - 2| = x_0 - 2$. Considera el elemento de $\mathbb{R}$ dado por $x = x_0 + 2$. Luego
$$|x - 2| = |x_0| = x_0;$$
de (5) tenemos que $x_0 \leq x_0 - 2$. Lo cual es una contradicción.

**Caso 2.** Si $x_0 \leq 2$, entonces $|x_0 - 2| = 2 - x_0$. Considera el elemento de $\mathbb{R}$ dado por $x = x_0 - 1$. Luego
$$|x - 2| = |x_0 - 3| = 3 - x_0;$$
de (5) tenemos que $3 - x_0 \leq 2 - x_0$. Lo cual es una contradicción.

La contradicción vino de suponer que $f$ tiene un mínimo. Por lo tanto $f$ no puede tener un mínimo en $\mathbb{R}$. ∎`,
          fuente: 'Ejemplo 123',
        },
        {
          id: 'max-min.5',
          tipo: 'demostracion',
          titulo: 'Todo conjunto finito tiene mínimo',
          enunciado: String.raw`Sea $A \subseteq \mathbb{R}$, $A \neq \emptyset$. Si $A$ es finito, entonces $A$ tiene mínimo.`,
          solucion: String.raw`Por inducción matemática sobre la cardinalidad de $A$.

**1.** Para $n = 1$, tenemos que $|A| = 1$; entonces $A = \{x_0\}$ para algún $x_0 \in \mathbb{R}$. En este caso se tiene que $\max(A) = x_0 = \min(A)$. Es decir, $A$ tiene mínimo y es $x_0$.

**2.** Ahora supongamos que cualquier conjunto $A$ con $|A| = n$ tiene mínimo. Veamos que si $|A| = n + 1$, entonces $A$ también tiene mínimo.

Sea $A \subseteq \mathbb{R}$ tal que $|A| = n + 1$. Luego existe $f : I_{n+1} \to A$, una función biyectiva. Entonces $A$ se puede escribir como
$$A = \{a_1, a_2, a_3, \dots, a_n, a_{n+1}\},$$
donde para cada $i \in \{1, 2, \dots, n + 1\}$, $f(i) = a_i$.

Sea $B = \{a_1, a_2, a_3, \dots, a_n\}$. Como la función $f : I_{n+1} \to A$ es biyectiva, se sigue inmediatamente que la función $f : I_n \to B$ es biyectiva. Es decir, $|B| = n$. Entonces, por hipótesis de inducción, el $\min(B)$ existe. Sea $x_0 = \min\{a_{n+1}, \min(B)\}$. Observemos que
$$\min(B) \in B \subseteq A.$$
Luego $\min(B) \in A$. Veamos que $x_0$ es el mínimo de $A$. Como $x_0$ es $a_{n+1}$ o $\min(B)$, entonces $x_0 \in A$.

Sea $x \in A$. Si $x \in A \setminus \{a_{n+1}\}$, entonces $x \in B$, luego $\min(B) \leq x$. Por definición de $x_0$ sabemos que
$$x_0 \leq \min(B) \leq x.$$
En consecuencia $x_0 \leq x$.

Si $x = a_{n+1}$, entonces, por definición de $x_0$, tenemos que
$$x_0 \leq a_{n+1}.$$
Por lo tanto para toda $x \in A$, $x_0 \leq x$. Lo cual prueba que el conjunto $A$, cuya cardinalidad es $|A| = n + 1$, tiene mínimo y es $x_0$.

Por el Principio de inducción, el enunciado de la proposición se cumple para todo conjunto finito. ∎`,
          nota: String.raw`> De forma similar, todo conjunto finito no vacío tiene máximo (Proposición 129).`,
          fuente: 'Proposición 128',
        },
        {
          id: 'max-min.6',
          tipo: 'demostracion',
          titulo: 'Máximo y mínimo de una unión',
          enunciado: String.raw`Sean $A, B \subseteq \mathbb{R}$, con $A \neq \emptyset$ y $B \neq \emptyset$. Supongamos que $\max(A)$ y $\max(B)$ existen (y, para el inciso 2, que $\min(A)$ y $\min(B)$ existen). Entonces:

1. $\max(A \cup B) = \max\{\max(A), \max(B)\}$.
2. $\min(A \cup B) = \min\{\min(A), \min(B)\}$.`,
          solucion: String.raw`Sólo demostraremos el inciso 2.

Como $\min(A) \in A$ y $\min(B) \in B$, entonces
$$\min\{\min(A), \min(B)\} \in A \cup B.$$
Ahora sea $x \in A \cup B$. Tenemos dos casos.

**Caso 1.** Si $x \in A$, entonces $\min(A) \leq x$. Como
$$\min\{\min(A), \min(B)\} \leq \min(A),$$
se sigue que
$$\min\{\min(A), \min(B)\} \leq x.$$

**Caso 2.** Si $x \in B$, entonces $\min(B) \leq x$. También tenemos que
$$\min\{\min(A), \min(B)\} \leq \min(B).$$
Por lo tanto $\min\{\min(A), \min(B)\} \leq x$.

Hemos argumentado que $\min\{\min(A), \min(B)\}$ cumple las dos condiciones de ser elemento mínimo de $A \cup B$. Por la unicidad del mínimo, concluimos que
$$\min(A \cup B) = \min\{\min(A), \min(B)\}.$$
Usando la misma idea se demuestra el inciso 1. ∎`,
          nota: String.raw`> Con la intersección no pasa lo mismo: si $A = [0, 1) \cup (2, 3)$ y $B = \left[\frac{3}{2}, 3\right)$, entonces $\min(A) = 0$, $\min(B) = \frac{3}{2}$, pero $A \cap B = (2, 3)$ no tiene mínimo (Ejemplo 132).`,
          fuente: 'Proposición 131',
        },
        {
          id: 'max-min.7',
          tipo: 'demostracion',
          titulo: 'Máximos y mínimos y la contención',
          enunciado: String.raw`Sean $A \subseteq B \subseteq \mathbb{R}$, con $A \neq \emptyset$. Supongamos que $\min(A)$, $\min(B)$, $\max(A)$ y $\max(B)$ existen. Entonces
$$\min(B) \leq \min(A) \leq \max(A) \leq \max(B).$$`,
          solucion: String.raw`Como $A \subseteq B$ y $\min(A) \in A$, entonces $\min(A) \in B$. Se sigue que
$$\min(B) \leq \min(A).$$
También $\max(A) \in B$, ya que $A \subseteq B$. Entonces
$$\max(A) \leq \max(B).$$
Además sabemos que $\min(A) \leq \max(A)$. Por lo tanto,
$$\min(B) \leq \min(A) \leq \max(A) \leq \max(B).$$
∎`,
          fuente: 'Proposición 133',
        },
      ],
    },
    {
      id: 'supremo',
      titulo: 'Axioma del supremo',
      unidad: '2',
      items: [
        {
          id: 'supremo.0',
          tipo: 'definicion',
          titulo: 'Cotas, supremo e ínfimo',
          enunciado: String.raw`Sea $A \subseteq \mathbb{R}$, con $A \neq \emptyset$.

- $T$ es **cota superior** de $A$ si $\forall a \in A$, $a \leq T$; $L$ es **cota inferior** de $A$ si $\forall a \in A$, $L \leq a$. $A$ está **acotado** si lo está superior e inferiormente.
- $\alpha$ es un **supremo** de $A$ si (1) $\forall a \in A$, $a \leq \alpha$, y (2) si $T$ es cota superior de $A$, entonces $\alpha \leq T$. Es decir, $\alpha = \min\{T \in \mathbb{R} \mid T \text{ es cota superior de } A\}$.
- $\beta$ es un **ínfimo** de $A$ si es cota inferior de $A$ y es la máxima cota inferior de $A$.

**Axioma 13 (del supremo).** Todo conjunto $A \subseteq \mathbb{R}$, $A \neq \emptyset$ y acotado superiormente, tiene supremo.`,
          fuente: 'Definiciones 134, 138 y 142; Axioma 13',
        },
        {
          id: 'supremo.1',
          tipo: 'demostracion',
          titulo: 'Unicidad del supremo y del ínfimo',
          enunciado: String.raw`Si $A$ tiene un supremo, este es único (se denota $\sup(A)$). Si $A$ tiene un ínfimo, este es único (se denota $\inf(A)$).`,
          solucion: String.raw`Si $\alpha$ y $\beta$ son dos supremos de $A$, entonces ambos son cotas superiores de $A$, y por el inciso 2) tenemos que $\alpha \leq \beta$ y $\beta \leq \alpha$. Lo cual demuestra que $\alpha = \beta$. Por lo tanto sólo hay un supremo para el conjunto $A$.

Si $\beta$ y $\gamma$ cumplen ser ínfimos, entonces por los incisos 1) y 2) de la definición de ínfimo, $\beta \leq \gamma$ y $\gamma \leq \beta$. Por lo tanto $\beta = \gamma$. ∎`,
          fuente: 'Observaciones 139 y 143',
        },
        {
          id: 'supremo.2',
          tipo: 'demostracion',
          titulo: 'Si el máximo existe, es el supremo',
          enunciado: String.raw`Sea $A \neq \emptyset$. Si el $\max(A)$ existe, entonces $\max(A) = \sup(A)$.`,
          solucion: String.raw`Observemos que el $\max(A)$ cumple:

**1.** $\forall x \in A$, $x \leq \max(A)$.

**2.** Si $T$ es cota superior de $A$, entonces $a \leq T$ para toda $a \in A$; en particular, como $\max(A) \in A$, se tiene que $\max(A) \leq T$.

1) y 2) nos dicen que $\max(A)$ es la más chica de todas las cotas superiores. Por lo tanto, por la unicidad del supremo, tenemos que $\max(A) = \sup(A)$. ∎`,
          nota: String.raw`> Análogamente, si el $\min(A)$ existe, entonces $\inf(A) = \min(A)$ (Observación 144).`,
          fuente: 'Observación 140',
        },
        {
          id: 'supremo.3',
          tipo: 'demostracion',
          titulo: 'Cotas para el máximo y el mínimo de dos números',
          enunciado: String.raw`Sean $a, b, c \in \mathbb{R}$.

1. Si $a \leq c$ y $a \leq b$, entonces $a \leq \min\{b, c\}$.
2. Si $c \leq a$ y $b \leq a$, entonces $\max\{b, c\} \leq a$.`,
          nota: String.raw`> Sólo se demuestra el segundo inciso; el primero se hace de forma similar.`,
          solucion: String.raw`Sabemos que $\max\{b, c\}$ es $b$ o $c$.

Si $\max\{b, c\} = b$, entonces por hipótesis $b \leq a$. Por lo tanto $\max\{b, c\} \leq a$.

Si $\max\{b, c\} = c$, entonces por hipótesis $c \leq a$. Por lo tanto $\max\{b, c\} \leq a$.

En ambos casos tenemos que $\max\{b, c\} \leq a$. ∎`,
          fuente: 'Lema 146',
        },
        {
          id: 'supremo.4',
          tipo: 'demostracion',
          titulo: 'Supremo de una unión',
          enunciado: String.raw`Sean $A \subseteq \mathbb{R}$, $B \subseteq \mathbb{R}$, tales que $A \neq \emptyset$, $B \neq \emptyset$, están acotados superiormente y tienen supremos. Entonces el supremo de $A \cup B$ existe y se tiene que
$$\sup(A \cup B) = \max\{\sup(A), \sup(B)\}.$$`,
          solucion: String.raw`Veamos que se cumplen los dos incisos que nos aseguran que $\max\{\sup(A), \sup(B)\}$ es el supremo de $A \cup B$.

**1.** Sea $x \in A \cup B$. Si $x \in A$, entonces
$$x \leq \sup(A) \leq \max\{\sup(A), \sup(B)\}.$$
Si $x \in B$, entonces
$$x \leq \sup(B) \leq \max\{\sup(A), \sup(B)\}.$$
En ambos casos hemos demostrado que $x \leq \max\{\sup(A), \sup(B)\}$. Lo cual prueba que $\max\{\sup(A), \sup(B)\}$ es una cota superior de $A \cup B$.

**2.** Ahora veamos que $\max\{\sup(A), \sup(B)\}$ es la mínima cota superior de $A \cup B$. Sea $T$ una cota superior de $A \cup B$. Entonces $T$ es una cota superior de $A$ y de $B$. Esto implica que $\sup(A) \leq T$ y $\sup(B) \leq T$, con lo cual se cumple que
$$\max\{\sup(A), \sup(B)\} \leq T.$$
Lo cual prueba que $\max\{\sup(A), \sup(B)\}$ es la cota superior más pequeña de $A \cup B$.

Como se cumplen las dos condiciones anteriores, por la unicidad del supremo, tenemos que
$$\sup(A \cup B) = \max\{\sup(A), \sup(B)\}.$$
∎`,
          fuente: 'Proposición 147',
        },
        {
          id: 'supremo.5',
          tipo: 'demostracion',
          titulo: 'Por debajo del supremo hay elementos del conjunto',
          enunciado: String.raw`Sea $A \subseteq \mathbb{R}$, con $A \neq \emptyset$. Si $c < \sup(A)$, entonces existe $a \in A$ tal que
$$c < a \leq \sup(A).$$`,
          solucion: String.raw`Si $c < \sup(A)$, entonces $c$ no puede ser cota superior de $A$, ya que $\sup(A)$ es la mínima cota superior de $A$; es decir, por debajo de ella ya no pueden existir otras cotas superiores.

Recordemos que una cota superior $L$ cumple que
$$\forall a \in A,\ a \leq L.$$
Notemos que como $c$ no es una cota superior, negando la afirmación anterior, tenemos que
$$\text{existe } a \in A \text{ tal que } c < a;$$
además, sabemos que al ser $\sup(A)$ el supremo de $A$, se tiene que $a \leq \sup(A)$.

Concluimos que si $c < \sup(A)$, entonces existe $a \in A$ tal que $c < a \leq \sup(A)$. ∎`,
          nota: String.raw`> Se usa mucho en Cálculo 1 y 2. Ejemplo: si $A = [0, 1] \cup [7, 8]$, $\sup(A) = 8$ y $3 < \sup(A)$; por ejemplo $7.5 \in A$ y $3 < 7.5 \leq \sup(A)$.`,
          fuente: 'Observación 148',
        },
        {
          id: 'supremo.6',
          tipo: 'demostracion',
          titulo: 'Supremo de una intersección',
          enunciado: String.raw`Sean $A, B \subseteq \mathbb{R}$, con $A \neq \emptyset$, $B \neq \emptyset$ y $A \cap B \neq \emptyset$, acotados superiormente y que tienen supremos. Entonces
$$\sup(A \cap B) \leq \min\{\sup(A), \sup(B)\}.$$`,
          solucion: String.raw`Sea $\alpha = \min\{\sup(A), \sup(B)\}$. Sea $x \in A \cap B$; entonces $x \in A$ y $x \in B$, y se sigue que
$$x \leq \sup(A) \quad\text{y}\quad x \leq \sup(B). \tag{6}$$
Luego $x \leq \min\{\sup(A), \sup(B)\}$. Hemos probado que $\alpha$ es una cota superior de $A \cap B$. Luego, por definición de supremo, tenemos que
$$\sup(A \cap B) \leq \min\{\sup(A), \sup(B)\}.$$
∎`,
          nota: String.raw`> La desigualdad puede ser estricta: con $A = \{1, 2, 5\}$ y $B = \{1, 4\}$, $\sup(A \cap B) = 1 < 4 = \min\{\sup(A), \sup(B)\}$ (Ejemplo 151).`,
          fuente: 'Proposición 150',
        },
        {
          id: 'supremo.7',
          tipo: 'demostracion',
          titulo: 'El supremo respeta la contención',
          enunciado: String.raw`Sean $A, B$ subconjuntos de $\mathbb{R}$, no vacíos, acotados superiormente y que tienen supremo, tales que $A \subseteq B$. Entonces $\sup(A) \leq \sup(B)$.`,
          solucion: String.raw`Sea $a \in A$; como $A \subseteq B$, tenemos que $a \in B$. Por definición de $\sup(B)$, se cumple que
$$a \leq \sup(B).$$
Hemos argumentado que $\sup(B)$ es una cota superior de $A$. Como $\sup(A)$ es la mínima cota superior de $A$ y $\sup(B)$ es una cota superior de $A$, se cumple que $\sup(A) \leq \sup(B)$. ∎`,
          fuente: 'Proposición 152',
        },
        {
          id: 'supremo.8',
          tipo: 'demostracion',
          titulo: 'Supremos de [0, 1] y de [0, 1)',
          enunciado: String.raw`1. Sea $A = [0, 1]$. Entonces $\sup(A) = 1$.
2. Para $B = [0, 1)$ se cumple que $\sup(B) = 1$.`,
          solucion: String.raw`**1.** Sabemos que $\max(A) = 1$; por la Observación 140 se cumple que $\max(A) = \sup(A)$. Por lo tanto $\sup(A) = 1$.

**2.** Observemos que $1$ es cota superior de $B$. Falta ver que $1$ es la mínima cota superior de $B$. Sea $c$ una cota superior de $B$.

Si $c < 1$, entonces el punto $\frac{c+1}{2}$ es tal que
$$c < \frac{c+1}{2} < 1.$$
Como $c$ es cota superior de $B$, entonces
$$\frac{1}{2} \leq c.$$
De las desigualdades anteriores tenemos que
$$0 < \frac{1}{2} \leq c < \frac{c+1}{2} < 1.$$
Por lo tanto $\frac{c+1}{2} \in [0, 1)$. Pero $c < \frac{c+1}{2}$, lo cual contradice que $c$ es una cota superior de $B$. La contradicción vino de suponer $c < 1$. Por lo tanto $1 \leq c$. Luego $1$ es la mínima cota superior. Concluimos que $1 = \sup(B)$. ∎`,
          nota: String.raw`> Con un argumento similar, si $A = (0, 1)$, entonces $\inf(A) = 0$ y $\sup(A) = 1$, y ninguno de los dos es elemento de $A$ (Ejemplo 155).`,
          fuente: 'Ejemplo 154',
        },
        {
          id: 'supremo.9',
          tipo: 'demostracion',
          titulo: 'ℕ no está acotado superiormente',
          enunciado: String.raw`El conjunto de los naturales, $\mathbb{N}$, no está acotado superiormente.`,
          solucion: String.raw`Supongamos que $\mathbb{N}$ está acotado superiormente. Sabemos que $\mathbb{N} \neq \emptyset$, pues $1 \in \mathbb{N}$. Por el Axioma 13, existe $\alpha = \sup(\mathbb{N})$. Luego
$$\forall n \in \mathbb{N},\ n \leq \alpha.$$
Como para toda $n \in \mathbb{N}$ se tiene que $n + 1 \in \mathbb{N}$, entonces
$$\forall n \in \mathbb{N},\ n + 1 \leq \alpha;$$
se sigue que
$$\forall n \in \mathbb{N},\ n \leq \alpha - 1.$$
Lo cual diría que $\alpha - 1$ es una cota superior de $\mathbb{N}$, contradiciendo la definición de $\alpha$ de ser la mínima cota superior. Por lo tanto $\mathbb{N}$ no está acotado superiormente. ∎`,
          fuente: 'Lema 156',
        },
        {
          id: 'supremo.10',
          tipo: 'demostracion',
          titulo: 'Hay un 1/n tan pequeño como se quiera',
          enunciado: String.raw`Sea $a \in \mathbb{R}$ fijo. Si $0 < a$, entonces existe $n_0 \in \mathbb{N}$ tal que
$$0 < \frac{1}{n_0} < a.$$`,
          solucion: String.raw`Por la Observación 60 tenemos que para toda $m \in \mathbb{N}$ se cumple que $0 < \frac{1}{m}$. Supongamos que no pasa la segunda desigualdad, es decir, que
$$\forall m \in \mathbb{N},\ a \leq \frac{1}{m}.$$
Lo cual implica que
$$\forall m \in \mathbb{N},\ m \leq \frac{1}{a}.$$
Esto nos diría que el conjunto $\mathbb{N}$ está acotado superiormente, contradiciendo de esta forma el Lema 156. Por lo tanto existe $n_0 \in \mathbb{N}$ tal que $0 < \frac{1}{n_0} < a$. ∎`,
          fuente: 'Lema 157',
        },
        {
          id: 'supremo.11',
          tipo: 'demostracion',
          titulo: 'Propiedad arquimediana',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$ tales que $0 < a < b$. Entonces existe $m \in \mathbb{N}$ tal que $b < ma$.`,
          solucion: String.raw`Por el Lema 156 sabemos que $\mathbb{N}$ no está acotado superiormente. Entonces $\frac{b}{a} \in \mathbb{R}$ no puede ser cota superior de $\mathbb{N}$. Luego existe $m \in \mathbb{N}$ tal que
$$\frac{b}{a} < m.$$
Como $a > 0$, se tiene que
$$\frac{b}{a}\,a < ma.$$
Por lo tanto $b < ma$. ∎`,
          fuente: 'Proposición 158',
        },
        {
          id: 'supremo.12',
          tipo: 'demostracion',
          titulo: 'Parte entera',
          enunciado: String.raw`Sea $x \in \mathbb{R}$. Entonces existe $z_0 \in \mathbb{Z}$ tal que
$$z_0 \leq x < z_0 + 1.$$`,
          solucion: String.raw`Como los números enteros negativos no están acotados por abajo, existe $n_1 \in \mathbb{Z}$ tal que
$$n_1 \leq x.$$
También los naturales no están acotados por arriba; luego existe $n_2 \in \mathbb{N}$ tal que
$$x < n_2.$$
Se sigue que
$$n_1 \leq x < n_2.$$
Sea $z_0 = \max\{z \in \mathbb{Z} : z \leq x \text{ y } z \in [n_1, n_2]\}$. Este conjunto tiene máximo, ya que es un conjunto finito. Como $z_0$ es el máximo de ese conjunto se cumple que $z_0 \leq x < z_0 + 1$. Esto prueba la observación. ∎`,
          fuente: 'Observación 218 (§4.6)',
        },
        {
          id: 'supremo.13',
          tipo: 'demostracion',
          titulo: 'Densidad de los racionales',
          enunciado: String.raw`$\mathbb{Q}$ es un subconjunto denso de $\mathbb{R}$: para todos $a, b \in \mathbb{R}$ con $a < b$, existe $q \in \mathbb{Q}$ tal que $a < q < b$.`,
          solucion: String.raw`Sean $a, b \in \mathbb{R}$, con $a < b$.

**Caso 1.** $a$ y $b \in \mathbb{Q}$. En este caso sabemos que $\frac{a+b}{2}$ también es un elemento de $\mathbb{Q}$ y además
$$a < \frac{a+b}{2} < b.$$

**Caso 2.** $a \in \mathbb{Q}$ y $b \notin \mathbb{Q}$. Como $a < b$, entonces $0 < b - a$. Por el Lema 157, existe $n_0 \in \mathbb{N}$ tal que
$$\frac{1}{n_0} < b - a;$$
esto implica que
$$a < a + \frac{1}{n_0} < b.$$
Como $a \in \mathbb{Q}$, entonces $a + \frac{1}{n_0} \in \mathbb{Q}$. Hemos probado lo que se nos pide para el caso 2.

**Caso 3.** $a \notin \mathbb{Q}$ y $b \in \mathbb{Q}$. Este caso es como el caso anterior. Existe $n_0 \in \mathbb{N}$ tal que
$$\frac{1}{n_0} < b - a;$$
esto es equivalente a
$$a - b < -\frac{1}{n_0} < 0;$$
sumando $b$ de ambos lados de la desigualdad obtenemos que
$$a < b - \frac{1}{n_0} < b.$$
Como $b \in \mathbb{Q}$, entonces
$$b - \frac{1}{n_0} \in \mathbb{Q}.$$

**Caso 4.** $a \notin \mathbb{Q}$ y $b \notin \mathbb{Q}$. Por la Propiedad Arquimediana, Proposición 158, existe $n_0 \in \mathbb{N}$ tal que
$$1 < n_0(b - a);$$
entonces $1 < n_0 b - n_0 a$, y se sigue que
$$1 + n_0 a < n_0 b. \tag{25}$$
Por la Observación 218 existe $z_0 \in \mathbb{Z}$ tal que
$$z_0 \leq n_0 a < z_0 + 1. \tag{26}$$
Sumando $1$ a la primera desigualdad de (26) y usando (25) obtenemos que
$$z_0 + 1 \leq n_0 a + 1 < n_0 b.$$
Usando esta desigualdad y la segunda parte de la desigualdad de (26), concluimos que
$$n_0 a < z_0 + 1 < n_0 b.$$
Por lo tanto $a < \frac{z_0 + 1}{n_0} < b$ y $\frac{z_0 + 1}{n_0} \in \mathbb{Q}$. Esto prueba el caso 4.

De estos casos concluimos que entre cualesquiera dos números reales $a$ y $b$, con $a < b$, siempre existe $q \in \mathbb{Q}$ tal que $a < q < b$. ∎`,
          fuente: 'Proposición 219 (§4.6)',
        },
        {
          id: 'supremo.14',
          tipo: 'demostracion',
          titulo: 'Densidad de los irracionales',
          enunciado: String.raw`$\mathbb{I}$ es un subconjunto denso de $\mathbb{R}$.`,
          solucion: String.raw`Sean $a, b \in \mathbb{R}$, con $a < b$.

**Caso 1.** Si $a \in \mathbb{Q}$. Por el Lema 157 existe $n_0 \in \mathbb{N}$ tal que
$$0 < \frac{\sqrt{2}}{n_0} < b - a.$$
Desarrollando esta desigualdad se sigue que
$$a < \frac{\sqrt{2}}{n_0} + a < b.$$
Como $a \in \mathbb{Q}$ y $\frac{\sqrt{2}}{n_0} \notin \mathbb{Q}$, entonces $a + \frac{\sqrt{2}}{n_0} \notin \mathbb{Q}$.

**Caso 2.** Si $a \notin \mathbb{Q}$. Por el Lema 157 existe $n_0 \in \mathbb{N}$ tal que
$$0 < \frac{1}{n_0} < b - a.$$
Se sigue que
$$a < a + \frac{1}{n_0} < b.$$
Como $a \notin \mathbb{Q}$ y $\frac{1}{n_0} \in \mathbb{Q}$, entonces $a + \frac{1}{n_0} \notin \mathbb{Q}$.

Observa que estos son todos los casos. Por lo tanto $\mathbb{I}$ es un subconjunto denso en $\mathbb{R}$. ∎`,
          fuente: 'Proposición 220 (§4.7)',
        },
      ],
    },
    {
      id: 'sucesiones',
      titulo: 'Sucesiones',
      unidad: '3',
      items: [
        {
          id: 'sucesiones.0',
          tipo: 'definicion',
          titulo: 'Sucesiones monótonas y acotadas',
          enunciado: String.raw`Una **sucesión** en $\mathbb{R}$ es una función $a : \mathbb{N} \to \mathbb{R}$, denotada $\{a_n\}$, con $a(n) = a_n$. Decimos que $\{a_n\}$ es

- **creciente** si $\forall n \in \mathbb{N}$, $a_n \leq a_{n+1}$;
- **decreciente** si $\forall n \in \mathbb{N}$, $a_n \geq a_{n+1}$;
- **acotada por arriba** si $\exists T \in \mathbb{R}$ tal que $\forall n \in \mathbb{N}$, $a_n \leq T$;
- **acotada por abajo** si $\exists T \in \mathbb{R}$ tal que $\forall n \in \mathbb{N}$, $T \leq a_n$;
- **acotada** si está acotada por arriba y por abajo.

La suma, resta, producto y división de $\{a_n\}$ y $\{b_n\}$ son $\{a_n + b_n\}$, $\{a_n - b_n\}$, $\{a_n \cdot b_n\}$ y, si $b_n \neq 0$ para toda $n$, $\left\{\frac{a_n}{b_n}\right\}$.`,
          fuente: 'Definiciones 159, 164 y 166',
        },
        {
          id: 'sucesiones.1',
          tipo: 'demostracion',
          titulo: 'Desigualdad de Bernoulli',
          enunciado: String.raw`Sea $a \geq -1$. Entonces $\forall n \in \mathbb{N}$, $(1 + a)^n \geq 1 + na$.`,
          solucion: String.raw`Veamos esta prueba por inducción.

Para $n = 1$ es claro que
$$(1 + a)^1 \geq 1 + a.$$
Supongamos que la desigualdad vale para $n$. Mostraremos que se cumple para $n + 1$. Supongamos que
$$(1 + a)^n \geq 1 + na.$$
Como $(1 + a) \geq 0$, entonces
$$(1 + a)^n(1 + a) \geq (1 + na)(1 + a).$$
Se sigue que
$$(1 + a)^{n+1} \geq 1 + na + a + na^2;$$
con esto tenemos que
$$(1 + a)^{n+1} \geq 1 + a(n + 1) + na^2.$$
Como $1 + a(n + 1) + na^2 \geq 1 + a(n + 1)$, obtenemos que
$$(1 + a)^{n+1} \geq 1 + a(n + 1).$$
Hemos comprobado que el enunciado se cumple para $n + 1$. Por lo tanto, por el Principio de inducción, se cumple que $\forall n \in \mathbb{N}$, $(1 + a)^n \geq 1 + na$. ∎`,
          fuente: 'Proposición 160',
        },
        {
          id: 'sucesiones.2',
          tipo: 'demostracion',
          titulo: 'Potencias grandes y pequeñas',
          enunciado: String.raw`Sea $a > 0$.

1. Si $a > 1$, la sucesión $\{a^n\}$ no está acotada por arriba.
2. La sucesión $\{na\}$ no está acotada por arriba.
3. Si $0 < a < 1$ y $\varepsilon > 0$, entonces existe $n_0 \in \mathbb{N}$ tal que $0 < a^{n_0} < \varepsilon$.`,
          solucion: String.raw`**1.** Supongamos que la sucesión $\{a^n\}$ está acotada por arriba. Luego existe $T > 0$ tal que $\forall n \in \mathbb{N}$, $a^n \leq T$. Como $a = 1 + (a - 1)$, entonces
$$\forall n \in \mathbb{N},\ (1 + (a - 1))^n \leq T.$$
Por la Proposición 160 tenemos que
$$\forall n \in \mathbb{N},\ 1 + n(a - 1) \leq (1 + (a - 1))^n \leq T.$$
Entonces $\forall n \in \mathbb{N}$, $1 + n(a - 1) \leq T$. Como $a > 1$ se sigue que
$$\forall n \in \mathbb{N},\ n \leq \frac{T - 1}{a - 1}.$$
Esto es una contradicción, ya que los naturales no están acotados por arriba. Por lo tanto la sucesión $\{a^n\}$, con $a > 1$, no está acotada por arriba.

**2.** Esto es porque si $0 < b$, por la propiedad arquimediana, existe $m \in \mathbb{N}$ tal que $b < ma$.

**3.** Veamos esta prueba por contradicción. Supongamos que
$$\forall n \in \mathbb{N},\ \varepsilon \leq a^n.$$
Como $\forall n \in \mathbb{N}$, $a^n > 0$, y $\varepsilon > 0$, entonces
$$\forall n \in \mathbb{N},\ \frac{1}{a^n} \leq \frac{1}{\varepsilon}.$$
Se sigue que
$$\forall n \in \mathbb{N},\ \left(\frac{1}{a}\right)^n \leq \frac{1}{\varepsilon}.$$
Esto contradice el inciso 1, pues $\frac{1}{a} > 1$. Por lo tanto, existe $n_0 \in \mathbb{N}$ tal que $0 < a^{n_0} < \varepsilon$. ∎`,
          fuente: 'Proposición 161',
        },
        {
          id: 'sucesiones.3',
          tipo: 'demostracion',
          titulo: 'Inversos de sucesiones monótonas',
          enunciado: String.raw`Sean $\{a_n\}$ y $\{b_n\}$ sucesiones en $\mathbb{R}$.

1. Si $\{a_n\}$, $\{b_n\}$ son crecientes, entonces $\{a_n + b_n\}$ es creciente.
2. Si $\{a_n\}$, $\{b_n\}$ son decrecientes, entonces $\{a_n + b_n\}$ es decreciente.
3. Si $\{a_n\}$, $\{b_n\}$ son acotadas por abajo, entonces $\{a_n + b_n\}$ también es acotada por abajo.
4. Si $\{b_n\}$ es creciente y $b_n > 0$, $\forall n \in \mathbb{N}$, entonces $\left\{\frac{1}{b_n}\right\}$ es decreciente.
5. Si $\{b_n\}$ es decreciente y $b_n > 0$, $\forall n \in \mathbb{N}$, entonces $\left\{\frac{1}{b_n}\right\}$ es creciente.`,
          nota: String.raw`> Todas estas afirmaciones salen de forma directa de la definición; en las notas se demuestra sólo el inciso 5.`,
          solucion: String.raw`Supongamos que $\{b_n\}$ es una sucesión decreciente; entonces
$$\forall n \in \mathbb{N},\ b_{n+1} \leq b_n.$$
Sea $n \in \mathbb{N}$. Como $b_n, b_{n+1} > 0$, entonces $\frac{1}{b_n} \leq \frac{1}{b_{n+1}}$. Esto nos dice que la sucesión $\left\{\frac{1}{b_n}\right\}$ es creciente. ∎`,
          fuente: 'Proposición 168',
        },
        {
          id: 'sucesiones.4',
          tipo: 'demostracion',
          titulo: 'El producto de crecientes no siempre crece',
          enunciado: String.raw`Sea $\{a_n\}$ la sucesión dada por $a_n = -\frac{1}{n}$. Entonces $\{a_n\}$ es una sucesión creciente, pero $a_n \cdot a_n = \frac{1}{n^2}$ nos da una sucesión decreciente.`,
          solucion: String.raw`Sabemos que para cada $n \in \mathbb{N}$, $n \leq n + 1$; entonces
$$\frac{1}{n + 1} \leq \frac{1}{n};$$
esto implica que
$$\frac{-1}{n} \leq \frac{-1}{n + 1},$$
lo cual nos dice que la sucesión $\left\{\frac{-1}{n}\right\}$ es creciente. Sin embargo, dado $n \in \mathbb{N}$, como $n^2 \leq (n + 1)^2$, entonces
$$\frac{1}{(n + 1)^2} \leq \frac{1}{n^2}.$$
Por lo tanto la sucesión $\left\{\frac{1}{n^2}\right\}$ es decreciente. ∎`,
          fuente: 'Ejemplo 169',
        },
        {
          id: 'sucesiones.5',
          tipo: 'demostracion',
          titulo: 'Producto de crecientes no negativas',
          enunciado: String.raw`Sean $\{a_n\}$ y $\{b_n\}$ dos sucesiones crecientes en $\mathbb{R}$. Si $\forall n \in \mathbb{N}$, $0 \leq a_n$, $0 \leq b_n$, entonces la sucesión $\{a_n \cdot b_n\}$ es creciente.`,
          solucion: String.raw`Sea $n \in \mathbb{N}$; por hipótesis
$$a_n \leq a_{n+1}.$$
Como $b_n \geq 0$, entonces
$$a_n \cdot b_n \leq (a_{n+1})b_n.$$
Sabemos que $a_{n+1} \geq 0$ y $b_n \leq b_{n+1}$; entonces
$$b_n(a_{n+1}) \leq (a_{n+1})(b_{n+1}).$$
Por transitividad se sigue que $a_n \cdot b_n \leq a_{n+1} \cdot b_{n+1}$. Lo cual prueba que la sucesión $\{a_n \cdot b_n\}$ es creciente. ∎`,
          fuente: 'Proposición 170',
        },
      ],
    },
    {
      id: 'lim-suc',
      titulo: 'Límite de sucesiones',
      unidad: '4',
      items: [
        {
          id: 'lim-suc.0',
          tipo: 'definicion',
          titulo: 'Límite de una sucesión',
          enunciado: String.raw`Sea $\{a_n\}$ una sucesión en $\mathbb{R}$ y sea $L \in \mathbb{R}$. Decimos que $\{a_n\}$ **converge** a $L$ si para todo $\varepsilon > 0$ existe $n_0 \in \mathbb{N}$ tal que si $n \geq n_0$, entonces $|a_n - L| < \varepsilon$. Se escribe
$$\lim_{n\to\infty} a_n = L.$$
La sucesión es **convergente** si existe $L \in \mathbb{R}$ con $\lim_{n\to\infty} a_n = L$.`,
          nota: String.raw`> La $n_0$ casi siempre depende de $\varepsilon$.`,
          fuente: 'Definiciones 171 y 177',
        },
        {
          id: 'lim-suc.1',
          tipo: 'demostracion',
          titulo: 'Unicidad del límite',
          enunciado: String.raw`Sea $\{a_n\}$ una sucesión en $\mathbb{R}$. Sean $L, M \in \mathbb{R}$ tales que $\lim_{n\to\infty} a_n = L$ y $\lim_{n\to\infty} a_n = M$; entonces $L = M$.`,
          solucion: String.raw`Supongamos que $L \neq M$. Luego $|L - M| > 0$. Tomemos $\varepsilon = \frac{|L - M|}{2}$.

Por definición de $\lim_{n\to\infty} a_n = M$, existe $n_0 \in \mathbb{N}$ tal que si
$$n \geq n_0 \Rightarrow |a_n - M| < \frac{|L - M|}{2}. \tag{7}$$
También por definición de $\lim_{n\to\infty} a_n = L$, existe $n_1 \in \mathbb{N}$ tal que si
$$n \geq n_1 \Rightarrow |a_n - L| < \frac{|L - M|}{2}. \tag{8}$$
Sean $N = \max\{n_0, n_1\}$ y $n \geq N$. Entonces $n \geq n_0$ y $n \geq n_1$; luego $n$ cumple (7) y (8). Por lo tanto $|a_n - M| < \frac{|L - M|}{2}$ y $|a_n - L| < \frac{|L - M|}{2}$, y se sigue que
$$|L - M| \leq |L - M + a_n - a_n| \leq |L - a_n| + |a_n - M| < \frac{|L - M|}{2} + \frac{|L - M|}{2}.$$
De esto, tenemos que $|L - M| < 2\,\frac{|L - M|}{2}$, que es equivalente a $|L - M| < |L - M|$, lo cual es una contradicción. Por lo tanto, $L = M$. ∎`,
          fuente: 'Proposición 172',
        },
        {
          id: 'lim-suc.2',
          tipo: 'demostracion',
          titulo: 'El límite de 1/n',
          enunciado: String.raw`$\displaystyle\lim_{n\to\infty} \frac{1}{n} = 0$.`,
          solucion: String.raw`Sea $\varepsilon > 0$. Por el Lema 157, existe $n_0 \in \mathbb{N}$ tal que $\frac{1}{n_0} < \varepsilon$. Ahora, si $n \geq n_0$, entonces
$$\frac{1}{n_0} \geq \frac{1}{n},$$
lo cual prueba que
$$\frac{1}{n} \leq \frac{1}{n_0} < \varepsilon.$$
Como $\left|\frac{1}{n} - 0\right| = \frac{1}{n}$, obtenemos que si $n \geq n_0$, entonces $\left|\frac{1}{n} - 0\right| < \varepsilon$. Esto es justo la definición de que $\lim_{n\to\infty} \frac{1}{n} = 0$. ∎`,
          fuente: 'Proposición 173',
        },
        {
          id: 'lim-suc.3',
          tipo: 'demostracion',
          titulo: 'Un límite con la definición',
          enunciado: String.raw`Demuestra, usando la definición de límite de sucesiones, que
$$\lim_{n\to\infty} \frac{2n + 1}{3n + 2} = \frac{2}{3}.$$`,
          solucion: String.raw`El objetivo es llegar a que $\left|\frac{2n+1}{3n+2} - \frac{2}{3}\right| < \varepsilon$ a partir de algún $N$. Sea $n \in \mathbb{N}$. Para encontrar qué $N$ nos funciona, primero desarrollamos $\left|\frac{2n+1}{3n+2} - \frac{2}{3}\right|$:
$$\left|\frac{2n + 1}{3n + 2} - \frac{2}{3}\right| = \left|\frac{6n + 3 - 6n - 4}{9n + 6}\right| = \left|\frac{-1}{9n + 6}\right| = \frac{1}{9n + 6}. \tag{9}$$
Observamos que
$$\frac{1}{9n + 6} < \varepsilon \iff \frac{1}{\varepsilon} < 9n + 6 \iff \frac{1}{\varepsilon} - 6 < 9n \iff \frac{\frac{1}{\varepsilon} - 6}{9} < n. \tag{10}$$
Llegados a este punto, sabemos que podemos encontrar una $n$ que cumpla la última equivalencia de (10), ya que el conjunto $\mathbb{N}$ no está acotado por arriba. Sabiendo esto último procedemos a escribir la demostración formal.

Sea $\varepsilon > 0$. Como $\mathbb{N}$ no está acotado, existe $n_0 \in \mathbb{N}$ tal que
$$\frac{\frac{1}{\varepsilon} - 6}{9} < n_0.$$
Si tomamos $n \geq n_0$, entonces también se cumple que $\frac{\frac{1}{\varepsilon} - 6}{9} < n$; por las equivalencias dadas en (10) esto es equivalente a $\frac{1}{9n + 6} < \varepsilon$. Por las igualdades dadas en (9) tenemos que
$$\left|\frac{2n + 1}{3n + 2} - \frac{2}{3}\right| = \frac{1}{9n + 6}.$$
Por lo tanto se cumple que $\left|\frac{2n+1}{3n+2} - \frac{2}{3}\right| < \varepsilon$ si $n \geq n_0$. Hemos demostrado que se cumple la definición de $\lim_{n\to\infty} \frac{2n + 1}{3n + 2} = \frac{2}{3}$. ∎`,
          fuente: 'Ejemplo 174',
        },
        {
          id: 'lim-suc.4',
          tipo: 'demostracion',
          titulo: 'Si |a| ≤ ε para todo ε, entonces a = 0',
          enunciado: String.raw`Sea $a \in \mathbb{R}$ tal que para toda $\varepsilon > 0$, $|a| \leq \varepsilon$; entonces $a = 0$.`,
          solucion: String.raw`Hagamos esta prueba por contradicción. Supongamos que $a \neq 0$; luego $0 < |a|$. Sea $\varepsilon = \frac{|a|}{2}$; por hipótesis debe pasar que $|a| \leq \varepsilon$. Se sigue que $|a| \leq \frac{|a|}{2}$, lo que implica que $1 \leq \frac{1}{2}$, lo cual es una contradicción. Por lo tanto $a = 0$. ∎`,
          fuente: 'Observación 175',
        },
        {
          id: 'lim-suc.5',
          tipo: 'demostracion',
          titulo: '(−1)ⁿ no tiene límite',
          enunciado: String.raw`La sucesión $\{(-1)^n\}$ no tiene límite.`,
          solucion: String.raw`Hagamos esta prueba por contradicción. Supongamos que existe $L \in \mathbb{R}$ tal que $\lim_{n\to\infty} (-1)^n = L$.

Luego, dada $\varepsilon > 0$, existe $N \in \mathbb{N}$ tal que si $n \geq N$, se tiene que
$$|(-1)^n - L| < \varepsilon.$$
Como $2N \geq N$, $|(-1)^{2N} - L| < \varepsilon$, pero $(-1)^{2N} = 1$. Luego $|1 - L| \leq \varepsilon$. Por la observación previa, $1 - L = 0$; entonces $L = 1$.

Por otra parte, $2N + 1 \geq N$, $|(-1)^{2N+1} - L| < \varepsilon$, pero $(-1)^{2N+1} = -1$. Luego $|-1 - L| \leq \varepsilon$. Por la observación previa, $-1 - L = 0$; luego $L = -1$.

Concluimos que $L = 1$ y $L = -1$, lo cual es una contradicción. Por lo tanto no existe dicho límite para la sucesión $\{(-1)^n\}$. ∎`,
          fuente: 'Ejemplo 176',
        },
        {
          id: 'lim-suc.6',
          tipo: 'demostracion',
          titulo: '(−1)ⁿ no tiene límite (otra prueba)',
          enunciado: String.raw`$\displaystyle\lim_{n\to\infty} (-1)^n$ no existe.`,
          solucion: String.raw`Supongamos que existe $L \in \mathbb{R}$ tal que $\lim_{n\to\infty} (-1)^n = L$. Luego, para $\varepsilon = \frac{1}{2}$, existe $n_0 \in \mathbb{N}$ tal que si $n \geq n_0$, entonces $|(-1)^n - L| < \frac{1}{2}$. Luego
$$|(-1)^{n_0} - (-1)^{n_0+1}| \leq |(-1)^{n_0} - L| + |L - (-1)^{n_0+1}| < \frac{1}{2} + \frac{1}{2}.$$
Entonces
$$|(-1)^{n_0} - (-1)^{n_0+1}| < 1.$$
Se sigue que $|(-1)^{n_0}(1 - (-1))| < 1$, que equivale a $|(-1)^{n_0}||2| < 1$; en consecuencia $2 < 1$. Lo cual es una contradicción. Por lo tanto $\lim_{n\to\infty} (-1)^n$ no existe. ∎`,
          fuente: 'Ejemplo 193',
        },
        {
          id: 'lim-suc.7',
          tipo: 'demostracion',
          titulo: 'Toda sucesión convergente está acotada',
          enunciado: String.raw`Sea $\{a_n\}$ una sucesión en $\mathbb{R}$. Si $\{a_n\}$ es convergente, entonces $\{a_n\}$ está acotada.`,
          solucion: String.raw`Sea $L \in \mathbb{R}$ tal que $\lim_{n\to\infty} a_n = L$. Luego, para $\varepsilon = 1$, existe $n_0 \in \mathbb{N}$ tal que si $n \geq n_0$, entonces $|a_n - L| < 1$. Sea $n \geq n_0$. Recordemos que
$$|a_n| - |L| \leq \big||a_n| - |L|\big| \leq |a_n - L|.$$
Como $|a_n - L| < 1$, entonces $|a_n| - |L| < 1$, y se sigue que $|a_n| < 1 + |L|$. Hemos probado que
$$\forall n \geq n_0,\ |a_n| < 1 + |L|. \tag{11}$$
Sea $M = \max\{|a_1|, |a_2|, \dots, |a_{n_0 - 1}|, 1 + |L|\}$. Sea $n \in \mathbb{N}$.

Si $n \in \{1, 2, 3, \dots, n_0 - 1\}$, entonces
$$|a_n| \leq \max\{|a_1|, \dots, |a_{n_0 - 1}|\} \leq M.$$
Si $n \geq n_0$, por (11), tenemos que
$$|a_n| < 1 + |L| \leq M.$$
Por los dos casos anteriores tenemos que
$$\forall n \in \mathbb{N},\ |a_n| \leq M.$$
Lo cual prueba que la sucesión $\{a_n\}$ está acotada. ∎`,
          nota: String.raw`> Corolario 179: $\{n\}$, $\{2^n\}$, $\{c^n\}$ con $c > 1$ y $\{\sqrt{n}\}$ no están acotadas; por lo tanto no convergen.`,
          fuente: 'Proposición 178',
        },
        {
          id: 'lim-suc.8',
          tipo: 'demostracion',
          titulo: 'Límite de un producto',
          enunciado: String.raw`Sean $\{a_n\}$ y $\{b_n\}$ dos sucesiones en $\mathbb{R}$ y sea $c \in \mathbb{R}$. Se cumplen los siguientes incisos.

1. $\lim_{n\to\infty} c = c$. Es decir, si $a_n = c$, $\forall n \in \mathbb{N}$, entonces $\lim_{n\to\infty} a_n = c$.
2. Si $\lim_{n\to\infty} a_n = L$ y $\lim_{n\to\infty} b_n = M$, con $M, L \in \mathbb{R}$, entonces: a) $\lim_{n\to\infty} (a_n + b_n) = L + M$; b) $\lim_{n\to\infty} c\,a_n = cL$; c) $\lim_{n\to\infty} a_n \cdot b_n = L \cdot M$.`,
          nota: String.raw`> En las notas se demuestra sólo el inciso 2.c); los otros se prueban de manera similar.`,
          solucion: String.raw`**Paso 1.** Sea $n \in \mathbb{N}$. En este primer paso acotaremos a $|a_n \cdot b_n - LM|$ por otras sucesiones que sí convergen. Sumando un cero adecuado tenemos que
$$|a_n \cdot b_n - LM| = |a_n \cdot b_n - Lb_n + Lb_n - LM|;$$
esta expresión es igual a
$$|b_n(a_n - L) + L(b_n - M)| \leq |b_n||a_n - L| + |L||b_n - M|.$$
Por lo tanto tenemos que
$$\forall n \in \mathbb{N},\ |a_n \cdot b_n - LM| \leq |b_n||a_n - L| + |L||b_n - M|. \tag{12}$$
Sabemos que la sucesión $\{b_n\}$ converge. Luego, por la Proposición 178, existe $C \in \mathbb{R}$, con $C > 0$, tal que $\forall n \in \mathbb{N}$, $|b_n| \leq C$. Podemos suponer $C > |L|$. Con esta información y (12) tenemos que
$$\forall n \in \mathbb{N},\ |a_n \cdot b_n - LM| \leq C|a_n - L| + C|b_n - M|. \tag{13}$$

**Paso 2.** En este paso usamos el hecho de que $\lim_{n\to\infty} a_n = L$ y $\lim_{n\to\infty} b_n = M$. Dada $\varepsilon > 0$, para $\frac{\varepsilon}{2C}$ existe $n_0 \in \mathbb{N}$ tal que si
$$n \geq n_0 \Longrightarrow |a_n - L| < \frac{\varepsilon}{2C}, \tag{14}$$
y existe $n_1 \in \mathbb{N}$ tal que si
$$n \geq n_1 \Longrightarrow |b_n - M| < \frac{\varepsilon}{2C}. \tag{15}$$
Juntando (14) y (15) tenemos que si $n \geq \max\{n_0, n_1\}$, entonces
$$|a_n - L| + |b_n - M| < \frac{\varepsilon}{2C} + \frac{\varepsilon}{2C}.$$
De esto último se sigue que si $n \geq \max\{n_0, n_1\}$, entonces
$$|a_n \cdot b_n - LM| \leq C(|a_n - L| + |b_n - M|) < \frac{\varepsilon}{2} + \frac{\varepsilon}{2}.$$
Concluimos que, tomando $N = \max\{n_0, n_1\}$, se cumple que si $n \geq N$, entonces $|a_n \cdot b_n - L \cdot M| < \varepsilon$. Lo cual demuestra que
$$\lim_{n\to\infty} a_n \cdot b_n = L \cdot M.$$
∎`,
          fuente: 'Proposición 180',
        },
        {
          id: 'lim-suc.9',
          tipo: 'demostracion',
          titulo: 'Límite del inverso',
          enunciado: String.raw`Sea $\{a_n\}$ una sucesión en $\mathbb{R}$ tal que $\forall n \in \mathbb{N}$, $a_n \neq 0$. Si $\lim_{n\to\infty} a_n = L$ y $L \neq 0$, entonces $\displaystyle\lim_{n\to\infty} \frac{1}{a_n} = \frac{1}{L}$.`,
          solucion: String.raw`Sea $n \in \mathbb{N}$. Primero observemos que
$$\left|\frac{1}{a_n} - \frac{1}{L}\right| = \left|\frac{L - a_n}{La_n}\right| = \frac{1}{|La_n|} \cdot |L - a_n|. \tag{16}$$
Sabemos que $|L - a_n|$ sí se puede controlar, ya que $\lim_{n\to\infty} a_n = L$; falta ver cómo controlar a $\frac{1}{|La_n|}$. Para esto observemos que si $\varepsilon = \frac{|L|}{2} > 0$, entonces existe $n_0 \in \mathbb{N}$ tal que si
$$n \geq n_0 \Rightarrow |a_n - L| < \frac{|L|}{2}.$$
Sea $n \geq n_0$. Como $|a_n - L| = |L - a_n|$, entonces
$$|L - a_n| < \frac{|L|}{2}.$$
Recordemos que $\forall x, y \in \mathbb{R}$, $\big||x| - |y|\big| \leq |x - y|$. De esto se sigue que
$$|L| - |a_n| < \frac{|L|}{2};$$
entonces $|L| - \frac{|L|}{2} < |a_n|$, que es equivalente a $\frac{|L|}{2} < |a_n|$; finalmente esto último es equivalente a $\frac{1}{|a_n|} < \frac{2}{|L|}$. Concluimos que $\forall n \geq n_0$,
$$\frac{1}{|a_n|} < \frac{2}{|L|}. \tag{17}$$
Esta información que hemos obtenido nos ayudará a demostrar que $\lim_{n\to\infty} \frac{1}{a_n} = \frac{1}{L}$.

Sea $\varepsilon > 0$. Para $\frac{\varepsilon|L|^2}{2} > 0$, existe $n_1 \in \mathbb{N}$ tal que $\forall n \geq n_1$,
$$|a_n - L| < \frac{\varepsilon \cdot |L|^2}{2}. \tag{18}$$
Tomando $N = \max\{n_1, n_0\}$ y $n \geq N$, entonces $n$ cumple (17) y $n$ cumple (18). Es decir,
$$\frac{1}{|a_n|} < \frac{2}{|L|} \quad\text{y}\quad |a_n - L| < \frac{\varepsilon|L|^2}{2}.$$
Por lo tanto
$$\frac{|a_n - L|}{|L||a_n|} < \frac{\varepsilon|L|^2}{2|L|} \cdot \frac{2}{|L|} = \varepsilon.$$
Por (16) tenemos que
$$\left|\frac{1}{a_n} - \frac{1}{L}\right| = \frac{|a_n - L|}{|L||a_n|}.$$
Concluimos que si $n \geq N$, entonces $\left|\frac{1}{a_n} - \frac{1}{L}\right| < \varepsilon$. Esto demuestra que
$$\lim_{n\to\infty} \frac{1}{a_n} = \frac{1}{L}.$$
∎`,
          fuente: 'Proposición 182',
        },
        {
          id: 'lim-suc.10',
          tipo: 'demostracion',
          titulo: 'Límite de un cociente',
          enunciado: String.raw`Sean $\{a_n\}$ y $\{b_n\}$ dos sucesiones en $\mathbb{R}$ tales que $\lim_{n\to\infty} a_n = L$, $\lim_{n\to\infty} b_n = M$, $\forall n \in \mathbb{N}$, $b_n \neq 0$ y $M \neq 0$. Entonces $\displaystyle\lim_{n\to\infty} \frac{a_n}{b_n} = \frac{L}{M}$.`,
          solucion: String.raw`$$\lim_{n\to\infty} \frac{a_n}{b_n} = \lim_{n\to\infty} a_n\left(\frac{1}{b_n}\right) = \lim_{n\to\infty} a_n \lim_{n\to\infty}\left(\frac{1}{b_n}\right) = L\left(\frac{1}{M}\right) = \frac{L}{M}.$$
La segunda igualdad se da por la Proposición 180, inciso 2 c), ya que $\lim_{n\to\infty} a_n$ y $\lim_{n\to\infty} \frac{1}{b_n}$ existen. La tercera igualdad se da por la Proposición 182. ∎`,
          nota: String.raw`> Por ejemplo, $\displaystyle\lim_{n\to\infty} \frac{2n + 1}{n + 1} = \lim_{n\to\infty} \frac{2 + \frac{1}{n}}{1 + \frac{1}{n}} = \frac{2}{1} = 2$ (Ejemplo 184).`,
          fuente: 'Corolario 183',
        },
        {
          id: 'lim-suc.11',
          tipo: 'demostracion',
          titulo: 'cⁿ → 0 si 0 < c < 1',
          enunciado: String.raw`Si $0 < c < 1$, entonces $\displaystyle\lim_{n\to\infty} c^n = 0$.`,
          solucion: String.raw`Sea $\varepsilon > 0$. Por la Proposición 161, inciso 3, existe $n_0 \in \mathbb{N}$ tal que $0 < c^{n_0} < \varepsilon$. En el Ejemplo 165, inciso 3, probamos que cuando $0 < c < 1$, la sucesión $\{c^n\}$ es decreciente. De esto se sigue que si $n \geq n_0$, se cumple que $0 < c^n < c^{n_0} < \varepsilon$.

Por lo tanto, si $n \geq n_0$, entonces $|c^n - 0| < \varepsilon$. Lo cual prueba que $\lim_{n\to\infty} c^n = 0$. ∎`,
          nota: String.raw`> Ejemplo 165, inciso 3: si $0 < c < 1$, entonces $c^n c < c^n$, es decir, $c^{n+1} < c^n$.`,
          fuente: 'Proposición 185',
        },
        {
          id: 'lim-suc.12',
          tipo: 'demostracion',
          titulo: 'aₙ → 0 si y sólo si |aₙ| → 0',
          enunciado: String.raw`Sea $\{a_n\} \subseteq \mathbb{R}$ una sucesión. Entonces $\lim_{n\to\infty} |a_n| = 0$ si y sólo si $\lim_{n\to\infty} a_n = 0$.`,
          solucion: String.raw`$\Rightarrow)$ Supongamos que $\lim_{n\to\infty} |a_n| = 0$. Veamos que $\lim_{n\to\infty} a_n = 0$.

Sea $\varepsilon > 0$. Por hipótesis existe $N \in \mathbb{N}$ tal que si $n \geq N$, entonces $\big||a_n| - 0\big| < \varepsilon$. Como $\forall n \in \mathbb{N}$, $\big||a_n| - 0\big| = |a_n - 0|$, se sigue que si $n \geq N$, entonces $|a_n - 0| < \varepsilon$. Por lo tanto
$$\lim_{n\to\infty} a_n = 0.$$

$\Leftarrow)$ Ahora supongamos que $\lim_{n\to\infty} a_n = 0$. Veamos que $\lim_{n\to\infty} |a_n| = 0$.

Sea $\varepsilon > 0$. Por hipótesis existe $N \in \mathbb{N}$ tal que si $n \geq N$, entonces $|a_n - 0| < \varepsilon$. Como $\forall n \in \mathbb{N}$, $|a_n - 0| = \big||a_n| - 0\big|$, si $n \geq N$, entonces $\big||a_n| - 0\big| < \varepsilon$. Lo cual nos dice que
$$\lim_{n\to\infty} |a_n| = 0.$$
∎`,
          nota: String.raw`> Esto no siempre es cierto cuando el límite no es cero (se deja como ejercicio).`,
          fuente: 'Lema 187',
        },
        {
          id: 'lim-suc.13',
          tipo: 'demostracion',
          titulo: 'cⁿ → 0 si −1 < c < 0',
          enunciado: String.raw`Si $-1 < c < 0$, entonces $\displaystyle\lim_{n\to\infty} c^n = 0$.`,
          solucion: String.raw`Como $-1 < c < 0$, entonces $0 < |c| < 1$. Por la Proposición 185 tenemos que
$$\lim_{n\to\infty} |c|^n = 0.$$
Sabemos también que $\forall n \in \mathbb{N}$, $|c|^n = |c^n|$, lo cual nos dice que
$$\lim_{n\to\infty} |c^n| = 0.$$
Finalmente, por el Lema 187, se sigue que
$$\lim_{n\to\infty} c^n = 0.$$
∎`,
          fuente: 'Proposición 188',
        },
        {
          id: 'lim-suc.14',
          tipo: 'demostracion',
          titulo: 'Suma geométrica',
          enunciado: String.raw`Sea $r \in \mathbb{R}$, con $r \neq 1$. Sea $n \in \mathbb{N}$. Entonces
$$1 + r + r^2 + \cdots + r^n = \frac{1 - r^{n+1}}{1 - r}.$$`,
          solucion: String.raw`Sabemos que
$$1 + r + r^2 + \cdots + r^n - (r + r^2 + r^3 + \cdots + r^{n+1}) = 1 - r^{n+1}. \tag{19}$$
Por otra parte
$$1 + r + r^2 + \cdots + r^n - (r + r^2 + r^3 + \cdots + r^{n+1}) = (1 - r)(1 + r + r^2 + \cdots + r^n). \tag{20}$$
De (19) y (20) se sigue que
$$(1 - r)(1 + r + r^2 + \cdots + r^n) = 1 - r^{n+1}.$$
Por lo tanto,
$$1 + r + r^2 + \cdots + r^n = \frac{1 - r^{n+1}}{1 - r}.$$
∎`,
          fuente: 'Observación 190',
        },
        {
          id: 'lim-suc.15',
          tipo: 'demostracion',
          titulo: 'Serie geométrica',
          enunciado: String.raw`Sea $r \in \mathbb{R}$ con $|r| < 1$. Entonces
$$\lim_{n\to\infty} (1 + r + r^2 + \cdots + r^n) = \frac{1}{1 - r}.$$`,
          solucion: String.raw`Por la Observación 190 sabemos que
$$\lim_{n\to\infty} (1 + r + r^2 + \cdots + r^n) = \lim_{n\to\infty} \frac{1 - r^{n+1}}{1 - r}.$$
Como $|r| < 1$, entonces
$$\lim_{n\to\infty} r^{n+1} = \lim_{n\to\infty} (r \cdot r^n) = \lim_{n\to\infty} r \lim_{n\to\infty} r^n = r \cdot 0 = 0.$$
Se sigue que
$$\lim_{n\to\infty} r^{n+1} = 0.$$
Por lo tanto
$$\lim_{n\to\infty} (1 + r + r^2 + \cdots + r^n) = \frac{1}{1 - r}.$$
∎`,
          nota: String.raw`> Con $r = -\frac{1}{2}$: $\lim_{n\to\infty}\left(1 - \frac{1}{2} + \frac{1}{4} - \cdots + \left(-\frac{1}{2}\right)^n\right) = \frac{1}{1 + \frac{1}{2}} = \frac{2}{3}$ (Ejemplo 192).`,
          fuente: 'Ejemplo 191',
        },
        {
          id: 'lim-suc.16',
          tipo: 'demostracion',
          titulo: 'Límites y desigualdades; ley del sándwich',
          enunciado: String.raw`Sean $\{a_n\}$, $\{b_n\}$, $\{c_n\}$ tres sucesiones en $\mathbb{R}$. Sean $L, M \in \mathbb{R}$.

1. Si $\lim_{n\to\infty} a_n = L$, $\lim_{n\to\infty} b_n = M$ y existe $N \in \mathbb{N}$ tal que $\forall n \geq N$, $a_n \leq b_n$, entonces $L \leq M$.
2. Si existe $N \in \mathbb{N}$ tal que $\forall n \geq N$, $a_n \leq c_n \leq b_n$, y $\lim_{n\to\infty} a_n = L = \lim_{n\to\infty} b_n$, entonces el $\lim_{n\to\infty} c_n$ existe y además $\lim_{n\to\infty} c_n = L$ (ley del sándwich).`,
          solucion: String.raw`**1.** Por contradicción. Supongamos que $L > M$. Sea $\varepsilon = \frac{L - M}{2}$. Por las propiedades de la suma y resta de sucesiones, se cumple que
$$\lim_{n\to\infty} (b_n - a_n) = M - L.$$
Entonces existe $n_0 \in \mathbb{N}$ tal que si $n \geq n_0$,
$$|b_n - a_n - (M - L)| < \frac{L - M}{2}.$$
Sea $n \geq n_0$. Usando que $\forall x \in \mathbb{R}$, $x \leq |x|$, se sigue que
$$b_n - a_n - (M - L) < \frac{L - M}{2}.$$
Desarrollando esta desigualdad obtenemos que
$$b_n - a_n < \frac{L - M}{2} + M - L.$$
Como $\frac{L - M}{2} + M - L = \frac{-(L - M)}{2}$, se sigue que
$$b_n - a_n < \frac{-(L - M)}{2} < 0.$$
Estas desigualdades implican que
$$\forall n \geq n_0,\ b_n < a_n.$$
Lo cual contradice que $\forall n \geq N$, $a_n \leq b_n$. La contradicción vino de suponer que $L > M$; entonces debe suceder que $L \leq M$.

**2.** Veamos que $\lim_{n\to\infty} c_n = L$. Sea $\varepsilon > 0$. Como $\lim_{n\to\infty} a_n = L$, existe $n_0 \in \mathbb{N}$ tal que si $n \geq n_0$, entonces
$$|a_n - L| < \varepsilon. \tag{21}$$
Como $\lim_{n\to\infty} b_n = L$, existe $n_1 \in \mathbb{N}$ tal que si $n \geq n_1$, entonces
$$|b_n - L| < \varepsilon. \tag{22}$$
Tomando $n_2 = \max\{n_0, n_1, N\}$ y $n \geq n_2$, entonces $n$ cumple (21), (22) y $a_n \leq c_n \leq b_n$. Luego
$$-\varepsilon < a_n - L \leq c_n - L \leq b_n - L < \varepsilon.$$
Lo cual implica que $-\varepsilon < c_n - L < \varepsilon$. Por lo tanto, si $n \geq n_2$, entonces
$$|c_n - L| < \varepsilon,$$
lo cual significa que $\lim_{n\to\infty} c_n$ existe y es igual a $L$. ∎`,
          fuente: 'Proposición 194',
        },
        {
          id: 'lim-suc.17',
          tipo: 'demostracion',
          titulo: 'Creciente y acotada implica convergente',
          enunciado: String.raw`Sea $\{a_n\}$ una sucesión creciente y acotada por arriba. Entonces $\lim_{n\to\infty} a_n = L$, donde $L = \sup\{a_n : n \in \mathbb{N}\}$. Además, para toda $n \in \mathbb{N}$, $a_n \leq L$.`,
          nota: String.raw`> Se usa la Observación 195 (se verifica por inducción): si $\{a_n\}$ es creciente, entonces para toda $n \geq N$, $a_N \leq a_n$.`,
          solucion: String.raw`Por hipótesis existe el supremo del conjunto $\{a_n : n \in \mathbb{N}\}$. Sea $L = \sup\{a_n : n \in \mathbb{N}\}$. Sea $\varepsilon > 0$. Observemos que $L - \varepsilon < L$; como $L$ es la mínima cota superior de $\{a_n : n \in \mathbb{N}\}$, entonces $L - \varepsilon$ no es cota superior del conjunto $\{a_n : n \in \mathbb{N}\}$. Luego existe $n_0 \in \mathbb{N}$ tal que
$$L - \varepsilon < a_{n_0}.$$
Sea $n \geq n_0$. Como $\{a_n\}$ es una sucesión creciente, entonces
$$L - \varepsilon < a_{n_0} \leq a_n.$$
Esto implica que
$$L - a_n < \varepsilon.$$
Por otra parte, como $L$ es cota superior de $\{a_n : n \in \mathbb{N}\}$, se cumple que $a_n \leq L$; se sigue que
$$0 \leq L - a_n.$$
Concluimos que si $n \geq n_0$, entonces
$$L - a_n = |a_n - L| < \varepsilon.$$
Por lo tanto $\lim_{n\to\infty} a_n = L$.

La segunda parte de la proposición se cumple porque $L$, al ser el supremo de la sucesión, es una cota superior de la sucesión, y entonces para toda $n \in \mathbb{N}$, $a_n \leq L$. ∎`,
          fuente: 'Proposición 196',
        },
      ],
    },
    {
      id: 'lim-infinito',
      titulo: 'Límites al infinito',
      unidad: '4',
      items: [
        {
          id: 'lim-infinito.0',
          tipo: 'definicion',
          titulo: 'Sucesión que diverge a infinito',
          enunciado: String.raw`Sea $\{a_n\}$ una sucesión en $\mathbb{R}$. Decimos que la sucesión **diverge a infinito**, y escribimos $\lim_{n\to\infty} a_n = \infty$, si para toda $M \in \mathbb{R}$ existe $n_0 \in \mathbb{N}$ tal que si $n \geq n_0$, entonces $M < a_n$.`,
          fuente: 'Definición 199',
        },
        {
          id: 'lim-infinito.1',
          tipo: 'demostracion',
          titulo: 'n → ∞',
          enunciado: String.raw`$\displaystyle\lim_{n\to\infty} n = \infty$.`,
          solucion: String.raw`Sea $M \in \mathbb{R}$. Por el Lema 156, existe $n_0 \in \mathbb{N}$ tal que $M < n_0$. Luego, si $n \geq n_0$, entonces $M < n$. Por lo tanto $\lim_{n\to\infty} n = \infty$. ∎`,
          fuente: 'Ejemplo 200',
        },
        {
          id: 'lim-infinito.2',
          tipo: 'demostracion',
          titulo: 'Comparación con una sucesión que diverge',
          enunciado: String.raw`Sean $\{a_n\}$, $\{b_n\}$ dos sucesiones en $\mathbb{R}$ tales que $\lim_{n\to\infty} a_n = \infty$ y existe $n_1 \in \mathbb{N}$ tal que $\forall n \geq n_1$ se tiene que $a_n \leq b_n$. Entonces $\lim_{n\to\infty} b_n = \infty$.`,
          solucion: String.raw`Sea $M \in \mathbb{R}$. Por hipótesis existe $n_2 \in \mathbb{N}$ tal que si $n \geq n_2$, entonces $M \leq a_n$. Considera $n_0 = \max\{n_1, n_2\}$. Sea $n \geq n_0$; entonces $n \geq n_1$ y $n \geq n_2$. Luego se cumple que
$$a_n \leq b_n \quad\text{y}\quad M \leq a_n.$$
Se sigue que
$$M \leq b_n.$$
Concluimos que si $n \geq n_0$, entonces $M \leq b_n$. Por lo tanto $\lim_{n\to\infty} b_n = \infty$. ∎`,
          nota: String.raw`> Por ejemplo, por Bernoulli $n < 1 + n \leq (1 + 1)^n$, así que $n < 2^n$ y $\lim_{n\to\infty} 2^n = \infty$ (Ejemplo 202).`,
          fuente: 'Proposición 201',
        },
        {
          id: 'lim-infinito.3',
          tipo: 'demostracion',
          titulo: 'Multiplicar por una constante positiva',
          enunciado: String.raw`Sea $\{a_n\}$ una sucesión en $\mathbb{R}$. Sea $c > 0$. Si $\lim_{n\to\infty} a_n = \infty$, entonces $\lim_{n\to\infty} c \cdot a_n = \infty$.`,
          solucion: String.raw`Sea $M \in \mathbb{R}$. Considera el número $\frac{M}{c}$. Por hipótesis existe $n_0 \in \mathbb{N}$ tal que si $n \geq n_0$, entonces
$$\frac{M}{c} < a_n.$$
Por lo tanto, si $n \geq n_0$, entonces $M < c\,a_n$. Lo cual prueba que $\lim_{n\to\infty} c \cdot a_n = \infty$. ∎`,
          fuente: 'Proposición 203',
        },
        {
          id: 'lim-infinito.4',
          tipo: 'demostracion',
          titulo: 'cⁿ → ∞ si c > 1',
          enunciado: String.raw`Sea $c > 1$. Entonces $\displaystyle\lim_{n\to\infty} c^n = \infty$.`,
          solucion: String.raw`Observa que $c^n = (1 + (c - 1))^n$; usando la desigualdad de Bernoulli, tenemos que
$$(1 + (c - 1))^n \geq 1 + n(c - 1) > n(c - 1).$$
Se sigue que
$$\forall n \in \mathbb{N},\ n(c - 1) < c^n.$$
Por la Proposición 203, tenemos que
$$\lim_{n\to\infty} n(c - 1) = \infty.$$
Luego, por la Proposición 201, se sigue que
$$\lim_{n\to\infty} c^n = \infty.$$
∎`,
          fuente: 'Proposición 204',
        },
        {
          id: 'lim-infinito.5',
          tipo: 'demostracion',
          titulo: 'Acotada más divergente',
          enunciado: String.raw`Sean $\{a_n\}$ y $\{b_n\}$ sucesiones en $\mathbb{R}$.

1. Si $\lim_{n\to\infty} a_n = \infty$ y $\lim_{n\to\infty} b_n = \infty$, entonces $\lim_{n\to\infty} (a_n + b_n) = \infty$.
2. Si $\lim_{n\to\infty} a_n = \infty$ y $\lim_{n\to\infty} b_n = \infty$, entonces $\lim_{n\to\infty} a_n \cdot b_n = \infty$.
3. Si $\lim_{n\to\infty} a_n = \infty$, entonces $\lim_{n\to\infty} (a_n + k) = \infty$.
4. Si $\{a_n\}$ está acotada y $\lim_{n\to\infty} b_n = \infty$, entonces $\lim_{n\to\infty} (a_n + b_n) = \infty$.`,
          nota: String.raw`> En las notas se demuestra sólo el inciso 4.`,
          solucion: String.raw`Sea $\{a_n\}$ una sucesión acotada y supongamos que $\lim_{n\to\infty} b_n = \infty$. Luego existe $M_0 > 0$ tal que
$$\forall n \in \mathbb{N},\ -M_0 < a_n < M_0.$$
Sea $M \in \mathbb{R}$. Considera el número real $M + M_0$. Por hipótesis existe $n_0 \in \mathbb{N}$ tal que si $n \geq n_0$, entonces
$$M + M_0 < b_n.$$
Sea $n \geq n_0$. Entonces se cumple que $M < b_n - M_0$; se sigue que
$$M < b_n - M_0 \leq b_n + a_n.$$
Por lo tanto, si $n \geq n_0$, entonces $M < b_n + a_n$. Lo cual prueba que $\lim_{n\to\infty} (a_n + b_n) = \infty$. ∎`,
          fuente: 'Proposición 206',
        },
        {
          id: 'lim-infinito.6',
          tipo: 'demostracion',
          titulo: '√n → ∞',
          enunciado: String.raw`$\displaystyle\lim_{n\to\infty} \sqrt{n} = \infty$.`,
          solucion: String.raw`Sea $M \in \mathbb{R}$. Veamos primero que existe $n_0 \in \mathbb{N}$ tal que $M < \sqrt{n_0}$. Si no pasara esto, tendríamos que
$$\forall n \in \mathbb{N},\ \sqrt{n} \leq M;$$
se sigue que
$$\forall n \in \mathbb{N},\ n \leq M^2.$$
Lo cual es una contradicción, ya que los naturales no están acotados. Por lo tanto existe $n_0 \in \mathbb{N}$ tal que
$$M < \sqrt{n_0}.$$
Sea $n \geq n_0$. Por la Proposición 58, se cumple que
$$M < \sqrt{n_0} \leq \sqrt{n}.$$
Por lo tanto, si $n \geq n_0$, entonces
$$M < \sqrt{n}.$$
Lo cual prueba que $\lim_{n\to\infty} \sqrt{n} = \infty$. ∎`,
          fuente: 'Proposición 208',
        },
      ],
    },
    {
      id: 'criterios-suc',
      titulo: 'Criterio del cociente, raíz n-ésima y binomio de Newton',
      unidad: '4',
      items: [
        {
          id: 'criterios-suc.1',
          tipo: 'demostracion',
          titulo: 'Criterio del cociente',
          enunciado: String.raw`Sea $\{a_n\}$ una sucesión de $\mathbb{R}$ tal que $\forall n \in \mathbb{N}$, $a_n > 0$. Supongamos que $\displaystyle\lim_{n\to\infty} \frac{a_{n+1}}{a_n} = a$, con $a < 1$; entonces $\lim_{n\to\infty} a_n = 0$.`,
          solucion: String.raw`Sabemos que $a < 1$. Sea $b \in \mathbb{R}$ tal que $a < b < 1$. Como $\lim_{n\to\infty} \frac{a_{n+1}}{a_n} = a$, existe $n_0 \in \mathbb{N}$ tal que si $n \geq n_0$, entonces
$$\left|\frac{a_{n+1}}{a_n} - a\right| < b - a.$$
Se sigue que si $n \geq n_0$, entonces
$$\frac{a_{n+1}}{a_n} < b.$$
Sea $n \geq n_0 + 1$. Luego $n - 1 \geq n_0$. Se sigue que
$$\frac{a_n}{a_{n-1}} \cdot \frac{a_{n-1}}{a_{n-2}} \cdot \frac{a_{n-2}}{a_{n-3}} \cdots \frac{a_{n_0+1}}{a_{n_0}} < \underbrace{b \cdot b \cdot b \cdots b}_{n - n_0 \text{ veces}}.$$
Lo cual implica que
$$\frac{a_n}{a_{n_0}} < b^{(n - n_0)}.$$
Se sigue que $0 < a_n < a_{n_0} \cdot b^{(n - n_0)}$. Concluimos que si $n \geq n_0 + 1$, entonces
$$0 < a_n < a_{n_0} \cdot \frac{b^n}{b^{n_0}}.$$
Sabemos que $0 < b < 1$. Esto implica que $\lim_{n\to\infty} b^n = 0$. Por lo tanto
$$\lim_{n\to\infty} a_{n_0} \cdot \frac{b^n}{b^{n_0}} = 0.$$
Usando el Teorema del sándwich de límites, Proposición 194, se sigue que
$$\lim_{n\to\infty} a_n = 0.$$
∎`,
          fuente: 'Proposición 213',
        },
        {
          id: 'criterios-suc.2',
          tipo: 'demostracion',
          titulo: 'n²/2ⁿ → 0',
          enunciado: String.raw`$\displaystyle\lim_{n\to\infty} \frac{n^2}{2^n} = 0$.`,
          solucion: String.raw`Veamos que la sucesión $\left\{\frac{n^2}{2^n}\right\}$ cumple la Proposición 213:
$$\lim_{n\to\infty} \frac{\frac{(n+1)^2}{2^{n+1}}}{\frac{n^2}{2^n}} = \lim_{n\to\infty} \frac{(n + 1)^2 \cdot 2^n}{n^2 \cdot 2^{n+1}} = \lim_{n\to\infty} \left(\frac{n + 1}{n}\right)^2 \cdot \frac{1}{2} = \frac{1}{2} < 1.$$
Por la Proposición 213 se sigue que
$$\lim_{n\to\infty} \frac{n^2}{2^n} = 0.$$
∎`,
          fuente: 'Ejemplo 214',
        },
        {
          id: 'criterios-suc.3',
          tipo: 'demostracion',
          titulo: 'cⁿ·nᵏ → 0 si 0 < c < 1',
          enunciado: String.raw`Sea $0 < c < 1$ y sea $k \in \mathbb{N}$ fija. Entonces $\lim_{n\to\infty} c^n \cdot n^k = 0$.`,
          solucion: String.raw`Veamos que la sucesión $\{c^n \cdot n^k\}$ cumple las hipótesis de la Proposición 213. Observa que
$$\lim_{n\to\infty} \frac{c^{n+1} \cdot (n + 1)^k}{c^n \cdot n^k} = \lim_{n\to\infty} c\left(\frac{n + 1}{n}\right)^k.$$
Sabemos que $\lim_{n\to\infty} \frac{n + 1}{n} = \lim_{n\to\infty} \left(1 + \frac{1}{n}\right) = 1$. Usando el producto de los límites obtenemos que
$$\lim_{n\to\infty} \left(\frac{n + 1}{n}\right)^k = 1.$$
Por lo tanto $\lim_{n\to\infty} c\left(\frac{n + 1}{n}\right)^k = c < 1$. Por la Proposición 213, obtenemos que
$$\lim_{n\to\infty} c^n \cdot n^k = 0.$$
∎`,
          nota: String.raw`> Cuando $0 < c < 1$, $c^n$ se va más rápido a cero que $n^k$ a infinito (Observación 216).`,
          fuente: 'Ejemplo 215',
        },
        {
          id: 'criterios-suc.4',
          tipo: 'demostracion',
          titulo: 'Unicidad de la raíz n-ésima',
          enunciado: String.raw`Sea $b \geq 0$. Entonces la raíz $n$-ésima no negativa de $b$ es única, y la denotamos como $\sqrt[n]{b}$.`,
          nota: String.raw`> $a$ es una raíz $n$-ésima de $b$ si $a^n = b$. Por el momento se toma como cierto que para todo $b \geq 0$ la raíz $n$-ésima no negativa existe (Proposición 223).`,
          solucion: String.raw`El siguiente enunciado se puede demostrar por inducción: sean $\alpha, \beta$ con $0 \leq \alpha < \beta$; entonces
$$\forall n \in \mathbb{N},\ \alpha^n < \beta^n.$$
De esto se deduce que si $\alpha, \beta \geq 0$ y $\alpha \neq \beta$, entonces
$$\alpha^n \neq \beta^n.$$
Ahora sí, veamos la demostración de la proposición. Sean $L, T$ raíces $n$-ésimas no negativas de $b$. Luego $L^n = b$ y $T^n = b$.

Si $T \neq L$, entonces, por lo que dijimos inicialmente, se debe cumplir que $T^n \neq L^n$, lo cual nos diría que $b \neq b$; esto es una contradicción. Por lo tanto $L = T$, y esto nos dice que la raíz $n$-ésima no negativa es única. ∎`,
          fuente: 'Proposición 224',
        },
        {
          id: 'criterios-suc.5',
          tipo: 'demostracion',
          titulo: 'ⁿ√a → 1',
          enunciado: String.raw`Sea $a \in \mathbb{R}$, con $a > 0$. Entonces $\displaystyle\lim_{n\to\infty} \sqrt[n]{a} = 1$.`,
          nota: String.raw`> Se usa la Proposición 225 (se sigue de las definiciones): si $0 \leq a < b$, entonces $\sqrt[n]{a} < \sqrt[n]{b}$; $\sqrt[n]{ab} = \sqrt[n]{a}\sqrt[n]{b}$, y si $b \neq 0$, $\sqrt[n]{\frac{a}{b}} = \frac{\sqrt[n]{a}}{\sqrt[n]{b}}$.`,
          solucion: String.raw`Observa que si $a = 1$, entonces $\forall n \in \mathbb{N}$, $\sqrt[n]{1} = 1$. Luego $\lim_{n\to\infty} \sqrt[n]{1} = 1$. Veamos que en los otros dos casos el límite también es $1$.

**Caso 1.** Si $1 < a$. Por la Proposición 225, inciso 1, se tiene que
$$1 < \sqrt[n]{a}.$$
Como $1 < \sqrt[n]{a}$, entonces para todo $n \in \mathbb{N}$ existe $b_n > 0$ tal que
$$\sqrt[n]{a} = 1 + b_n.$$
Por la desigualdad de Bernoulli se tiene que $\forall n \in \mathbb{N}$
$$(1 + b_n)^n \geq 1 + nb_n.$$
Sea $n \in \mathbb{N}$. Como $(1 + b_n)^n = (\sqrt[n]{a})^n = a$, entonces
$$a \geq 1 + nb_n.$$
Desarrollando esta desigualdad, obtenemos que
$$\frac{a - 1}{n} \geq b_n > 0.$$
Usando el teorema del sándwich para límites y sabiendo que $\lim_{n\to\infty} \frac{a - 1}{n} = 0$, obtenemos que
$$\lim_{n\to\infty} b_n = 0.$$
Como $\sqrt[n]{a} = 1 + b_n$ y $\lim_{n\to\infty} b_n = 0$, entonces $\lim_{n\to\infty} \sqrt[n]{a} = 1$.

**Caso 2.** Si $0 < a < 1$. Entonces $1 < \frac{1}{a}$, y por el Caso 1 tenemos que
$$\lim_{n\to\infty} \sqrt[n]{\frac{1}{a}} = \lim_{n\to\infty} \frac{1}{\sqrt[n]{a}} = 1.$$
Por lo tanto
$$\lim_{n\to\infty} \sqrt[n]{a} = \lim_{n\to\infty} \frac{1}{\frac{1}{\sqrt[n]{a}}} = \frac{1}{1} = 1.$$
De esto se concluye que
$$\lim_{n\to\infty} \sqrt[n]{a} = 1.$$
∎`,
          fuente: 'Proposición 226',
        },
        {
          id: 'criterios-suc.6',
          tipo: 'demostracion',
          titulo: 'Binomio de Newton',
          enunciado: String.raw`Sean $a, b \in \mathbb{R}$. Sea $n \in \mathbb{N}$. Entonces
$$(a + b)^n = a^n + \frac{n}{1}a^{n-1}b + \frac{n(n-1)}{1 \cdot 2}a^{n-2}b^2 + \frac{n(n-1)(n-2)}{1 \cdot 2 \cdot 3}a^{n-3}b^3 + \cdots + \frac{n(n-1)\cdots(1)}{n!}b^n.$$`,
          solucion: String.raw`Haremos esta demostración por inducción. Es claro que para $n = 1$ y $n = 2$ se cumple esta fórmula; veamos que para $n = 3$ también se cumple:
$$a^3 + \frac{3}{1}a^2b + \frac{3 \cdot 2}{1 \cdot 2}a^{3-2}b^2 + \frac{3(3-1)(3-2)}{1 \cdot 2 \cdot 3}b^3 = a^3 + 3a^2b + 3ab^2 + b^3 = (a + b)^3.$$
Que es justo la fórmula que ya conocíamos. Ahora supongamos que la fórmula se cumple para $n$. Veamos que se cumple para $n + 1$. Tomemos por verdadera la siguiente fórmula:
$$(a + b)^n = a^n + na^{n-1}b + \cdots + \frac{n(n-1)\cdots(n-i+1)}{i!}a^{n-i}b^i + \cdots + \frac{n!}{n!}b^n. \tag{27}$$
Multiplicando la ecuación (27) por $a$ obtenemos que
$$(a + b)^n a = a^{n+1} + na^nb + \cdots + \frac{n(n-1)\cdots(n-i+1)}{i!}a^{n-i+1}b^i + \cdots + \frac{n!}{n!}ab^n.$$
Multiplicando la ecuación (27) por $b$ obtenemos
$$\begin{aligned}(a + b)^n b = {} & a^nb + na^{n-1}b^2 + \cdots + \frac{n(n-1)\cdots(n-(i-1)+1)}{(i-1)!}a^{n-(i-1)}b^i \\ & + \cdots + \frac{n(n-1)\cdots(2)}{(n-1)!}ab^n + \frac{(n+1)!}{(n+1)!}b^{n+1}.\end{aligned}$$
Sumando las dos últimas igualdades obtenemos que
$$\begin{aligned}(a + b)^{n+1} = {} & a^{n+1} + (n+1)a^nb + \cdots \\ & + \frac{n(n-1)\cdots(n-i+1) + n(n-1)\cdots(n+1-i+1)\,i}{i!}a^{n+1-i}b^i \\ & + \cdots + \frac{n! + n(n-1)\cdots(2)\,n}{n!}ab^n + b^{n+1} \\ = {} & a^{n+1} + (n+1)a^nb + \cdots + \frac{n(n-1)\cdots(n+1-i+1)[i + n - i + 1]}{i!}a^{n+1-i}b^i \\ & + \cdots + \frac{(n+1)!}{n!}a^{n+1-n}b^n + b^{n+1} \\ = {} & a^{n+1} + (n+1)a^nb + \cdots + \frac{(n+1)n(n-1)\cdots(n+1-i+1)}{i!}a^{n+1-i}b^i \\ & + \cdots + \frac{(n+1)!}{n!}a^{n+1-n}b^n + b^{n+1}.\end{aligned}$$
Esta última igualdad nos dice que la fórmula del binomio de Newton se vale para $n + 1$. Por lo tanto se cumple la fórmula del binomio de Newton. ∎`,
          nota: String.raw`> Las cuentas se ven enredadas, pero analizando con cuidado se puede ver que lo hecho es correcto.`,
          fuente: 'Proposición 228',
        },
        {
          id: 'criterios-suc.7',
          tipo: 'demostracion',
          titulo: 'Una cota inferior para (1 + a)ⁿ',
          enunciado: String.raw`Sea $a \in \mathbb{R}$, con $a > 0$. Sea $n \in \mathbb{N}$. Entonces
$$(1 + a)^n \geq 1 + na + \frac{n(n-1)}{2}a^2 > 1 + \frac{n(n-1)}{2}a^2.$$`,
          solucion: String.raw`Desarrollando el Binomio de Newton tenemos que
$$(1 + a)^n = 1^n + \frac{n}{1}(1)^{n-1}(a) + \frac{n(n-1)(1)^{n-2}a^2}{2!} + \underbrace{\cdots + a^n}_{> 0}.$$
Esta última parte del sumando es mayor que $0$, pues $a > 0$ y cada término del sumando es mayor que $0$. Con esto obtenemos que
$$(1 + a)^n \geq 1 + na + \frac{n(n-1)a^2}{2} > 1 + \frac{n(n-1)}{2}a^2.$$
∎`,
          fuente: 'Lema 229',
        },
        {
          id: 'criterios-suc.8',
          tipo: 'demostracion',
          titulo: 'ⁿ√n → 1',
          enunciado: String.raw`$\displaystyle\lim_{n\to\infty} \sqrt[n]{n} = 1$.`,
          solucion: String.raw`Sea $n \geq 2$. Como $n > 1$, se sigue que
$$\sqrt[n]{n} > 1.$$
Luego existe $b_n > 0$ tal que
$$\sqrt[n]{n} = 1 + b_n.$$
Se sigue, por el Lema 229, que
$$n = (1 + b_n)^n \geq 1 + nb_n + \frac{n(n-1)}{2}b_n^2 > 1 + \frac{n(n-1)}{2}b_n^2.$$
De esto se sigue que
$$n - 1 > \frac{n(n-1)}{2}b_n^2.$$
Desarrollando esta desigualdad, tenemos que
$$\frac{2}{n} > b_n^2 > 0.$$
Sacando raíz cuadrada a esta desigualdad obtenemos que
$$\frac{\sqrt{2}}{\sqrt{n}} > b_n > 0.$$
Como $\lim_{n\to\infty} \frac{1}{\sqrt{n}} = 0$, por el Teorema del sándwich para sucesiones se sigue que
$$\lim_{n\to\infty} b_n = 0.$$
Por otra parte
$$\lim_{n\to\infty} \sqrt[n]{n} = \lim_{n\to\infty} (1 + b_n) = 1 + 0 = 1.$$
Por lo tanto $\lim_{n\to\infty} \sqrt[n]{n} = 1$. ∎`,
          nota: String.raw`> En consecuencia $\lim_{n\to\infty} \sqrt[n]{n^2} = \lim_{n\to\infty} \sqrt[n]{n} \cdot \sqrt[n]{n} = 1$ y, en general, $\lim_{n\to\infty} \sqrt[n]{n^k} = 1$ para todo $k \in \mathbb{N}$ (Observación 231).`,
          fuente: 'Proposición 230',
        },
      ],
    },
    {
      id: 'numero-e',
      titulo: 'El número e',
      unidad: '4',
      intro: String.raw`Para cada $n \in \mathbb{N}$ sea
$$S_n = 1 + 1 + \frac{1}{2!} + \frac{1}{3!} + \cdots + \frac{1}{n!},$$
donde $n! = 1 \cdot 2 \cdot 3 \cdots n$. Se prueba que $\{S_n\}$ converge, que su límite es irracional (se bautiza $e$) y que también $\left(1 + \frac{1}{n}\right)^n \to e$.`,
      items: [
        {
          id: 'numero-e.1',
          tipo: 'demostracion',
          titulo: 'La sucesión Sₙ converge',
          enunciado: String.raw`La sucesión $\{S_n\}$, con $S_n = 1 + 1 + \frac{1}{2!} + \frac{1}{3!} + \cdots + \frac{1}{n!}$, es estrictamente creciente y $S_n < 3$ para toda $n$; por lo tanto converge a $\sup\{S_n : n \in \mathbb{N}\}$.`,
          solucion: String.raw`**1.** Sea $n \in \mathbb{N}$; observa que
$$S_{n+1} = S_n + \frac{1}{(n + 1)!},$$
y se sigue que
$$S_n < S_{n+1}.$$
Por lo tanto la sucesión $\{S_n\}$ es estrictamente creciente.

**2.** Sea $n \in \mathbb{N}$. Se puede verificar por inducción matemática que $\frac{1}{n!} \leq \frac{1}{2^{n-1}}$. De esto se sigue que podemos acotar superiormente a $S_n$ de la siguiente manera:
$$1 + 1 + \frac{1}{2!} + \frac{1}{3!} + \cdots + \frac{1}{n!} \leq 1 + 1 + \frac{1}{2} + \frac{1}{2^2} + \cdots + \frac{1}{2^{n-1}},$$
lo cual prueba que
$$S_n \leq 1 + 1 + \frac{1}{2} + \frac{1}{2^2} + \cdots + \frac{1}{2^{n-1}}.$$
Recordemos que
$$1 + \frac{1}{2} + \frac{1}{2^2} + \cdots + \frac{1}{2^{n-1}} = \frac{1 - \left(\frac{1}{2}\right)^n}{1 - \frac{1}{2}};$$
se sigue que
$$S_n \leq 1 + \frac{1 - \left(\frac{1}{2}\right)^n}{\frac{1}{2}},$$
entonces
$$S_n \leq 1 + 2\left(1 - \left(\frac{1}{2}\right)^n\right) < 1 + 2 = 3,$$
pues $1 - \left(\frac{1}{2}\right)^n < 1$. Concluimos que
$$\forall n \in \mathbb{N},\ S_n < 3.$$
Estamos en la situación de que $\{S_n\}$ está acotada superiormente y es creciente. Luego, por la Proposición 196, la sucesión $\{S_n\}$ converge al $\sup\{S_n : n \in \mathbb{N}\}$. No sabemos quién es ese supremo, pero por lo menos sabemos que debe ser menor o igual que $3$. ∎`,
          fuente: 'Ejemplo 198',
        },
        {
          id: 'numero-e.2',
          tipo: 'demostracion',
          titulo: 'Cota de la suma geométrica',
          enunciado: String.raw`Sea $0 \leq r < 1$. Entonces para toda $n \in \mathbb{N}$,
$$1 + r + r^2 + \cdots + r^n \leq \frac{1}{1 - r}.$$`,
          solucion: String.raw`Sea $n \in \mathbb{N}$ y llamemos $S_n = 1 + r + \cdots + r^n$. Como $S_n = \frac{1 - r^{n+1}}{1 - r}$, $0 < 1 - r$ y $1 - r^{n+1} \leq 1$, entonces $S_n \leq \frac{1}{1 - r}$. ∎`,
          fuente: 'Observación 209',
        },
        {
          id: 'numero-e.3',
          tipo: 'demostracion',
          titulo: 'Qué tan cerca está Sₘ del límite',
          enunciado: String.raw`Sea $L = \lim_{n\to\infty} S_n = \sup\{S_n : n \in \mathbb{N}\}$. Entonces $\forall m \in \mathbb{N}$ se tiene que
$$S_m < L < S_m + \frac{1}{m!\,m}.$$`,
          solucion: String.raw`Sea $m \in \mathbb{N}$. Sea $n \in \mathbb{N}$ tal que $n > m$. Se sigue que
$$S_n = S_m + \frac{1}{(m + 1)!} + \frac{1}{(m + 2)!} + \cdots + \frac{1}{n!}.$$
Luego
$$S_n = S_m + \frac{1}{(m + 1)!}\left[1 + \frac{1}{(m + 2)} + \frac{1}{(m + 2)(m + 3)} + \cdots + \frac{1}{(m + 2)\cdots n}\right].$$
Luego, usando el hecho de que para toda $n \geq (m + 2)$ se tiene que $\frac{1}{n} \leq \frac{1}{m + 2}$, tenemos que
$$S_n \leq S_m + \frac{1}{(m + 1)!}\left[1 + \frac{1}{(m + 2)} + \frac{1}{(m + 2)^2} + \cdots + \frac{1}{(m + 2)^{n - (m + 2) + 1}}\right]. \tag{23}$$
Como $r = \frac{1}{m + 2} < 1$, por la Observación 209 tenemos que
$$1 + \frac{1}{(m + 2)} + \frac{1}{(m + 2)^2} + \cdots + \frac{1}{(m + 2)^{n - (m + 2) + 1}} \leq \left(\frac{1}{1 - \frac{1}{m + 2}}\right) = \frac{m + 2}{m + 1}.$$
Se sigue que $S_n \leq S_m + \frac{1}{(m + 1)!}\left(\frac{m + 2}{m + 1}\right)$ para $n > m$.

Además, para $n \leq m$, como la sucesión $\{S_n\}$ es creciente, tenemos que $S_n \leq S_m \leq S_m + \frac{1}{(m + 1)!}\left(\frac{m + 2}{m + 1}\right)$.

Concluimos que para toda $n \in \mathbb{N}$,
$$S_n \leq S_m + \frac{1}{(m + 1)!}\left(\frac{m + 2}{m + 1}\right). \tag{24}$$
Sacando límites en la desigualdad (24), tenemos que
$$L = \lim_{n\to\infty} S_n \leq S_m + \frac{1}{(m + 1)!}\left(\frac{m + 2}{m + 1}\right).$$
Observa que
$$\frac{m + 2}{m + 1} < \frac{m + 1}{m}.$$
Se sigue que
$$L < S_m + \frac{1}{(m + 1)!}\left(\frac{m + 1}{m}\right) = S_m + \frac{1}{m!\,m}.$$
Sabemos también que $L = \sup\{S_n : n \in \mathbb{N}\}$ y que $\{S_n\}$ es una sucesión estrictamente creciente. De esto se sigue que
$$S_m < L < S_m + \frac{1}{m!\,m}.$$
Lo cual prueba la observación. ∎`,
          nota: String.raw`> Haciendo las cuentas, $S_{10} = 2.718281$, así que $L \approx 2.718281$.`,
          fuente: 'Observación 210',
        },
        {
          id: 'numero-e.4',
          tipo: 'demostracion',
          titulo: 'm!·Sₘ es entero',
          enunciado: String.raw`Sea $m \in \mathbb{N}$. Entonces $m!\,S_m$ es un número entero.`,
          solucion: String.raw`$$m!\,S_m = m!\left(1 + 1 + \frac{1}{2!} + \cdots + \frac{1}{m!}\right) = m! + m! + \frac{m!}{2!} + \cdots + \frac{m!}{m!}.$$
Observa que cada sumando de esta última expresión es un número entero, lo cual implica que $m!\,S_m$ es un número entero. ∎`,
          fuente: 'Observación 211',
        },
        {
          id: 'numero-e.5',
          tipo: 'demostracion',
          titulo: 'El límite de Sₙ es irracional',
          enunciado: String.raw`$L = \displaystyle\lim_{n\to\infty}\left(1 + 1 + \frac{1}{2!} + \cdots + \frac{1}{n!}\right)$ no es un número racional.`,
          solucion: String.raw`Supongamos que $L = \frac{p}{m}$, con $p, m \in \mathbb{N}$. Por la Observación 210 sabemos que
$$S_m < \frac{p}{m} < S_m + \frac{1}{m!\,m}.$$
Multiplicando esta desigualdad por $m!$ obtenemos que
$$m!\,S_m < p(m - 1)! < m!\,S_m + \frac{1}{m} \leq m!\,S_m + 1.$$
Por lo tanto
$$m!\,S_m < p(m - 1)! < m!\,S_m + 1.$$
Sabemos que $p(m - 1)!$ es un número entero y, por la Observación 211, $m!\,S_m$ también es un número entero. La desigualdad anterior nos dice que entre dos números enteros consecutivos hay otro número entero. Esto es una contradicción. Por lo tanto $L$ no es un número racional. ∎`,
          nota: String.raw`> A este límite se le bautiza como el número $e \approx 2.71828$.`,
          fuente: 'Proposición 212',
        },
        {
          id: 'numero-e.6',
          tipo: 'demostracion',
          titulo: 'La sucesión (1 + 1/n)ⁿ',
          enunciado: String.raw`Sea $n \in \mathbb{N}$ y sea $T_n = \left(1 + \frac{1}{n}\right)^n$. Se cumplen los siguientes incisos.

1. $T_n \leq S_n$.
2. $T_n < 3$.
3. $T_n < T_{n+1}$.`,
          solucion: String.raw`**1.** Para demostrar este inciso haremos uso del Binomio de Newton. Observemos que
$$\begin{aligned} T_n = \left(1 + \frac{1}{n}\right)^n = {} & 1 + \frac{n\left(\frac{1}{n}\right)}{1} + \frac{n(n-1)\left(\frac{1}{n}\right)^2}{2!} + \frac{n(n-1)(n-2)\left(\frac{1}{n}\right)^3}{3!} + \frac{n(n-1)(n-2)(n-3)\left(\frac{1}{n}\right)^4}{4!} \\ & + \cdots + \frac{n(n-1)\cdots(2)\left(\frac{1}{n}\right)^{n-1}}{(n-1)!} + \frac{n(n-1)\cdots(1)\left(\frac{1}{n}\right)^n}{n!} \\ = {} & 1 + 1 + \frac{n-1}{n}\,\frac{1}{2!} + \frac{(n-1)}{n}\,\frac{(n-2)}{n}\,\frac{1}{3!} + \frac{(n-1)}{n}\,\frac{(n-2)}{n}\,\frac{(n-3)}{n}\,\frac{1}{4!} \\ & + \cdots + \frac{(n-1)}{n}\,\frac{(n-2)}{n} \cdots \frac{2}{n}\,\frac{1}{(n-1)!} + \frac{(n-1)}{n}\,\frac{(n-2)}{n} \cdots \frac{1}{n}\,\frac{1}{n!} \\ \leq {} & 1 + 1 + \frac{1}{2!} + \frac{1}{3!} + \frac{1}{4!} + \cdots + \frac{1}{(n-1)!} + \frac{1}{n!} = S_n. \end{aligned}$$
La última desigualdad se da porque para cada $i \in \{0, 1, 2, \dots, n\}$
$$\frac{n - i}{n} \leq 1.$$
Por lo tanto $T_n \leq S_n$.

**2.** En el Ejemplo 198 demostramos que
$$S_n < 3.$$
De esta desigualdad y por el inciso 1 se cumple que $T_n < 3$.

**3.** Ahora veamos que $T_n < T_{n+1}$. Utilizando el desarrollo del inciso 1, obtenemos que
$$\begin{aligned} T_n = {} & 1 + 1 + \frac{1}{2!}\left(1 - \frac{1}{n}\right) + \frac{1}{3!}\left(1 - \frac{1}{n}\right)\left(1 - \frac{2}{n}\right) + \frac{1}{4!}\left(1 - \frac{1}{n}\right)\left(1 - \frac{2}{n}\right)\left(1 - \frac{3}{n}\right) + \cdots \\ & + \frac{1}{(n-1)!}\left(1 - \frac{1}{n}\right)\left(1 - \frac{2}{n}\right)\cdots\left(1 - \frac{n-2}{n}\right) + \frac{1}{n!}\left(1 - \frac{1}{n}\right)\left(1 - \frac{2}{n}\right)\cdots\left(1 - \frac{n-1}{n}\right). \end{aligned}$$
Por otra parte
$$\begin{aligned} T_{n+1} = {} & 1 + 1 + \frac{1}{2!}\left(1 - \frac{1}{n+1}\right) + \frac{1}{3!}\left(1 - \frac{1}{n+1}\right)\left(1 - \frac{2}{n+1}\right) \\ & + \cdots + \frac{1}{(n-1)!}\left(1 - \frac{1}{n+1}\right)\left(1 - \frac{2}{n+1}\right)\cdots\left(1 - \frac{n-2}{n+1}\right) \\ & + \frac{1}{n!}\left(1 - \frac{1}{n+1}\right)\left(1 - \frac{2}{n+1}\right)\cdots\left(1 - \frac{n-1}{n+1}\right) \\ & + \frac{1}{(n+1)!}\left(1 - \frac{1}{n+1}\right)\left(1 - \frac{2}{n+1}\right)\cdots\left(1 - \frac{n}{n+1}\right). \end{aligned}$$
Observa que para cada $i \in \{1, 2, \dots, n - 1\}$
$$1 - \frac{i}{n} < 1 - \frac{i}{n + 1}.$$
De esto último y de las igualdades anteriores se sigue que $T_n < T_{n+1}$. ∎`,
          nota: String.raw`> Así $\{T_n\}$ es estrictamente creciente y acotada por arriba; por la Proposición 196, $\lim_{n\to\infty} T_n = T$ existe.`,
          fuente: 'Lema 232',
        },
        {
          id: 'numero-e.7',
          tipo: 'demostracion',
          titulo: '(1 + 1/n)ⁿ → e',
          enunciado: String.raw`$\displaystyle\lim_{n\to\infty} \left(1 + \frac{1}{n}\right)^n = e$.`,
          solucion: String.raw`Sabemos que
$$\lim_{n\to\infty} S_n = \lim_{n\to\infty}\left(1 + 1 + \frac{1}{2!} + \cdots + \frac{1}{n!}\right) = e.$$
Sean $n, m \in \mathbb{N}$, con $n < m$. Por la expresión de $T_m$ dada en la demostración del Lema 232 se cumple que
$$\begin{aligned} & 1 + 1 + \frac{1}{2!}\left(1 - \frac{1}{m}\right) + \frac{1}{3!}\left(1 - \frac{1}{m}\right)\left(1 - \frac{2}{m}\right) + \cdots \\ & + \frac{1}{n!}\left(1 - \frac{1}{m}\right)\left(1 - \frac{2}{m}\right)\cdots\left(1 - \frac{n-1}{m}\right) < T_m \leq \sup\{T_m : m \in \mathbb{N}\} = T. \end{aligned}$$
Dejando fijo el natural $n$ y sacando el límite cuando $m$ tiende a infinito en la desigualdad anterior, obtenemos que
$$1 + 1 + \frac{1}{2!} + \frac{1}{3!} + \cdots + \frac{1}{n!} \leq T.$$
Lo cual prueba que
$$S_n \leq T.$$
Por el Lema 232, inciso 1, se sigue que
$$T_n \leq S_n \leq T.$$
Como $\lim_{n\to\infty} T_n = T$, por el teorema del sándwich se sigue de esta última desigualdad que $\lim_{n\to\infty} S_n = T$. Por lo tanto
$$e = T.$$
Concluimos que
$$\lim_{n\to\infty} \left(1 + \frac{1}{n}\right)^n = e.$$
∎`,
          fuente: 'Proposición 233',
        },
      ],
    },
    {
      id: 'lim-func',
      titulo: 'Límite de funciones',
      unidad: '4',
      items: [
        {
          id: 'lim-func.0',
          tipo: 'definicion',
          titulo: 'Punto de acumulación y límite por sucesiones',
          enunciado: String.raw`Sean $A \subseteq \mathbb{R}$ y $a \in \mathbb{R}$. $a$ es un **punto de acumulación** de $A$ si existe una sucesión $\{a_n\}$ en $\mathbb{R}$ tal que $\forall n \in \mathbb{N}$, $a_n \in A$ y $a_n \neq a$, y $\lim_{n\to\infty} a_n = a$.

Sea $f : A \subseteq \mathbb{R} \to \mathbb{R}$, sea $x_0$ un punto de acumulación de $A$ y sea $L \in \mathbb{R}$. Decimos que $\lim_{x \to x_0} f(x) = L$ si para toda sucesión $\{a_n\}$ en $\mathbb{R}$ que satisface

1. $\forall n \in \mathbb{N}$, $a_n \in A$,
2. $\forall n \in \mathbb{N}$, $a_n \neq x_0$,
3. $\lim_{n\to\infty} a_n = x_0$,

se cumple que $\lim_{n\to\infty} f(a_n) = L$. Si $x_0 \in A$, $f$ es **continua** en $x_0$ si $\lim_{x \to x_0} f(x) = f(x_0)$.`,
          nota: String.raw`> Para negar un límite basta una sucesión $\{a_n\} \subseteq A$, con $a_n \neq a$ y $a_n \to a$, tal que $\lim f(a_n) \neq L$ o no existe; y si dos sucesiones así dan límites distintos, el límite de $f$ no existe (Observaciones 243 y 244).`,
          fuente: 'Definiciones 236, 238 y 240',
        },
        {
          id: 'lim-func.1',
          tipo: 'demostracion',
          titulo: 'Límite de una constante',
          enunciado: String.raw`Sea $c \in \mathbb{R}$. Entonces $\lim_{x \to x_0} c = c$.`,
          solucion: String.raw`En este caso estamos considerando la función constante $c$. Es decir,
$$f(x) = c,\ \forall x \in \mathbb{R}.$$
Si tomamos una sucesión $\{x_n\}$ en $\mathbb{R}$ tal que
$$\lim_{n\to\infty} x_n = x_0,$$
como
$$f(x_n) = c,\ \forall n \in \mathbb{N},$$
se sigue que $\lim_{n\to\infty} f(x_n) = c$.

Lo cual prueba que $\lim_{x \to x_0} c = c$. Además se cumple que $\lim_{x \to x_0} f(x) = f(x_0) = c$. Por lo tanto la función constante $c$ es continua en $\mathbb{R}$. ∎`,
          fuente: 'Ejemplo 241',
        },
        {
          id: 'lim-func.2',
          tipo: 'demostracion',
          titulo: 'Una función sin límite en 0',
          enunciado: String.raw`Sea
$$f(x) = \begin{cases} 1, & \text{si } x > 0,\\ 0, & \text{si } x = 0,\\ -1, & \text{si } x < 0.\end{cases}$$
Esta función no tiene límite en $x = 0$.`,
          solucion: String.raw`Si consideramos la sucesión $\{a_n\}$ en $\mathbb{R}$ dada por
$$a_n = \frac{1}{n},$$
se cumple que
$$\lim_{n\to\infty} f(a_n) = \lim_{n\to\infty} 1 = 1.$$
Pero si consideramos la sucesión $\{b_n\}$ dada por
$$b_n = -\frac{1}{n},$$
se tiene que
$$\lim_{n\to\infty} f(b_n) = \lim_{n\to\infty} (-1) = -1.$$
Esto argumenta que no existe $L \in \mathbb{R}$ tal que
$$\forall \{a_n\} \subseteq \mathbb{R},\ \lim_{n\to\infty} f(a_n) = L,$$
pues hemos encontrado que para la sucesión $\{a_n\}$ obtenemos $L = 1$ y para la sucesión $\{b_n\}$ se tiene que $L = -1$. Esto no puede ser, pues $L$ debe ser la misma para cualquier sucesión que cumpla las condiciones.

Por lo tanto
$$\lim_{x \to 0} f(x)$$
no existe. Concluimos también que $f$ no es continua en $x = 0$. ∎`,
          fuente: 'Ejemplo 242',
        },
        {
          id: 'lim-func.3',
          tipo: 'demostracion',
          titulo: 'Propiedades básicas de límites de funciones',
          enunciado: String.raw`Sean $f : A \subseteq \mathbb{R} \to \mathbb{R}$, $g : A \subseteq \mathbb{R} \to \mathbb{R}$. Sea $a \in \mathbb{R}$ un punto de acumulación de $A$.

1. Si $\lim_{x \to a} f(x) = L$ y $\lim_{x \to a} f(x) = M$, entonces $L = M$ (unicidad del límite).
2. Si $\lim_{x \to a} f(x) = L$ y $\lim_{x \to a} g(x) = M$, entonces: a) $\lim_{x \to a} (f(x) + g(x)) = L + M$; b) $\lim_{x \to a} f(x)g(x) = LM$; c) $\lim_{x \to a} c f(x) = cL$; d) $\lim_{x \to a} (f(x) - g(x)) = L - M$; e) si $\forall x \in A$, $g(x) \neq 0$ y $M \neq 0$, entonces $\lim_{x \to a} \frac{f(x)}{g(x)} = \frac{L}{M}$.`,
          nota: String.raw`> Es fácil de verificar usando sucesiones; en las notas se demuestran sólo los incisos 1 y 2.e).`,
          solucion: String.raw`**1.** Supongamos que
$$\lim_{x \to a} f(x) = L \quad\text{y}\quad \lim_{x \to a} f(x) = M.$$
Veamos que $L = M$. Como $a$ es un punto de acumulación de $A$, existe una sucesión $\{a_n\} \subseteq A$ tal que
$$\forall n \in \mathbb{N},\ a_n \neq a \quad\text{y}\quad \lim_{n\to\infty} a_n = a.$$
De la definición de límite se sigue que
$$\lim_{n\to\infty} f(a_n) = L \quad\text{y}\quad \lim_{n\to\infty} f(a_n) = M.$$
Recordemos que en sucesiones el límite es único. Como $\{f(a_n)\}$ es una sucesión en $\mathbb{R}$, entonces $\lim_{n\to\infty} f(a_n)$ es único. Por lo tanto $L = M$.

**2.e)** Sea $\{a_n\} \subseteq A$ tal que
$$\forall n \in \mathbb{N},\ a_n \neq a \text{ y } g(a_n) \neq 0, \quad\text{además}\quad \lim_{n\to\infty} a_n = a.$$
Por hipótesis
$$\lim_{n\to\infty} f(a_n) = L \quad\text{y}\quad \lim_{n\to\infty} g(a_n) = M.$$
Por el Corolario 183 se sigue que
$$\lim_{n\to\infty} \frac{f(a_n)}{g(a_n)} = \frac{L}{M}.$$
Esto prueba que $\lim_{x \to a} \frac{f(x)}{g(x)} = \frac{L}{M}$. ∎`,
          fuente: 'Proposición 245',
        },
        {
          id: 'lim-func.4',
          tipo: 'demostracion',
          titulo: 'Por qué se piden puntos de acumulación',
          enunciado: String.raw`Sea $A = [0, 1] \cup \{2\}$. Sea $f : A \to \mathbb{R}$ dada por $f(x) = x$. Sea $L \in \mathbb{R}$ cualquier número real. Entonces $\lim_{x \to 2} f(x) = L$.`,
          solucion: String.raw`Supongamos que
$$\lim_{x \to 2} f(x) \neq L.$$
Por la definición de límite existe una sucesión $\{a_n\} \subseteq A$ tal que
$$\forall n \in \mathbb{N},\ a_n \neq 2 \quad\text{y}\quad \lim_{n\to\infty} a_n = 2,$$
pero
$$\lim_{n\to\infty} f(a_n) \neq L.$$
Esto es una contradicción, ya que no existe una sucesión $\{a_n\} \subseteq A$ tal que $\forall n \in \mathbb{N}$, $a_n \neq 2$ y $\lim_{n\to\infty} a_n = 2$. Por lo tanto $\lim_{x \to 2} f(x) = L$, donde $L$ puede ser $3$, $5$, $\pi$, etc. ∎`,
          nota: String.raw`> Si el punto no es de acumulación, el límite en ese punto no es único; por eso la definición pide que lo sea.`,
          fuente: 'Ejemplo 246',
        },
        {
          id: 'lim-func.5',
          tipo: 'demostracion',
          titulo: 'Límite de xᵏ',
          enunciado: String.raw`$\forall k \in \mathbb{N}$, se tiene que $\lim_{x \to x_0} x^k = x_0^k$.`,
          solucion: String.raw`Sea $\{a_n\}$ una sucesión de $\mathbb{R}$ tal que
$$\lim_{n\to\infty} a_n = x_0.$$
Por la regla del producto de sucesiones se cumple que $\lim_{n\to\infty} a_n^k = x_0^k$. Por la definición de límite de funciones se sigue que
$$\lim_{x \to x_0} x^k = x_0^k.$$
∎`,
          nota: String.raw`> De aquí y de la Proposición 180, los polinomios son continuos: $\lim_{x \to x_0} (c_0 + c_1x + \cdots + c_nx^n) = c_0 + c_1x_0 + \cdots + c_nx_0^n$ (Observación 251).`,
          fuente: 'Proposición 247',
        },
        {
          id: 'lim-func.6',
          tipo: 'demostracion',
          titulo: 'Límite de la raíz cuadrada',
          enunciado: String.raw`Sea $a \in \mathbb{R}$, con $a \geq 0$. Entonces $\lim_{x \to a} \sqrt{x} = \sqrt{a}$.`,
          solucion: String.raw`Sea $\{a_n\}$ una sucesión en $\mathbb{R}$ tal que $\forall n \in \mathbb{N}$, $a_n \geq 0$ y $a_n \neq a$. Supongamos que $\lim_{n\to\infty} a_n = a$; en la Proposición 180, inciso 3, demostramos que
$$\lim_{n\to\infty} \sqrt{a_n} = \sqrt{a}.$$
Esto argumenta que se cumple la definición de que
$$\lim_{x \to a} \sqrt{x} = \sqrt{a}.$$
∎`,
          nota: String.raw`> La referencia «Proposición 180, inciso 3» es la de las notas, pero el enunciado de la Proposición 180 que aparece en ellas no incluye el límite de $\sqrt{a_n}$.`,
          fuente: 'Proposición 248',
        },
        {
          id: 'lim-func.7',
          tipo: 'demostracion',
          titulo: 'Un límite con raíz',
          enunciado: String.raw`$\lim_{x \to 3} \sqrt{x^2 + x + 1} = \sqrt{13}$.`,
          solucion: String.raw`Sea $\{a_n\}$ una sucesión de $\mathbb{R}$ contenida en el dominio de la función, tal que $\forall n \in \mathbb{N}$, $a_n \neq 3$ y $\lim_{n\to\infty} a_n = 3$. Entonces, por las propiedades de suma y producto de límites de sucesiones, se tiene que
$$\lim_{n\to\infty} (a_n^2 + a_n + 1) = 13.$$
Usando la Proposición 180, inciso 3, tenemos que
$$\lim_{n\to\infty} \sqrt{a_n^2 + a_n + 1} = \sqrt{13}.$$
Por lo tanto $\lim_{x \to 3} \sqrt{x^2 + x + 1} = \sqrt{13}$. ∎`,
          nota: String.raw`> Con un argumento parecido, $\lim_{x \to 3} \sqrt{25 - x^2} = \sqrt{25 - 9} = \sqrt{16} = 4$ (Ejemplo 250).`,
          fuente: 'Ejemplo 249',
        },
        {
          id: 'lim-func.8',
          tipo: 'demostracion',
          titulo: 'Teorema del sándwich para funciones',
          enunciado: String.raw`Sean $f, g, h : A \subseteq \mathbb{R} \to \mathbb{R}$. Sea $x_0$ un punto de acumulación de $A$. Si existe $\delta_1 > 0$ tal que $\forall x \in (x_0 - \delta_1, x_0 + \delta_1) \cap A$, con $x \neq x_0$, se tiene que
$$f(x) \leq g(x) \leq h(x), \quad\text{y}\quad \lim_{x \to x_0} f(x) = L = \lim_{x \to x_0} h(x),$$
entonces $\lim_{x \to x_0} g(x) = L$.`,
          solucion: String.raw`Sea $\{a_n\} \subseteq A$ una sucesión tal que
$$\forall n \in \mathbb{N},\ a_n \neq x_0 \quad\text{y}\quad \lim_{n\to\infty} a_n = x_0.$$
Existe $N \in \mathbb{N}$ tal que si $n \geq N$, entonces
$$a_n \in (x_0 - \delta_1, x_0 + \delta_1).$$
Sea $n \geq N$. Por hipótesis tenemos que
$$f(a_n) \leq g(a_n) \leq h(a_n).$$
Como $\lim_{n\to\infty} f(a_n) = \lim_{n\to\infty} h(a_n) = L$, por el Teorema del sándwich para sucesiones obtenemos que
$$\lim_{n\to\infty} g(a_n) = L.$$
Por lo tanto
$$\lim_{x \to x_0} g(x) = L.$$
∎`,
          fuente: 'Proposición 253',
        },
      ],
    },
    {
      id: 'eps-delta',
      titulo: 'Límites de funciones con ε-δ',
      unidad: '4',
      items: [
        {
          id: 'eps-delta.0',
          tipo: 'definicion',
          titulo: 'Límite con ε y δ',
          enunciado: String.raw`Sea $f : A \subseteq \mathbb{R} \to \mathbb{R}$. Sea $x_0$ un punto de acumulación de $A$ y sea $L \in \mathbb{R}$. Decimos que $\lim_{x \to x_0} f(x) = L$ si $\forall \varepsilon > 0$ existe $\delta > 0$ tal que si $|x - x_0| < \delta$, $x \in A$ y $x \neq x_0$, entonces
$$|f(x) - L| < \varepsilon.$$
Es decir, $\forall x \in (x_0 - \delta, x_0 + \delta) \cap A$, con $x \neq x_0$, $f(x) \in (L - \varepsilon, L + \varepsilon)$.

Negación: existe $\varepsilon_0 > 0$ tal que $\forall \delta > 0$ existe $x \neq x_0$, con $x \in A$ y $|x - x_0| < \delta$, pero $|f(x) - L| \geq \varepsilon_0$.`,
          fuente: 'Definición 254',
        },
        {
          id: 'eps-delta.1',
          tipo: 'demostracion',
          titulo: 'Un salto: el límite no es 1',
          enunciado: String.raw`Sea $f : [0, 2] \to \mathbb{R}$ dada por
$$f(x) = \begin{cases} 1, & \text{si } x \in [0, 1],\\ 2, & \text{si } x \in (1, 2].\end{cases}$$
Entonces $\lim_{x \to 1} f(x) \neq 1$.`,
          solucion: String.raw`Para demostrar esto necesitamos negar la definición de límite; negándola obtenemos lo siguiente: existe $\varepsilon_0 > 0$ tal que $\forall \delta > 0$ existe $x \neq x_0$, con $x \in A$ y $|x - x_0| < \delta$, pero $|f(x) - L| \geq \varepsilon_0$.

Tomemos $\varepsilon_0 = 1$. Sea $\delta > 0$. Considera el punto $1 + \frac{\delta}{2}$; se cumple que $1 + \frac{\delta}{2} \neq 1$ y
$$\left|1 + \frac{\delta}{2} - 1\right| = \frac{\delta}{2} < \delta,$$
pero
$$\left|f\left(1 + \frac{\delta}{2}\right) - 1\right| = |2 - 1| \geq 1,$$
ya que por definición $f\left(1 + \frac{\delta}{2}\right) = 2$. Esto prueba que $\lim_{x \to 1} f(x) \neq 1$. ∎`,
          fuente: 'Ejemplo 255',
        },
        {
          id: 'eps-delta.2',
          tipo: 'demostracion',
          titulo: 'lím (2x − 1) = 5 cuando x → 3',
          enunciado: String.raw`$\lim_{x \to 3} (2x - 1) = 5$.`,
          solucion: String.raw`Sea $\varepsilon > 0$. Necesitamos encontrar una $\delta > 0$ tal que si $|x - 3| < \delta$, entonces
$$|2x - 1 - 5| < \varepsilon.$$
Desarrollando esta desigualdad tenemos que
$$|2x - 1 - 5| < \varepsilon \iff |2x - 6| < \varepsilon \iff 2|x - 3| < \varepsilon.$$
Esta última equivalencia nos indica la $\delta$ adecuada que debemos considerar.

Considera $\delta = \frac{\varepsilon}{2}$. Si $|x - 3| < \frac{\varepsilon}{2}$, entonces $2|x - 3| < \varepsilon$, y por las equivalencias desarrolladas tenemos que
$$|2x - 1 - 5| < \varepsilon.$$
Esto prueba, con la definición de $\varepsilon$ y $\delta$, que $\lim_{x \to 3} (2x - 1) = 5$. ∎`,
          nota: String.raw`> Para una constante, dado $\varepsilon > 0$ sirve cualquier $\delta$, por ejemplo $\delta = 1$: si $|x - x_0| < 1$, entonces $|c - c| = 0 < \varepsilon$ (Ejemplo 257).`,
          fuente: 'Ejemplo 256',
        },
        {
          id: 'eps-delta.3',
          tipo: 'demostracion',
          titulo: 'lím x² = x₀²',
          enunciado: String.raw`$\lim_{x \to x_0} x^2 = x_0^2$.`,
          solucion: String.raw`Sea $x \in \mathbb{R}$. Observemos que
$$|x^2 - x_0^2| = |x - x_0||x + x_0|.$$
Si $|x - x_0| < 1$, entonces
$$|x + x_0| = |x - x_0 + x_0 + x_0| \leq |x - x_0| + 2|x_0| < 1 + 2|x_0|.$$
Por lo tanto, si $|x - x_0| < 1$, entonces
$$|x + x_0| < 1 + 2|x_0|. \tag{28}$$
Sea $\varepsilon > 0$. Considera
$$\delta_1 = \min\left\{1, \frac{\varepsilon}{1 + 2|x_0|}\right\}.$$
Si $|x - x_0| < \delta_1$, entonces $|x - x_0| < 1$ y $|x - x_0| < \frac{\varepsilon}{1 + 2|x_0|}$. Por la ecuación (28) se sigue que
$$|x^2 - x_0^2| = |x - x_0||x + x_0| < \frac{\varepsilon}{1 + 2|x_0|}(1 + 2|x_0|).$$
Por lo tanto, si $|x - x_0| < \delta_1$, entonces $|x^2 - x_0^2| < \varepsilon$. Lo cual prueba que $\lim_{x \to x_0} x^2 = x_0^2$. ∎`,
          fuente: 'Ejemplo 258',
        },
        {
          id: 'eps-delta.4',
          tipo: 'demostracion',
          titulo: 'Si los términos están fuera de un intervalo, el límite también',
          enunciado: String.raw`Sea $\{a_n\}$ una sucesión de $\mathbb{R}$. Sean $a, b \in \mathbb{R}$ tales que $a < b$. Si existe $n_1 \in \mathbb{N}$ tal que $\forall n \geq n_1$, $a_n \notin (a, b)$, y $\lim_{n\to\infty} a_n = L$, entonces $L \notin (a, b)$.`,
          solucion: String.raw`Supongamos que $L \in (a, b)$. Sea $\delta = \min\{L - a, b - L\}$. Claramente
$$(L - \delta, L + \delta) \subseteq (a, b).$$
Como $\lim_{n\to\infty} a_n = L$, existe $n_2 \in \mathbb{N}$ tal que si $n \geq n_2$, entonces
$$|a_n - L| < \delta;$$
esto implica que
$$a_n \in (L - \delta, L + \delta).$$
Sea $N = \max\{n_1, n_2\}$. Entonces $N \geq n_2$; luego se satisface que
$$a_N \in (L - \delta, L + \delta),$$
y por ser $N \geq n_1$ se satisface también que
$$a_N \notin (a, b).$$
Pero $(L - \delta, L + \delta) \subseteq (a, b)$. Luego $a_N \in (a, b)$ y $a_N \notin (a, b)$. Esto es una contradicción. Por lo tanto $L \notin (a, b)$. ∎`,
          fuente: 'Observación 262',
        },
        {
          id: 'eps-delta.5',
          tipo: 'demostracion',
          titulo: 'Equivalencia de las dos definiciones de límite',
          enunciado: String.raw`Sean $f : A \subseteq \mathbb{R} \to \mathbb{R}$ y $L \in \mathbb{R}$. Sea $x_0 \in \mathbb{R}$ un punto de acumulación de $A$. Los siguientes incisos son equivalentes:

1. Para toda sucesión $\{a_n\} \subseteq A$ tal que $\forall n \in \mathbb{N}$, $a_n \neq x_0$ y $\lim_{n\to\infty} a_n = x_0$, se cumple que $\lim_{n\to\infty} f(a_n) = L$.
2. $\forall \varepsilon > 0$, $\exists \delta > 0$ tal que $\forall x \in A$, con $x \neq x_0$ y $|x - x_0| < \delta$, se satisface que $|f(x) - L| < \varepsilon$.`,
          solucion: String.raw`$\Rightarrow)$ Supongamos cierto el enunciado del inciso 1. Veamos que se cumple el enunciado del inciso 2. Lo haremos por contradicción. Para esto supongamos que no se cumple el enunciado del inciso 2. Negándolo, tenemos que existe $\varepsilon_0 > 0$ tal que $\forall \delta > 0$ existe $x \in (x_0 - \delta, x_0 + \delta) \cap A$, con $x \neq x_0$, tal que
$$|f(x) - L| \geq \varepsilon_0.$$
De este enunciado obtenemos que, para cada $n \in \mathbb{N}$, considerando $\delta_n = \frac{1}{n}$, existe $x_n \in (x_0 - \delta_n, x_0 + \delta_n) \cap A$, con $x_n \neq x_0$, tal que
$$|f(x_n) - L| \geq \varepsilon_0.$$
En resumen tenemos lo siguiente:
$$\forall n \in \mathbb{N},\ |x_n - x_0| < \frac{1}{n},\ x_n \neq x_0 \ \text{y}\ f(x_n) \notin (L - \varepsilon_0, L + \varepsilon_0).$$
De esto se sigue que $\lim_{n\to\infty} x_n = x_0$. Observa que $\lim_{n\to\infty} f(x_n) \neq L$, ya que si $\lim_{n\to\infty} f(x_n) = L$, la Observación 262 nos diría que $L \notin (L - \varepsilon_0, L + \varepsilon_0)$. Lo cual es una contradicción. Por lo tanto $\lim_{n\to\infty} f(x_n) \neq L$.

Hemos construido una sucesión $\{x_n\} \subseteq A$ tal que $\forall n \in \mathbb{N}$, $x_n \neq x_0$ y $\lim_{n\to\infty} x_n = x_0$, pero
$$\lim_{n\to\infty} f(x_n) \neq L.$$
Esto contradice el enunciado del inciso 1; por lo tanto sí se cumple el enunciado del inciso 2.

$\Leftarrow)$ Supongamos cierto el enunciado del inciso 2; demostremos que el enunciado del inciso 1 también es cierto.

Sea $\{x_n\} \subseteq A$ una sucesión tal que $\forall n \in \mathbb{N}$, $x_n \neq x_0$ y $\lim_{n\to\infty} x_n = x_0$; veamos que $\lim_{n\to\infty} f(x_n) = L$.

Sea $\varepsilon > 0$. El enunciado del inciso 2 nos dice que existe $\delta > 0$ tal que $\forall x \in A$, con $x \neq x_0$ y $|x - x_0| < \delta$, se satisface que $|f(x) - L| < \varepsilon$.

Como $\lim_{n\to\infty} x_n = x_0$, existe $N \in \mathbb{N}$ tal que si $n \geq N$, $|x_n - x_0| < \delta$. Del párrafo anterior se sigue que
$$|f(x_n) - L| < \varepsilon.$$
Esto nos demuestra que $\lim_{n\to\infty} f(x_n) = L$. Con lo cual se termina la implicación recíproca. ∎`,
          fuente: 'Proposición 263',
        },
      ],
    },
    {
      id: 'continuidad',
      titulo: 'Continuidad',
      unidad: '5',
      items: [
        {
          id: 'continuidad.0',
          tipo: 'definicion',
          titulo: 'Continuidad con ε y δ',
          enunciado: String.raw`Sea $f : A \subseteq \mathbb{R} \to \mathbb{R}$. Sea $x_0 \in A$ un punto de acumulación de $A$. Decimos que $f$ es **continua** en $x_0$ si $\forall \varepsilon > 0$ existe $\delta > 0$ tal que si $x \in A$ y $|x - x_0| < \delta$, entonces $|f(x) - f(x_0)| < \varepsilon$.`,
          nota: String.raw`> Aquí no se pide $x \neq x_0$, porque $|f(x_0) - f(x_0)| = 0 < \varepsilon$. Es equivalente a $\lim_{x \to x_0} f(x) = f(x_0)$ (Definición 240).`,
          fuente: 'Definición 259',
        },
        {
          id: 'continuidad.1',
          tipo: 'demostracion',
          titulo: 'Continua sólo en el cero',
          enunciado: String.raw`Sea
$$f(x) = \begin{cases} x^2, & \text{si } x \in \mathbb{Q},\\ 0, & \text{si } x \notin \mathbb{Q}.\end{cases}$$
Entonces $f$ es continua en $0$ y, $\forall x_0 \in \mathbb{R}$ con $x_0 \neq 0$, $f$ es discontinua en $x_0$.`,
          solucion: String.raw`Veamos primero que $f$ es continua en $0$.

Observa que $\forall x \in \mathbb{R}$, $f(x) = 0$ o $f(x) = x^2$. Entonces
$$\forall x \in \mathbb{R},\ |f(x)| \leq x^2.$$
Sea $\varepsilon > 0$. Sea $\delta = \sqrt{\varepsilon}$. Si $|x - 0| < \delta$, entonces $x^2 < \varepsilon$. Se sigue que
$$|f(x) - f(0)| = |f(x) - 0^2| = |f(x)| \leq x^2 < \varepsilon.$$
Por lo tanto, si
$$|x - 0| < \sqrt{\varepsilon} \Rightarrow |f(x) - f(0)| < \varepsilon.$$
Concluimos que $\lim_{x \to 0} f(x) = f(0)$. Esto nos dice que $f$ es continua en $0$.

Ahora veamos que $f$ es discontinua en $x_0 \neq 0$. Para esto usaremos la definición de límite de funciones a través de sucesiones.

Usando el hecho de que el conjunto de los números racionales es denso en $\mathbb{R}$, tenemos que para cada $n \in \mathbb{N}$ existe $q_n \in \mathbb{Q}$ tal que
$$x_0 - \frac{1}{n} < q_n < x_0 + \frac{1}{n}.$$
Como
$$\lim_{n\to\infty} \left(x_0 - \frac{1}{n}\right) = \lim_{n\to\infty} \left(x_0 + \frac{1}{n}\right) = x_0,$$
por el Teorema del sándwich de sucesiones tenemos que
$$\lim_{n\to\infty} q_n = x_0.$$
Como $q_n \in \mathbb{Q}$, entonces $f(q_n) = q_n^2$. De esto se sigue que
$$\lim_{n\to\infty} f(q_n) = \lim_{n\to\infty} q_n^2 = x_0^2.$$
Por lo tanto $\lim_{n\to\infty} f(q_n) = x_0^2 \neq 0$, ya que $x_0 \neq 0$.

Por otra parte, sabemos que el conjunto de los números irracionales, $\mathbb{I}$, es denso en $\mathbb{R}$. Siguiendo la misma idea anterior obtenemos una sucesión de números irracionales $\{i_n\} \subseteq \mathbb{I}$ tal que
$$\lim_{n\to\infty} i_n = x_0.$$
Por la definición de la función $f$, tenemos que
$$f(i_n) = 0,\ \forall n \in \mathbb{N}.$$
Luego
$$\lim_{n\to\infty} f(i_n) = 0.$$
En resumen, tenemos que
$$\lim_{n\to\infty} f(i_n) \neq \lim_{n\to\infty} f(q_n) \quad\text{y}\quad \lim_{n\to\infty} i_n = x_0 = \lim_{n\to\infty} q_n.$$
Esto muestra que $\lim_{x \to x_0} f(x)$ no existe. Por lo tanto $f$ no es continua en $x_0$. ∎`,
          nota: String.raw`> De forma análoga, la función que vale $1$ en los racionales y $0$ en los irracionales es discontinua en todo punto (Ejemplo 261).`,
          fuente: 'Ejemplo 260',
        },
        {
          id: 'continuidad.2',
          tipo: 'demostracion',
          titulo: 'Conservación del signo',
          enunciado: String.raw`Sean $A$ un intervalo de $\mathbb{R}$, $f : A \to \mathbb{R}$ y $L \in \mathbb{R}$, tales que $f(x_0) < L$ y $f$ es continua en $x_0$. Entonces existe $\delta > 0$ tal que $\forall x \in (x_0 - \delta, x_0 + \delta) \cap A$, $f(x) < L$.`,
          solucion: String.raw`Sea $\varepsilon = L - f(x_0)$. Por definición de límite de funciones, existe $\delta > 0$ tal que si $x \in (x_0 - \delta, x_0 + \delta) \cap A$, entonces
$$|f(x) - f(x_0)| < L - f(x_0).$$
Sea $x \in (x_0 - \delta, x_0 + \delta) \cap A$. Entonces
$$f(x) - f(x_0) \leq |f(x) - f(x_0)| < L - f(x_0);$$
por la transitividad del menor, tenemos que
$$f(x) - f(x_0) < L - f(x_0);$$
esto implica que
$$f(x) < L.$$
Concluimos que
$$\forall x \in (x_0 - \delta, x_0 + \delta) \cap A \text{ se tiene que } f(x) < L.$$
∎`,
          nota: String.raw`> Con $L = 0$: si una función continua es negativa en $x_0$, es negativa en toda una vecindad de $x_0$.`,
          fuente: 'Proposición 264',
        },
      ],
    },
  ],
};

export default contenido;
