// Filme ao ritmo do rolar: fotografias e filmagens guardadas imagem a imagem, desenhadas em canvas.
// Todas as cenas usam as coordenadas da fotografia original, 1280 x 704.
export const FW = 1280, FH = 704;
export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const suave = (x, a, b) => { x = lim((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10) };

const bloco = t => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], { type: 'image/webp' }) };

// Uma filmagem, em dois grupos: uma imagem em cada quatro, e as restantes. Cada imagem serve assim que chega, sem esperar pelo ficheiro inteiro.
// As do primeiro grupo ficam sempre abertas; das outras, só as que estão perto. A rolar depressa abre primeiro as mais espaçadas.
export class Rolo {
  constructor(nome, n) { this.nome = nome; this.n = n; this.b = []; this.q = new Map(); this.pede = new Set() }
  async carrega(g) {
    try {
      const r = await fetch(`filme/${this.nome}-${g}.json`); if (!r.ok) return; const d = r.body.getReader(), t = new TextDecoder(); let resto = '';
      const linha = l => { const m = /^"(\d+)":"([^"]+)"/.exec(l); if (m) { this.b[+m[1]] = m[2]; if (!g) this.abre(+m[1]); this.novo?.() } };
      for (;;) { const { done, value } = await d.read(); resto += done ? '\n' : t.decode(value, { stream: true }); const L = resto.split('\n'); resto = L.pop(); L.forEach(linha); if (done) break }
    } catch { }
  }
  abre(i) { if (!this.b[i] || this.q.has(i) || this.pede.has(i) || (this.pede.size > 7 && i % 4)) return; this.pede.add(i); createImageBitmap(bloco(this.b[i])).then(m => { this.q.set(i, m); this.novo?.() }).catch(() => { }).finally(() => this.pede.delete(i)) }
  // abre as imagens do início (ou do fim) antes de a cena chegar
  prepara(p = 0) { const a = Math.round(p * (this.n - 1)), d = p ? -1 : 1; for (let k = 0; k < 8; k++) this.abre(a + d * k) }
  // devolve a imagem pedida ou a mais próxima já pronta
  em(p) {
    const a = Math.round(lim(p) * (this.n - 1)), v = a - (this.a ?? a), d = Math.sign(v) || this.d || 1, passo = Math.abs(v) > 3 ? 4 : Math.abs(v) > 1 ? 2 : 1; this.a = a; this.d = d;
    this.abre(a); for (let k = 0; k < 10; k++) { const j = a + k * d * passo; if (j >= 0 && j < this.n) this.abre(passo > 1 ? Math.floor(j / passo) * passo : j) } for (let k = 1; k < 3; k++) this.abre(lim(a - k * d, 0, this.n - 1));
    let m = null, dm = 1e9; for (const [i, q] of this.q) { const x = Math.abs(i - a); if (x < dm) { dm = x; m = q } }
    for (const [i, q] of this.q) if (q !== m && i % 4 && Math.abs(i - a) > 14) { q.close(); this.q.delete(i) }
    this.falta = dm; return m;
  }
}

export class Tela {
  constructor(c) { this.c = c; this.x = c.getContext('2d', { alpha: c.classList.contains('copo') }); this.t = document.createElement('canvas'); this.t.width = 20; this.t.height = 2; this.tx = this.t.getContext('2d', { willReadFrequently: true }) }
  mede(w, h, e) { this.w = w; this.h = h; this.e = e; this.c.width = Math.round(w * e); this.c.height = Math.round(h * e); this.x.imageSmoothingQuality = 'medium' }
  limpa() { if (this.cheia) { this.x.setTransform(1, 0, 0, 1, 0, 0); this.x.clearRect(0, 0, this.c.width, this.c.height); this.cheia = false } }
  // a segunda tela sai do ecrã quando não tem nada
  mostra() { const v = this.cheia ? 'visible' : 'hidden'; if (v !== this.v) this.c.style.visibility = this.v = v }
  pormenor(m, [x, y, w, h], v, o) { if (!m || o <= 0) return; const c = this.x; c.setTransform(this.e, 0, 0, this.e, 0, 0); c.globalAlpha = o; c.drawImage(m, v.x + x * v.s, v.y + y * v.s, w * v.s, h * v.s); c.globalAlpha = 1 }
  // guarda só o que está abaixo da linha y, com uma passagem suave de altura f
  abaixo(y, f) { const { x: c, e, w, h } = this, g = c.createLinearGradient(0, y, 0, y - f); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); c.setTransform(e, 0, 0, e, 0, 0); c.globalCompositeOperation = 'destination-in'; c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over' }
  // v: enquadramento { s, x, y }. faixa: parte da fotografia que existe no ficheiro [início, largura]. forma: recorte da cena que entra.
  poe(m, faixa, v, forma, estica = true, opaco = 1) {
    if (!m) return false; const { x: c, e, w, h } = this, mw = m.width, mh = m.height, k = mw / faixa[1]; this.cheia = true; c.setTransform(e, 0, 0, e, 0, 0); c.save(); c.globalAlpha = opaco;
    if (forma) { c.beginPath(); forma(c); c.clip() }
    const X = v.x + faixa[0] * v.s, L = faixa[1] * v.s, Y = v.y, A = FH * v.s, b = 14;
    c.drawImage(m, X, Y, L, A);
    // em ecrãs altos, a parede e a mesa continuam para lá da fotografia
    if (estica) { if (Y > 0) c.drawImage(m, 0, 0, mw, b * k, X, -1, L, Y + b * v.s + 1); if (Y + A < h) {
        const y = Y + A - b * v.s, r = h - y + 1; c.drawImage(m, 0, mh - b * k, mw, b * k, X, y, L, r);
        // no líquido, a continuação é lisa: a mesma cor sem riscas, a entrar aos poucos
        if (estica === 'liso') { this.tx.drawImage(m, 0, mh - b * k, mw, b * k, 0, 0, 20, 2); for (const [o, q] of [[.25, .5], [.45, 6], [.6, 12], [.8, 18], [1, 26]]) { c.globalAlpha = o * opaco; c.drawImage(this.t, .5, 0, 19, 1, X, y + q, L, r - q) } c.globalAlpha = 1 }
      } }
    c.restore(); return true;
  }
}
