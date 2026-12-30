// A palavra que se afunda no café.
const lim = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a))), sm = x => x * x * (3 - 2 * x);
const LINHA = .745; // onde o vidro corta o café, em parte da altura da imagem
export function criarMar(raiz) {
  const $ = q => raiz.querySelector(q), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const fa = $('#fa'), fb = $('#fb'), corte = $('#corte'); let c = null, H = 0, raf = 0, ligado = null;
  const poe = (e, o, x, y, r = 0) => { e.style.opacity = o; e.style.visibility = o < .01 ? 'hidden' : 'visible'; e.style.transform = `translate3d(${x}px,${y}px,0) rotate(${r}deg)` };
  function quadro(t) {
    raf = 0; if (!c || !c.naVista) { mostra(false); return }
    mostra(true); const W = raiz.clientWidth, pe = W <= 820 || W <= H, s = t / 1000, p = c.f / (c.n - 1), alt = c.h * c.s, topo = H - alt, linha = topo + alt * LINHA;
    const h = fa.offsetHeight, y0 = Math.max(topo, 0) + alt * .10, desce = sm(lim(p, .20, .50)), y = y0 + (linha + (H - linha) * .5 - h * .5 - y0) * desce + c.dy, some = 1 - sm(lim(p, .54, .64));
    poe(fa, some, 0, y); corte.style.top = linha + c.dy + 'px'; poe(fb, some, 0, y - linha - c.dy);
    if (!calmo && !document.hidden) raf = requestAnimationFrame(quadro);
  }
  function mostra(v) { if (v === ligado) return; ligado = v; if (!v) for (const e of [fa, fb]) e.style.visibility = 'hidden' }
  document.addEventListener('visibilitychange', () => { if (!raf) raf = requestAnimationFrame(quadro) });
  return { situar(cenas, a) { c = cenas.find(q => q.nome === 'mar'); H = a; if (!raf && (c.naVista || ligado)) raf = requestAnimationFrame(quadro) } };
}
