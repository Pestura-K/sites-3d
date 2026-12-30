// Batidos da Praça: o filme, a escolha e o saco.
import { Rolo, Tela, FW, FH, lim, mix, suave } from './filme.js';
import { Encomendas } from './encomendas/encomendas.js';
import { NEGOCIO } from './encomendas/negocio.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const euro = n => n.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' });

const SABORES = [
  { id: 'morango', nome: 'Morango', preco: 4.9, cor: '#e47a7e' },
  { id: 'mirtilo', nome: 'Mirtilo', preco: 5.2, cor: '#8f93d6' },
  { id: 'kiwi', nome: 'Kiwi', preco: 5.2, cor: '#a9c178' },
];
const BASES = ['Leite', 'Aveia', 'Amêndoa'], ALERGENIOS = ['leite', 'leite (nata) e aveia', 'leite (nata) e amêndoa'], TAMANHOS = [{ n: '300 ml', m: 0 }, { n: '400 ml', m: 0.9 }];

/* ---------- Filme ---------- */
// Telemóvel ao alto: ficheiros mais pequenos, só com o centro da fotografia.
const ALTO = matchMedia('(max-aspect-ratio:62/100)').matches, SUF = ALTO ? '-m' : '', FAIXA = ALTO ? [312, 656] : [0, FW];
const abre = async f => createImageBitmap(await (await fetch(f)).blob());
const TOTAL = 37;
const foto = {}, busca = n => abre(`img/${n}${n.endsWith('-c') ? '' : SUF}.webp`).then(i => { foto[n] = i; if (pronto) A.x.drawImage(i, 0, 0, 1, 1); sujo = true }).catch(() => { });
const fruta = new Rolo('fruta' + SUF, TOTAL), leite = new Rolo('leite' + SUF, 42);

// Guião, em ecrãs de rolar. É um só movimento de câmara: entra no batido, sai pela superfície, a onda cobre a câmara e afasta-se a partir do fio que enche o copo.
const G = { mergulho: [.4, 1.2], sai: [1.08, 1.62], fruta: [1.2, 2.75], onda: [2.35, 3.04], fio: [2.88, 3.72], fio0: [2.88, 3.05], leite: [2.95, 4.4], corteC: [4.15, 4.65], mirtilo: [5.5, 6.1], kiwi: [6.95, 7.55] };
// Ecrãs de rolar por cada unidade do guião: menos é mais rápido.
const RITMO = .74;
const TEXTOS = [[-1, .6], [1.5, 2.55], [3.5, 4.25], [4.6, 5.6], [5.8, 7], [7.25, 99]];

const palco = $('.palco'), filme = $('.filme'), A = new Tela($('.tela')), B = new Tela($('.copo')), murais = $$('.murais span'), textos = $$('.texto'), topo = $('#topo');
let folga = 1, folgaU = 1, W = 1, H = 1, em = false, y0 = 0, fimFilme = 1, sujo = true;
function ecra() {
  const w = palco.offsetWidth, h = palco.offsetHeight; fimFilme = filme.offsetHeight; if (w === W && h === H && folga === folgaU) return; folgaU = folga; W = w; H = h; em = W <= H; const e = Math.min(devicePixelRatio || 1, em ? 1.5 : 1.25, 1680 / W) * folga;
  A.mede(W, H, e); B.mede(W, H, e); y0 = murais[0].offsetHeight; sujo = true;
}
// Enquadramentos: v.x e v.y são o canto da fotografia no ecrã, v.s a escala.
const daFoto = z => { let s, x, y; if (em) { s = Math.min(W * .47 / 220, H * .56 / 575); x = W / 2 - 641 * s; y = H * .745 - 655 * s } else { s = Math.max(W / FW, H / FH); x = W / 2 - 641 * s; y = (H - FH * s) * .5 } return zoom({ s, x, y }, z, 641, 380) };
const daFruta = z => { let s, x, y; if (em) { s = Math.max(W / 640, H * .74 / FH); x = W / 2 - 652 * s; y = 0 } else { s = Math.max(W / FW, H / FH); x = W / 2 - 652 * s; x = lim(x, W - FW * s, 0); y = (H - FH * s) * .4 } return zoom({ s, x, y }, z, 652, em ? 0 : 500) };
const zoom = (v, z, cx, cy) => ({ s: v.s * z, x: v.x - cx * v.s * (z - 1), y: v.y - cy * v.s * (z - 1) });
// aproxima até o ponto (cx, cy) da fotografia ficar no centro do ecrã, com zoom z no fim. k de 0 a 1, a ritmo constante para o olho
const perto = (v, k, z, cx, cy) => { const q = z ** k, u = z > 1 ? (1 - 1 / q) / (1 - 1 / z) : k, px = mix(v.x + cx * v.s, W / 2, u), py = mix(v.y + cy * v.s, H / 2, u), s = v.s * q; return { s, x: px - cx * s, y: py - cy * s } };
const lado = X => c => c.rect(X, 0, W - X, H);
// o interior do batido em grande, no mesmo sítio da fotografia [x, y, largura, altura]
const COPO = [512, 276];
const MACRO = [556, 270, 170, 300];

let t0 = 0, mx = 0, rx = 0;
if (!calmo) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') rx = e.clientX / innerWidth - .5 });
// centro do fio de batido em cada imagem, para a câmara o seguir enquanto se afasta
const FIO = [654, 655, 656, 657, 656, 655, 653, 652, 651, 651, 651, 652, 652, 653, 653, 653, 653, 654, 655, 656, 656, 657, 657, 656, 656, 655, 654, 653, 652, 652, 653, 653, 654];
const na = (q, a) => (q - a[0]) / (a[1] - a[0]);
const estilo = (e, k, x) => { if (e['_' + k] !== x) { e['_' + k] = x; e.style[k] = x } };
function pinta(p, agora) {
  const ent = calmo ? 1 : 1 - (1 - lim((agora - t0) / 1400)) ** 4;
  B.limpa();
  const kC = suave(p, ...G.corteC), kM = foto.mirtilo && foto['mirtilo-c'] ? suave(p, ...G.mirtilo) : 0, kK = kM && foto.kiwi && foto['kiwi-c'] ? suave(p, ...G.kiwi) : 0;
  // 1. O copo de morango, com a palavra atrás. A câmara avança até entrar no batido
  const vi = daFoto(mix(1.07, 1, ent) + .05 * suave(p, 0, .9)), kD = lim(na(p, G.mergulho)) ** 1.7, zD = Math.max(W / (150 * vi.s), H / (270 * vi.s)), v0 = perto(vi, kD, zD, 641, 420), kS = suave(p, ...G.sai);
  const dentro = suave(kD, .45, .75);
  if (p < G.sai[1]) {
    if (kS > 0) { v0.y += kS * H * .3; B.poe(foto.morango, FAIXA, v0) } else { A.poe(foto.morango, FAIXA, v0); B.poe(foto['morango-c'], COPO, v0, null, false) }
    B.pormenor(foto.macro, MACRO, v0, dentro);
    if (kS > 0) B.abaixo(mix(0, H * 1.3, kS), H * .3);
  }
  const vF = () => { const a = daFruta(1.05 - .05 * kS), v = p > G.onda[0] ? perto(a, lim(na(p, G.onda)) ** 1.5, em ? 5 : 7, 690, 612) : a; v.y -= (1 - kS) * (em ? .6 : .72) * H; return v };
  // 2. Sai pela superfície do batido: os morangos caem, e a onda que levantam cobre a câmara
  if (kS > 0 && p < G.fio[0]) {
    A.poe(fruta.em(na(p, G.fruta)) || foto.fruta, FAIXA, vF(), null, 'liso');
  }
  // 3. O fio: a câmara afasta-se do batido a cair, e vê-se o copo a encher
  const kF = 1 - lim(na(p, G.fio)), v3 = daFoto(1 + .04 * suave(p, ...G.leite));
  if (p >= G.fio[0] && kC < 1) {
    const i = lim(na(p, G.leite)) * 41, j = Math.floor(i), cx = mix(FIO[Math.min(j, 32)], FIO[Math.min(j + 1, 32)], i - j), v = kF > 0 ? perto(v3, kF ** 1.7, W / (19 * v3.s), cx, 70) : v3;
    A.poe(leite.em(na(p, G.leite)) || foto.vazio, FAIXA, v); if (p < G.fio0[1]) A.poe(fruta.em(na(p, G.fruta)) || foto.fruta, FAIXA, vF(), null, 'liso', 1 - suave(p, ...G.fio0));
  }
  // 4. A nata: mesmo copo, mesmo enquadramento. A troca sobe do fundo, por isso a nata cresce a partir da borda, e a câmara aproxima-se e volta
  if (kC > 0 && kM < 1) {
    const volta = 1 - suave(p, 5, 5.7), v4 = kC < 1 ? v3 : zoom(daFoto(1 + .04 * volta), 1 + (em ? .05 : .22) * suave(p, 4.65, 5.1) * volta, 641, em ? 380 : 230);
    if (kC < 1) B.poe(foto.morango, FAIXA, v4); else A.poe(foto.morango, FAIXA, v4);
    if (kC < 1) B.abaixo(mix(H * 1.08, 0, kC), H * .08);
  }
  // 5 e 6. Os outros sabores: mesmo copo, mesma luz, só muda a cor
  const v5 = daFoto(1), XM = mix(W, 0, kM), XK = mix(W, 0, kK);
  if (kM > 0 && kK < 1) { A.poe(foto.mirtilo, FAIXA, v5, kM < 1 ? lado(XM) : null); B.poe(foto['mirtilo-c'], COPO, v5, kM < 1 ? lado(XM) : null, false) }
  if (kK > 0) { A.poe(foto.kiwi, FAIXA, v5, kK < 1 ? lado(XK) : null); if (kK < 1) { B.x.setTransform(B.e, 0, 0, B.e, 0, 0); B.x.clearRect(XK, 0, W, H) } B.poe(foto['kiwi-c'], COPO, v5, kK < 1 ? lado(XK) : null, false) }
  if (p > .3 && p < 1.2) fruta.prepara(); if (p > 2 && p < 2.9) leite.prepara(); if (p > 4.3 && p < 4.8) leite.prepara(1); if (p > 3 && p < 3.3) fruta.prepara(1);
  B.mostra();
  // Palavras atrás do copo. A primeira aproxima-se com a câmara
  const meio = em ? vi.y + 80 * vi.s - y0 * .62 : H * .385 - y0 / 2, alto = suave(p, .1, 1.2) * H * (em ? .03 : .06), q = (v0.s / vi.s) ** .55;
  const mural = (i, ver, y, clip, z = 1) => { const e = murais[i]; estilo(e, 'visibility', ver ? 'visible' : 'hidden'); if (ver) { estilo(e, 'transform', `translate3d(${(mx * -18).toFixed(1)}px,${y.toFixed(1)}px,0) scale(${z.toFixed(4)})`); estilo(e, 'clipPath', clip || 'none') } };
  mural(0, kD < .8, meio - alto + (1 - ent) * y0 * .5, 0, q); estilo(murais[0], 'opacity', ent * (1 - suave(kD, .3, .75)));
  mural(1, kM > 0 && kK < 1, meio, `inset(-20% ${kK > 0 ? W - XK : 0}px -20% ${kM < 1 ? XM : 0}px)`); mural(2, kK > 0, meio, `inset(-20% 0 -20% ${XK}px)`);
  textos.forEach((e, i) => { const [a, b] = TEXTOS[i], falta = (i === 4 && !(foto.mirtilo && foto['mirtilo-c'])) || (i === 5 && !(foto.kiwi && foto['kiwi-c'])), o = falta ? 0 : suave(p, a, a + .22) * (1 - suave(p, b - .2, b)); estilo(e, 'visibility', o > .01 ? 'visible' : 'hidden'); if (o > .01) { estilo(e, 'opacity', o); estilo(e, 'transform', calmo ? '' : `translate3d(0,${((1 - suave(p, a, a + .3)) * 40 - suave(p, b - .22, b) * 28).toFixed(1)}px,0)`) } });
}
let media = .016; // se o aparelho não aguenta, a tela perde um pouco de resolução em vez de prender
let sy = scrollY, yAnt = scrollY, tAnt = 0, pronto = false, ult = -1, mxU = 0;
// Só se desenha quando alguma coisa mudou: parado, o site não gasta nada.
function quadro(agora) {
  requestAnimationFrame(quadro);
  const Y = scrollY, dt = lim((agora - tAnt) / 1000, 0, .1); tAnt = agora; if (sy !== Y && dt < .1) { media = mix(media, dt, .06); if (media > .026 && folga > .7) { folga -= .15; media = .016; ecra() } } sy = calmo ? Y : mix(sy, Y, 1 - Math.exp(-dt * 20)); if (Math.abs(sy - Y) < .4) sy = Y; mx = mix(mx, rx, 1 - Math.exp(-dt * 4)); if (Math.abs(mx - rx) < .004) mx = rx;
  if (pronto && sy < fimFilme + 40 && (sujo || sy !== ult || mx !== mxU || agora - t0 < 1500)) { sujo = false; ult = sy; mxU = mx; pinta(lim(sy, 0, fimFilme - H) / H / RITMO, agora) }
  if (Math.abs(Y - yAnt) > 6) { topo.classList.toggle('some', Y > yAnt && Y > fimFilme - H * .5); yAnt = Y }
}
globalThis.FILME = { fruta, leite };
fruta.novo = leite.novo = () => { sujo = true };
// Primeiro o copo; depois as filmagens pela ordem em que aparecem; no fim os outros sabores.
Promise.all([busca('morango'), busca('morango-c')]).then(async () => {
  await document.fonts.load('20px Caprasimo', 'Morango').catch(() => { }); pronto = true; t0 = performance.now(); document.documentElement.dataset.pronto = 1;
  // Primeiro o que se vê a seguir, depois os sabores, e o resto do filme sem esperar por ninguém.
  await Promise.all([fruta.carrega(0), ...['macro', 'fruta', 'vazio'].map(busca)]); await leite.carrega(0);
  await Promise.all(['mirtilo', 'mirtilo-c', 'kiwi', 'kiwi-c'].map(busca));
  await fruta.carrega(1); await leite.carrega(1); document.documentElement.dataset.tudo = 1;
});
// A ligação "Sabores" leva ao momento do filme em que os sabores aparecem.
$$('a[href="#sabores"]').forEach(a => a.onclick = e => { e.preventDefault(); scrollTo({ top: 6.35 * RITMO * H, behavior: calmo ? 'instant' : 'smooth' }) });

/* ---------- Pedido e saco ---------- */
const est = { sabor: 0, base: 0, tam: 0, q: 1 }, vista = $('.vista');
const OPC = { sabor: SABORES.map(s => s.nome), base: BASES, tam: TAMANHOS.map(t => t.n + (t.m ? `<small>+${euro(t.m)}</small>` : '')) };
$$('.opc').forEach(o => { const n = o.dataset.n; o.innerHTML = OPC[n].map((x, i) => `<label><input type="radio" name="${n}" value="${i}"><span>${x}</span></label>`).join(''); o.onchange = e => { est[n] = +e.target.value; resumo() } });
const valor = l => SABORES[l.sabor].preco + TAMANHOS[l.tam].m;
function mostra(i) {
  if (vista.dataset.i === String(i)) return; const antes = vista.dataset.i !== undefined; vista.dataset.i = i; vista.style.background = SABORES[i].cor;
  const im = new Image(); im.alt = `Batido de ${SABORES[i].nome.toLowerCase()} com nata`; im.src = `img/${SABORES[i].id}-r.webp`;
  im.decode().catch(() => { }).then(() => { if (vista.dataset.i !== String(i)) return; vista.append(im); const fim = () => { while (vista.children.length > 1) vista.firstChild.remove() }; if (!antes || calmo) return fim(); im.animate([{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0)' }], { duration: 900, easing: 'cubic-bezier(.65,0,.35,1)' }).onfinish = fim });
}
function resumo() { for (const n of ['sabor', 'base', 'tam']) $$(`input[name=${n}]`)[est[n]].checked = true; $('#q').textContent = est.q; $('#tot').textContent = euro(valor(est) * est.q); mostra(est.sabor) }
$('#mais').onclick = () => { est.q = Math.min(20, est.q + 1); resumo() }; $('#menos').onclick = () => { est.q = Math.max(1, est.q - 1); resumo() };
$$('[data-quero]').forEach(b => { const i = +b.dataset.quero; b.parentNode.querySelector('.preco').textContent = euro(SABORES[i].preco); b.onclick = () => { est.sabor = i; resumo(); $('#pedir').scrollIntoView() } });
const enc = new Encomendas({
  negocio: NEGOCIO, alvo: '#pedir', semBarra: '#inicio', chave: 'batidos-da-praca',
  produto(id) {
    const [f, b, t] = id.split('|'), s = SABORES.find(x => x.id === f), base = BASES[b], tam = TAMANHOS[t]; if (!s || !base || !tam) return null;
    return { nome: s.nome, detalhe: `${base}, ${tam.n}`, preco: s.preco + tam.m, imagem: `img/${s.id}-p.webp`, fundo: s.cor, alergenios: ALERGENIOS[b] };
  },
  aoMudar(n) { $('#conta').textContent = n; $('#abrirSaco').setAttribute('aria-label', `Abrir o saco, ${n} ${n === 1 ? 'batido' : 'batidos'}`) },
});
$('#forma').onsubmit = e => { e.preventDefault(); enc.junta([SABORES[est.sabor].id, est.base, est.tam].join('|'), est.q, { abrir: true }); est.q = 1; resumo() };
$('#abrirSaco').onclick = () => enc.abre();

addEventListener('resize', ecra); ecra(); resumo(); requestAnimationFrame(quadro);
