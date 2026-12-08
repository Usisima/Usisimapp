import type { ContenidoMateria } from '../tipos';

// Cálculo Diferencial e Integral I. Ejemplo mínimo del formato (ver ../tipos.ts); el agente
// contenido-materias lo completará con la transcripción de las notas de demostraciones.
const contenido: ContenidoMateria = {
  temas: [
    {
      id: 'lim-suc',
      titulo: 'Límite de sucesiones',
      unidad: '4',
      items: [
        {
          id: 'lim-suc.1',
          tipo: 'demostracion',
          titulo: 'Unicidad del límite',
          enunciado: String.raw`Si una sucesión $(a_n)$ converge a $L$ y también a $M$, entonces $L = M$.`,
          solucion: String.raw`Supongamos que $L \neq M$ y tomemos $\varepsilon = \frac{|L - M|}{2} > 0$.

Como $a_n \to L$, existe $N_1$ tal que $|a_n - L| < \varepsilon$ para todo $n \ge N_1$; como $a_n \to M$, existe $N_2$ tal que $|a_n - M| < \varepsilon$ para todo $n \ge N_2$.

Para $n = \max\{N_1, N_2\}$, por la desigualdad del triángulo,
$$|L - M| \le |L - a_n| + |a_n - M| < 2\varepsilon = |L - M|,$$
lo cual es imposible. Por lo tanto $L = M$. ∎`,
        },
        {
          id: 'lim-suc.2',
          tipo: 'ejercicio',
          titulo: 'El límite de 1/n',
          enunciado: String.raw`Demuestra, con la definición de límite, que $\displaystyle\lim_{n\to\infty} \frac{1}{n} = 0$.`,
          nota: String.raw`> Usa la **propiedad arquimediana**: para todo $x > 0$ hay un natural $N$ con $N > x$.`,
          solucion: String.raw`Sea $\varepsilon > 0$. Por la propiedad arquimediana existe $N \in \mathbb{N}$ con $N > \frac{1}{\varepsilon}$.

Si $n \ge N$, entonces
$$\left|\frac{1}{n} - 0\right| = \frac{1}{n} \le \frac{1}{N} < \varepsilon.$$

Como $\varepsilon$ fue arbitrario, $\frac{1}{n} \to 0$. ∎`,
        },
      ],
    },
  ],
};

export default contenido;
