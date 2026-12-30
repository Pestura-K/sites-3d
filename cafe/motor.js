// Motor de cenas ao rolar: mostra sequências de imagens ao ritmo do scroll. Sem dependências.
// Uso e limites em LEIA-ME.md.

const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const MB = 1048576;
// Ordem salteada: primeiro 1 em cada 8 imagens, depois 4, 2 e todas. Rolar depressa encontra sempre uma próxima.
const passe = (i, n) => i % 8 === 0 || i === n - 1 ? 0 : i % 4 === 0 ? 1 : i % 2 === 0 ? 2 : 3;
// Uma imagem de cada vez, com uma folga pelo meio, para não prender o rolar.
const folga = () => new Promise(ok => setTimeout(ok));
function octetos(b64) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(b64);
  const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u;
}
// Cada imagem do pacote fica pronta assim que chega, sem esperar pelo ficheiro inteiro.
async function lerPacote(r, imagem, contar) {
  const lei = r.body.getReader(), dec = new TextDecoder(), um = /"(\d+)":\s*"([^"]*)"/g; let partes = [];
  for (;;) {
    const { done, value } = await lei.read();
    if (value) { contar(value.length * .76); partes.push(dec.decode(value, { stream: true })) } // o servidor comprime o texto de volta
    if (done || value.includes(34)) { // 34 é a aspa que fecha uma imagem
      let txt = partes.join(''), fim = 0, m; um.lastIndex = 0;
      while ((m = um.exec(txt))) { fim = um.lastIndex; imagem(+m[1], new Blob([octetos(m[2])], { type: 'image/webp' })); await folga() }
      partes = [txt.slice(fim)];
    }
    if (done) return;
  }
}
const NIVEIS = {
  cheio: { ate: 3, pedidos: 3, longe: 1, tam: 'g' },
  medio: { ate: 3, pedidos: 2, longe: 1, tam: 'p' },
  lento: { ate: 2, pedidos: 2, longe: 1, tam: 'p' },
  poupar: { ate: 1, pedidos: 1, longe: 1, tam: 'p' },
};

export function criarMotor(raiz, op) {
  const { cenas: dados, base = '', suavizar = 90, aoMudar, aoDesenhar } = op;
  const canvas = raiz.querySelector('#cenas'), ctx = canvas.getContext('2d');
  const rede = navigator.connection || {};
  const calmo = op.calmo ?? matchMedia('(prefers-reduced-motion:reduce)').matches;
  const telemovel = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820;
  const chromium = 'userAgentData' in navigator || !!window.chrome;
  const memoria = (op.memoria ?? (telemovel ? (navigator.deviceMemory <= 3 ? 56 : 96) : navigator.deviceMemory <= 4 ? 128 : 224)) * MB;
  let nivel = op.nivel ?? (rede.saveData || /2g/.test(rede.effectiveType || '') ? 'poupar' : rede.effectiveType === '3g' ? 'lento' : 'cheio');

  const cenas = [...raiz.querySelectorAll('section[data-cena]')].map((el, i) => {
    const nome = el.dataset.cena, d = dados[nome];
    if (!d) throw new Error(`Motor: a cena "${nome}" não está em cenas.js`);
    return {
      el, i, nome, ...d, x: +(el.dataset.x || .5), xt: +(el.dataset.xTelemovel || .5), y: +(el.dataset.y || .5),
      altura: +(el.dataset.altura || .9), larg: +(el.dataset.largura || 1), largT: +(el.dataset.larguraTelemovel || el.dataset.largura || 1), alto: el.dataset.encaixe === 'alto', topo: el.dataset.encaixe === 'topo', fica: 'fica' in el.dataset, fundo: el.dataset.encaixe === 'fundo', parada: +(el.dataset.parada || .6), antes: +(el.dataset.antes || .5), inicio: +(el.dataset.inicio || 0), esbate: +(el.dataset.esbate || 0), parede: 'parede' in el.dataset, costura: 'costura' in el.dataset, m: d.m || 1,
      gira: +(el.dataset.gira || 0), fase: 0, ritmo: (el.dataset.ritmo || '0:0,1:1').split(',').map(q => q.split(':').map(Number)),
      tam: null, blobs: Array(d.n).fill(null), falhas: Array(d.n).fill(0), pedida: Array(d.n).fill(false),
      bmp: new Map(), abrir: new Set(), reserva: null, fina: null, p: -1, f: 0,
    };
  });

  let W = 0, H = 0, escala = 1, corte = 1, topo = 0, fim = 1;
  let y = 0, alvo = 0, sentido = 1, assente = 1, ultimo = 0, raf = 0, visivel = true, morto = false, sujo = true;
  let adianta = false, atual = 0, usados = 0, emCurso = 0, abertas = 0, lentos = 0, medidos = 0, mistura = op.mistura ?? false;
  const conta = { bytes: 0, pedidos: 0, falhas: 0, quadros: 0, primeira: 0, maxMemoria: 0 };

  /* ---------- Medidas: só ao abrir e ao mudar de tamanho, nunca durante o rolar ---------- */
  function medir() {
    const l = raiz.clientWidth, a = canvas.clientHeight;
    topo = raiz.getBoundingClientRect().top + scrollY;
    fim = Math.max(1, raiz.offsetHeight - innerHeight);
    for (const c of cenas) { c.ini = c.el.offsetTop; c.alt = c.el.offsetHeight }
    W = l; H = a;
    for (const c of cenas) {
      const pe = l <= 820 || l <= a, s = c.alto ? H / c.h : c.fundo ? Math.max(W / c.w, H * (pe ? .70 : .92) / c.h) : c.topo ? Math.min(H * (pe ? .70 : .84), W * (pe ? 1.32 : .54)) / c.h : Math.min(H * c.altura * (pe ? .7 : 1) / c.h, W * (pe ? c.largT : c.larg) / c.w);
      const px = pe ? c.xt : c.x;
      c.r = [W * px - c.w * s / 2 + c.corte[0] * s, (c.alto || c.topo ? 0 : c.fundo ? H - c.h * s : H * c.y - c.h * s / 2) + c.corte[1] * s, c.corte[2] * s, c.corte[3] * s]; c.s = s;
    }
    // Mais pontos do que a imagem tem só gastam bateria.
    const util = Math.max(...cenas.map(c => c.g[0] / c.r[2])) * 1.25;
    escala = Math.max(1, Math.min(devicePixelRatio || 1, 2, util) * corte); // nunca abaixo de 1: ficaria desfocado
    const w = Math.round(W * escala), h = Math.round(H * escala);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    ler(); acordar(true);
  }
  function ler() {
    const n = lim(scrollY - topo, 0, fim);
    if (n !== alvo) { sentido = n > alvo ? 1 : -1; alvo = n }
  }

  /* ---------- Descarregar: guarda as imagens comprimidas, que ocupam pouco ---------- */
  const paradaDe = c => Math.round(c.parada * (c.n - 1));
  function escolher() {
    const N = NIVEIS[nivel], ca = cenas[atual], pronta = ca.blobs.every((b, i) => b || passe(i, ca.n) > N.ate); let melhor = null, custo = Infinity;
    for (const c of cenas) {
      const d = c.i - atual, longe = Math.abs(d);
      if (longe > N.longe) continue;
      for (let i = 0; i < c.n; i++) {
        if (c.pedida[i] || c.falhas[i] > 2) continue;
        const p = passe(i, c.n);
        if (calmo ? i !== paradaDe(c) : p > N.ate) continue;
        if (d && p > 1 && !(d === sentido && (adianta || pronta))) continue; // o detalhe da vizinha espera que a cena atual esteja completa ou a pessoa já vá a caminho
        // Cena atual primeiro; a base da seguinte passa à frente do detalhe da atual.
        const k = (d === 0 ? (p ? p + 1 : 0) : d === sentido ? (p ? p + 5 : 1) : longe === 1 ? (p ? p + 9 : 1.5) : 10 + longe * 4 + p)
          + Math.abs(i - c.f) / c.n * .4;
        if (k < custo) { custo = k; melhor = [c, i] }
      }
    }
    return melhor;
  }
  // Uma imagem leve de cada cena seguinte, logo no início: mesmo numa rede má nenhuma cena aparece vazia.
  let pediuReservas = false, primeiro = true;
  async function reservas() {
    if (pediuReservas || calmo) return; pediuReservas = true;
    await Promise.all(cenas.map(async c => {
      if (c.i === atual || c.blobs.some(Boolean)) return;
      try {
        const r = await fetch(`${base}${c.nome}/reserva.webp`); if (!r.ok) return;
        const b = await descodificar(await r.blob()); if (morto) return b.close();
        c.reserva = b; if (c.naVista) acordar(true);
      } catch { /* a cena carrega depois pelo caminho normal */ }
    }));
  }
  let janela = { t: 0, b: 0 }, boas = 0; const vivos = new Set();
  function descarregar() {
    while (!morto && visivel && emCurso < (primeiro ? 1 : NIVEIS[nivel].pedidos)) {
      const m = escolher(); if (!m) return;
      const [c, i] = m; if (!c.tam) c.tam = tamanho(c);
      // A primeira imagem é um ficheiro solto; as outras vêm em pacotes de 6 do mesmo passe.
      const k = i ? c.pacotes.findIndex(q => q.includes(i)) : -1, grupo = i ? c.pacotes[k] : [0];
      for (const j of grupo) c.pedida[j] = true;
      if (!emCurso++) janela = { t: performance.now(), b: 0 };
      conta.pedidos++; const corta = new AbortController(), ped = { c, corta }; vivos.add(ped);
      const prioridade = c.i === atual && passe(i, c.n) === 0 ? 'high' : 'low', url = `${base}${c.nome}/${c.tam}-${i ? k + '.json' : 'inicio.webp'}`;
      (async () => {
        if (i) { await abrirPacote(url, c, corta, prioridade); if (!morto && grupo.some(j => !c.blobs[j])) throw 'incompleto' }
        else {
          const r = await fetch(url, { signal: corta.signal, priority: prioridade }); if (!r.ok) throw r.status;
          const t = performance.now(), b = await r.blob(); if (morto) return;
          contar(b.size); guardar(c, 0, b); if (primeiro) await arranque(b.size, performance.now() - t);
        }
        if (!primeiro) avaliar();
      })()
        .catch(() => {
          if (corta.signal.aborted) { for (const j of grupo) c.pedida[j] = !!c.blobs[j]; return }
          conta.falhas++; const v = c.falhas[i] + 1; for (const j of grupo) c.falhas[j] = v; setTimeout(() => { for (const j of grupo) c.pedida[j] = !!c.blobs[j]; descarregar() }, 600 * v * v);
        })
        .finally(() => { emCurso--; vivos.delete(ped); descarregar() });
    }
  }
  // Ao mudar de cena, larga o que ainda vinha a caminho para a cena que ficou para trás.
  function largarAtrasados() { for (const { c, corta } of vivos) if (c.i !== atual && c.i !== atual + sentido && !c.naVista) corta.abort() }
  function guardar(c, i, b) { if (!c.blobs[i]) { c.blobs[i] = b; planear() } }
  const contar = n => { conta.bytes += n; janela.b += n };
  async function abrirPacote(url, c, corta, prioridade) {
    const r = await fetch(url, { signal: corta.signal, priority: prioridade }); if (!r.ok) throw r.status;
    await lerPacote(r, (i, b) => { if (!morto) guardar(c, i, b) }, contar);
  }
  // O tamanho fica fixo por cena: misturar os dois faria a nitidez piscar.
  function tamanho(c) {
    const precisa = c.r[2] * Math.min(devicePixelRatio || 1, 2);
    return NIVEIS[nivel].tam === 'p' || precisa <= dados[c.nome].p[0] * 1.1 ? 'p' : 'g';
  }
  // A primeira imagem vai sozinha: aparece mais cedo e mostra logo se a rede é fraca.
  async function arranque(bytes, ms) {
    const mbit = bytes * 8 / 1000 / Math.max(ms, 1);
    if (!op.nivel && nivel === 'cheio' && mbit < 15) nivel = mbit < .5 ? 'poupar' : mbit < 2 ? 'lento' : 'medio';
    planear(); const r = reservas(); if (nivel === 'lento' || nivel === 'poupar') await r;
    for (const c of cenas) if (c.pedida.filter(Boolean).length < 2) c.tam = null; // com a rede já medida, escolhe outra vez o tamanho
    primeiro = false; janela = { t: performance.now(), b: 0 };
  }
  function avaliar() {
    if (op.nivel || rede.saveData) return;
    const s = (performance.now() - janela.t) / 1000; if (janela.b < 12e4 && s < 2.5) return;
    const mbit = janela.b * 8 / 1e6 / s;
    // Baixa logo, mas só sobe depois de três medidas boas seguidas.
    boas = mbit > (nivel === 'medio' ? 18 : 3) ? boas + 1 : 0;
    if (mbit < .5) nivel = 'poupar'; else if (mbit < 2) nivel = 'lento'; else if (boas > 2) { nivel = nivel === 'medio' || mbit > 18 ? 'cheio' : 'medio'; boas = 0 } else if (nivel === 'cheio' && mbit < 12) nivel = 'medio';
    janela = { t: performance.now(), b: 0 };
  }

  /* ---------- Abrir: só ficam abertas as imagens à volta do ponto atual, dentro do limite de memória ---------- */
  async function descodificar(b) {
    if (chromium && op.abrir !== 'imagem') return createImageBitmap(b);
    // No Safari e no Firefox, este caminho é o que não prende a página.
    const u = URL.createObjectURL(b), im = new Image(); im.decoding = 'async'; im.src = u;
    try { await im.decode(); return await createImageBitmap(im) } finally { URL.revokeObjectURL(u) }
  }
  const peso = c => { const t = dados[c.nome][c.tam || 'g']; return t[0] * t[1] * 4 };
  let veloz = 0; // imagens por quadro
  function lista() {
    const L = [], c = cenas[atual]; if (!c) return L;
    const v = cenas[atual + sentido], f = Math.round(c.f), junta = (s, i) => { if (i >= 0 && i < s.n) L.push([s, i]) };
    if (calmo) { for (const s of [c, cenas[atual + 1], cenas[atual - 1]]) if (s) junta(s, paradaDe(s)); return L }
    // A rolar depressa abre primeiro 1 em cada 2 ou 4: chegam a tempo e o movimento fica regular.
    const st = veloz > 2.5 ? 4 : veloz > 1.2 ? 2 : 1, frente = (s, a, b) => { if (st > 1) for (let i = a; i <= b; i++) if ((f + i * sentido) % st === 0) junta(s, f + i * sentido); for (let i = a; i <= b; i++) junta(s, f + i * sentido) };
    if (st === 1) { junta(c, Math.floor(c.f)); junta(c, Math.ceil(c.f)) }
    for (const s of cenas) if (s !== c && s.naVista) { junta(s, Math.floor(s.f)); junta(s, Math.ceil(s.f)) }
    if (c.gira && c.f < c.gira) for (let i = 0; i <= 8; i++) junta(c, (f + i) % c.gira); // a volta não tem fim
    frente(c, 0, st > 1 ? 12 : 4);
    for (let i = 0; i < c.n; i++) if (passe(i, c.n) === 0) L.push([c, i]);
    if (v) junta(v, sentido > 0 ? 0 : v.n - 1);
    frente(c, 5, 20);
    for (let i = 1; i <= 4; i++) junta(c, f - i * sentido);
    if (v) for (let i = 1; i <= 8; i++) junta(v, sentido > 0 ? i : v.n - 1 - i);
    for (let i = 21; i < c.n; i++) junta(c, f + i * sentido);
    // O espaço que sobra é para a cena seguinte, que assim já está aberta quando chega.
    if (v) for (const p of [0, 1, 2, 3]) for (let i = 0; i < v.n; i++) { const j = sentido > 0 ? i : v.n - 1 - i; if (passe(j, v.n) === p) L.push([v, j]) }
    return L;
  }
  function planear() {
    if (morto || !visivel) return;
    const quer = new Set(), fila = []; let soma = 0;
    for (const [c, i] of lista()) {
      const k = c.i * 1e4 + i; if (quer.has(k) || !c.blobs[i]) continue;
      if ((soma += peso(c)) > memoria) break;
      quer.add(k); if (!c.bmp.has(i) && !c.abrir.has(i)) fila.push([c, i]);
    }
    // Fecha o que já não faz falta antes de abrir mais.
    for (const c of cenas) for (const [i, b] of c.bmp) if (!quer.has(c.i * 1e4 + i)) { c.bmp.delete(i); usados -= b.width * b.height * 4; b.close() }
    for (const [c, i] of fila) {
      if (abertas >= (telemovel ? 3 : 4)) break;
      if (usados + (abertas + 1) * peso(c) > memoria) break;
      abertas++; c.abrir.add(i);
      descodificar(c.blobs[i]).then(b => {
        if (morto || !visivel) return b.close();
        c.bmp.set(i, b); usados += b.width * b.height * 4; conta.maxMemoria = Math.max(conta.maxMemoria, usados);
        if (c.naVista) acordar(true);
      }).catch(() => { c.blobs[i] = null; if (++c.falhas[i] < 3) c.pedida[i] = false }).finally(() => { abertas--; c.abrir.delete(i); planear(); descarregar() });
    }
  }

  /* ---------- Desenhar ---------- */
  function imagens(c, f) { // devolve as duas imagens abertas à volta de f e quanto pesa a segunda
    let a = -1, b = -1;
    for (const i of c.bmp.keys()) { if (i <= f && i > a) a = i; if (i >= f && (b < 0 || i < b)) b = i }
    if (a < 0 && b < 0) return null;
    if (a < 0) a = b; if (b < 0) b = a;
    const t = a === b ? 0 : (f - a) / (b - a);
    return b - a > 2 || !mistura ? (t < .5 ? [a, a, 0] : [b, b, 0]) : [a, b, t];
  }
  // Na cena seguinte (latte): onde o líquido toca no café e até onde já desceu o fio dela, em parte da altura.
  const POUSO = .518, PONTAS = [0, .039, .063, .093, .131, .174, .223, .278, .338, .403, .473, .518], ponta = f => { const i = Math.min(PONTAS.length - 1, Math.floor(f)), j = Math.min(PONTAS.length - 1, i + 1); return PONTAS[i] + (PONTAS[j] - PONTAS[i]) * (f - Math.floor(f)) };
  const FIO = { x: 6 / 976, largo: 35 / 976, cor: [[.25, '#c79a6b'], [.33, '#8a5a38'], [.5, '#70462a'], [.64, '#6a4027'], [.75, '#b98c5f']] }; // medido na fotografia
  const fora = document.createElement('canvas'), fx = fora.getContext('2d');
  function cair(c, seg) {
    const q = imagens(c, c.f); if (!q) return; c.mostra = q[2] < .5 ? q[0] : q[1];
    const [x, , w, h] = c.r, alt = seg.h * seg.s, pouso = seg.dy + POUSO * alt, topo = seg.dy <= 0 ? ponta(seg.f / seg.m) * alt : -1, junta = alt * .44, k = .045, fim = .66;
    if (fora.width !== canvas.width || fora.height !== canvas.height) { fora.width = canvas.width; fora.height = canvas.height }
    fx.setTransform(1, 0, 0, 1, 0, 0); fx.globalCompositeOperation = 'source-over'; fx.globalAlpha = 1; fx.clearRect(0, 0, fora.width, fora.height);
    fx.setTransform(escala, 0, 0, escala, 0, 0); fx.globalCompositeOperation = 'lighter';
    const cx = W / 2 + alt * FIO.x, ini = Math.min(H, pouso - junta), por = (b, ya, yb, e) => { const n = b.height / h; fx.drawImage(b, 0, ya * n, b.width, (yb - ya) * n, cx - (cx - x) * e, ya, w * e, yb - ya) };
    for (const [i, a] of [[q[0], 1 - q[2]], [q[1], q[2]]]) {
      if (a < .01) continue; const b = c.bmp.get(i); fx.globalAlpha = a; if (ini > 0) por(b, 0, ini, 1);
      // perto do café, as fitas apertam para o centro, como um líquido a entrar noutro
      for (let y0 = Math.round(ini * escala), FX; y0 < Math.min(H, pouso) * escala; y0 += FX) {
        // Faixas finas só onde a largura muda depressa; em movimento podem ser mais altas, porque não se nota.
        const u = lim((y0 / escala - (pouso - junta)) / junta), curva = u < fim ? w * .5 * (1 - k) * 6 * u / fim * (1 - u / fim) / junta / fim : 0;
        FX = Math.round(lim((assente < 1 ? 4 : 1.5) / Math.max(curva, .01), assente < 1 ? 4 : 2, 12)); const ya = y0 / escala, yb = Math.min(H, Math.max(pouso, ya + 1 / escala), (y0 + FX) / escala), t = lim((ya - (pouso - junta)) / junta / fim); if (ya >= 0) por(b, ya, yb, 1 - (1 - k) * t * t * (3 - 2 * t)) }
    }
    // As fitas juntam-se num só fio, da largura e da cor do que cai na chávena.
    const lf = alt * FIO.largo, gx = fx.createLinearGradient(cx - lf, 0, cx + lf, 0); FIO.cor.forEach(([p, cor]) => gx.addColorStop(p, cor));
    fx.globalCompositeOperation = 'source-over'; fx.fillStyle = gx;
    for (let y0 = Math.max(0, Math.round((pouso - junta * .62) * escala)), P = Math.max(2, Math.round(2 * escala)); y0 < Math.min(H, pouso) * escala; y0 += P) {
      const u = lim((y0 / escala - (pouso - junta * .62)) / (junta * .62)), a = lim(u / .42), l = lf * (.5 + .42 * (1 - a) * (1 - a)) * (1 - .4 * u);
      fx.globalAlpha = a * a * (3 - 2 * a); fx.setTransform(l / lf * 2 * escala, 0, 0, escala, cx * escala * (1 - l / lf * 2), 0); fx.fillRect(cx - lf / 2, y0 / escala, lf, P / escala);
    }
    fx.setTransform(escala, 0, 0, escala, 0, 0);
    if (topo > 0) { const m = alt * .07, gr = fx.createLinearGradient(0, topo - m, 0, topo); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'transparent'); fx.globalAlpha = 1; fx.globalCompositeOperation = 'destination-out'; fx.fillStyle = gr; fx.fillRect(0, 0, W, topo) }
    if (pouso < H) { fx.globalCompositeOperation = 'destination-out'; fx.globalAlpha = 1; const m = alt * .018, gr = fx.createLinearGradient(0, pouso - m, 0, pouso); gr.addColorStop(0, 'transparent'); gr.addColorStop(1, '#000'); fx.fillStyle = gr; fx.fillRect(0, pouso - m, W, m + 2) }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(fora, 0, 0); ctx.setTransform(escala, 0, 0, escala, 0, 0);
  }
  function pinta(b, c, x, y, w, h) {
    if (!c.fundo || y <= 0) return ctx.drawImage(b, x, y + c.dy, w, h);
    // Imagem encostada ao fundo num ecrã mais alto do que ela: só os 10 % de cima esticam, para o fio chegar ao topo.
    const q = .1, m = Math.round((y + h * q) * escala) / escala;
    ctx.drawImage(b, 0, 0, b.width, b.height * q, x, c.dy, w, m); ctx.drawImage(b, 0, b.height * q, b.width, b.height * (1 - q), x, m + c.dy, w, y + h - m);
  }
  // O fio da cena que sobe desvanece-se dentro do fio da cena que entra, para não se ver a junta.
  function coser(c, b, x, yy, w) {
    const px = v => Math.round(v * escala) / escala, base = px(yy + c.dy), passo = Math.max(1, Math.round(H * .008 * escala)) / escala, N = 16;
    ctx.save();
    for (let i = 1; i <= N; i++) {
      const t = 1 - i / (N + 1), k = t * t * (3 - 2 * t), y0 = base - i * passo;
      ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = k; ctx.fillRect(x, y0, w, passo);
      ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(b, 0, 0, b.width, 2, x, y0, w, passo);
    }
    ctx.restore();
  }
  function desenhar() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    // "lighter" soma as duas imagens sem escurecer nem abrir buracos na transparência.
    ctx.globalCompositeOperation = 'lighter'; let fez = false;
    for (const c of cenas) {
      if (!c.naVista || c.fica && cenas[c.i + 1].naVista) continue;
      const q = imagens(c, c.f), [x0, yy, w, h] = c.r, x = x0 + c.dx;
      if (!q) { if (c.reserva) { ctx.globalAlpha = 1; pinta(c.reserva, c, x, yy, w, h); c.mostra = Math.round((c.n - 1) * .6); fez = true } continue }
      const [a, b, t] = q; fez = true; if (c.costura && c.dy > 0) coser(c, c.bmp.get(a), x, yy, w); c.mostra = t < .5 ? a : b;
      ctx.globalAlpha = 1 - t; pinta(t < .01 && c.fina?.i === a && c.f === a ? c.fina.b : c.bmp.get(a), c, x, yy, w, h);
      if (t > .01) { ctx.globalAlpha = t; pinta(c.bmp.get(b), c, x, yy, w, h) }
    }
    for (const c of cenas) if (c.fica && c.naVista && cenas[c.i + 1].naVista) { cair(c, cenas[c.i + 1]); fez = true }
    // Enquanto a cena entra por baixo, o topo da imagem esbate-se para não se ver o corte.
    for (const c of cenas) if (c.naVista && c.esbate && c.dy > 0) {
      const a = H * c.esbate * lim(c.dy / (H * .06)), t = c.r[1] + c.dy, q = ctx.createLinearGradient(0, t, 0, t + a);
      q.addColorStop(0, '#000'); q.addColorStop(.25, '#000'); q.addColorStop(1, 'transparent');
      ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = 1; ctx.fillStyle = q; ctx.fillRect(c.r[0], t - 1, c.r[2], a + 1);
    }
    sombras(); aoDesenhar?.(cenas, H);
    if (fez) { conta.quadros++; if (!conta.primeira) { conta.primeira = Math.round(performance.now()); raiz.classList.add('pronto') } }
  }

  // No telemóvel o jarro não cabe inteiro à esquerda: chega-se para o meio e volta quando começa a servir.
  const sua = x => { x = lim(x); return x * x * (3 - 2 * x) };
  function desvio(c) { if (c.nome !== 'filtro' || W > 820 && W > H) return 0; const t = (c.f / c.m + 4) / 55; return W * .27 * sua((t - .56) / .12) * (1 - sua((t - .74) / .09)) }
  // Cada cena tem o seu ritmo: pares "rolar:filme", para o líquido chegar depressa e assentar devagar.
  function tempo(c, p) {
    const R = c.ritmo; for (let i = 1; i < R.length; i++) if (p <= R[i][0]) { const [a, u] = R[i - 1], [b, v] = R[i]; return u + (v - u) * (p - a) / (b - a || 1) } return R.at(-1)[1];
  }
  /* ---------- Sombra na parede: a própria imagem, muito pequena e desfocada ---------- */
  // O desfoque é feito aqui, em telas minúsculas: em CSS (filter) o navegador refazia-o em ecrã inteiro a cada quadro.
  const cs = raiz.querySelector('#sombras'), sx = cs?.getContext('2d'), PESOS = [.06, .24, .4, .24, .06];
  const [t1, t2] = [0, 0].map(() => document.createElement('canvas').getContext('2d'));
  function borra(de, para, w, h, vx, vy) {
    para.globalCompositeOperation = 'source-over'; para.globalAlpha = 1; para.clearRect(0, 0, w, h); para.globalCompositeOperation = 'lighter';
    PESOS.forEach((p, i) => { para.globalAlpha = p; para.drawImage(de.canvas, (i - 2) * vx, (i - 2) * vy) });
  }
  function sombras() {
    if (!sx) return; const w = 100, h = Math.round(w * H / W), e = w / W;
    if (cs.width !== w || cs.height !== h) for (const t of [cs, t1.canvas, t2.canvas]) { t.width = w; t.height = h }
    t1.setTransform(1, 0, 0, 1, 0, 0); t1.globalCompositeOperation = 'source-over'; t1.clearRect(0, 0, w, h); const dx = 3, dy = Math.max(2, Math.round(h * .03)); t1.setTransform(e, 0, 0, e, dx, dy); // a sombra cai para a direita e para baixo
    let ha = false;
    for (const c of cenas) {
      if (!c.naVista || !c.parede) continue; ha = true;
      if (c.fica && cenas[c.i + 1].naVista) { t1.drawImage(fora, 0, 0, W, H); continue }
      const b = c.bmp.get(c.mostra) || c.reserva; if (b) t1.drawImage(b, c.r[0] + c.dx, c.r[1] + c.dy, c.r[2], c.r[3]);
    }
    if (!ha) { if (cs.style.visibility !== 'hidden') cs.style.visibility = 'hidden'; return } if (cs.style.visibility) cs.style.visibility = '';
    t1.setTransform(1, 0, 0, 1, 0, 0); t1.drawImage(t1.canvas, 0, dy, w, 1, 0, 0, w, dy); t1.drawImage(t1.canvas, dx, 0, 1, h, 0, 0, dx, h); // o que sai do ecrã continua até à borda
    t1.globalCompositeOperation = 'source-in'; t1.fillStyle = '#5a3418'; t1.fillRect(0, 0, w, h);
    borra(t1, t2, w, h, 1.3, 0); borra(t2, sx, w, h, 0, 1.3);
  }

  /* ---------- Objeto que gira sozinho ---------- */
  // data-gira="N": as primeiras N imagens são uma volta completa. Parado no topo, gira devagar; ao rolar, completa a volta e só depois abre.
  const SEGUNDOS = 9; let embalo = 0;
  function volta(c, v) { // v: 0 a .5 é a volta, .5 a 1 é o resto do filme
    const N = c.gira; c.abre = lim(v * 2 - 1); if (v >= .5) return N + c.abre * (c.n - 1 - N);
    const meta = c.fase > N * .55 ? 2 * N : N; return (c.fase + v * 2 * (meta - c.fase)) % N;
  }
  function girar(dt) {
    const c = cenas[0]; if (!c.gira || calmo || y > 1 || !conta.primeira) { embalo = 0; return false }
    let ha = 0; for (let i = 0; i < c.gira; i++) if (c.blobs[i]) ha++;
    if (ha < c.gira * .5) return true; // ainda a chegar: espera, sem saltos
    embalo = Math.min(1, embalo + dt / 1400); c.fase = (c.fase + dt / 1000 * c.gira / SEGUNDOS * embalo * embalo * (3 - 2 * embalo)) % c.gira; return true;
  }

  /* ---------- Posição de cada cena ---------- */
  function situar() {
    const vai = cenas[atual], ja = (sentido > 0 ? vai.p : 1 - vai.p) > .3; if (ja !== adianta) { adianta = ja; if (ja) setTimeout(descarregar) }
    let perto = 0, menor = Infinity;
    cenas.forEach((c, k) => {
      const seg = cenas[k + 1], ult = !seg;
      // Uma cena sobe com o rolar enquanto a seguinte entra por baixo: o fio de café passa de uma para a outra.
      c.dy = Math.max(0, k ? c.ini - y : 0) - Math.max(0, seg && !c.fica ? y - (seg.ini - H) : 0);
      c.naVista = c.dy > -H && c.dy < H;
      const a = k ? c.ini - H * c.antes : 0, z = ult ? fim : c.fica ? seg.ini + H * .4 : seg.ini - H / 2, p = lim((y - a) / Math.max(1, z - a));
      let f = calmo ? c.parada * (c.n - 1) : c.inicio * c.m + tempo(c, p) * (c.n - 1 - c.inicio * c.m);
      if (c.gira && !calmo) f = volta(c, tempo(c, p));
      if (calmo) f = Math.round(f); else if (!(c.gira && y <= 1)) f += (Math.min(c.n - 1, Math.round(f / c.m) * c.m) - f) * assente; // parado, fica numa só imagem nítida
      c.f = f; c.dx = desvio(c);
      if (Math.abs(p - c.p) > .001 || (p !== c.p && (p === 0 || p === 1))) { c.p = p; c.el.style.setProperty('--p', p.toFixed(3)); aoMudar?.({ nome: c.nome, indice: k, p, secao: c.el }) }
      const dist = Math.abs(c.dy) + (c.fica && seg ? Math.max(0, y - (seg.ini - H)) : 0); // a cena que fica também dá a vez à seguinte
      if (dist < menor) { menor = dist; perto = k }
    });
    // Uma cena que "fica" não sobe: o seu líquido cai dentro da cena seguinte até o fio dessa cena o substituir.
    cenas.forEach((c, k) => { if (c.fica) c.naVista = c.naVista && !(cenas[k + 1].dy <= 0 && ponta(cenas[k + 1].f / cenas[k + 1].m) >= POUSO) });
    if (perto !== atual || !raiz.dataset.cenaAtual) { atual = perto; raiz.dataset.cenaAtual = cenas[perto].nome; largarAtrasados(); descarregar() }
  }

  function passo(t) {
    raf = 0; if (morto || !visivel) return;
    const dt = Math.min(64, t - (ultimo || t - 16)); ultimo = t;
    ler();
    const antes = y, falta = alvo - y;
    // Saltos longos (menu, tecla Fim) não atravessam todas as cenas.
    if (calmo || !conta.primeira || Math.abs(falta) > H * 3) y = alvo; else y += falta * (1 - Math.exp(-dt / suavizar));
    if (Math.abs(alvo - y) < .4) y = alvo;
    const mexe = y !== antes; if (mexe && espera) { clearTimeout(espera); espera = 0; pedido?.abort(); pedido = null }
    const eraAssente = assente; assente = mexe ? Math.max(0, assente - dt / 120) : Math.min(1, assente + dt / 220);
    const so = !mexe && girar(dt); if (so && embalo) sujo = true;
    if (mexe || sujo || assente !== eraAssente) { // inclui o último desenho, já parado e com todo o detalhe
      sujo = false; const ca = atual, fa = cenas[ca].f; situar(); if (ca === atual) veloz += (Math.abs(cenas[ca].f - fa) - veloz) * .25; planear(); desenhar() }
    if (mexe && !op.semAjuste) vigiar(dt);
    if (y !== alvo || assente < 1 || sujo || so) raf = requestAnimationFrame(passo); else { ultimo = veloz = 0; if (!calmo) aoParar() } // parado não gasta bateria
  }
  // Em redes médias o movimento usa imagens leves; ao parar, a imagem que fica no ecrã é trocada pela nítida.
  let espera = 0, pedido = null;
  function aoParar() {
    clearTimeout(espera); const c = cenas[atual], i = Math.round(c.f);
    if (c.tam !== 'p' || nivel === 'lento' || nivel === 'poupar' || c.fina?.i === i) return;
    if (c.r[2] * Math.min(devicePixelRatio || 1, 2) <= dados[c.nome].p[0] * 1.1) return;
    espera = setTimeout(async () => {
      if (emCurso > 1) return aoParar(); // primeiro o movimento, depois a nitidez
      const corta = pedido = new AbortController();
      try {
        const k = c.pacotes.findIndex(q => q.includes(i)), r = await fetch(`${base}${c.nome}/g-${i ? k + '.json' : 'inicio.webp'}`, { signal: corta.signal }); if (!r.ok) return;
        const b = await descodificar(i ? new Blob([octetos((await r.json())[i])], { type: 'image/webp' }) : await r.blob());
        if (morto || corta.signal.aborted) return b.close();
        c.fina?.b.close(); c.fina = { i, b }; acordar(true);
      } catch { /* fica a imagem leve */ }
    }, 250);
  }
  // Aparelho que não aguenta: primeiro deixa de misturar imagens, depois baixa a resolução.
  function vigiar(dt) {
    medidos++; if (dt > 26) lentos++;
    if (medidos < 45) return;
    if (lentos > 18) { if (mistura) mistura = false; else if (corte > .6) { corte *= .8; medir() } }
    medidos = lentos = 0;
  }
  function acordar(s) { if (s) sujo = true; if (!raf && visivel && !morto) raf = requestAnimationFrame(passo) }
  function largar() { for (const c of cenas) { for (const b of c.bmp.values()) b.close(); c.bmp.clear(); c.fina?.b.close(); c.fina = null } usados = 0 }

  /* ---------- Ligações ---------- */
  const sinal = new AbortController(), o = { passive: true, signal: sinal.signal };
  addEventListener('scroll', () => acordar(), o);
  // A barra do navegador do telemóvel muda a altura a meio do rolar: só a largura conta como mudança, ou uma altura muito diferente.
  let lw = innerWidth, lh = innerHeight;
  addEventListener('resize', () => { if (telemovel && innerWidth === lw && Math.abs(innerHeight - lh) < 160) return; lw = innerWidth; lh = innerHeight; medir() }, o);
  const ro = new ResizeObserver(() => { if (raiz.offsetHeight !== ro.h) { ro.h = raiz.offsetHeight; medir() } });
  ro.h = raiz.offsetHeight; ro.observe(raiz);
  let perto = true;
  const ver = () => {
    const v = perto && !document.hidden; if (v === visivel) return; visivel = v;
    if (v) { ultimo = 0; medir(); planear(); descarregar() } else largar(); // fora do ecrã devolve a memória
  };
  const io = new IntersectionObserver(e => { perto = e.at(-1).isIntersecting; ver() }, { rootMargin: '100% 0px' }); io.observe(raiz);
  document.addEventListener('visibilitychange', ver, o);

  medir(); y = alvo; situar(); descarregar();
  return {
    medir,
    estado: () => ({ nivel, calmo, telemovel, cena: cenas[atual].nome, f: cenas[atual].f, mostra: cenas[atual].mostra, abertas: cenas.reduce((s, c) => s + c.bmp.size, 0), memoriaMB: +(usados / MB).toFixed(1), maxMemoriaMB: +(conta.maxMemoria / MB).toFixed(1), limiteMB: memoria / MB, escala: +escala.toFixed(2), mistura, tamanhos: cenas.map(c => c.tam), carregadas: cenas.map(c => c.blobs.filter(Boolean).length), aCorrer: !!raf, ...conta }),
    destruir() { morto = true; cancelAnimationFrame(raf); sinal.abort(); ro.disconnect(); io.disconnect(); largar(); for (const c of cenas) c.reserva?.close() },
  };
}
