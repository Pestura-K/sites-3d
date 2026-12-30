// ---------- o que se muda por cliente ----------
const PRECO = 149, LOJA = '';   // LOJA: número de WhatsApp com indicativo. Vazio = demonstração.
const TAMANHOS = { 39: 24.5, 40: 25.2, 41: 25.8, 42: 26.5, 43: 27.2, 44: 27.8 };   // comprimento do pé, em cm
// Cor nova: matiz (graus a rodar), croma, gama e ganho de luz. A fotografia original é a Fogo. calma: croma do cenário.
const CORES = [
  { id: 'fogo', nome: 'Fogo', ponto: '#e2521c', lab: [0, 1.05, .90, 1.02], calma: 1 },
  { id: 'gelo', nome: 'Gelo', ponto: '#5fa8e6', lab: [205, .78, .84, 1.03], calma: .66 },
  { id: 'mato', nome: 'Mato', ponto: '#7c9c33', lab: [78, .78, .96, .98], calma: .62 },
  { id: 'raio', nome: 'Raio', ponto: '#f3c21f', lab: [37, 1.06, .56, 1.03], calma: 1 },
];
const LADO = [0, 3, 2, 1];      // ordem das quatro faixas no fim
// Medidas de cada fotografia, em fração da largura e da altura
const FOTOS = {
  largo: { nome: 'largo', w: 1792, h: 1008, horizonte: .466, contacto: [.325, .755], foco: [.5, .5], plano: [-.605, .161, .60], d1: [.34598, .33730, .16741, .29762], d2: [.47433, .40179, .16741, .29762] },
  alto: { nome: 'alto', w: 900, h: 1610, horizonte: .450, contacto: [.215, .631], foco: [.5, .47], plano: [-.245, .255, .229], d1: [.26, .36957, .33333, .18634], d2: [.51556, .40994, .33333, .18634] },
};
const PEGADAS = { largo: { racio: 1216 / 800, x: [.154, .836], y: [.31, .69] }, alto: { racio: 1916 / 800, x: [.0977, .5306], y: [.31, .69] } }; let PEGADA = PEGADAS.largo;   // onde está a pegada na fotografia vista de cima

// ---------- o filme: tudo em ecrãs de rolar ----------
const T = { cores: [[.25, .78], [.90, 1.43], [1.55, 2.08], [2.20, 2.73]], malha: [2.8, 3.65], sola: [4.4, 5.3], volta: [6.1, 7.0], rasto: [6.8, 7.6], voo: [6.95, 7.75], desce: [8.4, 9.25], cima: [8.75, 9.5], sobe: [10.65, 11.35], pousa: [11.0, 11.6], faixas: [11.45, 12.15], fim: 13 };
const PARAGENS = [0, .84, 1.49, 2.14, 2.76, 4, 5.7, 8.1, 10, 12.6];

const $ = id => document.getElementById(id), $$ = s => [...document.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lab = c => [c.lab[0] * Math.PI / 180, ...c.lab.slice(1)];
const prende = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), entre = (a, b, k) => a + (b - a) * k;
const passo = ([a, b], p) => prende((p - a) / (b - a)), suave = t => t * t * (3 - 2 * t);
const pousa = t => 1 - (1 - t) ** 4, vai = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
const euro = v => v + ' €';

let atual = 0, ordem = [0, 1, 2, 3, 0], fila = -1, onda = null;      // onda: { de, para, inicio, ritmo } quando a cor é escolhida com um toque
let formato = '', F, pronta = false, inicio = 0, alvo = 0, P = 0, antes = 0, H = 1, L = 1, A = 1, cm = 26.5, cmVisto = 26.5;
let olharPe = .45, escolhida = -1, faixa = -1;                                   // no fim: cor aberta e faixa debaixo do rato
const rato = [0, 0], lento = [0, 0], guardadas = {}, folha = {};
const E = { zoom: 1, ampla: 1, onda: 0, tempo: 0, horizonte: .5, prop: 1, subida: 0, detA: 0, escala: [1, 1], foco: [.5, .5], camara: [0, 0], contacto: [.5, .5], calma: [1, 1], pePos: [.5, .5], peCentro: [.5, .5], plano: [0, 0, 0], cortes: [.25, .5, .75], corA: lab(CORES[0]), corB: lab(CORES[0]), caixa: [0, 0, 1, 1], voo: [0, 0, 0, 0], velo: [0, 0, 0, 0], detalhe: [0, 0, 1, 1], pe: [0, 1, 1, 0], faixaL: [0, 0, 0, 0], faixaC: LADO.map(i => CORES[i].calma) };
LADO.forEach((c, i) => E['faixa' + i] = lab(CORES[c]));

/* ---------- palavras ---------- */
function pinta(i) {
  const chave = formato + i; if (guardadas[chave]) return guardadas[chave];
  const l = LETRAS[formato][i], c = document.createElement('canvas'); c.width = formato === 'largo' ? 2048 : 1024; c.height = Math.round(c.width * LETRAS[formato][0].h / LETRAS[formato][0].w);
  const x = c.getContext('2d'); x.fillRect(0, 0, c.width, c.height); x.scale(c.width / l.w, c.height / l.h); x.fillStyle = '#fff'; x.fill(new Path2D(l.d));
  return guardadas[chave] = Cena.textura(c);
}
/* ---------- enquadramento ---------- */
function enquadra() {
  H = $('palco').clientHeight; L = $('palco').clientWidth; A = $('area').clientHeight;
  const novo = L / H < .9 ? 'alto' : 'largo'; $('filme').style.height = (T.fim + 1) * H + 'px';
  if (novo !== formato) return carrega(novo);
  if (!pronta) return;
  Cena.mede();
  const pf = F.w / F.h, pe = L / H;
  E.escala = pe > pf ? [1, pf / pe] : [pe / pf, 1];
  E.prop = pf; E.horizonte = F.horizonte; E.contacto = F.contacto; E.plano = F.plano;
  // a palavra assenta na linha do horizonte e ocupa a largura livre, sem tocar no cabeçalho
  const f = F.foco.map((v, k) => prende(v, E.escala[k] / 2, 1 - E.escala[k] / 2));
  const l = LETRAS[formato][0], topo = f[1] - E.escala[1] / 2 + E.escala[1] * 84 / H, margem = prende(L * .04, 20, 72);
  let w = E.escala[0] / 1.019 * (1 - 2 * margem / L), h = w * pf * l.h / l.w; const livre = F.horizonte - topo - .012;
  if (h > livre) { w *= livre / h; h = livre; }
  E.caixa = [f[0] - w / 2, F.horizonte - .012 - h, w, h];
  regua();
}
const abre = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
async function carrega(novo) {
  formato = novo; pronta = false; F = FOTOS[novo]; const s = n => `img/${n}-${novo}.webp`;
  const [foto, mapa, fundo] = await Promise.all(['cena', 'mapa', 'fundo'].map(n => abre(s(n))));
  if (formato !== novo) return;
  E.foto = Cena.textura(foto); E.mapa = Cena.textura(mapa); E.fundo = E.sem = Cena.textura(fundo);
  folha.d1 = folha.d2 = null; E.det = E.cima = folha.areia ??= Cena.ponto(226, 140, 84);
  pronta = true; enquadra(); inicio ||= performance.now(); quadro(performance.now()); document.body.classList.add('viva');
  // o resto do filme chega depois da abertura, pela ordem em que se vê
  const m = novo === 'alto' ? '-m' : '';
  for (const [n, src] of [['d1', `img/malha${m}.webp`], ['d2', `img/sola${m}.webp`], ['sem', s('sem')], ['cima', `img/pegada${m}.webp`]]) {
    try { const i = await abre(src); if (formato !== novo) return; const t = Cena.textura(i); if (n[0] === 'd') folha[n] = t; else E[n] = t; if (quieto) quadro(performance.now()); } catch { }
  }
}
/* ---------- câmara ---------- */
const vista = r => ({ f: [r[0] + r[2] / 2, r[1] + r[3] / 2], a: Math.max(E.escala[0] / r[2], E.escala[1] / r[3]) / .94 });
function viaja(a, b, k, recuo = 0) {
  const z = Math.exp(entre(Math.log(a.a), Math.log(b.a), k)) * (1 - recuo * Math.sin(Math.PI * k));
  // o destino fica sempre no mesmo caminho do olhar enquanto a câmara se aproxima
  const j = Math.abs(a.a - b.a) < .01 * a.a ? k : (1 / a.a - 1 / Math.exp(entre(Math.log(a.a), Math.log(b.a), k))) / (1 / a.a - 1 / b.a);
  return { f: [entre(a.f[0], b.f[0], j), entre(a.f[1], b.f[1], j)], a: z };
}
function camara(p) {
  const geral = { f: F.foco, a: 1 }, malha = vista(F.d1), sola = vista(F.d2), chao = { f: [F.contacto[0] + (formato === 'alto' ? .25 : .127), F.contacto[1] + .01], a: formato === 'alto' ? 1.7 : 2.6 };
  // a janela de carbono fica à direita (ou acima) do texto
  if (formato === 'largo') { sola.f[0] -= .15 * F.d2[2]; sola.f[1] += .05 * F.d2[3]; } else sola.f[1] += .06 * F.d2[3];
  let c;
  if (p < T.sola[0]) { c = viaja(geral, malha, suave(passo(T.malha, p))); c.f[0] += (passo([3.4, 4.6], p) - .5) * .10 * F.d1[2] * passo(T.malha, p); }
  else if (p < T.volta[0]) { c = viaja(malha, sola, suave(passo(T.sola, p)), .5); c.f[0] += entre(.05 * F.d1[2] * (2 * passo([3.4, 4.6], T.sola[0]) - 1), 0, passo(T.sola, p)) + (passo([5.2, 6.3], p) * -.06) * F.d2[2]; }
  else if (p < T.desce[0]) c = viaja(sola, geral, suave(passo(T.volta, p)));
  else if (p < T.sobe[0]) c = viaja(geral, chao, suave(passo(T.desce, p)));
  else c = { f: geral.f, a: 1 + .06 * (1 - pousa(passo([T.sobe[0], T.pousa[1]], p))) };
  c.det = p < (T.sola[0] + T.sola[1]) / 2 ? 'd1' : 'd2';
  const m = c.det === 'd1' ? malha.a : sola.a; c.nitido = p < T.volta[1] ? suave(prende((c.a / m - .32) / .3)) : 0;
  return c;
}
/* ---------- cada quadro ---------- */
function quadro(agora) {
  if (!pronta) return;
  const s = quieto ? 9 : (agora - inicio) / 1000, p = P; falas(p);
  E.tempo = quieto ? 0 : agora / 1000 % 1000;
  for (const k of [0, 1]) lento[k] += (rato[k] - lento[k]) * .05;
  // câmara: aproxima-se ao abrir, respira, e segue o filme
  const chega = pousa(prende(s / 2.4)), c = camara(p); E.zoom = 1.035 + (1 - chega) * .09; E.ampla = c.a;
  const perto = c.a ** -.85;
  E.camara = [(lento[0] * .014 + Math.sin(E.tempo * .35) * .004 + (1 - chega) * .012) * perto, (lento[1] * .008 + Math.sin(E.tempo * .27) * .002 + (1 - chega) * .008) * perto];
  for (const k of [0, 1]) { const m = E.escala[k] / (2 * E.zoom * c.a) + (c.a > 1.01 ? .012 * perto : 0); E.foco[k] = m >= .5 ? .5 : prende(c.f[k], m, 1 - m); }
  E.detalhe = F[c.det]; E.detA = folha[c.det] ? c.nitido : 0; if (folha[c.det]) E.det = folha[c.det];
  E.subida = 1.12 * (1 - pousa(prende((s - .35) / 1.3)));

  // cor: nas quatro primeiras paragens é o rolar que a leva; depois, o toque
  const k = T.cores.findIndex(t => p < t[1]), abertura = p < T.cores[3][1];
  let pa, pb; E.onda = 0;
  if (abertura && !onda) {
    const o = passo(T.cores[k], p); E.onda = suave(o) * 2.4; cor(ordem[k], ordem[k + 1]); pa = ordem[k]; pb = ordem[k + 1]; mostra(o > (formato === 'alto' ? .27 : .33) ? pb : pa);
  } else {
    if (!onda) mostra(ordem[4]); cor(atual, atual); pa = pb = p < T.rasto[0] ? atual : 4;
    if (p >= T.rasto[0] && p < T.rasto[1]) { pa = atual; E.onda = suave(passo(T.rasto, p)) * 2.4; }
    if (onda) {
      const o = prende((agora - onda.inicio) / 1500 * onda.ritmo); cor(onda.de, onda.para); E.onda = vai(o) * 2.4;
      if (p < T.rasto[0]) { pa = onda.de; pb = onda.para; } else pa = pb = p < 7.2 ? atual : 4;
      if (o >= 1) { onda = null; if (fila >= 0) { const i = fila; fila = -1; if (i !== atual || true) toca(i); } }
    }
  }
  E.palA = pinta(pa); E.palB = pinta(pb);

  // a sapatilha levanta voo e volta a pousar
  const v = p < T.cima[1] ? passo(T.voo, p) : 1 - passo(T.pousa, p), longe = formato === 'alto' ? 1.15 : .78, e = v ** 1.9;
  E.voo = [-longe * e, -(formato === 'alto' ? .42 : .62) * v ** 1.5, -.42 * v, v >= 1 ? 1 : v > .001 ? Math.max(v, .002) : 0];
  const arrasto = v > .001 && v < 1 && !quieto ? .10 * v ** .9 : 0;
  E.velo = [longe * arrasto, .55 * arrasto, sombreado(p), v > .001 && v < 1 ? Math.sin(Math.PI * Math.min(v * 1.15, 1)) * .9 : 0];

  // vista de cima
  const dentro = p < 10 ? suave(passo(T.cima, p)) : 1 - suave(passo(T.sobe, p));
  cmVisto += (cm - cmVisto) * (quieto ? 1 : .14);
  E.pe[0] = dentro; E.pe[1] = E.peBase * (1 + .05 * (1 - passo([T.cima[0], 10.4], p))); E.pe[2] = cmVisto / 26.5; E.pe[3] = +(formato === 'alto');
  E.pePos = [0, 1].map(j => prende((F.contacto[j] + (j ? 0 : formato === 'alto' ? .25 : .127) - E.foco[j]) * E.zoom * E.ampla / E.escala[j] + .5));
  // a pegada cresce a partir do seu próprio centro
  const meio = ((PEGADA.x[0] + PEGADA.x[1]) / 2 - .5) * PEGADA.racio * E.pe[1] * E.pe[2];
  E.peCentro = formato === 'alto' ? [.5, olharPe - meio] : [.5 - meio * H / L, olharPe];
  if (dentro > .9) mede();

  // quatro cores lado a lado
  LADO.forEach((q, i) => { E.faixaL[i] = p > T.faixas[0] && escolhida !== -2 ? 1.02 * vai(passo([T.faixas[0] + i * .1, T.faixas[1] - (3 - i) * .1], p)) : 0; });
  lado();
  Cena.desenha(E);
}
const cor = (a, b) => { E.corA = lab(CORES[a]); E.corB = lab(CORES[b]); E.calma = [CORES[a].calma, CORES[b].calma]; };
// na Raio o texto é escuro, por isso só se escurece a fotografia onde o texto passa a branco (de perto)
const sombreado = p => atual === 3 && p > T.volta[1] ? 0 : Math.max(...FALAS.map(f => f.e.dataset.sombra ? +f.e.dataset.sombra * f.v : 0), 0);

/* ---------- textos ---------- */
const FALAS = $$('.fala').map(e => { const [de, ate] = e.dataset.tempo.split(' ').map(Number); return { e, de, ate, v: 0, ultimo: -1 }; });
function falas(p) {
  for (const f of FALAS) {
    const a = passo([f.de, f.de + .28], p), b = passo([f.ate - .28, f.ate], p); f.v = quieto ? +(p >= f.de && p <= f.ate) : suave(a) * (1 - suave(b));
    if (f.v === f.ultimo) continue; f.ultimo = f.v;
    f.e.style.opacity = f.v; f.e.style.visibility = f.v ? 'visible' : 'hidden'; f.e.style.transform = quieto ? '' : `translateY(${(1 - suave(a)) * 40 - suave(b) * 40}px)`;
  }
  const noFim = p > T.faixas[0] + .15 && p <= T.fim + 1 && escolhida === -1;
  document.body.classList.toggle('lado', noFim); document.body.classList.toggle('perto', p > 3.1 && p < 6.65); document.body.classList.toggle('abertura', p < .5);
}
/* ---------- pegada e tamanho ---------- */
function regua() {
  PEGADA = PEGADAS[formato]; const f = L / H, r = PEGADA.racio; E.formaPe = 1 / r;
  if (formato === 'alto') { const cima = 72, baixo = A - 330, u = Math.max(baixo - cima, 200) / ((PEGADA.x[1] - PEGADA.x[0]) * r * 1.06); E.peBase = Math.max(u / H, f * .68); olharPe = (cima + baixo) / 2 / H; } else { E.peBase = Math.min(Math.max(1, f / r) * 1.05, Math.max((A - 300) / .42 / H, f / r * .85)); olharPe = (96 + A - 190) / 2 / H; }
}
function mede() {
  const u = E.pe[1] * E.pe[2] * H, r = PEGADA.racio, d = $('regua');
  const a = (PEGADA.x[0] - .5) * r * u, b = (PEGADA.x[1] - .5) * r * u, c = (PEGADA.y[0] - .5) * u, cx = E.peCentro[0] * L, cy = E.peCentro[1] * H;
  if (formato === 'alto') { d.className = 'pe'; d.style.cssText = `left:${cx + (PEGADA.y[1] - .5) * u + 14}px;top:${cy + a}px;height:${b - a}px`; }
  else { d.className = ''; d.style.cssText = `left:${cx + a}px;top:${cy + c - 34}px;width:${b - a}px`; }
}
function tamanhoDe(v) { return +(Object.entries(TAMANHOS).find(([, c]) => v <= c + .05) || [44])[0]; }
function poeCm(v, veioDaLista) {
  cm = v; $('cm').value = v; $('cmv').textContent = String(v.toFixed(1)).replace('.', ',') + ' cm'; $('cm').setAttribute('aria-valuetext', `${$('cmv').textContent}, tamanho ${tamanhoDe(v)}`);
  if (!veioDaLista) $('tamanho').value = tamanhoDe(v); $('teu').textContent = $('tamanho').value;
  if (quieto) quadro(performance.now());
}
$('cm').addEventListener('input', () => poeCm(+$('cm').value));
$('tamanho').addEventListener('change', () => poeCm(TAMANHOS[$('tamanho').value], true));

/* ---------- quatro cores lado a lado ---------- */
$('faixas').innerHTML = LADO.map((c, i) => `<button type="button" data-i="${i}" class="${CORES[c].id}"><span>${CORES[c].nome}</span></button>`).join('');
const larguras = [.25, .25, .25, .25]; const B = [...$('faixas').children];
function lado() {
  if (P < T.faixas[0]) { escolhida = -1; larguras.fill(.25); }
  if (escolhida === -2 || P < T.faixas[0]) return;
  let soma = 0; larguras.forEach((v, i) => { const q = escolhida >= 0 ? +(i === escolhida) : faixa < 0 ? .25 : i === faixa ? .34 : .22; larguras[i] += (q - v) * (quieto ? 1 : .11); });
  E.cortes = [0, 1, 2].map(i => soma += larguras[i]);
  if (escolhida >= 0 && larguras[escolhida] > .996) { escolhida = -2; }
  B.forEach((b, i) => { b.style.left = (i ? E.cortes[i - 1] : 0) * 100 + '%'; b.style.width = larguras[i] * 100 + '%'; });
}
$('faixas').addEventListener('pointerover', e => { if (e.pointerType === 'mouse') faixa = +(e.target.closest('button')?.dataset.i ?? -1); });
$('faixas').addEventListener('pointerleave', () => faixa = -1);
$('faixas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || escolhida !== -1) return; escolhida = +b.dataset.i; fixa(LADO[escolhida]); $('juntar').focus({ preventScroll: true }); if (quieto) quadro(performance.now()); });

/* ---------- trocar de cor ---------- */
function mostra(i) {
  if (atual === i && document.body.dataset.cor) return;
  atual = i; document.body.dataset.cor = CORES[i].id; $('cor').textContent = CORES[i].nome; $('cores').querySelectorAll('input')[i].checked = true;
}
// a abertura dá a volta às quatro cores e acaba na escolhida, para nunca haver um salto ao voltar para cima
function fixa(i) { mostra(i); ordem = [0, 1, 2, 3, 4].map(k => (i + k) % 4); }
function toca(i) { const de = atual; if (i === de) return; onda = { de, para: i, inicio: performance.now(), ritmo: 1 }; fixa(i); if (quieto) { onda = null; quadro(performance.now()); } }
function escolhe(i) {
  i = (i + CORES.length) % CORES.length;
  if (!Cena || !pronta) return mostra(i);
  if (P < T.malha[0]) return scrollTo({ top: PARAGENS[i === ordem[4] && P > 1.4 ? 4 : ordem.indexOf(i)] * H, behavior: quieto ? 'auto' : 'smooth' });
  if (onda) { const q = prende((performance.now() - onda.inicio) / 1500 * onda.ritmo); onda.ritmo = 3; onda.inicio = performance.now() - q * 500; fila = i; } else toca(i);
}
$('cores').insertAdjacentHTML('beforeend', CORES.map((c, i) => `<label title="${c.nome}"><input type="radio" name="cor" id="cor-${c.id}" aria-label="${c.nome}"${i ? '' : ' checked'}><i style="--c:${c.ponto}"></i></label>`).join(''));
$('cores').addEventListener('change', e => escolhe([...$('cores').querySelectorAll('input')].indexOf(e.target)));

/* ---------- saco ---------- */
const saco = []; let aviso;
function lista() {
  const n = saco.reduce((a, l) => a + l.n, 0); $('conta').textContent = n; $('total').textContent = euro(n * PRECO); $('pedir').disabled = !n; $('vazio').hidden = !!n;
  $('linhas').innerHTML = saco.map((l, i) => `<li><i style="--c:${CORES[l.c].ponto}"></i><span>Rasto 01 ${CORES[l.c].nome}<small>Tamanho ${l.t}</small></span><div><button type="button" data-i="${i}" data-d="-1" aria-label="Tirar uma">−</button><b>${l.n}</b><button type="button" data-i="${i}" data-d="1" aria-label="Pôr mais uma">+</button></div></li>`).join('');
}
$('juntar').addEventListener('click', () => {
  const t = $('tamanho').value, l = saco.find(l => l.c === atual && l.t === t); l ? l.n++ : saco.push({ c: atual, t, n: 1 }); lista();
  $('juntar').textContent = `${CORES[atual].nome} ${t} no saco`; clearTimeout(aviso); aviso = setTimeout(() => $('juntar').textContent = 'Juntar ao saco', 1800);
});
$('linhas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const l = saco[b.dataset.i]; l.n += +b.dataset.d; if (l.n < 1) saco.splice(b.dataset.i, 1); lista(); });
$('saco').addEventListener('click', () => { $('aviso').textContent = ''; $('gaveta').showModal(); });
$('fechar').addEventListener('click', () => $('gaveta').close());
$('gaveta').addEventListener('click', e => { if (e.target === $('gaveta')) $('gaveta').close(); });
$('pedir').addEventListener('click', () => {
  const txt = 'Olá! Quero encomendar:\n' + saco.map(l => `${l.n} x Rasto 01 ${CORES[l.c].nome}, tamanho ${l.t}`).join('\n') + `\nTotal: ${$('total').textContent}`;
  if (LOJA) open(`https://wa.me/${LOJA}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener'); else $('aviso').textContent = 'Isto é uma demonstração. Nenhum pedido foi enviado.';
});
lista(); poeCm(26.5);

/* ---------- dedo, rato, rolar ---------- */
let toque = null; const zona = $('palco');
zona.addEventListener('pointerdown', e => { toque = P > T.malha[0] || e.target.closest('button,label,select,input') ? null : e.clientX; });
zona.addEventListener('pointerup', e => { if (toque !== null && Math.abs(e.clientX - toque) > 50) { const k = PARAGENS.findIndex((v, j) => alvo < (v + PARAGENS[j + 1]) / 2) + (e.clientX < toque ? 1 : -1); if (k >= 0 && k < 5) scrollTo({ top: PARAGENS[k] * H, behavior: quieto ? 'auto' : 'smooth' }); } toque = null; });
zona.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { rato[0] = e.clientX / innerWidth * 2 - 1; rato[1] = e.clientY / innerHeight * 2 - 1; } });
let ciclo = 0, custo = 16, contados = 0;
function anda(t) {
  const dt = Math.min(t - antes, 100); antes = t; alvo = scrollY / H;
  const falta = alvo - P; P = Math.abs(falta) < .0004 ? alvo : P + falta * (1 - Math.exp(-dt * .009));
  document.body.classList.toggle('depois', alvo > T.fim + .9);
  if (alvo < T.fim + 1.02) { custo += (dt - custo) * .04; if (++contados > 70 && custo > 27) { Cena.alivia(); contados = 0; custo = 16; } if (!window.PARADO) quadro(t); }   // mudar a resolução limpa a tela: desenhar sempre depois
  ciclo = requestAnimationFrame(anda);
}
const salta = () => { const p = scrollY / H; P = PARAGENS.reduce((a, v) => p >= v - .45 ? v : a, 0); quadro(performance.now()); };
document.addEventListener('visibilitychange', () => { cancelAnimationFrame(ciclo); if (!document.hidden && Cena && !quieto) ciclo = requestAnimationFrame(t => { antes = t; contados = 0; anda(t); }); });

if (!Cena) document.body.classList.add('semgl');
else {
  history.scrollRestoration = 'auto'; P = scrollY / $('palco').clientHeight; enquadra();
  let largura = innerWidth; addEventListener('resize', () => { if (innerWidth === largura && matchMedia('(pointer:coarse)').matches) return; largura = innerWidth; const onde = scrollY / H; enquadra(); if (onde > .01 && onde < T.fim) scrollTo(0, onde * H); if (quieto) salta(); else quadro(performance.now()); });
  if (quieto) { addEventListener('scroll', salta, { passive: true }); } else ciclo = requestAnimationFrame(anda);
}
