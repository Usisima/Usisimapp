// Espacio de la barra de gestos (--safe-bottom) congelado mientras se escribe.
// Con el teclado abierto, Android agranda esa franja para sus propios botones y la devuelve a su
// tamaño al cerrarlo: la barra de la app subía de golpe y luego volvía a bajar. Aquí se mide
// env(safe-area-inset-bottom) con un elemento de prueba y solo se aplica cuando no hay un campo
// de texto activo (ni recién soltado, mientras el teclado termina de cerrarse).

const isField = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.matches('input:not([type=file]):not([type=checkbox]):not([type=radio]), textarea') || el.isContentEditable);

const probe = document.createElement('div');
probe.style.cssText = 'position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none';
document.documentElement.appendChild(probe);

let typing = isField(document.activeElement);
let timer = 0;

const apply = () => {
  if (!typing) document.documentElement.style.setProperty('--safe-bottom', `${probe.offsetHeight}px`);
};

apply();
new ResizeObserver(apply).observe(probe);

addEventListener('focusin', (e) => {
  if (!isField(e.target)) return;
  clearTimeout(timer);
  typing = true;
});
addEventListener('focusout', (e) => {
  if (!isField(e.target)) return;
  clearTimeout(timer);
  timer = window.setTimeout(() => { typing = isField(document.activeElement); apply(); }, 800);
});

// Al enfocar un campo, el navegador puede desplazar contenedores con overflow:hidden (la app, el
// documento) para dejarlo a la vista. Eso arrastraría el fondo y la barra inferior: se devuelven a 0.
// (Solo se desplaza de verdad .content y las hojas; esas no se tocan.)
document.addEventListener('scroll', (e) => {
  const t = e.target;
  if (t === document) { if (scrollY || scrollX) scrollTo(0, 0); return; }
  if (t instanceof HTMLElement && t.matches('.app, #root, body') && (t.scrollTop || t.scrollLeft)) {
    t.scrollTop = 0; t.scrollLeft = 0;
  }
}, { capture: true, passive: true });
