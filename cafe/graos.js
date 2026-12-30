// Grãos pequenos que caem do grão aberto para dentro do copo, com gravidade, e a sombra no chão.
export function criarGraos(cv, { base = 'img/' } = {}) {
  const g = cv.getContext('2d'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const Q = []; let mini, longe, D = 1, W = 0, H = 0, cena = null, copo = null, filtro = null, teve = false, conta = 0, antes = 0, raf = 0;
  const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const abre = async u => { const i = new Image(); i.src = base + u; await i.decode(); return i };
  Promise.all([abre('mini.webp'), abre('mini-d.webp')]).then(([a, b]) => { mini = a; longe = b; anda() }).catch(() => {});
  function medir() { D = Math.min(devicePixelRatio || 1, 1.25); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; anda() }
  function nasce(x, y, u, passo) {
    const z = Math.random();
    Q.push({ x: x + (Math.random() - .5) * passo, y, vx: (Math.random() - .5) * u * .34, vy: -u * (.05 + Math.random() * .4), a: Math.random() * 6.3, va: (Math.random() - .5) * 7, s: u * (.045 + .06 * z * z), z, v: (Math.random() - .5) * 6 });
  }
  function mancha(x, y, rx, achata, forca) { // sombra suave, sem filtros: o Safari não os tem
    if (forca < .01) return;
    g.save(); g.translate(x, y); g.scale(1, achata); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    q.addColorStop(0, `rgba(74,42,24,${forca})`); q.addColorStop(.55, `rgba(74,42,24,${forca * .43})`); q.addColorStop(1, 'rgba(74,42,24,0)');
    g.fillStyle = q; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
  }
  function quadro(t) {
    raf = 0; const dt = Math.min(.05, (t - (antes || t - 16)) / 1000), s = t / 1000; antes = t;
    if (cv.clientWidth !== W || cv.clientHeight !== H) medir();
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    const ver = cena && cena.naVista;
    if (ver) {
      const [x, y, w, h] = cena.r, u = h * .98, cx = x + w / 2, topo = y + cena.dy, p = cena.abre ?? cena.f / (cena.n - 1);
      if (mini && !calmo) {
        conta += dt * (p > .1 && topo + h > 0 ? 24 * Math.min(1, p * 1.5) : 0);
        while (conta > 1) { conta--; nasce(cx, topo + h * (.86 - .30 * Math.random() * p), u, u * .10 * (.4 + p)) }
      }
    }
    if (filtro && filtro.naVista) { // sombra do jarro: some quando ele levanta
      const e = H / filtro.h, y = 1095 * e + filtro.dy; mancha(W / 2 - 4 * e, y, 330 * e, .10, .34 * lim((29 - filtro.f / filtro.m) / 5));
    }
    // Ao chegar ao copo desaparecem: a partir daí são os grãos da própria cena do copo.
    const fim = copo && copo.naVista ? copo.r[1] + copo.dy : H + 80;
    for (let i = Q.length; i--;) {
      const q = Q[i], u = q.s / .07; q.vy += u * 2.1 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt;
      if (q.y > fim + 70) { Q.splice(i, 1); continue }
      const m = q.z > .88 ? longe : mini, l = q.s * .62 * (.55 + .45 * Math.abs(Math.cos(s * q.v + q.a)));
      g.save(); g.globalAlpha = lim(1 - (q.y - fim) / 70); g.translate(q.x, q.y); g.rotate(q.a); g.drawImage(m, -l / 2, -q.s / 2, l, q.s); g.restore();
    }
    // Tela vazia escondida: não custa nada ao navegador.
    cv.style.visibility = Q.length || filtro && filtro.naVista ? '' : 'hidden';
    if (ver && !calmo && (cena.abre ?? cena.f / cena.m - 1) > 0 || Q.length) anda(); else antes = 0;
  }
  function anda() { if (!raf && !document.hidden) raf = requestAnimationFrame(quadro) }
  addEventListener('resize', medir); document.addEventListener('visibilitychange', () => { antes = 0; anda() }); medir();
  return { situar(cenas) { cena = cenas.find(c => c.nome === 'grao'); copo = cenas.find(c => c.nome === 'copo'); filtro = cenas.find(c => c.nome === 'filtro'); const v = cena.naVista || filtro?.naVista; if (v || teve || Q.length) anda(); teve = v }, quantos: () => Q.length };
}
