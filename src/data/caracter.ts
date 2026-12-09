// Carácter de cada matemático para sus modelos 3D: cómo reposan, saludan y reaccionan en su página
// (src/lib/hearthling/viewer.ts) y cómo pasean y conversan en el campus (src/pages/campus/).
// Criterio histórico: lo que se sabe de su personalidad (Newton gruñón, Erdős excéntrico y muy
// sociable, Riemann tímido…). Módulo aparte y pequeño: matematicos.json entra en la portada.
// Dueño: pagina-mate.

export type Temple = 'alegre' | 'serio' | 'timido' | 'excentrico' | 'grunon' | 'apasionado';
export interface Caracter {
  temple: Temple;
  energia: number;   // 0..1: cuánto pasea y se mueve
  sociable: number;  // 0..1: ganas de conversar y reunirse
  ensenar: number;   // 0..1: gusto por enseñar
  gestos: string[];  // nombres de animación favoritos
}

// Una fila por id: temple, energía, sociable, enseñar y gestos favoritos (separados por espacios).
// Los gestos son nombres de animación del pack de los matemáticos (ver core.ts).
type Fila = [Temple, number, number, number, string];
const T: Record<string, Fila> = {
  euler: ['alegre', .6, .8, 1, 'talk_generic emote_count emote_laugh promote'],
  ceva: ['serio', .4, .4, .5, 'idle_count talk_consideration emote_toolinspection'],
  menelao: ['serio', .4, .4, .6, 'emote_watch_upward talk_consideration idle_count'],
  thales: ['excentrico', .5, .7, .8, 'emote_watch_upward talk_generic idle_look_around'],
  pappus: ['serio', .4, .5, .8, 'talk_generic idle_count talk_consideration'],
  desargues: ['excentrico', .5, .4, .6, 'emote_toolinspection talk_exclamation idle_count'],
  pitagoras: ['excentrico', .5, .7, .9, 'talk_generic emote_count emote_watch_upward talk_exclamation'],
  euclides: ['serio', .3, .5, 1, 'talk_generic idle_count talk_no_think'],
  arquimedes: ['apasionado', .7, .4, .5, 'emote_toolinspection talk_exclamation emote_fistpump emote_count'],
  hipatia: ['apasionado', .6, .8, 1, 'talk_generic talk_exclamation emote_watch_upward emote_proud'],
  fibonacci: ['alegre', .7, .7, .8, 'emote_count idle_count talk_generic emote_applaud'],
  descartes: ['serio', .3, .3, .5, 'talk_consideration idle_warm_hands talk_no_think emote_count'],
  pascal: ['apasionado', .4, .3, .5, 'talk_consideration emote_concerned talk_exclamation emote_toolinspection'],
  newton: ['grunon', .3, .1, .3, 'talk_no_think emote_reservation talk_exclamation_irritated emote_watch_upward'],
  leibniz: ['alegre', .8, .9, .6, 'talk_generic talk_exclamation emote_count emote_proud'],
  gauss: ['serio', .2, .2, .3, 'talk_consideration emote_watch_upward talk_no_think idle_count'],
  ramanujan: ['timido', .3, .3, .4, 'talk_consideration idle_count emote_relieved idle_warm_hands'],
  noether: ['alegre', .7, .9, 1, 'talk_generic emote_laugh talk_exclamation emote_count'],
  galileo: ['apasionado', .7, .7, .8, 'emote_watch_upward talk_exclamation emote_toolinspection talk_no'],
  fermat: ['timido', .3, .3, .1, 'talk_consideration emote_count talk_idontknow'],
  lagrange: ['serio', .3, .4, .7, 'talk_consideration idle_count talk_yes_think'],
  laplace: ['serio', .5, .6, .5, 'emote_watch_upward emote_proud talk_no_think'],
  cauchy: ['grunon', .6, .3, .6, 'talk_exclamation_irritated talk_no emote_count talk_generic'],
  galois: ['apasionado', .9, .5, .4, 'emote_shout talk_exclamation_irritated emote_fistpump emote_roar'],
  riemann: ['timido', .2, .2, .4, 'talk_consideration idle_warm_hands emote_concerned idle_count'],
  cantor: ['apasionado', .5, .5, .6, 'talk_exclamation emote_watch_upward talk_consideration emote_concerned'],
  hilbert: ['alegre', .7, .8, 1, 'talk_exclamation emote_dance_shuffle talk_generic emote_proud'],
  poincare: ['excentrico', .5, .5, .7, 'talk_consideration idle_look_around emote_watch_upward talk_generic'],
  'ada-lovelace': ['apasionado', .6, .6, .6, 'emote_toolinspection talk_exclamation emote_count emote_watch_upward'],
  turing: ['excentrico', .8, .3, .5, 'emote_toolinspection talk_consideration idle_count emote_watch'],
  godel: ['timido', .1, .1, .2, 'talk_consideration emote_concerned idle_warm_hands talk_no_think'],
  'von-neumann': ['alegre', .7, .9, .6, 'talk_generic emote_laugh talk_exclamation emote_count'],
  'al-juarismi': ['serio', .4, .5, .9, 'emote_count talk_generic idle_count emote_complete'],
  'johann-bernoulli': ['grunon', .6, .4, .7, 'talk_exclamation_irritated emote_proud talk_no emote_roar'],
  'sophie-germain': ['timido', .4, .3, .4, 'talk_consideration emote_count idle_warm_hands'],
  fourier: ['serio', .5, .5, .7, 'idle_warm_hands talk_generic emote_browwipe'],
  abel: ['timido', .3, .4, .3, 'idle_warm_hands emote_concerned talk_consideration'],
  lobachevski: ['serio', .5, .4, .8, 'talk_generic emote_count talk_no_think'],
  kovalevskaya: ['apasionado', .6, .7, .8, 'talk_exclamation emote_proud emote_count talk_generic'],
  boole: ['serio', .4, .5, .9, 'talk_yes_think talk_no_think emote_count talk_generic'],
  hardy: ['excentrico', .6, .4, .7, 'emote_watch_upward talk_no_quick emote_applaud talk_consideration'],
  erdos: ['excentrico', .9, 1, .9, 'talk_generic emote_laugh talk_question emote_dance_themonkey emote_count'],
  kolmogorov: ['serio', .7, .6, .9, 'talk_generic emote_count emote_watch_upward'],
  'omar-jayam': ['alegre', .4, .6, .5, 'emote_watch_upward talk_consideration emote_laugh'],
  brahmagupta: ['serio', .4, .5, .8, 'emote_count idle_count talk_generic'],
  diofanto: ['serio', .3, .3, .6, 'emote_count idle_count talk_consideration'],
  huygens: ['serio', .5, .5, .5, 'emote_toolinspection emote_watch emote_watch_upward'],
  weierstrass: ['serio', .3, .5, 1, 'talk_generic talk_no_think idle_count'],
  kepler: ['apasionado', .5, .5, .6, 'emote_watch_upward talk_exclamation emote_count emote_concerned'],
  cardano: ['excentrico', .7, .6, .5, 'emote_count talk_exclamation emote_laugh emote_shout'],
  viete: ['serio', .4, .4, .5, 'emote_count talk_consideration idle_count'],
  'jacob-bernoulli': ['grunon', .4, .3, .7, 'talk_no talk_exclamation_irritated emote_count'],
  agnesi: ['timido', .3, .4, .8, 'talk_consideration talk_generic emote_concerned'],
  'du-chatelet': ['apasionado', .8, .9, .6, 'talk_exclamation emote_proud emote_count emote_laugh'],
  'd-alembert': ['alegre', .6, .8, .6, 'talk_generic emote_laugh talk_exclamation'],
  legendre: ['serio', .4, .4, .6, 'talk_no_think emote_count idle_count'],
  mobius: ['timido', .3, .3, .6, 'talk_consideration emote_toolinspection idle_count'],
  jacobi: ['apasionado', .7, .6, .9, 'talk_exclamation talk_generic emote_proud'],
  dirichlet: ['timido', .3, .4, .8, 'talk_consideration idle_count talk_yes_think'],
  hamilton: ['apasionado', .5, .5, .6, 'talk_exclamation emote_toolinspection emote_watch_upward'],
  dedekind: ['timido', .3, .3, .6, 'talk_consideration idle_count emote_complete'],
  klein: ['serio', .7, .7, .9, 'talk_generic emote_proud talk_exclamation'],
  minkowski: ['alegre', .6, .7, .8, 'talk_generic emote_watch_upward emote_laugh'],
  apolonio: ['serio', .4, .4, .6, 'idle_count talk_consideration emote_complete'],
  eratostenes: ['alegre', .6, .6, .8, 'emote_watch_upward emote_count talk_generic'],
  heron: ['excentrico', .6, .5, .7, 'emote_toolinspection talk_generic emote_count'],
  aryabhata: ['serio', .4, .5, .7, 'emote_watch_upward emote_count talk_generic'],
  bhaskara: ['alegre', .5, .6, .9, 'talk_generic emote_count emote_applaud'],
  'liu-hui': ['serio', .4, .4, .8, 'idle_count talk_generic emote_count'],
  napier: ['excentrico', .5, .3, .4, 'emote_toolinspection idle_count talk_exclamation'],
  mersenne: ['alegre', .6, 1, .6, 'talk_generic talk_question emote_count talk_exclamation'],
  wallis: ['grunon', .5, .5, .6, 'talk_no talk_exclamation_irritated emote_count'],
  'de-moivre': ['timido', .4, .4, .6, 'idle_count emote_count yawn'],
  lambert: ['excentrico', .6, .3, .5, 'emote_watch_upward talk_exclamation emote_toolinspection'],
  monge: ['apasionado', .8, .7, 1, 'talk_generic talk_exclamation emote_fistpump'],
  poncelet: ['serio', .5, .3, .6, 'talk_consideration emote_count idle_warm_hands'],
  chebyshov: ['serio', .5, .4, .9, 'emote_toolinspection talk_generic idle_count'],
  cayley: ['alegre', .6, .6, .6, 'talk_generic emote_count emote_watch_upward'],
  sylvester: ['apasionado', .7, .6, .8, 'talk_exclamation emote_shout talk_generic'],
  lie: ['apasionado', .7, .6, .7, 'talk_exclamation emote_fistpump emote_concerned'],
  somerville: ['alegre', .5, .7, .8, 'talk_generic emote_watch_upward emote_applaud'],
  banach: ['alegre', .6, 1, .8, 'talk_generic emote_laugh talk_exclamation emote_count'],
  'julia-robinson': ['timido', .4, .4, .6, 'talk_consideration emote_count emote_relieved'],
  poisson: ['alegre', .6, .6, .8, 'talk_generic emote_count talk_exclamation'],
  ptolomeo: ['serio', .3, .4, .7, 'emote_watch_upward idle_count talk_generic'],
  'mittag-leffler': ['alegre', .7, .9, .7, 'talk_generic emote_applaud emote_proud'],
  'daniel-bernoulli': ['alegre', .6, .6, .7, 'talk_generic emote_toolinspection emote_laugh'],
  carnot: ['serio', .7, .5, .6, 'talk_generic emote_proud emote_count'],
  halley: ['alegre', .7, .7, .6, 'emote_watch_upward talk_exclamation emote_laugh'],
  weyl: ['serio', .5, .5, .7, 'talk_consideration emote_watch_upward talk_generic'],
  cavalieri: ['timido', .3, .3, .6, 'idle_count talk_consideration emote_concerned'],
  kronecker: ['grunon', .6, .6, .7, 'talk_no talk_exclamation_irritated emote_count'],
  lindemann: ['serio', .4, .4, .7, 'emote_complete talk_consideration idle_count'],
  hurwitz: ['timido', .3, .4, .8, 'talk_consideration talk_generic idle_count'],
  'de-morgan': ['excentrico', .6, .6, .9, 'talk_generic emote_laugh talk_question'],
  plucker: ['serio', .4, .3, .6, 'emote_toolinspection talk_consideration idle_count'],
  hiparco: ['serio', .4, .3, .6, 'emote_watch_upward emote_count idle_count'],
  eudoxo: ['serio', .5, .5, .8, 'emote_watch_upward talk_generic idle_count'],
  'abu-kamil': ['serio', .4, .4, .7, 'emote_count talk_generic idle_count'],
  lucas: ['alegre', .6, .6, .7, 'emote_count talk_generic emote_laugh'],
  barrow: ['grunon', .6, .3, .7, 'talk_no emote_reservation talk_generic'],
  'l-hopital': ['alegre', .5, .7, .5, 'emote_applaud talk_question emote_proud'],
  littlewood: ['excentrico', .6, .4, .6, 'emote_laugh talk_consideration emote_dance_shuffle'],
  kummer: ['alegre', .6, .7, .9, 'talk_generic emote_laugh emote_count'],
  babbage: ['grunon', .7, .5, .4, 'emote_toolinspection talk_exclamation_irritated emote_count talk_no'],
  fejer: ['alegre', .6, .8, .9, 'talk_generic emote_laugh emote_applaud'],
  ulam: ['excentrico', .6, .8, .6, 'talk_question emote_laugh idle_look_around'],
  ostrogradski: ['apasionado', .6, .5, .8, 'talk_exclamation talk_generic emote_proud'],
  markov: ['grunon', .6, .4, .7, 'talk_no talk_exclamation_irritated emote_count'],
  bombelli: ['serio', .5, .4, .6, 'emote_count emote_toolinspection talk_consideration'],
  clairaut: ['alegre', .7, .8, .6, 'talk_generic emote_watch_upward emote_laugh'],
  tarski: ['apasionado', .7, .6, .8, 'talk_exclamation talk_generic talk_no_quick'],
  tartaglia: ['grunon', .5, .3, .5, 'talk_exclamation_irritated talk_no emote_shout emote_count'],
};

/** Para quien no está en la tabla (un matemático nuevo aún sin carácter) */
const POR_DEFECTO: Fila = ['serio', .5, .5, .6, 'idle_look_around talk_consideration emote_count'];

const cache = new Map<string, Caracter>();
/** Carácter de un matemático por su id; siempre devuelve algo (valores por defecto si no hay datos). */
export function caracterDe(id: string): Caracter {
  let c = cache.get(id);
  if (!c) {
    const [temple, energia, sociable, ensenar, gestos] = T[id] ?? POR_DEFECTO;
    c = { temple, energia, sociable, ensenar, gestos: gestos.split(' ') };
    cache.set(id, c);
  }
  return c;
}
