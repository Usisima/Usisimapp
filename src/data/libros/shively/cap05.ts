// Shively, L.S. — Introducción a la Geometría Moderna. Capítulo 5: El triángulo.
// Páginas del PDF 50–74 (impresas 55–79).
import type { Capitulo } from '../tipos';

const T = 'geo_moderna_1:5';

const cap05: Capitulo = {
  id: 'c5',
  num: 'Capítulo 5',
  titulo: 'El triángulo',
  pagina: 50,
  explicacion: String.raw`El capítulo estudia el triángulo y las figuras ligadas a él. Parte de los **puntos notables** (circuncentro, incentro, excentros, ortocentro, centroide), pasa por el **triángulo pedal**, el incírculo y los excírculos, el **grupo ortocéntrico**, la **circunferencia de los nueve puntos** y la **línea de Simson**; después introduce las **líneas isogonales e isotómicas**, las **simedianas** y el **punto simediano**, y termina con los **puntos y el ángulo de Brocard**, la **circunferencia de Brocard**, los dos **triángulos de Brocard** y las dos **circunferencias de Lemoine**.

Notación fija del capítulo: $A, B, C$ vértices; $D, E, F$ pies de las alturas desde $A, B, C$; $L, M, N$ puntos medios de $BC, CA, AB$; $a, b, c$ los lados $BC, CA, AB$; $s = \tfrac{a+b+c}{2}$ el semiperímetro.`,
  temas: [
    {
      id: 'c5-s1',
      titulo: '5.1 Puntos importantes asociados',
      pagina: 50,
      temarioId: T,
      explicacion: String.raw`El libro recuerda cinco puntos cuya existencia se prueba en geometría elemental:

- **Circuncentro**: intersección de las mediatrices de los lados; centro de la circunferencia circunscrita (**circuncírculo**).
- **Incentro**: intersección de las bisectrices de los ángulos interiores; centro de la circunferencia inscrita (**incírculo**).
- **Excentros** (son tres): cada uno es la intersección de la bisectriz de un ángulo interior con las bisectrices de los ángulos exteriores de los otros dos vértices; son los centros de las circunferencias excritas (**excírculos**).
- **Ortocentro**: intersección de las alturas.
- **Centroide** o **punto mediano**: intersección de las medianas.`,
    },
    {
      id: 'c5-s2',
      titulo: '5.2 Triángulo pedal',
      pagina: 51,
      temarioId: T,
      explicacion: String.raw`El **triángulo pedal** de $ABC$ es el triángulo $DEF$ cuyos vértices son los pies de las alturas.

Con la circunferencia de diámetro $AB$, que pasa por $D$ y por $E$ (ángulos rectos), los ángulos $EDA$ y $EBA$ son iguales; del mismo modo $ADF = ACF$. Por triángulos semejantes, $EBA = ACF$, de donde $DA$ biseca el ángulo $EDF$. Además, como $ABDE$ es inscriptible, $AB$ y $DE$ son **antiparalelas** respecto a $AC$ y $BC$.

**Conclusiones:**
1. Las alturas de un triángulo son las bisectrices de los ángulos de su triángulo pedal.
2. Cada lado del triángulo es antiparalelo, respecto a los otros dos lados, al lado del triángulo pedal cuyos extremos están en esos lados.`,
    },
    {
      id: 'c5-ej1',
      titulo: 'Ejercicios (5.1–5.2)',
      pagina: 51,
      temarioId: T,
      explicacion: String.raw`Once ejercicios. Piden, entre otras cosas: decidir cuáles puntos notables están siempre dentro o fuera del triángulo; probar que el centroide triseca cada mediana; que dados $A$, $B$ y $H$ existe $C$ con $H$ ortocentro de $ABC$; formular un enunciado análogo para circuncentro, incentro y excentros; construir un triángulo dadas sus tres medianas; que la bisectriz biseca el ángulo entre la línea al circuncentro y la altura; acotar la suma de las medianas entre $\tfrac34$ del perímetro y el perímetro; que si la altura por $A$ corta al circuncírculo en $K$, entonces $HD = DK$; que el centroide está en la recta ortocentro–circuncentro y la divide en razón $2:1$; y que dos alturas cualesquiera son antiparalelas respecto a los lados a los que se trazan.`,
    },
    {
      id: 'c5-s3',
      titulo: '5.3 Propiedades que se refieren al incírculo y a los excírculos',
      pagina: 52,
      temarioId: T,
      explicacion: String.raw`**Teorema.** El punto medio de un lado es también el punto medio del segmento que forman los puntos de contacto de ese lado con el incírculo y con el excírculo correspondiente.

*Idea:* con $X$ (incírculo) y $X_1$ (excírculo) los puntos de contacto en $BC$, las tangentes desde un punto son iguales: $AZ_1 = Y_1A$, $BZ_1 = BX_1$, $X_1C = Y_1C$. De ahí $AB + BX_1 = X_1C + CA = s$, así que $BX_1 = s - c$. Del incírculo, $AB + XC = s$, luego $XC = s - c$. Por tanto $BX_1 = XC$ y, restando $XX_1$, $BX = X_1C$: el punto medio $L$ de $BC$ es también el de $XX_1$.

**Teorema.** El área de un triángulo es el producto del semiperímetro por el inradio; también es el producto del semiperímetro menos un lado por el radio del excírculo correspondiente.

*Idea:* sumando las áreas de $IBC$, $ICA$, $IAB$ ($\tfrac12 ar$, $\tfrac12 br$, $\tfrac12 cr$):
$$\Delta = \tfrac12 r(a+b+c) = rs.$$
Y como $\Delta$ es el área de $I_1AB$ más la de $I_1CA$ menos la de $I_1CB$:
$$\Delta = \tfrac12 r_1(b+c-a) = r_1(s-a).$$
Lo mismo vale para los otros excírculos, de radios $r_2$, $r_3$.

**Corolario.**
$$\frac1r = \frac1{r_1} + \frac1{r_2} + \frac1{r_3}.$$`,
    },
    {
      id: 'c5-s4',
      titulo: '5.4 El cuadrángulo ortocéntrico',
      pagina: 53,
      temarioId: T,
      explicacion: String.raw`Las seis bisectrices (interiores y exteriores) de un triángulo concurren de tres en tres en cuatro puntos: el incentro $I$ y los excentros $I_1, I_2, I_3$. El cuadrángulo completo que forman tiene la propiedad de que **cada vértice es el ortocentro del triángulo formado por los otros tres**; por eso se llama **cuadrángulo ortocéntrico** del triángulo.

En general, cuatro puntos con esa propiedad forman un **grupo ortocéntrico de puntos**, y los cuatro triángulos que determinan tomando tres a la vez forman un **grupo ortocéntrico de triángulos**.

El triángulo dado es el triángulo pedal de cada uno de los cuatro triángulos determinados por los vértices de su cuadrángulo ortocéntrico. Es decir, **los cuatro triángulos de un grupo ortocéntrico tienen el mismo triángulo pedal**.`,
    },
    {
      id: 'c5-ej2',
      titulo: 'Ejercicios (5.3–5.4)',
      pagina: 54,
      temarioId: T,
      explicacion: String.raw`Doce ejercicios: la suma de los recíprocos de las alturas es igual a la de los recíprocos de los exradios; en el equilátero los exradios valen el triple del inradio; el triángulo de los excentros es isósceles si y solo si el dado lo es; en la figura del incírculo y excírculo, $Y_1Y = ZZ_1 = a$ y $XX_1 = b - c$; el producto de los dos segmentos en que el ortocentro divide una altura es igual para las tres; el segmento vértice–ortocentro es el doble de la perpendicular del circuncentro al lado opuesto; las seis circunferencias con diámetros entre puntos de un grupo ortocéntrico pasan de tres en tres por cuatro puntos; ortogonalidad de las circunferencias de diámetros $AB$ y $CD$ en un grupo ortocéntrico; identificar el triángulo diagonal de un cuadrángulo ortocéntrico; el **punto de Nagel** (concurrencia de las líneas de los vértices a los contactos de los excírculos con los lados opuestos); que $PO$ y $AL$ se bisecan ($P$, $L$ puntos medios de $AH$ y $BC$); y que $LMN \cong DMN$ y $DLMN$ es un trapecio.`,
    },
    {
      id: 'c5-s5',
      titulo: '5.5 La circunferencia de los nueve puntos',
      pagina: 54,
      temarioId: T,
      explicacion: String.raw`**Teorema.** Los puntos medios de los lados, los pies de las alturas y los puntos medios de los segmentos que unen los vértices con el ortocentro de cualquier triángulo están en una misma circunferencia: la **circunferencia de los nueve puntos**.

Con $L, M, N$ puntos medios de los lados, $D, E, F$ pies de las alturas y $P, Q, R$ puntos medios de $AH, BH, CH$:

*Idea de la prueba:* $ND$ y $LM$ valen la mitad de $AB$, y $NM \parallel BC$; así $DLMN$ es un trapecio isósceles y la circunferencia por $L, M, N$ pasa por $D$. Además el cuadrilátero $PNDL$ es inscriptible porque los ángulos $PNL$ y $PDL$ son rectos, de modo que $P$ también está en esa circunferencia. Análogamente se prueba para $E, F, Q, R$.`,
    },
    {
      id: 'c5-s6',
      titulo: '5.6 Propiedades de la circunferencia de los nueve puntos',
      pagina: 55,
      temarioId: T,
      explicacion: String.raw`**(a)** Su radio es la mitad del radio del circuncírculo, porque el triángulo $LMN$ es semejante a $ABC$ con razón $1:2$.

**(b)** Su centro es el punto medio del segmento que une el ortocentro $H$ con el circuncentro $O$. Primero se ve que $PH = OL$: $P$ y $O$ son los ortocentros de los triángulos congruentes $ANM$ y $LMN$, en los que $AP$ y $OL$ son lados correspondientes; como $AP = PH$, $PH = OL$, y siendo paralelos, $PHLO$ es un paralelogramo. Su punto $J$ de intersección de diagonales es punto medio de $HO$ y de $PL$; y el punto medio de $PL$ es el centro de los nueve puntos, pues $PDL$ es un triángulo rectángulo inscrito en ella.

**(c)** El centroide $G$ y el ortocentro $H$ son los **centros homotéticos** de la circunferencia de los nueve puntos y el circuncírculo: dividen $JO$ interna y externamente en la razón de los radios, $1:2$. Se sigue que $O$ y $J$ están separados armónicamente por $G$ y $H$. La recta de estos cuatro puntos es la **línea de Euler**.

**(d)** La circunferencia de los nueve puntos es tangente al incírculo y a los tres excírculos (**teorema de Feuerbach**). Aquí solo se enuncia; la prueba se da en el capítulo de inversión.`,
    },
    {
      id: 'c5-s7',
      titulo: '5.7 Triángulos relacionados a un grupo ortocéntrico de puntos',
      pagina: 56,
      temarioId: T,
      explicacion: String.raw`Como los cuatro triángulos de un grupo ortocéntrico tienen el mismo triángulo pedal, tienen también la **misma circunferencia de los nueve puntos**; por lo tanto sus circuncírculos son iguales.

Sean $O, O_1, O_2, O_3$ los circuncentros de los triángulos determinados por $H, A, B, C$. Entonces $CO = CO_1$ y $L$ es el punto medio de $OO_1$; del mismo modo $M$ y $N$ son puntos medios de $OO_2$ y $OO_3$. Así, los triángulos $LMN$ y $O_1O_2O_3$ son homotéticos en razón $1:2$, y $O_1O_2O_3$ es congruente con $ABC$.

Los cuatro puntos $O, O_1, O_2, O_3$ forman también un grupo ortocéntrico, y $L, M, N$ ocupan respecto a él el lugar que $P, Q, R$ ocupan respecto a $H, A, B, C$. Los **ocho triángulos** de estos dos grupos ortocéntricos tienen la misma circunferencia de los nueve puntos.`,
    },
    {
      id: 'c5-s8',
      titulo: '5.8 La línea de Simson',
      pagina: 57,
      temarioId: T,
      explicacion: String.raw`Sean $PX$, $PY$, $PZ$ las perpendiculares desde un punto $P$ del circuncírculo a los lados de $ABC$. Entonces $X, Y, Z$ son colineales; esa recta es la **línea de Simson** de $P$.

*Idea:* los cuadriláteros $PYXC$, $PZAY$ y $PABC$ son inscriptibles. Los ángulos $PYZ$ y $PAZ$ son iguales y cada uno es suplemento de $BAP$; también $PCX$ es suplemento de $BAP$, luego igual a $PYZ$. Como $XYP$ es suplemento de $PCX$, los ángulos $XYP$ y $PYZ$ son suplementarios y $X, Y, Z$ están alineados.

**Teorema.** Si desde un punto del circuncírculo se bajan perpendiculares a los tres lados, sus pies están en una recta.

El recíproco se deja como ejercicio.`,
    },
    {
      id: 'c5-s9',
      titulo: '5.9 Ángulo de intersección de líneas de Simson',
      pagina: 57,
      temarioId: T,
      explicacion: String.raw`Prolónguese $PX$ hasta cortar de nuevo el circuncírculo en $Q$. Entonces $AQ$ es paralela a la línea de Simson $XY$ de $P$, pues $\angle YXP = \angle YCP = \angle AQP$. Del mismo modo, la línea de Simson de otro punto $P'$ es paralela a $AQ'$, con $P'Q'$ la cuerda por $P'$ perpendicular a $BC$.

Como los arcos $PP'$ y $Q'Q$ son iguales, **el ángulo entre las líneas de Simson de $P$ y $P'$ es la mitad del ángulo del arco $PP'$**. En particular, las líneas de Simson de los extremos de un diámetro del circuncírculo son perpendiculares.`,
    },
    {
      id: 'c5-s10',
      titulo: '5.10 Las líneas de Simson y la circunferencia de los nueve puntos',
      pagina: 58,
      temarioId: T,
      explicacion: String.raw`Sea $K$ el segundo punto donde la altura por $A$ corta al circuncírculo, y sea $Q$ el punto donde $PK$ corta a $BC$; $R$ es donde $PK$ corta la línea de Simson de $P$. Como $PBXZ$ es inscriptible, $\angle RXP = \angle ZBP = \angle AKP = \angle XPR$, y los triángulos $PXR$ y $XQR$ son isósceles; así $R$ es el punto medio de $PQ$. Como el triángulo $KHQ$ es isósceles, $QH \parallel XZ$, y $T$ (donde la línea de Simson corta a $HP$) es el punto medio de $HP$.

Como el ortocentro es centro de homotecia del circuncírculo y la circunferencia de los nueve puntos con razón $2:1$, $T$ está en la circunferencia de los nueve puntos. Con $P'$ diametralmente opuesto a $P$, su línea de Simson es perpendicular a $XZ$ y corta $HP'$ en su punto medio $T'$; por la homotecia, $TT'$ es un diámetro de la circunferencia de los nueve puntos.

**Teoremas.** La línea de Simson de $P$ biseca el segmento que une $P$ con el ortocentro, y ese punto medio está en la circunferencia de los nueve puntos. Las líneas de Simson de dos puntos diametralmente opuestos del circuncírculo se cortan en ángulo recto **sobre** la circunferencia de los nueve puntos.`,
    },
    {
      id: 'c5-s11',
      titulo: '5.11 Circuncírculos de los triángulos determinados por un cuadrilátero',
      pagina: 58,
      temarioId: T,
      explicacion: String.raw`**Teorema.** Las circunferencias circunscritas a los cuatro triángulos formados por los lados de un cuadrilátero completo, tomados de tres en tres, tienen un punto común.

*Idea:* sean $a, b, c, d$ los lados. Las circunferencias de los triángulos $abc$ y $abd$ comparten el punto de intersección de $a$ y $b$; sea $P$ su segundo punto común, y $A, B, C, D$ los pies de las perpendiculares de $P$ a $a, b, c, d$. Las líneas de Simson de $P$ respecto a $abc$ y a $abd$ tienen en común $A$ y $B$, así que coinciden: $A, B, C, D$ son colineales. Aplicando el recíproco del teorema de Simson (5.8) a los triángulos $acd$ y $bcd$, sus circuncírculos también pasan por $P$.`,
    },
    {
      id: 'c5-ej3',
      titulo: 'Ejercicios (5.5–5.11)',
      pagina: 59,
      temarioId: T,
      explicacion: String.raw`Catorce ejercicios: casos especiales de la circunferencia de los nueve puntos (equilátero, isósceles, rectángulo); colinealidad de $O_2$, $P$, $O_3$ en la figura del grupo ortocéntrico; triángulos congruentes con $LMN$ y centro de nueve puntos de $LMN$; que los centroides de un grupo ortocéntrico de triángulos forman un grupo ortocéntrico; líneas de Simson de los vértices; que el circuncírculo biseca los seis segmentos entre incentro y excentros; construir un triángulo dados los pies de sus alturas, o dados circuncírculo, ortocentro y un vértice, o dos vértices y el centro de nueve puntos; que las líneas de Simson de un punto respecto a dos triángulos inscritos en la misma circunferencia forman ángulo constante; que las de tres puntos forman un triángulo semejante al de esos puntos; usar la propiedad de Feuerbach para hallar treinta y dos circunferencias tangentes a la de nueve puntos; y hallar el punto cuya línea de Simson es paralela a una recta dada.`,
    },
    {
      id: 'c5-s12',
      titulo: '5.12 Líneas isogonales y puntos conjugados isogonales',
      pagina: 60,
      temarioId: T,
      explicacion: String.raw`Dos rectas por el vértice de un ángulo son **conjugadas isogonales** (o **isogonales**) respecto a ese ángulo si la bisectriz del ángulo dado es también bisectriz del ángulo que forman. Ejemplo: la recta del vértice al circuncentro y la altura por ese vértice son isogonales.

**Teorema.** Si tres rectas, una por cada vértice, son concurrentes, sus isogonales respecto a los ángulos del triángulo también lo son.

*Idea:* sean $AS, BS, CS$ concurrentes y $AP, BQ, CR$ sus isogonales. Por la forma trigonométrica del teorema de Ceva,
$$\frac{\operatorname{sen} BAS}{\operatorname{sen} SAC}\cdot\frac{\operatorname{sen} CBS}{\operatorname{sen} SBA}\cdot\frac{\operatorname{sen} ACS}{\operatorname{sen} SCB} = 1.$$
La isogonalidad da $\angle BAS = \angle PAC$, $\angle SAC = \angle BAP$, y análogamente en $B$ y $C$; sustituyendo,
$$\frac{\operatorname{sen} BAP}{\operatorname{sen} PAC}\cdot\frac{\operatorname{sen} CBQ}{\operatorname{sen} QBA}\cdot\frac{\operatorname{sen} ACR}{\operatorname{sen} RCB} = 1,$$
y por Ceva $AP, BQ, CR$ concurren.

Si $S'$ es el punto común, $S$ y $S'$ son **puntos conjugados isogonales**. El ortocentro y el circuncentro lo son. La bisectriz interior es autoisogonal y el incentro es su propio conjugado isogonal.`,
    },
    {
      id: 'c5-s13',
      titulo: '5.13 Líneas isotómicas y puntos conjugados isotómicos',
      pagina: 60,
      temarioId: T,
      explicacion: String.raw`Si $P$ y $P'$ están en el lado $BC$ con $BP' = PC$, las rectas $AP'$ y $AP$ son **líneas isotómicas** del triángulo.

Si se traza en cada vértice un par de isotómicas y tres de ellas, una de cada par, concurren en un punto $T$, por el teorema de Ceva las otras tres también concurren, en un punto $T'$. Los puntos $T$ y $T'$ son **conjugados isotómicos**.`,
    },
    {
      id: 'c5-s14',
      titulo: '5.14 Simedianas y punto simediano',
      pagina: 61,
      temarioId: T,
      explicacion: String.raw`Las isogonales de las medianas son las **simedianas**. Como las medianas concurren, por 5.12 las simedianas también concurren; su punto de intersección es el **punto simediano**. El punto mediano (centroide) y el punto simediano son conjugados isogonales.`,
    },
    {
      id: 'c5-s15',
      titulo: '5.15 Propiedades de las simedianas',
      pagina: 61,
      temarioId: T,
      explicacion: String.raw`**Teorema.** El lugar geométrico de los puntos medios de las antiparalelas a $BC$ (respecto a $AB$ y $AC$) es la simediana por $A$.

*Idea:* sean $AL$ la mediana y $AL'$ la simediana, $PQ$ antiparalela a $BC$ y $M$ su intersección con la simediana; con $x, y$ los ángulos de la mediana con $AB$ y $AC$ y $\alpha, \beta$ los de la simediana, como $BL = LC$ y por la isogonalidad,
$$\frac{\operatorname{sen} y}{\operatorname{sen} x} = \frac{AB}{CA},\qquad \frac{\operatorname{sen}\beta}{\operatorname{sen}\alpha} = \frac{AB}{CA}.$$
Por ser $PQ$ antiparalela, $\frac{AP}{QA} = \frac{CA}{AB}$, y además $\frac{PM}{MQ} = \frac{AP\operatorname{sen}\beta}{QA\operatorname{sen}\alpha}$; combinando, $PM = MQ$. Recíprocamente, si $M$ es el punto medio de la antiparalela, se llega a $\frac{\operatorname{sen}\alpha}{\operatorname{sen}\beta} = \frac{\operatorname{sen} x}{\operatorname{sen} y}$ con $x + y = \alpha + \beta < 180^\circ$, de donde $x = \alpha$ (ejercicio 11 de la sección 5.18) y $AM$ es la simediana.

**Teorema.** Las distancias de cualquier punto de una simediana a los dos lados concurrentes con ella son proporcionales a esos lados:
$$\frac{d_1}{d_2} = \frac{\operatorname{sen} BAP}{\operatorname{sen} PAC} = \frac{\operatorname{sen} LAC}{\operatorname{sen} BAL} = \frac{AB}{CA}.$$

**Teorema.** Una simediana divide el lado opuesto en segmentos proporcionales a los cuadrados de los lados adyacentes:
$$\frac{BL'}{L'C} = \frac{AB\,\operatorname{sen} BAL'}{CA\,\operatorname{sen} L'AC},\quad \frac{\operatorname{sen} BAL'}{\operatorname{sen} L'AC} = \frac{AB}{CA}\ \Longrightarrow\ \frac{BL'}{L'C} = \frac{AB^2}{CA^2}.$$`,
    },
    {
      id: 'c5-s16',
      titulo: '5.16 El punto simediano',
      pagina: 63,
      temarioId: T,
      explicacion: String.raw`Muchos avances de la geometría moderna del triángulo se relacionan con el punto simediano $K$.

- Siempre está **dentro** del triángulo y es el conjugado isogonal del centroide.
- Sus distancias a los tres lados son **proporcionales a los lados** (por el segundo teorema de 5.15).
- Es el punto interior para el cual la **suma de los cuadrados de las distancias a los lados es mínima** (ejercicio 12).
- Los pies de las perpendiculares de $K$ a los lados son los vértices de un triángulo del cual $K$ es el **centroide**.

*Idea de la última:* sean $X, Y, Z$ los pies. Prolónguese la mediana $AL$ al doble, hasta $A'$, y trácese $CA'$; sea $K'$ la intersección de $XK$ con $YZ$. Los triángulos $ACA'$ y $YKZ$ son semejantes (sus ángulos en $C$ y en $K$ son ambos suplemento de $BAC$, y los lados que los forman son proporcionales). Como $\angle ACL = \angle YKK'$, las rectas $CL$ y $KK'$ son correspondientes y $XK'$ es una mediana de $XYZ$; igual las otras dos.`,
    },
    {
      id: 'c5-s17',
      titulo: '5.17 Propiedades armónicas',
      pagina: 64,
      temarioId: T,
      explicacion: String.raw`Sea $AL''$ la tangente en $A$ al circuncírculo (con $L''$ en $BC$) y $K$ el punto simediano. Por la semejanza de $AL''B$ y $CL''A$,
$$\frac{BL''}{L''C} = -\frac{AB^2}{CA^2},$$
y como $L'$ divide $BC$ internamente en la razón $AB^2/CA^2$, el segmento $BC$ queda dividido armónicamente por $L'$ y $L''$: el haz $A(BC, L'L'')$ es armónico.

La simediana $BM'$ es transversal de este haz; si corta a $AL''$ en $S$, entonces $S$ es el conjugado armónico de $K$ respecto a $B$ y $M'$. De modo análogo, la tangente en $C$ también corta la simediana por $B$ en $S$. Así: **la recta que une un vértice con la intersección de las tangentes en los otros dos vértices es la simediana por ese vértice**. Esto da una construcción cómoda de las simedianas.

Uniendo el punto medio $M$ de $CA$ con $B$, $K$ y $S$ se obtiene el haz armónico $M(BM'KS)$. La altura $BE$ es paralela al rayo $MS$ del haz, así que $MK$ corta $BE$ en su punto medio $S'$. Es decir: **la recta que une el punto medio de un lado con el punto medio de la altura sobre ese lado pasa por el punto simediano**. Esto permite construir $K$ sin trazar las simedianas.`,
    },
    {
      id: 'c5-s18',
      titulo: '5.18 Exsimedianas y exmedianas',
      pagina: 64,
      temarioId: T,
      explicacion: String.raw`Las tangentes al circuncírculo en los vértices se llaman **exsimedianas**, y sus intersecciones dos a dos, **puntos exsimedianos**. El resultado de 5.17 se enuncia así: *dos exsimedianas cualesquiera y la tercera simediana concurren en uno de los puntos exsimedianos*.

Las paralelas a los lados por los vértices opuestos son las **exmedianas**, y sus intersecciones dos a dos, los **puntos exmedianos**. Dos exmedianas y la tercera mediana concurren en un punto exmediano. Hay relaciones armónicas análogas entre medianas, exmedianas, punto mediano y puntos exmedianos.`,
    },
    {
      id: 'c5-ej4',
      titulo: 'Ejercicios (5.12–5.18)',
      pagina: 65,
      temarioId: T,
      explicacion: String.raw`Catorce ejercicios: el centroide es isotómicamente autoconjugado (hallar otros puntos así) y el incentro isogonalmente autoconjugado (hallar otros); los puntos de Nagel y de Gergonne son conjugados isotómicos; localizar el punto simediano de un triángulo rectángulo; el conjugado isogonal de un punto de un lado y de un punto del circuncírculo (este es un punto al infinito); los seis pies de perpendiculares desde dos conjugados isogonales a los lados están en una circunferencia con centro en el punto medio de ambos; concurrencia de $AS$, $BT$, $CU$ con $S, T, U$ puntos medios de los lados del triángulo pedal; la recta de las proyecciones de un punto sobre los lados de un ángulo es perpendicular a la isogonal; relaciones armónicas de 5.18; que si $\frac{\operatorname{sen} x}{\operatorname{sen} y} = \frac{\operatorname{sen}\alpha}{\operatorname{sen}\beta}$ con $x + y = \alpha + \beta < 180^\circ$ entonces $x = \alpha$, $y = \beta$; la identidad $(a^2+b^2+c^2)(x^2+y^2+z^2) \equiv (ax+by+cz)^2 + G(x,y,z)$ para probar el mínimo de 5.16; que una exsimediana divide externamente el lado en la razón de los cuadrados de los lados adyacentes; y la concurrencia de las simedianas por el teorema de 3.2.`,
    },
    {
      id: 'c5-s19',
      titulo: '5.19 Los puntos de Brocard',
      pagina: 66,
      temarioId: T,
      explicacion: String.raw`Muchas investigaciones de finales del siglo XIX giran en torno a dos puntos del triángulo. Considérense la circunferencia que pasa por $A$ y es tangente a $BC$ en $B$, la que pasa por $B$ y es tangente a $CA$ en $C$, y la que pasa por $C$ y es tangente a $AB$ en $A$. Si $\Omega$ es el segundo punto de intersección de las dos primeras, por ángulos semi-inscritos
$$\angle BA\Omega = \angle CB\Omega = \angle AC\Omega,$$
y de la igualdad del primero y el último se sigue que la tercera circunferencia también pasa por $\Omega$.

Con las tres circunferencias análogas (la primera por $A$ y tangente a $BC$ en $C$, etc.) se obtiene otro punto $\Omega'$ con
$$\angle \Omega'AC = \angle \Omega'CB = \angle \Omega'BA.$$

Las rectas de los vértices a cada uno de estos puntos forman ángulos iguales con los lados; se puede probar que solo existen esos dos. $\Omega$ es el **punto positivo de Brocard** y $\Omega'$ el **negativo**. Las rectas de los vértices a ellos son los **rayos de Brocard**: primeros (por $\Omega$) y segundos (por $\Omega'$).`,
    },
    {
      id: 'c5-s20',
      titulo: '5.20 El ángulo de Brocard',
      pagina: 66,
      temarioId: T,
      explicacion: String.raw`Únase $\Omega$ con los vértices y sea $D$ el punto donde $B\Omega$ corta la exmediana por $A$. Entonces $A, \Omega, C, D$ son concíclicos: con $\omega = \angle CB\Omega$ se tiene $\angle AC\Omega = \angle AD\Omega = \omega$. Además $\angle C\Omega A = \angle B + \angle C$, de modo que $\angle ADC = \angle A$ y $\angle DCA = \angle B$; así $CD$ es la exsimediana por $C$. Resultado: **la exmediana por $A$, el primer rayo de Brocard por $B$ y la exsimediana por $C$ concurren**.

Trazando $DE$ y $AF$ perpendiculares a $BC$, $\angle ECD = \angle A$ y
$$\cot\omega = \frac{BE}{ED} = \frac{BF}{FA} + \frac{FC}{FA} + \frac{CE}{ED} = \cot A + \cot B + \cot C.$$
Si $\omega'$ es el ángulo $\Omega'AC$, por simetría $\cot\omega = \cot\omega'$, así que $\omega = \omega'$. Por tanto **los dos puntos de Brocard son conjugados isogonales**. El ángulo $\omega$ es el **ángulo de Brocard**.`,
    },
    {
      id: 'c5-s21',
      titulo: '5.21 Relaciones con medianas y simedianas',
      pagina: 67,
      temarioId: T,
      explicacion: String.raw`Aplicando el recíproco del teorema de Ceva a las rectas concurrentes $AD$, $BD$, $CD$ de la sección anterior, con $\Omega_b$ la intersección de $B\Omega$ con $CA$:
$$\frac{C\Omega_b}{\Omega_b A} = \frac{a^2}{b^2}.$$
Como la simediana por $C$ divide $AB$ en la razón $\frac{b^2}{a^2}$, resulta que **la mediana por $A$, el primer rayo de Brocard por $B$ y la simediana por $C$ son concurrentes**.`,
    },
    {
      id: 'c5-s22',
      titulo: '5.22 Valor límite del ángulo de Brocard',
      pagina: 67,
      temarioId: T,
      explicacion: String.raw`El ángulo de Brocard, $\omega = \cot^{-1}(\cot A + \cot B + \cot C)$, es **a lo más $30^\circ$**.

*Idea:* como $C\Omega_b + \Omega_bA = b$ y su razón es $a^2/b^2$,
$$C\Omega_b = \frac{a^2 b}{a^2 + b^2},\qquad \Omega_b A = \frac{b^3}{a^2 + b^2}.$$
En el triángulo $BC\Omega_b$,
$$\frac{\operatorname{sen}(C+\omega)}{\operatorname{sen}\omega} = \frac{a^2+b^2}{ab} = \frac{a}{b} + \frac{b}{a} \ge 2,$$
así que $\operatorname{sen}\omega \le \tfrac12$ y $\omega \le 30^\circ$. La igualdad $\omega = 30^\circ$ se da en el triángulo equilátero.`,
    },
    {
      id: 'c5-s23',
      titulo: '5.23 La circunferencia de Brocard y los triángulos de Brocard',
      pagina: 68,
      temarioId: T,
      explicacion: String.raw`La circunferencia cuyo diámetro es el segmento $OK$ (circuncentro–punto simediano) es la **circunferencia de Brocard**.

Las perpendiculares $OL$, $OM$, $ON$ del circuncentro a los lados cortan la circunferencia de Brocard en $O$ y en segundos puntos $A', B', C'$: el triángulo $A'B'C'$ es el **primer triángulo de Brocard**.

Las simedianas $AK$, $BK$, $CK$ cortan la circunferencia de Brocard en $K$ y en segundos puntos $A'', B'', C''$: el triángulo $A''B''C''$ es el **segundo triángulo de Brocard**.`,
    },
    {
      id: 'c5-s24',
      titulo: '5.24 Los puntos de Brocard están en la circunferencia de Brocard',
      pagina: 68,
      temarioId: T,
      explicacion: String.raw`Como $\angle KA'O$ es recto, $KA' \parallel BC$ y las distancias de $K$ y de $A'$ a $BC$ son iguales. Igual con los otros lados; como las distancias de $K$ a los lados son proporcionales a los lados,
$$\frac{A'L}{LB} = \frac{B'M}{MC} = \frac{C'N}{NA},$$
y los triángulos rectángulos $BLA'$, $CMB'$, $ANC'$ son semejantes. De ahí que $BA'$, $CB'$, $AC'$ se cortan en $\Omega$.

Para ver que $\Omega$ está en la circunferencia de Brocard: $\angle\Omega A'O = \angle\Omega C'O$, así que $\Omega, O, A', C'$ son concíclicos, y la circunferencia por $O, A', C'$ es la de Brocard. Análogamente $\Omega'$ está en ella: es la intersección de $CA'$, $AB'$ y $BC'$.

El triángulo $\Omega O\Omega'$ es isósceles y su base $\Omega\Omega'$ es perpendicular al diámetro $OK$, porque los ángulos iguales $\Omega C'O$ y $OC'\Omega'$ subtienden arcos iguales $\Omega O$ y $O\Omega'$.`,
    },
    {
      id: 'c5-s25',
      titulo: '5.25 El primer triángulo de Brocard',
      pagina: 69,
      temarioId: T,
      explicacion: String.raw`Los ángulos $A'\Omega C'$ y $B'\Omega A'$ son iguales a los ángulos $B$ y $C$ del triángulo dado, y también a los ángulos $B'$ y $C'$ de $A'B'C'$. Por lo tanto **el primer triángulo de Brocard es semejante al triángulo dado**.

**Está en perspectiva con $ABC$**: las rectas $AA'$, $BB'$, $CC'$ concurren. Cada ángulo de la base de los triángulos isósceles semejantes $A'BC$, $B'CA$, $C'AB$ es el ángulo de Brocard $\omega$, y por Ceva trigonométrico
$$\frac{\operatorname{sen} BAA'}{\operatorname{sen} A'AC} = \frac{\operatorname{sen}(B-\omega)}{\operatorname{sen}(C-\omega)},\quad \frac{\operatorname{sen} CBB'}{\operatorname{sen} B'BA} = \frac{\operatorname{sen}(C-\omega)}{\operatorname{sen}(A-\omega)},\quad \frac{\operatorname{sen} ACC'}{\operatorname{sen} C'CB} = \frac{\operatorname{sen}(A-\omega)}{\operatorname{sen}(B-\omega)};$$
el producto da $1$. Por el teorema de Desargues, los puntos de intersección de los lados correspondientes son colineales.

**Punto de Steiner y punto de Tarry.** Las paralelas por los vértices a los lados correspondientes del primer triángulo de Brocard se cortan en un punto $S$ del circuncírculo: el **punto de Steiner**. El punto diametralmente opuesto es el **punto de Tarry**: allí concurren las perpendiculares por los vértices a los lados del primer triángulo de Brocard.

*Idea (Steiner):* si $AS \parallel B'C'$ y $BS \parallel C'A'$, entonces $\angle ASB = \angle B'C'A' = \angle ACB$, luego $S$ está en el circuncírculo; la paralela por $C$ a $A'B'$ también pasa por $S$. Lo de Tarry se prueba de forma semejante.`,
    },
    {
      id: 'c5-s26',
      titulo: '5.26 Segundo triángulo de Brocard',
      pagina: 70,
      temarioId: T,
      explicacion: String.raw`Prolónguense las simedianas hasta cortar el circuncírculo en $P$, $Q$, $R$. El vértice $A''$ del segundo triángulo de Brocard, que está en $AK$, es el pie de la perpendicular de $O$ a $AK$ (el ángulo $OA''K$ está inscrito en una semicircunferencia). Por tanto $A''$ es el punto medio de $AP$: **los vértices del segundo triángulo de Brocard bisecan las cuerdas del circuncírculo que contienen a las simedianas**.

Relaciones que se verifican fácilmente:
- **(a)** Los cinco puntos $B, T, C, O, A''$ son concíclicos, con $T$ la intersección de las tangentes al circuncírculo en $B$ y $C$; el centro de esa circunferencia es el punto medio de $OT$.
- **(b)** $\angle AA''B = \angle CA''A = 180^\circ - \angle BAC$.
- **(c)** La circunferencia por $A, B, A''$ es tangente a $CA$, y la que pasa por $C, A, A''$ es tangente a $AB$. Así, de las seis circunferencias usadas en 5.19, las dos tangentes a dos lados en un vértice común vuelven a cortarse en el vértice correspondiente del segundo triángulo de Brocard.`,
    },
    {
      id: 'c5-s27',
      titulo: '5.27 La primera circunferencia de Lemoine',
      pagina: 71,
      temarioId: T,
      explicacion: String.raw`Si por el punto simediano se trazan paralelas a los lados, los seis puntos donde cortan los lados están en una circunferencia: la **primera circunferencia de Lemoine**.

*Idea:* $AQ_2KP_3$ es un paralelogramo, así que $Q_2P_3$ es bisecado por $AK$; por 5.15, $Q_2P_3$ es antiparalela a $BC$, igual que $P_1Q_1$. Luego $P_1, Q_1, P_3, Q_2$ son concíclicos, y también $P_2, Q_2, P_1, Q_3$. Los ángulos $P_3Q_2A$ y $BP_1Q_3$ son iguales a $ACB$, así que $Q_2P_1Q_3P_3$ es un trapecio y sus vértices son concíclicos. Juntando, los seis puntos están en una circunferencia.

**Es concéntrica con la circunferencia de Brocard:** como $Q_2P_3$ es antiparalela a $BC$, es perpendicular a $AO$; la mediatriz de $Q_2P_3$ es paralela a $AO$ y biseca $KO$ en $N$. Análogamente $N$, centro de la circunferencia de Brocard, está en la mediatriz de $Q_3P_1$; así $N$ es también el centro de la primera de Lemoine.

Por triángulos semejantes y la propiedad de la simediana (5.15),
$$\frac{BQ_3}{Q_3P_2} = \frac{Q_2K}{KP_2} = \frac{c^2}{a^2},\qquad \frac{Q_3P_2}{P_2C} = \frac{a^2}{b^2},$$
de donde
$$Q_3P_2 = \frac{a^3}{a^2+b^2+c^2},\quad Q_1P_3 = \frac{b^3}{a^2+b^2+c^2},\quad Q_2P_1 = \frac{c^3}{a^2+b^2+c^2}.$$
Es decir, **las cuerdas que la primera circunferencia de Lemoine determina en los lados son proporcionales a los cubos de esos lados**.`,
    },
    {
      id: 'c5-s28',
      titulo: '5.28 La segunda circunferencia de Lemoine',
      pagina: 72,
      temarioId: T,
      explicacion: String.raw`Si en lugar de paralelas se trazan **antiparalelas** a los lados por el punto simediano, los seis puntos donde cortan los lados también son concíclicos: es la **segunda circunferencia de Lemoine**.

$K$ es el punto medio de cada uno de los segmentos $P_1Q_1$, $P_2Q_2$, $P_3Q_3$ (5.15). Por el antiparalelismo, cada uno de los triángulos $KQ_1P_3$, $KQ_2P_1$, $KQ_3P_2$ es isósceles. Por lo tanto los seis puntos están en una circunferencia de **centro $K$**.

Corta los lados en los extremos de tres diámetros, y su propiedad más interesante es que **las cuerdas que determina en los lados son proporcionales a los cosenos de los ángulos opuestos**; por eso se llama también **circunferencia de los cosenos**. A la primera se le suele llamar simplemente **circunferencia de Lemoine**.`,
    },
    {
      id: 'c5-ej5',
      titulo: 'Ejercicios (5.19–5.28)',
      pagina: 73,
      temarioId: T,
      explicacion: String.raw`Dieciséis ejercicios: las distancias de un vértice a los puntos de Brocard son proporcionales a los lados que se cortan en él; probar $\cot\omega = \dfrac{a^2+b^2+c^2}{4\Delta}$ y de ahí $\cot\omega = \cot A + \cot B + \cot C$; distancias del punto simediano a los lados en función de los lados y $\omega$; el primer triángulo de Brocard tiene el mismo centroide que el dado; congruencias y circunferencias de Brocard comunes con los triángulos $PQR$ de rayos de Brocard o de simedianas; completar la prueba del punto de Tarry; probar la propiedad de los cosenos y que hay infinitos triángulos con la misma circunferencia de los cosenos; semejanzas de $P_1P_2P_3$ y $Q_1Q_2Q_3$ con $ABC$; $4\rho_1^2 = \rho_2^2 + R^2$ para los radios de las dos de Lemoine y del circuncírculo; construir un triángulo dado un lado y un punto de Brocard; las **circunferencias de Tucker** (para $T$ en la recta $OK$, antiparalelas por puntos de $KA, KB, KC$) y que el circuncírculo y las dos de Lemoine son de Tucker; y dos más sobre circunferencias de Tucker y el punto simediano.`,
    },
  ],
};

export default cap05;
